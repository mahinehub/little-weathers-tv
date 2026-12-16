# Photo story archive

Static site: intro particles -> "Enter experience" -> endless drag grid -> story + music overlay.
No build step, no libraries. Opens from `index.html` or any static host.

## Files
- `content.js`: all text, photos and music (`window.ARCHIVE`). Content edits go only here.
- `themes.css`: CSS variables per `[data-theme]`. A new theme also needs its name in `THEMES` in `app.js`.
- `style.css`: layout and motion. No theme colours here.
- `app.js`: particles, grid physics, drag vs click, hover badge, dialog.
- `index.html`: markup. Only external request on load is Google Fonts (system fallbacks exist).

## Rules
- Keep it static: relative paths, classic scripts (no ES modules, so `file://` works), no `/_next/`.
- States on `body[data-state]`: loading, intro, intro-text, grid, detail.
- Render content with `textContent`, never `innerHTML`.
- Overlay text sits on opaque `--panel-bg`; keep contrast with `--panel-ink` in every theme.
- Music players are click-to-load. YouTube embeds need http(s), not `file://`.
- Keep `prefers-reduced-motion` working.
- Motion: animate only `transform`/`translate`/`scale`/`opacity` (button fill uses `clip-path`). No layout reads
  after writes inside the frame loop; scale per-frame easing by the capped `step`.
- `_ref_300/` is a third-party site kept for studying motion only. Never copy its assets, text,
  fonts or code, and do not deploy it. `_moodboards/` is colour/mood direction only; do not publish it.
- Read both folders selectively; do not print whole files.

## Verify
Serve the folder (`python -m http.server 8000`) and drive it with `playwright-cli`:
intro, drag does not open, click opens, Esc closes, all eleven themes (text contrast 4.5:1 or better), 390px width, console clean.

## New client: Cloudflare + APK (5 steps)
Admin-only files (`upload.html`, `functions/`, `wrangler.toml`, `scripts/`) never go in the APK: `verifySite` in `android/app/build.gradle.kts` fails the build if they appear.
1. **KV + Pages project:** `npx wrangler kv namespace create ARCHIVE_KV`; paste the printed `id` into `wrangler.toml` (keep binding `ARCHIVE_KV`) and set `name`; `npx wrangler pages project create <name> --production-branch main`. Free KV caps each photo at 24 MB (export 4K JPEGs at high quality, not lossless PNG).
2. **PIN:** `npx wrangler pages secret put ADMIN_PIN --project-name <name>` (6+ characters; give it to the client).
3. **Deploy:** `node scripts/stage-pages.mjs && npx wrangler pages deploy`. Client opens `https://<name>.pages.dev/upload.html`; the TV feed is `https://<name>.pages.dev/api/content`.
4. **Point the TV at it:** `content.js` -> `tv.remoteContentUrl: "https://<name>.pages.dev/api/content"` (one line). Set identity in `android/gradle.properties` and the two images in `android/branding/`.
5. **Build + install:** `cd android && ./gradlew assembleRelease` (signed), `adb install -r`. Open the app once on Wi-Fi: photos download to `filesDir/remote/` and then play offline.
Remote manifest schema = `photos[]` of `content.js` (app.js `cleanRemote`); `image` must be absolute https. Do not rename fields on one side only.
