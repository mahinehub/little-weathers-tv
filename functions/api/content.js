// GET /api/content  -> the manifest the TV (app.js + Android sync) reads. This is the TV's remoteContentUrl.
import { CORS, MANIFEST_KEY, emptyManifest, publicManifest, etagOf, preflight, fail } from "../_lib/archive.js";

const NO_CACHE = "no-cache, no-store, must-revalidate";

export async function onRequest({ request, env }) {
  if (request.method === "OPTIONS") return preflight();
  if (request.method !== "GET" && request.method !== "HEAD") return fail(405, "GET only");
  if (!env.ARCHIVE_KV) return fail(500, "KV binding ARCHIVE_KV is missing (see wrangler.toml)");

  const origin = new URL(request.url).origin;
  const text = await env.ARCHIVE_KV.get(MANIFEST_KEY);

  let manifest = emptyManifest(), etag = '"empty"';
  if (text) {
    etag = await etagOf(text);
    try { manifest = JSON.parse(text); } catch { /* corrupt file: serve the empty manifest, never an error */ }
  }
  const headers = { "Content-Type": "application/json", "Cache-Control": NO_CACHE, ETag: etag, ...CORS };
  if (request.headers.get("If-None-Match") === etag) return new Response(null, { status: 304, headers });

  const body = JSON.stringify(publicManifest(manifest, origin));
  return new Response(request.method === "HEAD" ? null : body, { status: 200, headers });
}
