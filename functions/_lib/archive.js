// Shared helpers for the Pages Functions. Not a route: it exports no onRequest handler.
// The manifest written here is exactly what app.js cleanRemote() and the Android sync read:
//   { site: {...}, photos: [ { id, title, label, date, image, alt, tags, feelingStory,
//       music?: { songTitle, artist, platform, url, embedUrl, why, youtube, youtubeUrl, youtubeId, spotify } } ] }
// In KV `image` is stored as "/photos/<file>" (domain independent); GET /api/content makes it an absolute https URL
// because app.js only accepts "./bundled" or https image URLs.

export const MANIFEST_KEY = "content.json";
export const MAX_PHOTOS = 200;                   // app.js cleanRemote() drops everything after 200
export const MAX_IMAGE_BYTES = 24 * 1024 * 1024; // KV allows 25 MiB per value

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, If-None-Match, Range, X-Admin-Pin",
  "Access-Control-Expose-Headers": "ETag, Content-Length, Content-Range, Accept-Ranges",
  "Access-Control-Max-Age": "86400",
};

export const IMAGE_TYPES = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif",
};

export const emptyManifest = () => ({ site: {}, photos: [] });

export function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS, ...extra },
  });
}
export const fail = (status, message) => json({ error: message }, status);

export const preflight = () => new Response(null, { status: 204, headers: CORS });

/* ---------- PIN ---------- */
async function digest(s) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
}
/** null when the PIN is right, otherwise a 401 Response. */
export async function requirePin(request, env) {
  const given = request.headers.get("X-Admin-Pin") || "";
  const secret = env.ADMIN_PIN ? String(env.ADMIN_PIN) : "";
  let ok = false;
  if (given && secret) {
    const [a, b] = await Promise.all([digest(given), digest(secret)]);
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    ok = diff === 0;
  }
  if (ok) return null;
  await new Promise((r) => setTimeout(r, 500)); // slows PIN guessing
  return fail(401, secret ? "Wrong or missing PIN" : "ADMIN_PIN is not configured on this project");
}

/* ---------- manifest in KV (no compare-and-swap in KV: one admin at a time is assumed) ---------- */
/** SHA-1 of the stored text as a quoted ETag (KV has no etag of its own). */
export async function etagOf(text) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text)));
  return '"' + Array.from(d, (x) => x.toString(16).padStart(2, "0")).join("") + '"';
}

export async function readManifest(env) {
  const text = await env.ARCHIVE_KV.get(MANIFEST_KEY); // string, or null on a fresh namespace
  let manifest = null;
  if (text) { try { manifest = JSON.parse(text); } catch { /* corrupt: start empty */ } }
  if (!manifest || typeof manifest !== "object") manifest = emptyManifest();
  if (!manifest.site || typeof manifest.site !== "object") manifest.site = {};
  if (!Array.isArray(manifest.photos)) manifest.photos = [];
  return { manifest, text };
}

/** fn(manifest) edits in place and may return a Response to abort (nothing is written). */
export async function mutateManifest(env, fn) {
  const { manifest } = await readManifest(env);
  const aborted = await fn(manifest);
  if (aborted instanceof Response) return { response: aborted };
  await env.ARCHIVE_KV.put(MANIFEST_KEY, JSON.stringify(manifest));
  return { manifest };
}

/** Public form: image paths become absolute https URLs. */
export function publicManifest(manifest, origin) {
  return {
    site: manifest.site || {},
    photos: (manifest.photos || []).map((p) => (
      typeof p.image === "string" && p.image.startsWith("/") ? { ...p, image: origin + p.image } : p
    )),
  };
}

/** "photos/<file>" KV key for a stored story image, or "" when it is not one of ours. */
export function imageKey(image) {
  if (typeof image !== "string") return "";
  let path = image;
  try { path = new URL(image, "https://x.invalid").pathname; } catch { return ""; }
  path = decodeURIComponent(path);
  return /^\/photos\/[\w.-]+$/.test(path) && !path.includes("..") ? path.slice(1) : "";
}

/* ---------- text + links ---------- */
export const cut = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function safeFileName(name) {
  const base = String(name || "photo").replace(/\.[^.]*$/, "")
    .normalize("NFKD").replace(/[^\w-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  return base || "photo";
}
export function slug(s) {
  return String(s || "story").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36) || "story";
}

/** Same rules as youtubeId() in app.js. "" when the link has no playable video (e.g. a search page). */
export function youtubeId(input) {
  const v = String(input || "").trim();
  if (/^[\w-]{11}$/.test(v)) return v;
  try {
    const x = new URL(/^https?:\/\//i.test(v) ? v : "https://" + v), h = x.hostname.toLowerCase();
    let id = "";
    if (h === "youtu.be") id = x.pathname.slice(1);
    else if (/(^|\.)youtube(-nocookie)?\.com$/.test(h)) {
      id = x.searchParams.get("v") || (x.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/) || [])[1] || "";
    }
    return /^[\w-]{11}$/.test(id) ? id : "";
  } catch { return ""; }
}

/** open.spotify.com/(intl-xx/)track|album|playlist|episode|show|artist/<id> -> clean https url, else "". */
export function spotifyUrl(input) {
  const v = String(input || "").trim();
  if (!v) return "";
  try {
    const x = new URL(/^https?:\/\//i.test(v) ? v : "https://" + v);
    if (x.hostname !== "open.spotify.com") return "";
    const m = x.pathname.match(/\/(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]{10,30})/);
    return m ? `https://open.spotify.com/${m[1]}/${m[2]}` : "";
  } catch { return ""; }
}

/**
 * Validates the song inputs and returns { music } (music === undefined when the story has no song)
 * or { error }. `prev` is the story's current music object when editing.
 */
export function buildMusic(input, prev = {}) {
  const has = (k) => Object.prototype.hasOwnProperty.call(input, k) && input[k] !== undefined && input[k] !== null;
  const songTitle = has("songTitle") ? cut(input.songTitle, 120) : prev.songTitle || "";
  const artist = has("artist") ? cut(input.artist, 120) : prev.artist || "";
  const why = has("why") ? cut(input.why, 400) : prev.why || "";

  let ytId = prev.youtubeId || "";
  if (has("youtube")) {
    const raw = String(input.youtube).trim();
    ytId = raw ? youtubeId(raw) : "";
    if (raw && !ytId) {
      return { error: /search_query|\/results/.test(raw)
        ? "That YouTube link is a search page. Open the video itself and copy its link (youtu.be/... or youtube.com/watch?v=...)."
        : "That YouTube link has no video in it. Use youtu.be/<id>, youtube.com/watch?v=<id> or music.youtube.com/watch?v=<id>." };
    }
  }
  let sp = prev.spotify || "";
  if (has("spotify")) {
    const raw = String(input.spotify).trim();
    sp = raw ? spotifyUrl(raw) : "";
    if (raw && !sp) return { error: "That Spotify link is not a track link. Use open.spotify.com/track/<id>." };
  }

  if (!songTitle && !ytId && !sp) return { music: undefined };
  const ytUrl = ytId ? `https://www.youtube.com/watch?v=${ytId}` : "";
  return {
    music: {
      songTitle: songTitle || "Soundtrack", // app.js drops a song without a title
      artist,
      platform: ytId ? "YouTube" : sp ? "Spotify" : "",
      url: ytUrl || sp,
      embedUrl: "",
      why,
      youtube: ytUrl,
      youtubeUrl: ytUrl,
      youtubeId: ytId,
      spotify: sp,
    },
  };
}
