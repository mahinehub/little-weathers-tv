# Google TV app + interactive screensaver

The same static site (`index.html`, `content.js`, `app.js`, `style.css`, `themes.css`, `photos/`) runs in three places:

| Where | How it opens |
|---|---|
| Any browser / static host | normal page, unchanged |
| Google TV launcher app (`MainActivity`) | `?tv=1&mode=app`: remote-control navigation |
| Google TV screensaver (`ArchiveDreamService`) | `?tv=1&mode=screensaver`: drifts on its own, stays interactive |

A website cannot replace Google TV's idle screen, so `android/` holds a thin Kotlin wrapper (one WebView, served from
`https://appassets.androidplatform.net/assets/site/`, not `file://`). Nothing client specific is in the Kotlin code.

> **Status of this repo:** the web side was tested in a browser (app mode, screensaver mode, themes, offline sync).
> The Android project was written without a JDK / Android SDK / TV available, so it has **not been compiled or run**.
> Build it once and run the on-device checks at the bottom before giving an APK to a client.

## New client: the whole checklist

1. **Content** (`content.js`, nothing else): `site.*` (title, intro lines, particle words, default theme), `photos[]`, and the `tv` block.
   Put image files in `photos/` and reference them as `"./photos/name.jpg"`.
2. **Android identity** (`android/gradle.properties`): `CLIENT_APP_NAME`, `CLIENT_APPLICATION_ID` (unique per client),
   `CLIENT_SCREENSAVER_LABEL`, `CLIENT_VERSION_CODE`, `CLIENT_VERSION_NAME`.
3. **Images**: replace `android/branding/banner.png` (320x180, TV home screen) and `android/branding/icon.png` (square, 256 px or more).
4. **Build** (below), **install**, **select the screensaver** (below).

You never edit `app.js`, `style.css`, `themes.css` or any `.kt` file for a client.

### The `tv` block in `content.js`

| Key | Meaning |
|---|---|
| `enabledByDefault` | `true` previews TV mode in a desktop browser (otherwise add `?tv=1`) |
| `autoEnterIntroMs` | both modes: the intro enters the grid by itself after this many ms without a key (`0` = never) |
| `autoPreviewIdleMs` | no remote key for this long starts or resumes the hands-free preview (`0` = off) |
| `autoSwipeIntervalMs` | the preview shows the next story this often, looping forever; any key pauses it |
| `ambientDriftX`, `ambientDriftY` | screensaver drift speed (px per 60 Hz frame) |
| `autoSpotlightSeconds` | `> 0`: open a random story for that long, close it, repeat. `0`: off |
| `autoPlayMusicInSpotlight` | `true` also presses "Load player" on spotlighted stories (sound!). Default `false` |
| `idleResumeSeconds` | no remote press for this long: drift / spotlight start again |
| `showAmbientClock` | clock + date in the corner (screensaver only) |
| `showThemeBarInScreensaver` | the old bottom theme bar; default `false` keeps the idle screen clean |
| `allowThemeSwitchingOnTv` | the quick menu may change the theme (saved on that TV) |
| `defaultTvTheme` | `""` = `site.defaultTheme`, else a theme name |
| `remoteContentUrl`, `syncIntervalMinutes` | optional over-the-air content, see below |

Per-TV choices made in the quick menu (theme, auto-spotlight, clock) are saved on that TV and win over these defaults.

## Remote control

