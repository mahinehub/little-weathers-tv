/* Photo story archive: intro particles -> endless drag grid -> story overlay.
   Plain script (no modules, no libraries) so it also runs from file://.
   TV mode (?tv=1) adds remote-control navigation, an Android TV screensaver mode and optional
   over-the-air content; without it the page behaves exactly as a normal website. */
(() => {
  "use strict";

  const A = window.ARCHIVE;
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const grid = $("grid"), badge = $("badge"), detail = $("detail"), canvas = $("backdrop");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const THEMES = ["anime-desktop", "maximalist-kawaii", "cyber-y2k", "neo-brutalist", "pookie",
    "dark-academia", "chrome-liquid", "punk-zine", "retro-terminal", "sunlit-editorial", "midnight-arcade"];

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mod = (v, m) => ((v % m) + m) % m;
  const wrapD = (d, m) => d - Math.round(d / m) * m; // shortest signed distance on a looping axis
  const expoInOut = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (-20 * t + 10)) / 2;
  const safeUrl = (u, protocols) => {
    try { const x = new URL(u); return protocols.includes(x.protocol) ? x.href : ""; } catch { return ""; }
  };
  const readJSON = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const writeJSON = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; } };

  /* ---------- TV configuration (all of it lives in content.js) ---------- */
  const TV_DEFAULTS = {
    enabledByDefault: false, ambientDriftX: -.35, ambientDriftY: .12,
    autoSpotlightSeconds: 0, autoPlayMusicInSpotlight: false, idleResumeSeconds: 45, showAmbientClock: true,
    showThemeBarInScreensaver: false, allowThemeSwitchingOnTv: true, defaultTvTheme: "",
    remoteContentUrl: "", syncIntervalMinutes: 60,
    autoEnterIntroMs: 7000, autoPreviewIdleMs: 10000, autoSwipeIntervalMs: 5000,
  };
  const tvCfg = Object.assign({}, TV_DEFAULTS, A.tv);
  const num = (v, d, min = -Infinity) => (Number.isFinite(+v) && v !== "" && v !== null ? Math.max(min, +v) : d);
  const query = new URLSearchParams(location.search);
  const tvParam = query.get("tv");
  const TV = tvParam === "0" ? false : (tvParam === "1" || tvParam === "true" || tvCfg.enabledByDefault === true);
  const SAVER = TV && query.get("mode") === "screensaver";
  const DRIFT = { x: num(tvCfg.ambientDriftX, -.35), y: num(tvCfg.ambientDriftY, .12) };
  const IDLE_MS = num(tvCfg.idleResumeSeconds, 45, 1) * 1000;
  const SPOT_SECONDS = num(tvCfg.autoSpotlightSeconds, 0, 0) > 0 ? num(tvCfg.autoSpotlightSeconds, 0, 0) : 12;
  // hands-free preview timings (ms); 0 switches that part off
  const AUTO_ENTER_MS = num(tvCfg.autoEnterIntroMs, 7000, 0);
  const PREVIEW_IDLE_MS = num(tvCfg.autoPreviewIdleMs, 10000, 0);
  const SWIPE_MS = num(tvCfg.autoSwipeIntervalMs, 5000, 0);
  const PREVIEW = TV && PREVIEW_IDLE_MS > 0 && SWIPE_MS > 0;
  const tvPrefs = Object.assign({
    spotlight: num(tvCfg.autoSpotlightSeconds, 0, 0) > 0, clock: tvCfg.showAmbientClock !== false,
  }, readJSON("archive-tv"));
  if (TV) {
    body.dataset.tv = "true";
    document.documentElement.dataset.tv = "true";
    body.dataset.mode = SAVER ? "screensaver" : "app";
    body.classList.add("tv-mode");
    if (SAVER && tvCfg.showThemeBarInScreensaver) body.dataset.themebar = "on";
  }

  /* ---------- optional over-the-air content (skipped completely when no URL is set) ---------- */
  const REMOTE_KEY = "archive-remote-v1", IMG_CACHE = "archive-img-v1", IMG_INDEX = "archive-img-index-v1";
  const IMG_CAP = 150 * 1024 * 1024, IMG_MAX_ONE = 40 * 1024 * 1024;
  const remoteUrl = tvCfg.remoteContentUrl ? safeUrl(tvCfg.remoteContentUrl, ["https:"]) : "";
  const blobFor = new Map(); // remote image url -> blob: url of the cached copy

  const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
  const strList = (v, max, each) => (Array.isArray(v) ? v.slice(0, max).map((x) => str(x, each)).filter(Boolean) : []);
  const imageOk = (v) => {
    if (typeof v !== "string" || !v) return "";
    if (/^\.\/[\w./-]{1,200}$/.test(v) && !v.includes("..")) return v;
    return safeUrl(v, ["https:"]).slice(0, 600);
  };
  function cleanRemote(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.photos)) return null;
    const out = { site: {}, photos: [] };
    const s = raw.site && typeof raw.site === "object" ? raw.site : {};
    if (str(s.title, 80)) out.site.title = str(s.title, 80);
    if (str(s.enterLabel, 40)) out.site.enterLabel = str(s.enterLabel, 40);
    if (THEMES.includes(s.defaultTheme)) out.site.defaultTheme = s.defaultTheme;
    if (strList(s.particleWords, 4, 24).length) out.site.particleWords = strList(s.particleWords, 4, 24);
    if (strList(s.introLines, 8, 140).length) out.site.introLines = strList(s.introLines, 8, 140);
    const ids = new Set();
    for (const p of raw.photos.slice(0, 200)) {
      if (!p || typeof p !== "object" || typeof p.id !== "string" || !/^[\w-]{1,60}$/.test(p.id) || ids.has(p.id) || !str(p.title, 120)) continue;
      ids.add(p.id);
      const photo = {
        id: p.id, title: str(p.title, 120), label: str(p.label, 80), date: str(p.date, 60),
        image: imageOk(p.image), alt: str(p.alt, 200), tags: strList(p.tags, 12, 30), feelingStory: str(p.feelingStory, 20000),
      };
      const m = p.music;
      if (m && typeof m === "object" && str(m.songTitle, 120)) {
        photo.music = {
          songTitle: str(m.songTitle, 120), artist: str(m.artist, 120), platform: str(m.platform, 40),
          url: safeUrl(m.url, ["https:", "http:"]), embedUrl: safeUrl(m.embedUrl, ["https:"]), why: str(m.why, 400),
          youtube: str(m.youtube, 200), youtubeUrl: safeUrl(m.youtubeUrl, ["https:", "http:"]), youtubeId: str(m.youtubeId, 20),
          spotify: safeUrl(m.spotify || m.spotifyUrl, ["https:"]),
        };
      }
      out.photos.push(photo);
    }
    return out.photos.length ? out : null;
  }
  const mergeContent = (clean) => ({
    site: Object.assign({}, A.site, clean.site), photos: clean.photos,
  });

  let site = A.site, photos = A.photos;
  if (remoteUrl) {
    const cached = readJSON(REMOTE_KEY);
    const clean = cached && cached.url === remoteUrl ? cleanRemote(cached.data) : null;
    if (clean) ({ site, photos } = mergeContent(clean));
  }

  const fetchTimeout = (url, ms, init) => {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), ms);
    return fetch(url, Object.assign({ signal: ctl.signal }, init)).finally(() => clearTimeout(timer));
  };

  async function resolveCachedImages() {
    if (!remoteUrl || !("caches" in window)) return;
    try {
      const cache = await caches.open(IMG_CACHE);
      for (const url of Object.keys(readJSON(IMG_INDEX) || {})) {
        if (blobFor.has(url)) continue;
        const res = await cache.match(url);
        if (res) blobFor.set(url, URL.createObjectURL(await res.blob()));
      }
    } catch { /* cache unavailable: remote urls are used directly */ }
  }

  async function syncImages(clean) {
    if (!("caches" in window)) return;
    const cache = await caches.open(IMG_CACHE), index = readJSON(IMG_INDEX) || {};
    // images already served from this origin (the Android app keeps the originals in filesDir) need no second copy here
    const wanted = clean.photos.map((p) => p.image).filter((u) => u.startsWith("https:") && !u.startsWith(location.origin + "/"));
    for (const url of Object.keys(index)) {
      if (!wanted.includes(url)) { await cache.delete(url); delete index[url]; URL.revokeObjectURL(blobFor.get(url)); blobFor.delete(url); }
    }
    const total = () => Object.values(index).reduce((n, e) => n + e.size, 0);
    for (const url of wanted) {
      if (index[url]) { index[url].used = Date.now(); continue; }
      try {
        const res = await fetchTimeout(url, 30000, { mode: "cors", cache: "no-store", credentials: "omit" });
        if (!res.ok) continue;
        const blob = await res.blob();
        if (blob.size > IMG_MAX_ONE || !blob.type.startsWith("image/")) continue;
        while (total() + blob.size > IMG_CAP) { // least recently used goes first
          const oldest = Object.keys(index).sort((a, b) => index[a].used - index[b].used)[0];
          if (!oldest) break;
          await cache.delete(oldest); delete index[oldest]; URL.revokeObjectURL(blobFor.get(oldest)); blobFor.delete(oldest);
        }
        if (total() + blob.size > IMG_CAP) continue;
        await cache.put(url, new Response(blob, { headers: { "Content-Type": blob.type } }));
        index[url] = { size: blob.size, used: Date.now() };
      } catch { /* offline or blocked: try again next sync */ }
    }
    writeJSON(IMG_INDEX, index);
    await resolveCachedImages();
  }

  let syncTimer = 0;
  async function syncContent() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncContent, num(tvCfg.syncIntervalMinutes, 60, 5) * 60000);
    if (!navigator.onLine) return;
    try {
      const res = await fetchTimeout(remoteUrl, 10000, { cache: "no-store", credentials: "omit" });
      if (!res.ok) return;
      const text = await res.text();
      if (text.length > 2e6) return;
      const clean = cleanRemote(JSON.parse(text));
      if (!clean) return;
      const before = JSON.stringify((readJSON(REMOTE_KEY) || {}).data);
      writeJSON(REMOTE_KEY, { url: remoteUrl, data: clean });
      await syncImages(clean);
      refreshImages();
      // a running page keeps what it has, except while still on the intro; otherwise it applies on the next start
      if (before !== JSON.stringify(clean) && /^intro/.test(body.dataset.state)) applyContent(mergeContent(clean));
    } catch { /* offline, bad JSON, blocked: keep what we have */ }
  }

  // the Android app fires this after its native download finished (RemoteSync.kt)
  if (remoteUrl) addEventListener("archive-sync", () => { syncContent(); });

  /* ---------- placeholder art for photos without an image ---------- */
  function placeholder(id) {
    let h = 0;
    for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const a = h % 360, b = (a + 70 + (h % 80)) % 360;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${a} 75% 72%)"/><stop offset="1" stop-color="hsl(${b} 70% 42%)"/></linearGradient></defs>
      <rect width="400" height="500" fill="url(#g)"/>
      <circle cx="${90 + h % 220}" cy="${110 + (h >> 4) % 140}" r="${46 + h % 40}" fill="hsl(${b} 90% 88%)"/>
      <path d="M0 ${330 + h % 60}Q120 ${250 + (h >> 3) % 90} 230 360T400 ${320 + (h >> 6) % 80}V500H0Z" fill="hsl(${a} 45% 28%)"/></svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }
  const srcOf = (p) => (p.image ? blobFor.get(p.image) || p.image : placeholder(p.id));
  const useImage = (img, p) => {
    img.decoding = "async";
    img.onerror = () => { img.onerror = null; img.src = placeholder(p.id); };
    img.src = srcOf(p);
  };
  function refreshImages() {
    for (const t of tiles) {
      const img = t.el.querySelector("img");
      if (t.photo.image && img.getAttribute("src") !== srcOf(t.photo)) useImage(img, t.photo);
    }
  }

  /* ---------- text from content.js ---------- */
  function renderText() {
    document.title = site.title;
    $("brand").textContent = site.title;
    $("enterLabel").textContent = site.enterLabel;
    $("introText").textContent = "";
    site.introLines.forEach((text, i) => {
      const line = document.createElement("span"), inner = document.createElement("span");
      line.className = "line";
      inner.textContent = text + " ";
      inner.style.setProperty("--i", i);
      line.append(inner);
      $("introText").append(line);
    });
  }
  renderText();

  /* ---------- particle backdrop (title text sampled into points) ---------- */
  const ctx = canvas.getContext("2d");
  let W = innerWidth, H = innerHeight, parts = [], colors = [], introStart = 0;

  function readColors() {
    const css = getComputedStyle(document.documentElement);
    colors = ["--particle-a", "--particle-b"].map((v) => css.getPropertyValue(v).trim());
  }

  function sampleWord(word) {
    const off = document.createElement("canvas");
    off.width = W; off.height = H;
    const o = off.getContext("2d", { willReadFrequently: true });
    let size = Math.min(H * .24, 220);
    o.font = `800 ${size}px system-ui, sans-serif`;
    size *= Math.min(1, (W * .86) / o.measureText(word).width);
    o.font = `800 ${size}px system-ui, sans-serif`;
    o.textAlign = "center"; o.textBaseline = "middle";
    o.fillText(word, W / 2, H * .36);
    const data = o.getImageData(0, 0, W, H).data, pts = [], step = Math.max(3, Math.round(size / 38));
    for (let y = 0; y < H; y += step)
      for (let x = 0; x < W; x += step)
        if (data[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
    return pts;
  }

  function buildParticles() {
    W = innerWidth; H = innerHeight;
    const dpr = TV ? 1 : Math.min(devicePixelRatio || 1, 2); // weak TV GPUs: one canvas pixel per CSS pixel
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const words = site.particleWords.map(sampleWord).filter((w) => w.length);
    const widest = Math.max(0, ...words.map((w) => w.length));
    const count = TV ? clamp(widest, 250, 600) : clamp(widest, 400, 2600);
    parts = Array.from({ length: count }, (_, i) => ({
      from: [Math.random() * W, Math.random() * H],
      to: words.map((w) => w[Math.floor((i / count) * w.length)]),
      drift: [Math.random() * W, Math.random() * H],
      phase: Math.random() * 6.28,
      color: i % 3 === 0 ? 1 : 0,
    }));
  }

  // Timeline (seconds): gather into word 1, morph through the rest, then rest on the last word.
  const GATHER = 1.6, HOLD = .5, MORPH = 1.1;
  const introLength = () => GATHER + (site.particleWords.length - 1) * (HOLD + MORPH);

  let particleSkip = false;
  function drawParticles(now, step) {
    const state = body.dataset.state, ambient = state === "grid" || state === "detail";
    if (TV && ambient) { // the soft background field only needs 30 fps; the grid keeps the full 60
      if (tvGoal || detail.classList.contains("swapping")) return; // focus glide / story swipe running: leave the frame to the compositor
      particleSkip = !particleSkip;
      if (particleSkip) return;
      step *= 2;
    }
    ctx.clearRect(0, 0, W, H);
    let t = reduced ? introLength() : (now - introStart) / 1000;
    const time = reduced ? 0 : now / 1000;
    const follow = 1 - (1 - (ambient ? .035 : .5)) ** step;
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = colors[c];
      for (const p of parts) {
        if (p.color !== c) continue;
        let x, y;
        if (ambient || !p.to.length) {
          x = p.drift[0] + Math.sin(time * .25 + p.phase) * 18;
          y = p.drift[1] + Math.cos(time * .2 + p.phase) * 18;
        } else {
          let a = p.from, b = p.to[0], k = expoInOut(t / GATHER), rest = t - GATHER;
          for (let w = 1; w < p.to.length && rest > HOLD; w++, rest -= HOLD + MORPH) {
            a = p.to[w - 1]; b = p.to[w]; k = expoInOut((rest - HOLD) / MORPH);
          }
          const burst = Math.sin(Math.PI * clamp(k, 0, 1)) * 40;
          x = a[0] + (b[0] - a[0]) * k + Math.cos(p.phase) * burst + Math.sin(time * 2 + p.phase) * 1.2;
          y = a[1] + (b[1] - a[1]) * k + Math.sin(p.phase) * burst + Math.cos(time * 2 + p.phase) * 1.2;
        }
        // ease from the word into the ambient field instead of jumping
        p.x = p.x === undefined || reduced ? x : p.x + (x - p.x) * follow;
        p.y = p.y === undefined || reduced ? y : p.y + (y - p.y) * follow;
        ctx.fillRect(p.x, p.y, 2.4, 2.4);
      }
    }
  }

  /* ---------- endless grid ---------- */
  let tiles = [], cell = { w: 0, h: 0 }, world = { w: 0, h: 0 }, tile = { w: 0, h: 0 }, dims = { cols: 1, rows: 1 };
  const pos = { x: 0, y: 0 }, vel = { x: 0, y: 0 };
  let enterAt = 0, gridReady = false, selected = null;
  const scatter = { value: 0, from: 0, to: 0, start: 0 };

  // phase of the app: body[data-state]. The grid is inert in every state except "grid".
  // A TV quick menu is not a state of its own (the state list is fixed): it is the flag body[data-menu].
  let menuOpen = false;
  const setState = (s) => { body.dataset.state = s; grid.inert = s !== "grid"; if (TV) { applyFocusClasses(); syncBack(); } };

  function buildGrid() {
    const small = !TV && W <= 768;
    if (TV) { tile.h = clamp(H * .46, 150, 560); tile.w = tile.h / 1.25; }
    else { tile.w = small ? clamp(W * .42, 140, 220) : clamp(W * .17, 210, 300); tile.h = tile.w * 1.25; }
    const gap = TV ? H * .07 : small ? 32 : clamp(W * .055, 48, 110);
    cell = { w: tile.w + gap, h: tile.h + gap };
    const cols = Math.ceil(W / cell.w) + 2;
    let rows = Math.ceil(H / cell.h) + 2;
    while (cols * rows < photos.length) rows++;
    dims = { cols, rows };
    world = { w: cols * cell.w, h: rows * cell.h };
    grid.style.setProperty("--tile-w", tile.w + "px");
    grid.style.setProperty("--tile-h", tile.h + "px");
    if (TV) $("tvCaption").style.width = Math.max(tile.w, 220) + "px";
    grid.textContent = "";
    tiles = [];
    tvFocus = null; pillFocused = false;
    const listed = new Set();
    for (let i = 0; i < cols * rows; i++) {
      const col = i % cols, row = Math.floor(i / cols), photo = photos[i % photos.length];
      const el = document.createElement("button");
      el.type = "button";
      el.className = "tile";
      el.innerHTML = '<span class="tile-card"><span class="tile-bar" aria-hidden="true"><span></span><span>×</span></span><img alt="" draggable="false"></span>';
      el.querySelector(".tile-bar span").textContent = photo.id + ".jpg";
      useImage(el.querySelector("img"), photo);
      // repeats are visual only: keyboard and screen readers get each photo once
      if (listed.has(photo.id)) { el.tabIndex = -1; el.setAttribute("aria-hidden", "true"); }
      else el.setAttribute("aria-label", `${photo.title}, ${photo.date}`);
      listed.add(photo.id);
      grid.append(el);
      const t = {
        el, photo, x: 0, y: 0, col, row,
        baseX: col * cell.w + (W - cell.w * 3) / 2 + gap / 2,
        baseY: row * cell.h + (col % 2) * cell.h * .36 + (H - cell.h) / 2 - cell.h * .15,
        delay: ((col * 7 + row * 13) % 11) / 11 * .8,
      };
      el.tileData = t;
      tiles.push(t);
    }
    selected = null;
  }

  function layout(now) {
    const scatterT = reduced ? 1 : clamp((now - scatter.start) / 900, 0, 1);
    scatter.value = scatter.from + (scatter.to - scatter.from) * expoInOut(scatterT);
    const bend = reduced || TV ? 0 : 1; // no 3D tilt on TV: flat translate3d only
    for (const t of tiles) {
      t.x = mod(t.baseX + pos.x + cell.w, world.w) - cell.w;
      t.y = mod(t.baseY + pos.y + cell.h, world.h) - cell.h;
      let x = t.x, y = t.y;
      if (!gridReady) {
        const k = reduced ? 1 : expoInOut(((now - enterAt) / 1000 - t.delay) / 1.3);
        y += (1 - k) * H * 1.2;
      }
      const nx = clamp((x + tile.w / 2 - W / 2) / W, -.7, .7);
      const ny = clamp((y + tile.h / 2 - H / 2) / H, -.7, .7);
      const ry = clamp(vel.x * nx * .7, -14, 14) * bend;
      const rx = clamp(-vel.y * ny * .7, -14, 14) * bend;
      if (selected && scatter.value > 0 && t !== selected) {
        const dx = t.x - selected.x, dy = t.y - selected.y, d = Math.hypot(dx, dy) || 1;
        x += (dx / d) * scatter.value * W * .9;
        y += (dy / d) * scatter.value * H * .9;
      }
      const transform = TV ? `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
        : `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      if (transform !== t.transform) t.el.style.transform = t.transform = transform;
    }
  }

  /* ---------- pointer: drag pans, a still press opens ---------- */
  const DRAG_THRESHOLD = 7;
  const pointer = { x: 0, y: 0, mouse: false, inside: false };
  let press = null;

  const interactive = () => body.dataset.state === "grid" && gridReady && !menuOpen;

  grid.addEventListener("pointerdown", (e) => {
    if (!interactive() || !e.isPrimary || e.button !== 0) return;
    const el = e.target.closest(".tile");
    // a press while the grid is still gliding fast only stops it
    const gliding = Math.hypot(vel.x, vel.y) > 6;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, el: gliding ? null : el, dragged: false };
    vel.x = vel.y = 0;
    tvGoal = null;
  });
  grid.addEventListener("pointermove", (e) => {
    if (!press || e.pointerId !== press.id) return;
    if (!press.dragged && Math.hypot(e.clientX - press.x, e.clientY - press.y) > (e.pointerType === "touch" ? 10 : DRAG_THRESHOLD)) {
      press.dragged = true;
      grid.setPointerCapture(e.pointerId);
      grid.classList.add("dragging");
    }
    if (press.dragged) {
      const dx = e.clientX - press.lx, dy = e.clientY - press.ly;
      if (reduced) { pos.x += dx; pos.y += dy; }
      else { vel.x += dx * .13; vel.y += dy * .13; }
    }
    press.lx = e.clientX; press.ly = e.clientY;
  });
  function endPress(e) {
    if (!press || e.pointerId !== press.id) return;
    const { el, dragged } = press;
    press = null;
    grid.classList.remove("dragging");
    if (e.type === "pointerup" && !dragged && el && el === e.target.closest(".tile")) openDetail(el.tileData);
  }
  addEventListener("pointerup", endPress);
  addEventListener("pointercancel", endPress);
  // a lost release (alt-tab, system gesture) must not leave the grid stuck in a drag
  addEventListener("blur", () => { press = null; grid.classList.remove("dragging"); });
  // keyboard activation (Enter / Space) arrives as a click with detail 0
  grid.addEventListener("click", (e) => {
    const el = e.target.closest(".tile");
    if (el && e.detail === 0 && interactive() && !TV) openDetail(el.tileData);
  });

  addEventListener("wheel", (e) => {
    if (!interactive()) return;
    const k = e.deltaMode === 1 ? 16 : 1;
    const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX, dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY;
    if (reduced) { pos.x -= dx * k; pos.y -= dy * k; }
    else { vel.x -= clamp(dx * k, -200, 200) * .06; vel.y -= clamp(dy * k, -200, 200) * .06; }
  }, { passive: true });

  addEventListener("keydown", (e) => {
    if (TV) return; // the TV handler below owns the keys
    const dir = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!dir || !interactive() || e.target.closest(".themes")) return;
    e.preventDefault();
    if (reduced) { pos.x += dir[0] * 120; pos.y += dir[1] * 120; }
    else { vel.x += dir[0] * 14; vel.y += dir[1] * 14; }
  });
  // keyboard focus brings an off-screen photo to the middle
  grid.addEventListener("focusin", (e) => {
    const t = e.target.tileData;
    if (TV || !t || !e.target.matches(":focus-visible")) return;
    if (t.x < 0 || t.y < 0 || t.x + tile.w > W || t.y + tile.h > H) {
      vel.x = vel.y = 0;
      pos.x += (W - tile.w) / 2 - t.x;
      pos.y += (H - tile.h) / 2 - t.y;
    }
  });

  /* ---------- hover badge ---------- */
  const follow = { x: 0, y: 0 };
  let hovered = null, badgeTransform = "";
  const badgeSize = { w: 0, h: 0 };
  // measured only when the badge actually changes size, never per frame
  new ResizeObserver(([entry]) => {
    const box = entry.borderBoxSize[0];
    badgeSize.w = box.inlineSize; badgeSize.h = box.blockSize;
  }).observe(badge);
  addEventListener("pointermove", (e) => {
    pointer.mouse = e.pointerType === "mouse";
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.inside = true;
  });
  document.documentElement.addEventListener("pointerleave", () => { pointer.inside = false; });

  function updateBadge(k) {
    // hit-test each frame, so the label stays right when tiles glide under a still cursor
    let t = null;
    if (pointer.mouse && pointer.inside && interactive() && !press?.dragged)
      t = document.elementFromPoint(pointer.x, pointer.y)?.closest(".tile")?.tileData || null;
    if (t && t.photo !== hovered) {
      $("badgeTitle").textContent = t.photo.title;
      $("badgeMeta").textContent = [t.photo.date, t.photo.music && "♪ " + t.photo.music.songTitle].filter(Boolean).join(" · ");
    }
    if (t && !badge.classList.contains("show")) { follow.x = pointer.x; follow.y = pointer.y; }
    hovered = t ? t.photo : null;
    badge.classList.toggle("show", !!t);
    follow.x += (pointer.x - follow.x) * k;
    follow.y += (pointer.y - follow.y) * k;
    const { w, h } = badgeSize;
    const x = follow.x + 20 + w > W ? follow.x - w - 16 : follow.x + 20;
    const y = clamp(follow.y - 2, 4, H - h - 4);
    const transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    if (transform !== badgeTransform) badge.style.transform = badgeTransform = transform;
  }

  /* ---------- detail overlay ---------- */
  let closeTimer = 0, flight = null, swapTimer = 0;

  function fillDetail(p) {
    useImage($("dImage"), p);
    $("dImage").alt = p.alt || p.title;
    $("dLabel").textContent = [p.label, p.date].filter(Boolean).join(" · ");
    $("dTitle").textContent = p.title;
    $("dTags").replaceChildren(...(p.tags || []).map((tag) => Object.assign(document.createElement("li"), { textContent: tag })));
    $("dStory").replaceChildren(...String(p.feelingStory || "").trim().split(/\n\s*\n/)
      .map((text) => Object.assign(document.createElement("p"), { textContent: text })));

    const m = p.music;
    $("dMusic").hidden = !m;
    stopPlayer();
    if (!m) { $("mLoad").hidden = true; $("mLink").hidden = true; return; }
    $("mPlatform").textContent = m.platform ? "· " + m.platform : "";
    $("mSong").textContent = m.songTitle || "";
    $("mArtist").textContent = m.artist || "";
    $("mWhy").textContent = m.why || "";
    const url = safeUrl(m.url, ["https:", "http:"]), embed = safeUrl(m.embedUrl, ["https:"]);
    // TV: YouTube and Spotify never leave the app; our own focusable button plays them inline
    const ytId = TV ? songYoutubeId(m) : "";
    const spEmbed = TV && !ytId ? spotifyEmbed(m.spotify) || spotifyEmbed(embed) || spotifyEmbed(url) : "";
    $("mLink").hidden = !url || (TV && (isYouTubeUrl(url) || isSpotifyUrl(url)));
    if (!$("mLink").hidden) $("mLink").href = url;
    // third-party players load only when asked for
    const spUri = spEmbed ? "spotify:" + spEmbed.split("/embed/")[1].replace("/", ":") : "";
    const playable = ytId || spEmbed || embed;
    $("mLoad").hidden = !playable;
    const label = $("mLoad").firstElementChild;
    label.textContent = ytId ? "Play YouTube" : spEmbed ? "Play Spotify" : "Load player";
    $("mLoad").onclick = () => {
      if (ytId) return toggleYouTube(ytId, m, label);
      if (spUri) return toggleSpotify(spUri, label);
      if (TV && $("mPlayer").firstChild) { // on TV the same button stops the player again
        $("mPlayer").textContent = "";
        label.textContent = spEmbed ? "Play Spotify" : "Load player";
        return;
      }
      const frame = document.createElement("iframe");
      if (TV) frame.tabIndex = -1; // never focus the iframe: it would swallow every remote key
      frame.src = spEmbed || embed;
      frame.title = `Player: ${m.songTitle} by ${m.artist}`;
      frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      $("mPlayer").replaceChildren(frame);
      if (TV) { label.textContent = spEmbed ? "Stop Spotify" : "Stop player"; $("mLoad").focus({ preventScroll: true }); }
      else $("mLoad").hidden = true;
    };
  }

  /* ---------- inline YouTube + Spotify (TV): visible mini players inside the app, never the external apps ---------- */
  let ytPlayer = null; // { player, ready, playing, failed }
  let spPlayer = null; // { controller, playing, failed }
  function setStatus(text) { const el = $("mStatus"); el.textContent = text || ""; el.hidden = !text; }
  function stopPlayer() {
    try { ytPlayer?.player?.destroy(); } catch { /* already gone */ }
    try { spPlayer?.controller?.destroy(); } catch { /* already gone */ }
    ytPlayer = spPlayer = null;
    $("mPlayer").textContent = "";
    setStatus("");
  }
  const YT_HOST = /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com|googlevideo\.com)$/;
  const SP_HOST = /(^|\.)(spotify\.com|spotify\.link|scdn\.co)$/;
  function isYouTubeUrl(u) { try { return YT_HOST.test(new URL(u).hostname); } catch { return false; } }
  function isSpotifyUrl(u) { try { return SP_HOST.test(new URL(u).hostname); } catch { return false; } }
  // open.spotify.com/track/ID (or /embed/track/ID, /intl-xx/track/ID) -> embeddable url; search pages cannot be embedded
  function spotifyEmbed(u) {
    if (!u) return "";
    try {
      const x = new URL(u);
      if (x.hostname !== "open.spotify.com") return "";
      const m = x.pathname.match(/\/(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]{10,30})/);
      return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : "";
    } catch { return ""; }
  }
  // every field a song may use: youtubeId (bare id), youtube / youtubeUrl, embedUrl, url (watch?v=, youtu.be, music.youtube.com, /embed/)
  const songYoutubeId = (m) => [m.youtubeId, m.youtube, m.youtubeUrl, m.embedUrl, m.url].map(youtubeId).find(Boolean) || "";
  function youtubeId(u) {
    if (!u) return "";
    if (/^[\w-]{11}$/.test(u)) return u; // a bare video id
    try {
      const x = new URL(u), h = x.hostname;
      let id = "";
      if (h === "youtu.be") id = x.pathname.slice(1);
      else if (/(^|\.)youtube(-nocookie)?\.com$/.test(h)) id = x.searchParams.get("v") || (x.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/) || [])[1] || "";
      return /^[\w-]{11}$/.test(id) ? id : "";
    } catch { return ""; }
  }
  const ytLabel = (label) => { label.textContent = ytPlayer && ytPlayer.playing ? "Pause YouTube" : "Play YouTube"; };
  const spLabel = (label) => { label.textContent = spPlayer && spPlayer.playing ? "Pause Spotify" : "Play Spotify"; };
  const BLOCKED = "Embed blocked by video owner — try another upload/lyric video";
  function ytErrorText(code) {
    if (code === 101 || code === 150 || code === 153) return BLOCKED;
    if (code === 100) return "This video was removed or is private — try another upload";
    if (code === 2) return "YouTube rejected this video id — check the link";
    return `YouTube could not play this video (error ${code})`;
  }

  // YouTube IFrame API: wait for onReady, then playVideo(); errors show on the song card
  let ytApi = null;
  function loadYouTubeApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (ytApi) return ytApi;
    ytApi = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (typeof prev === "function") prev(); resolve(window.YT); };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.onerror = () => reject(new Error("load"));
      document.head.append(s);
      setTimeout(() => reject(new Error("timeout")), 12000);
    });
    ytApi.catch(() => { ytApi = null; });
    return ytApi;
  }
  function toggleYouTube(id, m, label) {
    if (ytPlayer && ytPlayer.failed) stopPlayer(); // retry after an error
    if (ytPlayer) { // ready: our own button toggles; the label follows onStateChange
      if (!ytPlayer.ready) return;
      if (ytPlayer.playing) ytPlayer.player.pauseVideo(); else ytPlayer.player.playVideo();
      return;
    }
    // a visible mini player (>= 240x135): WebView suspends audio in hidden or zero-size frames
    const box = document.createElement("div"), holder = document.createElement("div");
    box.className = "yt-box";
    box.append(holder);
    $("mPlayer").replaceChildren(box);
    const me = ytPlayer = { player: null, ready: false, playing: false, failed: false };
    setStatus("Loading YouTube…");
    loadYouTubeApi().then((YT) => {
      if (ytPlayer !== me) return;
      const playerVars = { autoplay: 1, enablejsapi: 1, playsinline: 1, controls: 0, rel: 0 };
      if (/^https?:$/.test(location.protocol)) playerVars.origin = location.origin;
      me.player = new YT.Player(holder, {
        host: "https://www.youtube-nocookie.com", videoId: id, playerVars,
        events: {
          onReady: () => {
            if (ytPlayer !== me) return;
            me.ready = true;
            const f = me.player.getIframe(); // D-pad focus must never get trapped in the player
            f.tabIndex = -1; f.title = `Player: ${m.songTitle} by ${m.artist}`;
            setStatus("");
            me.player.playVideo();
            $("mLoad").focus({ preventScroll: true });
          },
          onStateChange: (e) => { if (ytPlayer !== me) return; me.playing = e.data === 1 || e.data === 3; ytLabel(label); if (me.playing) setStatus(""); },
          onError: (e) => { if (ytPlayer !== me) return; me.failed = true; me.playing = false; setStatus(ytErrorText(e.data)); ytLabel(label); },
        },
      });
    }).catch(() => {
      if (ytPlayer !== me) return;
      me.failed = true;
      setStatus("YouTube could not load — check the TV's internet connection");
    });
    ytLabel(label);
  }

  // Spotify Embed IFrame API: createController, then play() once it is ready
  let spApi = null;
  function loadSpotifyApi() {
    if (spApi) return spApi;
    spApi = new Promise((resolve, reject) => {
      window.onSpotifyIframeApiReady = resolve;
      const s = document.createElement("script");
      s.src = "https://open.spotify.com/embed/iframe-api/v1";
      s.async = true;
      s.onerror = () => reject(new Error("load"));
      document.head.append(s);
      setTimeout(() => reject(new Error("timeout")), 12000);
    });
    spApi.catch(() => { spApi = null; });
    return spApi;
  }
  function toggleSpotify(uri, label) {
    if (spPlayer && spPlayer.failed) stopPlayer();
    if (spPlayer) { if (spPlayer.controller) spPlayer.controller.togglePlay(); return; }
    const box = document.createElement("div"), holder = document.createElement("div");
    box.className = "sp-box";
    box.append(holder);
    $("mPlayer").replaceChildren(box);
    const me = spPlayer = { controller: null, playing: false, failed: false };
    setStatus("Loading Spotify…");
    loadSpotifyApi().then((api) => {
      if (spPlayer !== me) return;
      api.createController(holder, { uri, width: "100%", height: 152 }, (controller) => {
        if (spPlayer !== me) { try { controller.destroy(); } catch { /* gone */ } return; }
        me.controller = controller;
        const lock = () => { const f = box.querySelector("iframe"); if (f) { f.tabIndex = -1; f.allow = "autoplay; encrypted-media"; } };
        lock();
        controller.addListener("ready", () => {
          if (spPlayer !== me) return;
          lock(); setStatus("");
          controller.play();
          $("mLoad").focus({ preventScroll: true });
        });
        controller.addListener("playback_update", (e) => { if (spPlayer !== me) return; me.playing = !!e.data && !e.data.isPaused; spLabel(label); });
        controller.addListener("account_error", () => { if (spPlayer === me) setStatus("Spotify needs a signed-in account to play full tracks"); });
      });
    }).catch(() => {
      if (spPlayer !== me) return;
      me.failed = true;
      setStatus("Spotify could not load — check the TV's internet connection");
    });
    spLabel(label);
  }

  function setScatter(to) {
    Object.assign(scatter, { from: scatter.value, to, start: performance.now() });
  }

  function openDetail(t, fromAutomation = false) {
    if (detail.open) return;
    clearTimeout(closeTimer);
    selected = t;
    vel.x = vel.y = 0;
    tvGoal = null; // a glide must not move the tile while it is measured
    const start = TV || reduced ? null : t.el.getBoundingClientRect(); // TV: no flight, no layout reads
    fillDetail(t.photo);
    setState("detail");
    setScatter(1);
    t.el.style.visibility = "hidden";
    detail.showModal();
    detail.scrollTop = 0;
    $("dTitle").focus({ preventScroll: true });
    if (TV && !fromAutomation) focusDetailAction(0, true);
    if (TV && fromAutomation && tvCfg.autoPlayMusicInSpotlight && !$("mLoad").hidden) $("mLoad").click();

    const img = $("dImage");
    if (start) {
      // shared-element flight from the tile to its place in the overlay
      // the copy sits at its destination and starts transformed back onto the tile (compositor only)
      const end = img.getBoundingClientRect();
      const flyer = Object.assign(document.createElement("img"), { src: img.src, alt: "", className: "flyer" });
      Object.assign(flyer.style, { left: end.left + "px", top: end.top + "px", width: end.width + "px", height: end.height + "px" });
      detail.append(flyer);
      img.style.visibility = "hidden";
      const dx = start.left + start.width / 2 - (end.left + end.width / 2);
      const dy = start.top + start.height / 2 - (end.top + end.height / 2);
      const sx = start.width / end.width, sy = start.height / end.height;
      const at = (k, tilt) => `perspective(900px) translate3d(${dx * k}px, ${dy * k}px, 0) rotateY(${tilt}deg) scale(${1 + (sx - 1) * k}, ${1 + (sy - 1) * k})`;
      flight = flyer.animate(
        [{ transform: at(1, 0) }, { transform: at(.5, -16), offset: .5 }, { transform: at(0, 0) }],
        { duration: 760, easing: "cubic-bezier(.77,0,.175,1)", fill: "forwards" });
      const done = () => { flyer.remove(); img.style.visibility = ""; };
      flight.onfinish = done;
      flight.oncancel = done;
    }
    detail.offsetWidth; // commit the hidden state before transitioning in
    detail.classList.add("open");
  }

  function closeDetail() {
    if (!detail.open || !detail.classList.contains("open")) return;
    flight?.cancel();
    clearTimeout(swapTimer);
    detail.classList.remove("open", "swapping");
    stopPlayer(); // stops audio immediately
    setScatter(0);
    const t = selected;
    if (t) t.el.style.visibility = "";
    closeTimer = setTimeout(() => {
      detail.close();
      setState("grid");
      if (TV) { // virtual focus stays on the very tile that was open (no jump to another copy)
        if (t && !isAutomation()) setFocus(t);
        return;
      }
      const target = t && (t.el.tabIndex === -1 ? tiles.find((x) => x.photo === t.photo && x.el.tabIndex !== -1)?.el : t.el);
      target?.focus({ preventScroll: true });
    }, reduced ? 0 : 260);
  }
  $("close").addEventListener("click", closeDetail);
  detail.addEventListener("cancel", (e) => { e.preventDefault(); closeDetail(); });
  // if the browser closes the dialog on its own, put the grid back
  detail.addEventListener("close", () => {
    if (body.dataset.state !== "detail" || detail.open) return;
    detail.classList.remove("open");
    stopPlayer();
    if (selected) selected.el.style.visibility = "";
    setScatter(0);
    setState("grid");
  });

  /* ---------- themes ---------- */
  function setTheme(name) {
    if (!THEMES.includes(name)) name = THEMES[0];
    document.documentElement.dataset.theme = name;
    readColors();
    for (const b of $("themes").children) b.setAttribute("aria-pressed", String(b.dataset.name === name));
    try { localStorage.setItem("archive-theme", name); } catch { /* storage blocked */ }
    showActiveTheme();
    if (menuOpen) renderMenu();
  }
  // keep the active button visible when the bar scrolls (phones)
  function showActiveTheme() {
    const bar = $("themes"), on = bar.querySelector('[aria-pressed="true"]');
    if (on) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;
  }
  document.fonts.ready.then(showActiveTheme); // button widths change when web fonts arrive
  // user-initiated changes cross-fade where the browser supports it
  function pickTheme(name) {
    if (reduced || !document.startViewTransition) return setTheme(name);
    const transition = document.startViewTransition(() => setTheme(name));
    transition.ready.catch(() => {}); // a quicker second click skips the first fade
  }
  for (const name of THEMES) {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: name.replace("-", " ") });
    b.dataset.name = name;
    b.addEventListener("click", () => pickTheme(name));
    $("themes").append(b);
  }
  {
    let saved = null;
    try { saved = localStorage.getItem("archive-theme"); } catch { /* storage blocked */ }
    const canUseSaved = !TV || tvCfg.allowThemeSwitchingOnTv !== false;
    const tvTheme = TV && THEMES.includes(tvCfg.defaultTvTheme) ? tvCfg.defaultTvTheme : "";
    const first = [query.get("theme"), canUseSaved && saved, tvTheme, site.defaultTheme].find((n) => THEMES.includes(n));
    setTheme(first || THEMES[0]);
  }

  /* ---------- TV: virtual focus, spatial navigation, caption ---------- */
  let tvFocus = null, pillFocused = false, tvGoal = null;
  const tvMenuBtn = $("tvMenuBtn"), capBox = { w: 0, h: 0 };
  let capTransform = "", lastInput = -Infinity, wasAuto = false, okHold = null;

  const isAutomation = () => SAVER && !PREVIEW && performance.now() - lastInput >= IDLE_MS;
  const centerOf = () => ({ x: (W - tile.w) / 2, y: (H - tile.h) / 2 - H * .03 });
  // pos that puts tile t in the middle, taking the shortest way around the looping grid
  function goalFor(t) {
    const c = centerOf();
    return { x: pos.x + wrapD(c.x - t.baseX - pos.x, world.w), y: pos.y + wrapD(c.y - t.baseY - pos.y, world.h) };
  }
  function glideTo(t) {
    vel.x = vel.y = 0;
    const g = goalFor(t);
    if (reduced) { pos.x = g.x; pos.y = g.y; tvGoal = null; } else tvGoal = g;
  }
  function nearestToCenter() {
    const c = centerOf();
    let best = null, bd = Infinity;
    for (const t of tiles) {
      const d = Math.hypot(t.x - c.x, t.y - c.y);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }
  const tileAt = (col, row) => tiles[mod(row, dims.rows) * dims.cols + mod(col, dims.cols)];

  function applyFocusClasses() {
    for (const t of tiles) t.el.classList.toggle("tv-focused", t === tvFocus && !pillFocused);
    tvMenuBtn.classList.toggle("tv-focused", pillFocused);
    $("tvCaption").classList.toggle("show", !!tvFocus && !pillFocused && body.dataset.state === "grid" && !menuOpen);
  }
  function setFocus(t) {
    if (t && t !== tvFocus) {
      $("capTitle").textContent = t.photo.title;
      $("capMeta").textContent = [t.photo.date, t.photo.music && "♪ " + t.photo.music.songTitle].filter(Boolean).join(" · ");
    }
    tvFocus = t;
    pillFocused = false;
    applyFocusClasses();
  }
  function focusPill(on) { pillFocused = on; applyFocusClasses(); }

  new ResizeObserver(([entry]) => {
    const box = entry.borderBoxSize[0];
    capBox.w = box.inlineSize; capBox.h = box.blockSize;
  }).observe($("tvCaption"));
  function placeCaption() {
    if (!tvFocus) return;
    const x = clamp(tvFocus.x + (tile.w - capBox.w) / 2, 8, W - capBox.w - 8);
    const y = Math.min(tvFocus.y + tile.h + tile.h * .06, H - capBox.h - H * .04);
    const transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    if (transform !== capTransform) $("tvCaption").style.transform = capTransform = transform;
  }

  // D-pad move on the looping lattice. Up/down stay in the column; left/right pick the tile in the
  // neighbouring column whose (wrapped) height is closest, because odd columns are staggered.
  function moveFocus(dx, dy) {
    if (!tvFocus) return;
    const f = tvFocus;
    let next;
    if (dy) {
      if (dy < 0 && f.row === 0) return focusPill(true);                  // the seam of the loop holds the menu button
      if (dy > 0 && f.row === dims.rows - 1) return focusPill(true);
      next = tileAt(f.col, f.row + dy);
    } else {
      const col = mod(f.col + dx, dims.cols);
      let bd = Infinity;
      for (let r = 0; r < dims.rows; r++) {
        const t = tileAt(col, r), d = Math.abs(wrapD(t.baseY - f.baseY, world.h));
        if (d < bd) { bd = d; next = t; }
      }
    }
    setFocus(next);
    glideTo(next);
  }

  /* ---------- TV: quick menu ---------- */
  const prefsSave = () => writeJSON("archive-tv", tvPrefs);
  let menuIndex = 0;
  function menuItems() {
    const items = [];
    if (tvCfg.allowThemeSwitchingOnTv !== false) {
      for (const name of THEMES) items.push({ label: name.replace(/-/g, " "), on: document.documentElement.dataset.theme === name, run: () => pickTheme(name) });
    }
    if (SAVER) {
      items.push({ label: "Auto-spotlight: " + (tvPrefs.spotlight ? "on" : "off"), run: () => { tvPrefs.spotlight = !tvPrefs.spotlight; prefsSave(); renderMenu(); } });
      items.push({ label: "Ambient clock: " + (tvPrefs.clock ? "on" : "off"), run: () => { tvPrefs.clock = !tvPrefs.clock; prefsSave(); updateClock(); renderMenu(); } });
    }
    items.push({ label: "Close menu", run: closeMenu });
    return items;
  }
  function renderMenu() {
    const items = menuItems();
    menuIndex = clamp(menuIndex, 0, items.length - 1);
    $("tvMenuList").replaceChildren(...items.map((it, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.tabIndex = -1;
      b.setAttribute("role", it.on === undefined ? "menuitem" : "menuitemradio");
      if (it.on !== undefined) b.setAttribute("aria-checked", String(it.on));
      b.className = "tv-item" + (it.on ? " on" : "") + (i === menuIndex ? " tv-focused" : "");
      b.textContent = it.label;
      b.addEventListener("click", () => { menuIndex = i; it.run(); });
      return b;
    }));
    $("tvMenuList").children[menuIndex]?.scrollIntoView({ block: "nearest" });
    return items;
  }
  function openMenu() {
    if (menuOpen || body.dataset.state !== "grid") return;
    menuOpen = true;
    menuIndex = 0;
    const items = menuItems(), cur = items.findIndex((it) => it.on);
    if (cur >= 0) menuIndex = cur;
    $("tvMenu").hidden = false;
    renderMenu();
    $("tvMenu").offsetWidth; // commit the hidden state before it slides in
    body.dataset.menu = "open";
    pillFocused = false;
    applyFocusClasses();
    syncBack();
  }
  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    delete body.dataset.menu;
    setTimeout(() => { if (!menuOpen) $("tvMenu").hidden = true; }, reduced ? 0 : 400);
    applyFocusClasses();
    syncBack();
  }
  tvMenuBtn.addEventListener("click", () => { userActive(); if (interactive()) openMenu(); });

  /* ---------- TV: story dialog keys ---------- */
  const detailActions = () => [$("close"), $("mLoad"), $("mLink")].filter((el) => !el.hidden);
  function focusDetailAction(i, preferMusic) {
    const list = detailActions();
    let el = list[clamp(i, 0, list.length - 1)];
    if (preferMusic) el = list.find((x) => x !== $("close")) || el;
    el?.focus({ preventScroll: true });
  }
  function stepStory(dir) {
    if (!selected || detail.classList.contains("swapping")) return;
    const next = photos[mod(photos.indexOf(selected.photo) + dir, photos.length)];
    if (!next || next === selected.photo) return;
    // use the copy of that photo closest to the current one, so the grid stays calm underneath
    let best = null, bd = Infinity;
    for (const t of tiles) {
      if (t.photo !== next) continue;
      const d = Math.hypot(wrapD(t.baseX - selected.baseX, world.w), wrapD(t.baseY - selected.baseY, world.h));
      if (d < bd) { bd = d; best = t; }
    }
    if (!best) return;
    detail.classList.add("swapping");
    swapTimer = setTimeout(() => {
      selected.el.style.visibility = "";
      selected = best;
      best.el.style.visibility = "hidden";
      glideTo(best);
      fillDetail(next);
      detail.scrollTop = 0;
      detail.classList.remove("swapping");
      if (preview.on) { // hands-free: no focus ring on a button nobody pressed
        if (tvCfg.autoPlayMusicInSpotlight && !$("mLoad").hidden) $("mLoad").click();
      } else focusDetailAction(0, true);
    }, reduced ? 0 : 140);
  }
  function detailKey(e) {
    const k = e.key;
    if (k === "ArrowLeft" || k === "ArrowRight") return stepStory(k === "ArrowLeft" ? -1 : 1);
    if (k === "ArrowUp" || k === "ArrowDown") {
      const dir = k === "ArrowUp" ? -1 : 1;
      const max = detail.scrollHeight - detail.clientHeight;
      if ((dir < 0 && detail.scrollTop > 1) || (dir > 0 && detail.scrollTop < max - 1)) {
        detail.scrollBy({ top: dir * H * .4, behavior: reduced ? "auto" : "smooth" });
      } else { // nothing left to scroll: step through Close / Load player / Open song
        const list = detailActions(), cur = list.indexOf(document.activeElement);
        list[clamp(cur < 0 ? (dir > 0 ? 0 : list.length - 1) : cur + dir, 0, list.length - 1)]?.focus({ preventScroll: true });
      }
    } else if (k === "Enter") {
      const cur = detailActions().find((el) => el === document.activeElement);
      if (cur) cur.click(); else focusDetailAction(0, true);
    }
  }

  /* ---------- TV: screensaver controller (drift, auto-spotlight, idle resume) ---------- */
  const ambient = { amt: 0 };
  const spot = { phase: "idle", next: Infinity, closeAt: 0, tile: null, bag: [], last: null };

  // hands-free preview: after PREVIEW_IDLE_MS without a key it walks the stories in order, one every SWIPE_MS.
  // Any key / pointer press pauses it at once; the idle timer then brings it back.
  const preview = { on: false, next: Infinity };
  const musicHolds = () => !!$("mPlayer").firstChild && (ytPlayer ? ytPlayer.playing : spPlayer ? spPlayer.playing : true); // never cut a song the viewer started
  function previewTick(now, state) {
    if (!PREVIEW || menuOpen) return;
    if (!preview.on) {
      if (now - lastInput < PREVIEW_IDLE_MS) return;
      const opened = state === "detail" && detail.classList.contains("open");
      if (!opened && !(state === "grid" && gridReady)) return;
      preview.on = true;
      preview.next = opened ? now + SWIPE_MS : now;
    }
    if (now < preview.next || musicHolds()) return;
    if (state === "detail") {
      if (!detail.classList.contains("open")) return;
      preview.next = now + SWIPE_MS;
      stepStory(1);
    } else if (state === "grid" && gridReady) {
      preview.next = now + SWIPE_MS;
      const t = tvFocus && !isAutomationFocusStale() ? tvFocus : nearestToCenter();
      if (t) openDetail(t, true);
    }
  }

  function userActive() {
    if (!TV) return;
    lastInput = performance.now();
    preview.on = false; preview.next = Infinity;
    if (body.dataset.state === "intro-text") armAutoEnter(); // any press restarts the 7 s wait
    if (!SAVER) return;
    spot.phase = "idle"; spot.next = Infinity;
    if (tvGoal && spot.tile) tvGoal = null;
    spot.tile = null;
  }
  function resumeAutomation() {
    if (menuOpen) closeMenu();
    if (body.dataset.state === "detail" && !$("mPlayer").firstChild) closeDetail();
    setFocus(null);
    spot.next = performance.now() + 2500;
  }
  function nextSpotPhoto() {
    if (!spot.bag.length) {
      spot.bag = photos.map((_, i) => i).sort(() => Math.random() - .5);
      if (spot.bag.length > 1 && photos[spot.bag[spot.bag.length - 1]] === spot.last) spot.bag.unshift(spot.bag.pop());
    }
    spot.last = photos[spot.bag.pop()];
    return spot.last;
  }
  function spotlightTick(now, state) {
    const gap = Math.max(6000, SPOT_SECONDS * 500);
    if (spot.phase === "idle") {
      if (state === "grid" && gridReady && !menuOpen && !tvGoal && now >= spot.next) {
        const p = nextSpotPhoto();
        let best = null, bd = Infinity;
        for (const t of tiles) {
          if (t.photo !== p) continue;
          const g = goalFor(t), d = Math.hypot(g.x - pos.x, g.y - pos.y);
          if (d < bd) { bd = d; best = t; }
        }
        if (best) { spot.tile = best; glideTo(best); spot.phase = "glide"; }
      }
    } else if (spot.phase === "glide") {
      if (state !== "grid") { spot.phase = "idle"; spot.next = now + gap; }
      else if (!tvGoal) { openDetail(spot.tile, true); spot.phase = "open"; spot.closeAt = now + SPOT_SECONDS * 1000; }
    } else if (spot.phase === "open") {
      if (state !== "detail") { spot.phase = "idle"; spot.next = now + gap; }
      else if (now >= spot.closeAt) { closeDetail(); spot.phase = "closing"; }
    } else if (spot.phase === "closing" && state === "grid") {
      spot.phase = "idle"; spot.next = now + gap;
    }
  }
  function glideStep(step) {
    if (!tvGoal) return;
    const dx = tvGoal.x - pos.x, dy = tvGoal.y - pos.y;
    if (reduced || (Math.abs(dx) < .4 && Math.abs(dy) < .4)) { pos.x = tvGoal.x; pos.y = tvGoal.y; tvGoal = null; return; }
    const k = 1 - .86 ** step;
    pos.x += dx * k; pos.y += dy * k;
  }
  function tvTick(now, step, state) {
    const auto = SAVER && !PREVIEW && now - lastInput >= IDLE_MS;
    if (auto && !wasAuto && lastInput > -Infinity) resumeAutomation();
    wasAuto = auto;
    if (state === "grid" || state === "detail") glideStep(step);
    const want = auto && state === "grid" && gridReady && !menuOpen && !tvGoal && !reduced;
    ambient.amt += ((want ? 1 : 0) - ambient.amt) * (1 - .96 ** step);
    if (ambient.amt > .001) { pos.x += DRIFT.x * ambient.amt * step; pos.y += DRIFT.y * ambient.amt * step; }
    if (auto && tvPrefs.spotlight) spotlightTick(now, state);
    previewTick(now, state);
  }

  /* ---------- TV: ambient clock ---------- */
  const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
  const dateFmt = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" });
  let clockTimer = 0;
  function updateClock() {
    clearTimeout(clockTimer);
    const show = SAVER && tvPrefs.clock;
    $("tvClock").hidden = !show;
    if (!show) return;
    const d = new Date();
    $("clockTime").textContent = timeFmt.format(d);
    $("clockDate").textContent = dateFmt.format(d);
    clockTimer = setTimeout(updateClock, 60000 - (d.getTime() % 60000) + 50);
  }

  /* ---------- TV: keys and the Android Back bridge ---------- */
  const canBack = () => menuOpen || detail.open || body.dataset.state === "detail";
  function syncBack() {
    if (!TV) return;
    try { window.ArchiveBridge?.postMessage(canBack() ? "back:1" : "back:0"); } catch { /* not inside the Android app */ }
  }
  // Android calls this for KEYCODE_BACK: true = handled here, false = let the app / screensaver finish
  window.handleTvBack = () => {
    if (!TV) return false;
    userActive();
    if (menuOpen) { closeMenu(); return true; }
    if (canBack()) { closeDetail(); return true; } // also true during the close transition, so a quick double Back cannot exit
    if (pillFocused) { focusPill(false); return true; }
    return false;
  };

  const isOk = (e) => e.key === "Enter" || e.key === "Select" || e.keyCode === 23 || e.code === "NumpadEnter";
  const isBack = (e) => e.key === "Escape" || e.key === "Backspace" || e.key === "GoBack" || e.key === "BrowserBack";
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

  function tvKeydown(e) {
    if (!TV || e.ctrlKey || e.altKey || e.metaKey) return;
    const woke = isAutomation(); // first press after automation only brings the cursor back
    userActive();
    const state = body.dataset.state;
    const handled = () => { e.preventDefault(); e.stopPropagation(); };

    if (state === "intro") { introSkip(); handled(); return; }
    if (state === "intro-text") { if (isOk(e) || ARROWS[e.key]) { handled(); if (isOk(e) && !e.repeat) enterGrid(); } return; }

    if (isBack(e)) { handled(); window.handleTvBack(); return; }
    if (menuOpen) {
      handled();
      const items = menuItems();
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        menuIndex = clamp(menuIndex + (e.key === "ArrowUp" ? -1 : 1), 0, items.length - 1);
        renderMenu();
      } else if (isOk(e) && !e.repeat) items[menuIndex]?.run();
      else if (e.key === "ContextMenu" || e.code === "KeyM") closeMenu();
      return;
    }
    if (state === "detail") {
      if (e.key === "ContextMenu" || e.code === "KeyM") return handled();
      if (ARROWS[e.key] || (isOk(e) && !e.repeat)) { handled(); detailKey(e); }
      return;
    }
    if (state !== "grid" || !gridReady) { if (ARROWS[e.key] || isOk(e)) handled(); return; }

    if (e.key === "ContextMenu" || e.code === "KeyM") { handled(); openMenu(); return; }
    const dir = ARROWS[e.key];
    if (!dir && !isOk(e)) return;
    handled();
    if (!tvFocus || woke) { // cursor hidden (screensaver was drifting): reveal it where the user is looking
      if (!tvFocus || isAutomationFocusStale()) setFocus(nearestToCenter());
      return;
    }
    if (pillFocused) {
      if (dir && dir[1]) {
        const col = tvFocus.col; // Up from the seam goes to the bottom row, Down to the top row
        const t = tileAt(col, dir[1] > 0 ? 0 : dims.rows - 1);
        setFocus(t); glideTo(t);
      } else if (isOk(e) && !e.repeat) openMenu();
      return;
    }
    if (dir) { moveFocus(dir[0], dir[1]); return; }
    if (e.repeat) return;
    // OK: a short press opens the story, holding it (0.6 s) opens the quick menu
    clearTimeout(okHold?.timer);
    const h = okHold = { tile: tvFocus, fired: false, timer: 0 };
    h.timer = setTimeout(() => { h.fired = true; openMenu(); }, 600);
  }
  const isAutomationFocusStale = () => !tvFocus || tvFocus.x < -tile.w || tvFocus.x > W || tvFocus.y < -tile.h || tvFocus.y > H;
  function tvKeyup(e) {
    if (!TV || !okHold || !isOk(e)) return;
    const h = okHold;
    okHold = null;
    clearTimeout(h.timer);
    if (!h.fired && body.dataset.state === "grid" && !menuOpen && h.tile === tvFocus) openDetail(h.tile);
  }
  addEventListener("keydown", tvKeydown, true);
  addEventListener("keyup", tvKeyup, true);
  addEventListener("pointerdown", () => { if (TV) userActive(); }, true);

  /* ---------- flow + single animation loop ---------- */
  let autoEnterTimer = 0;
  function showIntroText() {
    if (body.dataset.state !== "intro") return;
    setState("intro-text");
    if (TV && !SAVER) $("enter").focus({ preventScroll: true });
    if (TV) armAutoEnter();
  }
  function armAutoEnter() {
    clearTimeout(autoEnterTimer);
    if (AUTO_ENTER_MS > 0) autoEnterTimer = setTimeout(enterGrid, AUTO_ENTER_MS);
  }
  function introSkip() { introStart -= introLength() * 1000; showIntroText(); }

  function enterGrid() {
    if (body.dataset.state !== "intro-text") return;
    clearTimeout(autoEnterTimer);
    enterAt = lastInput = performance.now(); // the preview idle clock starts when the grid appears
    gridReady = false;
    setState("grid");
    setTimeout(() => {
      gridReady = true;
      if (!TV) return;
      spot.next = performance.now() + 5000;
      if (!SAVER && tiles.length) { const t = nearestToCenter(); setFocus(t); glideTo(t); }
    }, reduced ? 0 : 2100);
  }
  $("enter").addEventListener("click", enterGrid);
  document.addEventListener("pointerdown", () => {
    if (body.dataset.state === "intro") introSkip();
  });

  // content changed while still on the intro: swap the text, particles and tiles
  function applyContent(c) {
    ({ site, photos } = c);
    renderText();
    buildParticles();
    buildGrid();
    introStart = performance.now() - introLength() * 1000;
  }

  let resizeTimer = 0;
  addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      showActiveTheme();
      // phone toolbars change only the height a little: skip the rebuild
      if (innerWidth === W && Math.abs(innerHeight - H) < 120) return;
      if (detail.open) closeDetail();
      buildParticles();
      buildGrid();
      if (TV && gridReady && !SAVER) setFocus(nearestToCenter());
    }, 180);
  });

  let last = performance.now();
  function frame(now) {
    const step = clamp(now - last, 0, 50) / (1000 / 60); // elapsed 60 Hz frames, capped
    last = now;
    const state = body.dataset.state;
    if (TV) tvTick(now, step, state);
    if (state === "grid") {
      const friction = .91 ** step;
      vel.x = clamp(vel.x * friction, -90, 90);
      vel.y = clamp(vel.y * friction, -90, 90);
      if (Math.abs(vel.x) < .02) vel.x = 0;
      if (Math.abs(vel.y) < .02) vel.y = 0;
      pos.x += vel.x * step;
      pos.y += vel.y * step;
    }
    updateBadge(1 - .84 ** step); // first: its hit test reads a still-clean layout
    drawParticles(now, step);
    if (state === "grid" || state === "detail") layout(now);
    if (TV && state === "grid") placeCaption();
    requestAnimationFrame(frame);
  }

  function start() {
    buildParticles();
    introStart = performance.now();
    setState("intro");
    setTimeout(showIntroText, reduced ? 0 : Math.max(0, introLength() * 1000 - 500));
    requestAnimationFrame(frame);
    if (TV) {
      tvMenuBtn.hidden = false;
      updateClock();
    }
    if (remoteUrl) {
      // cached images first (at most 1.5 s), so the tiles never flash a failed download while offline
      Promise.race([resolveCachedImages(), new Promise((r) => setTimeout(r, 1500))]).then(() => { buildGrid(); setTimeout(syncContent, 2500); });
    } else buildGrid();
  }
  // a freshly attached TV window can briefly report 0 x 0: wait for a real size
  if (innerWidth > 0 && innerHeight > 0) start();
  else addEventListener("resize", function once() {
    if (innerWidth > 0 && innerHeight > 0) { removeEventListener("resize", once); W = innerWidth; H = innerHeight; start(); }
  });
})();
