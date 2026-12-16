// GET /photos/<file>  -> the original bytes from KV key photos/<file>. No resizing, no recompression.
import { CORS, preflight, fail } from "../_lib/archive.js";

export async function onRequest({ request, env, params }) {
  if (request.method === "OPTIONS") return preflight();
  if (request.method !== "GET" && request.method !== "HEAD") return fail(405, "GET only");
  if (!env.ARCHIVE_KV) return fail(500, "KV binding ARCHIVE_KV is missing (see wrangler.toml)");

  const parts = Array.isArray(params.path) ? params.path : [params.path];
  if (!parts.length || parts.some((p) => !p || p === "." || p === ".." || /[\\/]/.test(p))) return fail(400, "Bad path");
  const key = "photos/" + parts.join("/");

  // KV cannot read a byte range, so a Range request loads the item (max 25 MiB) and slices it; everything else streams
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") || "");
  const { value, metadata } = await env.ARCHIVE_KV.getWithMetadata(key, { type: range ? "arrayBuffer" : "stream" });
  if (!value) return fail(404, "Not found");

  const meta = metadata || {};
  const headers = new Headers(CORS);
  headers.set("Content-Type", meta.contentType || "application/octet-stream");
  if (meta.etag) headers.set("ETag", meta.etag);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("Accept-Ranges", "bytes");
  headers.set("X-Content-Type-Options", "nosniff");

  if (meta.etag && request.headers.get("If-None-Match") === meta.etag) {
    if (!range) await value.cancel();
    return new Response(null, { status: 304, headers });
  }

  if (range) {
    const total = value.byteLength;
    let start = range[1] === "" ? Math.max(0, total - Number(range[2] || 0)) : Number(range[1]);
    let end = range[1] === "" || range[2] === "" ? total - 1 : Math.min(Number(range[2]), total - 1);
    if (!(start <= end) || start >= total) {
      headers.set("Content-Range", `bytes */${total}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${total}`);
    headers.set("Content-Length", String(end - start + 1));
    return new Response(request.method === "HEAD" ? null : value.slice(start, end + 1), { status: 206, headers });
  }

  if (meta.size) headers.set("Content-Length", String(meta.size));
  if (request.method === "HEAD") { await value.cancel(); return new Response(null, { status: 200, headers }); }
  return new Response(value, { status: 200, headers });
}