| In | Key | Does |
|---|---|---|
| Intro | OK | enter (app mode focuses the button) |
| Grid | arrows | move to the neighbouring photo; the grid glides so it is centred (wraps around) |
| Grid | OK | open the story |
| Grid | hold OK (0.6 s), or `ContextMenu` / `M` | quick menu |
| Grid | Up from the top row / Down from the bottom row | the "Menu" button (the loop's seam); Up/Down again continue |
| Story | Up / Down | scroll; at the end, step through Close / Load player / Open song |
| Story | Left / Right | previous / next story |
| Story | OK | press the focused button |
| Menu | Up / Down, OK | pick a theme or toggle auto-spotlight / clock |
| anywhere | Back | closes menu, then story; at the top level it exits the app or screensaver |

In the screensaver the first press after it was drifting only brings the cursor back; nothing ends the dream except Back at the top level.

## Build an APK

Requirements: JDK 17, Android Studio (or the Android SDK command-line tools), internet for the first Gradle sync.

```bash
cd android
gradle wrapper --gradle-version 8.10.2     # once: creates gradlew + the wrapper jar (not stored in this repo)
./gradlew assembleDebug                     # test build:  app/build/outputs/apk/debug/app-debug.apk
./gradlew assembleRelease                   # client build (needs signing, below)
```

Or open the `android/` folder in Android Studio and press Run.

* The build first runs `syncSite`: it copies **only** `index.html content.js app.js style.css themes.css photos/ fonts/` into
  `android/app/src/main/assets/site/`, then `verifySite` fails the build if `Reference/`, `_ref_300/`, `_moodboards/`,
  `android/`, `CLAUDE.md` or `skills-lock.json` ever show up there.
* **Signing:** copy `android/signing.properties.example` to `android/signing.properties` (git-ignored) and fill it in.
  Without it, `assembleRelease` produces an unsigned (not installable) APK. Keep one key per client forever:
  an update signed with a different key cannot be installed over the old app.
* Optional bundled fonts: drop `.woff2` files in `fonts/` (they are copied). The site still uses Google Fonts with system fallbacks by default
  (non-blocking, so an offline TV does not wait for them).

## Install on the TV

Enable Developer options (Settings > System > About > tap *Build* 7 times), then *USB debugging* / *Network debugging*.

```bash
adb connect <tv-ip>:5555
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

The app appears on the Google TV home screen (the banner image).

## Use it as the screensaver

Google TV often hides third-party screensavers in its Settings screen, so select it with ADB. The component is
`<CLIENT_APPLICATION_ID>/com.archive.tv.ArchiveDreamService` (the class name is fixed, the package is the client id):

```bash
adb shell settings put secure screensaver_components com.example.littleweathers/com.archive.tv.ArchiveDreamService
adb shell settings put secure screensaver_enabled 1
adb shell settings get secure screensaver_components      # check
```

Start it right away to test (which one works depends on the Android version / TV maker; try in this order):

```bash
adb shell cmd dreams start-dreaming                        # newer Android versions
adb shell am start -n com.android.systemui/.Somnambulator  # older / AOSP-style builds
adb shell am start -n com.android.dreams/.Somnambulator    # some vendor builds
```

Or leave the TV idle: the delay is set in TV Settings. To go back to the stock screensaver:
`adb shell settings delete secure screensaver_components`.

## Optional: update client TVs over the air

### Content (no new APK)

Set `tv.remoteContentUrl` in `content.js` to an https URL of a `content.json`:

```json
{ "site":   { "title": "...", "introLines": ["..."], "particleWords": ["..."], "enterLabel": "...", "defaultTheme": "cyber-y2k" },
  "photos": [ { "id": "a-b", "title": "...", "label": "", "date": "", "image": "https://.../a.jpg", "alt": "",
                "tags": [], "feelingStory": "...",
                "music": { "songTitle": "", "artist": "", "platform": "", "url": "https://...", "embedUrl": "", "why": "" } } ] }
```

* Same fields as `content.js`. `tv.*` is **not** read from the remote file (it stays in the APK).
* Every field is validated; bad items are skipped; `image` must be `https://` (or a bundled `./photos/...`).
* The host must send CORS headers (`Access-Control-Allow-Origin: *`) for the JSON and the images.
* The app fetches in the background (at start, then every `syncIntervalMinutes`, minimum 5), keeps the last good JSON in `localStorage` and
  the images in Cache Storage (about 150 MB, least recently used removed first). Offline or failing host: cached copy, then the bundled `content.js`.
* New content applies on the next start (screensaver restarts every time the TV goes idle), or immediately if the TV is still on the intro.
* With `remoteContentUrl: ""` no network request is made at all.

### The APK itself

Set `CLIENT_UPDATE_JSON_URL` in `android/gradle.properties` to an https URL of:

```json
{ "versionCode": 2, "versionName": "1.1.0", "apkUrl": "https://.../app-release.apk", "sha256": "<hex of the apk>", "notes": "What changed" }
```

On launch (launcher app only, never in the screensaver) and when online, a higher `versionCode` shows an "Update available" dialog;
"Update" downloads the APK, checks `sha256` when given, then opens the system installer. The first time, Android asks to allow
this app to install apps. The APK must be signed with the same key. Empty URL = no check and no install permission.

## On-device test script (not yet run on a real TV)

1. Launch from the home screen. Intro plays, OK enters, arrows move the focus ring, OK opens a story, Left/Right change story, Back closes it, Back again exits.
2. Hold OK on a photo: quick menu; change the theme; relaunch: theme kept.
3. Open a story with a YouTube `embedUrl`, press *Load player*: sound plays, remote keys still work (Stop player, Back). Check for YouTube "error 153".
4. "Open song" opens the YouTube / Spotify app or a browser.
5. Select the screensaver with ADB, start it: drift, clock, no theme bar; press arrows (it must not exit), press Back (it must exit). Leave the TV idle and check it starts by itself.
6. Unplug the network and relaunch: first paint is not delayed, bundled / cached content shows.
7. Set `autoSpotlightSeconds: 15`, rebuild: stories open and close on their own, a remote press pauses it, it resumes after `idleResumeSeconds`.

## Client uploader (Cloudflare Pages + Workers KV)

`upload.html` + `functions/` + `wrangler.toml` give the client a PIN-protected page to add, edit, reorder and delete photos
(no database: `content.json` and the originals live in R2). Setup is the 5-step list at the end of `CLAUDE.md`.
Native sync (`RemoteSync.kt`): on launch / resume / screensaver start, on Wi-Fi or Ethernet only, the TV fetches the manifest,
downloads new 4K originals to `filesDir/remote/img/` (`.tmp` then rename), purges files no longer listed, and serves them through
`WebViewAssetLoader` at `/remote/`. The page's own fetch of `remoteContentUrl` is answered from the local copy, so it works offline.
Never online yet / empty `remoteContentUrl`: the bundled site is used. The APK never contains `upload.html`, `functions/` or `wrangler.toml`.
