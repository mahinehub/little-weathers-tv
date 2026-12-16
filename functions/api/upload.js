// /api/upload  (admin only: every method needs the X-Admin-Pin header)
//   GET     check the PIN                       -> { ok: true }
//   POST    multipart: file, title, date, story, songTitle, youtube, spotify (+ optional label, artist, why)
//   PUT     JSON { id, title?, date?, label?, story?, songTitle?, artist?, youtube?, spotify?, why? }
//           or   { reorder: [id, id, ...] }
//   DELETE  ?id=<id>  (or JSON { id })          removes the story AND its image from KV
import {
  IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_PHOTOS, CORS,
  json, fail, preflight, requirePin, mutateManifest, publicManifest, imageKey,
  cut, safeFileName, slug, buildMusic,
} from "../_lib/archive.js";

export async function onRequest({ request, env }) {
  if (request.method === "OPTIONS") return preflight();
  if (!env.ARCHIVE_KV) return fail(500, "KV binding ARCHIVE_KV is missing (see wrangler.toml)");
  const denied = await requirePin(request, env);
  if (denied) return denied;

  try {
    switch (request.method) {
      case "GET": return json({ ok: true });
      case "POST": return await create(request, env);
      case "PUT": return await update(request, env);
      case "DELETE": return await remove(request, env);
      default: return fail(405, "Method not allowed");
    }
  } catch (err) {
    return fail(500, "Server error: " + (err && err.message ? err.message : "unknown"));
  }
}

const answer = (manifest, request, extra = {}) =>
  json({ ok: true, ...extra, ...publicManifest(manifest, new URL(request.url).origin) });

async function create(request, env) {
  let form;
  try { form = await request.formData(); } catch { return fail(400, "Expected multipart/form-data"); }

  const file = form.get("file");
  if (!file || typeof file === "string" || !file.size) return fail(400, "Choose a photo to upload");
  const ext = IMAGE_TYPES[(file.type || "").toLowerCase()];
  if (!ext) return fail(415, "Use a JPEG, PNG, WebP, AVIF or GIF photo");
  if (file.size > MAX_IMAGE_BYTES) return fail(413, `That photo is ${(file.size / 1048576).toFixed(1)} MB. The limit is 24 MB per photo.`);

  const title = cut(form.get("title"), 120);
  if (!title) return fail(400, "A title is required");

  const { music, error } = buildMusic({
    songTitle: form.get("songTitle"), artist: form.get("artist"), why: form.get("why"),
    youtube: form.get("youtube") || "", spotify: form.get("spotify") || "",
  });
  if (error) return fail(400, error);

  const stamp = Date.now();
  const key = `photos/${stamp}-${safeFileName(file.name)}.${ext}`;
  const story = {
    id: `${slug(title)}-${stamp.toString(36)}`,
    title,
    label: cut(form.get("label"), 80),
    date: cut(form.get("date"), 60),
    image: "/" + key,
    alt: title,
    tags: [],
    feelingStory: cut(form.get("story"), 20000),
  };
  if (music) story.music = music;

  // image first: if the manifest write then fails, the stray file is deleted again below
  await env.ARCHIVE_KV.put(key, await file.arrayBuffer(), {
    metadata: { contentType: file.type, size: file.size, etag: `"${stamp.toString(36)}-${file.size.toString(36)}"` },
  });
  const res = await mutateManifest(env, (m) => {
    if (m.photos.length >= MAX_PHOTOS) return fail(409, `The TV shows at most ${MAX_PHOTOS} photos. Delete one first.`);
    m.photos.unshift(story);
  });
  if (res.response) { await env.ARCHIVE_KV.delete(key); return res.response; }
  return answer(res.manifest, request, { id: story.id });
}

async function update(request, env) {
  let body;
  try { body = await request.json(); } catch { return fail(400, "Expected JSON"); }
  if (!body || typeof body !== "object") return fail(400, "Expected JSON");

  if (Array.isArray(body.reorder)) {
    const res = await mutateManifest(env, (m) => {
      const byId = new Map(m.photos.map((p) => [p.id, p]));
      const next = [];
      for (const id of body.reorder) if (byId.has(id)) { next.push(byId.get(id)); byId.delete(id); }
      for (const p of m.photos) if (byId.has(p.id)) next.push(p); // anything not listed keeps its relative order at the end
      m.photos = next;
    });
    return res.response || answer(res.manifest, request);
  }

  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return fail(400, "id is required");
  const res = await mutateManifest(env, (m) => {
    const story = m.photos.find((p) => p.id === id);
    if (!story) return fail(404, "Story not found");
    if (body.title !== undefined) {
      const t = cut(body.title, 120);
      if (!t) return fail(400, "A title is required");
      story.title = t; story.alt = t;
    }
    if (body.date !== undefined) story.date = cut(body.date, 60);
    if (body.label !== undefined) story.label = cut(body.label, 80);
    if (body.story !== undefined) story.feelingStory = cut(body.story, 20000);
    if (["songTitle", "artist", "why", "youtube", "spotify"].some((k) => body[k] !== undefined)) {
      const { music, error } = buildMusic(body, story.music || {});
      if (error) return fail(400, error);
      if (music) story.music = music; else delete story.music;
    }
  });
  return res.response || answer(res.manifest, request);
}

async function remove(request, env) {
  let id = new URL(request.url).searchParams.get("id") || "";
  if (!id) { try { id = (await request.json()).id || ""; } catch { /* no body */ } }
  if (!id) return fail(400, "id is required");

  let removed = null;
  const res = await mutateManifest(env, (m) => {
    removed = null;
    const i = m.photos.findIndex((p) => p.id === id);
    if (i < 0) return fail(404, "Story not found");
    removed = m.photos.splice(i, 1)[0];
  });
  if (res.response) return res.response;

  // the manifest no longer lists it, so deleting the 4K original cannot break a running TV
  const key = imageKey(removed && removed.image);
  const stillUsed = key && res.manifest.photos.some((p) => imageKey(p.image) === key);
  if (key && !stillUsed) await env.ARCHIVE_KV.delete(key);
  return answer(res.manifest, request, { deleted: id, imageDeleted: Boolean(key && !stillUsed) });
}
