// Builds .pages-dist/ for `wrangler pages deploy`: an allow-list, so android/, Reference/, _moodboards/,
// _ref_300/, CLAUDE.md and the bundled photos/ never get published. (/photos/* is served from KV by functions/.)
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, ".pages-dist");
const files = ["index.html", "content.js", "app.js", "style.css", "themes.css", "upload.html"];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of files) {
  if (!existsSync(join(root, f))) throw new Error(`Missing ${f}`);
  cpSync(join(root, f), join(out, f));
}
if (existsSync(join(root, "fonts"))) cpSync(join(root, "fonts"), join(out, "fonts"), { recursive: true });
console.log(`Staged ${files.length} files into .pages-dist/`);
