/* ==========================================================
   app.js — renders SITE_DATA, theme switcher, reveals,
   smooth anchors, tactile micro-interactions. Vanilla ES6+.
   ========================================================== */
(() => {
  'use strict';
  const D = window.SITE_DATA;
  if (!D) { console.error('SITE_DATA not found. Load content.js before app.js.'); return; }

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const pad = (n) => '/0' + n;

  /* ---- missing image → gradient placeholder (registered before render) ---- */
  document.addEventListener('error', (e) => {
    if (e.target.tagName === 'IMG' && e.target.parentElement) e.target.parentElement.classList.add('is-missing');
  }, true);
  const img = (src, alt = '', cls = '') =>
    `<img ${cls ? `class="${cls}" ` : ''}src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;

  /* ---- split text into animatable letters ---- */
  const chars = (t) => [...t].map((c, i) =>
    `<span class="ch${c === ' ' ? ' ch--sp' : ''}" style="--i:${i}" aria-hidden="true">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('');
  const big = (t, tag, cls) => `<${tag} class="display ${cls}" aria-label="${esc(t)}"><span class="line">${chars(t)}</span></${tag}>`;
  const lines = (arr) => arr.map(esc).join('<br>');
  const head = (kicker, n) => `<div class="sec-head"><p class="kicker">${esc(kicker)}</p><span class="idx" aria-hidden="true">${pad(n)}</span></div>`;
  const MARK = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 28 16 4l12 24M9 20h14M16 4v24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square"/></svg>';
  // header.logo (transparent image) if set, otherwise the theme-coloured vector mark
  const logo = (label, href = '#hero') => {
    const src = safeSrc(D.header.logo);
    return `<a class="logo" href="${href}" aria-label="${esc(label)}">${src ? `<img src="${esc(src)}" alt="">` : MARK}</a>`;
  };

  /* ---------------- theme ---------------- */
  const KEY = 'studio-theme';
  const ids = D.themes.map((t) => t.id);
  const savedTheme = () => { try { const s = localStorage.getItem(KEY); if (ids.includes(s)) return s; } catch (e) {} return D.defaultTheme; };
  function setTheme(id) {
    document.documentElement.dataset.theme = id;
    try { localStorage.setItem(KEY, id); } catch (e) {}
    $$('#themeDock button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.set === id)));
  }

  /* ---------------- render ---------------- */
  function render() {
    document.title = D.meta.title;
    $('meta[name="description"]').setAttribute('content', D.meta.description);
    const h = D.header;

    $('#siteHeader').innerHTML = `
      ${logo(h.logoLabel)}
      <p class="hd-name">${lines(h.name)}</p>
      <p class="hd-desc">${lines(h.descriptor)}</p>
      <p class="hd-tag">${lines(h.tagline)}</p>
      <a class="btn btn--sm" href="${esc(h.cta.href)}">${esc(h.cta.label)}</a>`;

    $('#hero').innerHTML = `
      <div class="hero__bg" aria-hidden="true"></div>
      ${D.hero.image ? `<div class="hero__imgwrap" aria-hidden="true">${img(D.hero.image, '', 'hero__img')}</div>` : ''}
      <div class="grain" aria-hidden="true"></div>
      ${big(D.hero.title, 'h1', 'hero__title')}
      <div class="hero__foot"><span>${esc(D.hero.scroll)}</span><span class="idx" aria-hidden="true">${pad(1)}</span></div>`;

    /* hero image: classify by natural size so CSS can frame it (portrait / landscape / square) */
    (function heroImageFit() {
      const hero = $('#hero'), im = $('.hero__img', hero);
      if (!im) return;
      const apply = () => {
        const w = im.naturalWidth, h = im.naturalHeight;
        if (!w || !h) return;
        const ratio = w / h;
        const o = ratio > 1.15 ? 'landscape' : ratio < 0.87 ? 'portrait' : 'square';
        [hero, im.parentElement].forEach((el) => { el.dataset.orientation = o; el.style.setProperty('--img-ar', ratio.toFixed(3)); });
        hero.dataset.heroOrientation = o;
        im.classList.add('is-fit');
      };
      if (im.complete) apply(); else im.addEventListener('load', apply, { once: true });
    })();

    const a = D.about, r = D.showreel;
    $('#about').innerHTML = `<div class="wrap">
      <div data-reveal>${head(a.kicker, 2)}
        <h2 class="about__lead">${esc(a.heading)}</h2>
        <p class="about__body">${esc(a.body)}</p></div>
      <button class="reel" type="button" data-open-reel data-reveal aria-label="${esc(r.cta)}">
        <span class="reel__poster">${img(r.poster)}</span>
        <span class="reel__meta"><span>${esc(r.label)}</span><span>${esc(r.years)}</span></span>
        <span class="reel__cta">${esc(r.cta)}</span>
        <span class="reel__play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 3.5 20 12 6 20.5z" fill="currentColor"/></svg></span>
      </button></div>`;

    const f = D.focus;
    $('#focus').innerHTML = `<div class="wrap">
      <div class="grid" data-reveal><div class="col-label">${head(f.kicker, 3)}</div>
        <div class="col-main focus__copy">${f.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}</div></div>
      <div class="grid" data-reveal><div class="col-label"><p class="kicker">${esc(f.recognitionsKicker)}</p></div>
        <ul class="col-main recog">${f.recognitions.map((x) =>
          `<li><span>${esc(x.label)}</span><span class="lead" aria-hidden="true"></span><span class="val">${esc(x.value)}</span></li>`).join('')}</ul></div></div>`;

    renderArchive();

    const s = D.services;
    $('#services').innerHTML = `<div class="wrap"><div data-reveal>${head(s.kicker, 5)}</div>
      <div data-reveal>${s.items.map((x) => `<div class="svc"><h3>${esc(x.name)}</h3><p>${esc(x.text)}</p></div>`).join('')}</div></div>`;

    const c = D.contact;
    $('#contact').innerHTML = `
      <div class="contact__bar"><span class="idx">${pad(6)}</span><span class="kicker">${esc(c.kicker)}</span><span class="brand">${esc(D.meta.brand.toUpperCase())}</span></div>
      <div class="contact__main">
        <p class="contact__lead">${lines(c.lead)}</p>
        <p class="contact__mail"><span>${esc(c.emailPrefix)}</span><a class="mail-link" href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>
      </div>
      <div class="contact__foot">
        ${logo(h.logoLabel)}
        <ul>${c.nav.map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join('')}</ul>
        <ul>${c.socials.map((l) => `<li><a href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join('')}</ul>
        <p class="contact__copy">${esc(c.legal)}</p>
      </div>`;

    // a logo image that fails to load falls back to the vector mark
    $$('.logo img').forEach((im) => im.addEventListener('error', () => { im.outerHTML = MARK; }, { once: true }));

    $('#themeDock').innerHTML = D.themes.map((t) =>
      `<button type="button" data-set="${esc(t.id)}" style="--sw:${esc(t.swatch)}" aria-pressed="false" title="${esc(t.label)} theme"><i></i><span>${esc(t.label)}</span></button>`).join('');

    $('#reelDialog').innerHTML = `
      <div class="reel-dialog__bar"><span>${esc(r.label)} ${esc(r.years)}</span><button class="btn btn--sm" type="button" data-close-reel>Close</button></div>
      <video controls playsinline preload="none"></video>
      <p class="reel-dialog__msg" hidden>${esc(r.missing)}</p>`;

    // each letter gets its own random lean for the hover scatter
    $$('.ch').forEach((el) => {
      el.style.setProperty('--r', (Math.random() * 14 - 7).toFixed(1) + 'deg');
      el.style.setProperty('--ly', (-(Math.random() * .05 + .01)).toFixed(3) + 'em');
    });
  }

  /* ---------------- behaviours ---------------- */
  function bindTheme() {
    $('#themeDock').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-set]');
      if (b) setTheme(b.dataset.set);
    });
    setTheme(savedTheme());
  }

  function bindAnchors() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      if (/^#archive/.test(a.getAttribute('href'))) return;   // handled by the archive router
      let t = null;
      try { t = $(a.getAttribute('href')); } catch (err) { return; }
      if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', a.getAttribute('href'));
    });
  }

  function bindReveals() {
    const hero = $('#hero');
    const targets = $$('[data-reveal], .panel, .arc-entry');
    if (reduce || !('IntersectionObserver' in window)) {
      hero.classList.add('is-in'); targets.forEach((t) => t.classList.add('is-in')); return;
    }
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { threshold: .18 });
    targets.forEach((t) => io.observe(t));
    // the one orchestrated page-load moment: hero letters rise in
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(() => hero.classList.add('is-in')));
  }

  function bindCounter() {
    const counter = $('#sectionCounter');
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) counter.textContent = pad(en.target.dataset.section);
    }), { rootMargin: '-45% 0px -45% 0px' });
    $$('[data-section]').forEach((s) => io.observe(s));
  }

  function bindPanels() {
    if (!fine) return;
    $$('.panel').forEach((panel) => {
      panel.addEventListener('pointermove', (e) => {
        const r = panel.getBoundingClientRect();
        panel.style.setProperty('--sx', (((e.clientX - r.left) / r.width - .5) * -70).toFixed(1) + 'px');
      });
      panel.addEventListener('pointerleave', () => panel.style.setProperty('--sx', '0px'));
    });
  }

  function bindMagnetic() {
    if (!fine || reduce) return;
    const clear = (b) => { b.style.removeProperty('--mx'); b.style.removeProperty('--my'); };
    let hot = null;
    document.addEventListener('pointermove', (e) => {
      const btn = e.target.closest ? e.target.closest('.btn') : null;
      if (hot && hot !== btn) { clear(hot); hot = null; }
      if (!btn) return;
      hot = btn;
      const r = btn.getBoundingClientRect();
      // pull is clamped so the button can never leave its own hit-area
      const px = Math.max(-6, Math.min(6, (e.clientX - r.left - r.width / 2) * .18));
      const py = Math.max(-6, Math.min(6, (e.clientY - r.top - r.height / 2) * .25));
      btn.style.setProperty('--mx', px.toFixed(1) + 'px');
      btn.style.setProperty('--my', py.toFixed(1) + 'px');
    }, { passive: true });
    document.addEventListener('pointerleave', (e) => { if (hot && e.target === hot) { clear(hot); hot = null; } }, true);
  }

  function bindReel() {
    const dlg = $('#reelDialog'), video = $('video', dlg), msg = $('.reel-dialog__msg', dlg);
    video.addEventListener('error', () => { video.hidden = true; msg.hidden = false; });
    $('[data-open-reel]').addEventListener('click', () => {
      if (!video.getAttribute('src')) video.src = D.showreel.video;
      else if (video.hidden && video.networkState !== HTMLMediaElement.NETWORK_NO_SOURCE) { video.hidden = false; msg.hidden = true; }
      dlg.showModal();
      video.play().catch(() => {});
    });
    $('[data-close-reel]').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => video.pause());
  }

  /* ==========================================================
     ARCHIVE — index renderer, profile pages, router, lightbox.
     All content comes from SITE_DATA.archive (content.js).
     Everything is escaped; external URLs are validated.
     ========================================================== */
  const A = D.archive || D.projects || { items: [] };
  const LAYOUTS = ['editorial', 'scrapbook', 'minimal', 'archive', 'collage'];
  const asArr = (v) => (Array.isArray(v) ? v : []);
  const str = (v) => (v == null ? '' : String(v).trim());
  const two = (n) => String(n).padStart(2, '0');
  const cssColor = (c, fb) => (/^[#\w(),.%\s-]{3,40}$/.test(str(c)) ? str(c) : fb);
  const safeSrc = (s) => { s = str(s); return s && !/^(javascript|data|vbscript|file):/i.test(s) ? s : ''; };
  const safeUrl = (u) => {
    u = str(u);
    if (!/^https?:\/\//i.test(u)) return '';
    try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; }
  };
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/></svg>';
  const NE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/></svg>';

  /* normalise one item so every optional field is safe to read */
  function normItem(raw, i) {
    const it = raw || {};
    const id = str(it.id).toLowerCase().replace(/[^a-z0-9_-]+/g, '-') || 'entry-' + (i + 1);
    let gallery = asArr(it.gallery).map((g) => (typeof g === 'string' ? { src: g } : g)).filter((g) => g && safeSrc(g.src));
    if (!gallery.length && it.thumbs) {
      gallery = Array.isArray(it.thumbs)
        ? it.thumbs.map((src) => ({ src }))
        : Array.from({ length: Math.max(0, Math.min(60, +it.thumbs || 0)) }, (_, k) => ({ src: `assets/projects/${id}/thumb-${k + 1}.jpg` }));
    }
    const story = it.story || {};
    const tone = asArr(it.tone);
    return {
      id, i,
      title: str(it.title) || 'Untitled',
      year: str(it.year),
      category: str(it.category) || str(it.award),
      descriptor: str(it.descriptor || it.description),
      cover: safeSrc(it.cover || it.image),
      tones: [cssColor(tone[0], '#6b5a43'), cssColor(tone[1], '#1b1510')],
      layout: LAYOUTS.includes(it.layout) ? it.layout : 'editorial',
      award: str(it.award), roleLabel: str(it.roleLabel) || 'Credit', role: str(it.role), url: safeUrl(it.url),
      story: {
        heading: str(story.heading),
        paragraphs: asArr(story.paragraphs).map(str).filter(Boolean),
        pullQuote: story.pullQuote && str(story.pullQuote.text) ? { text: str(story.pullQuote.text), by: str(story.pullQuote.by) } : null,
        timeline: asArr(story.timeline).filter((t) => t && (str(t.text) || str(t.date))),
        facts: asArr(story.facts).filter((f) => f && str(f.value))
      },
      gallery, music: it.music || {}, socials: asArr(it.socials), extras: asArr(it.extras)
    };
  }
  const items = asArr(A.items).map(normItem);
  const byId = Object.fromEntries(items.map((x) => [x.id, x]));
  const toneStyle = (it) => `--tone-a:${esc(it.tones[0])};--tone-b:${esc(it.tones[1])}`;
  const pic = (src, alt = '', cls = '', eager = false) => {
    src = safeSrc(src);
    return `<span class="arc-pic ${cls}">${src ? `<img src="${esc(src)}" alt="${esc(alt)}" ${eager ? '' : 'loading="lazy" '}decoding="async">` : ''}</span>`;
  };
  // words stay unbroken, letters keep the site's rise-in / scatter motion
  const words = (t) => t.split(' ').map((w) => `<span class="pf-word">${chars(w)}</span>`).join(' ');

  /* record natural proportions so layouts can adapt to portrait / landscape photos */
  document.addEventListener('load', (e) => {
    const im = e.target;
    if (im.tagName !== 'IMG') return;
    const box = im.closest('.arc-pic');
    if (!box || !im.naturalWidth) return;
    const r = im.naturalWidth / im.naturalHeight;
    box.dataset.o = r > 1.15 ? 'land' : r < 0.87 ? 'port' : 'sq';
    box.style.setProperty('--ar', r.toFixed(3));
    box.classList.add('is-loaded');
    // the slot's aspect-ratio is fixed by CSS before the photo arrives; object-fit frames it. Nothing re-flows here.
  }, true);

  /* ---------------- archive index ---------------- */
  function entryHTML(it) {
    const n = two(it.i + 1);
    const strip = it.gallery.slice(0, 4).map((g, k) => pic(g.src, '', 'arc-thumb arc-thumb--' + (k + 1))).join('');
    const meta = [
      it.year && ['Year', it.year],
      it.category && ['Class', it.category],
      it.role && [it.roleLabel, it.role]
    ].filter(Boolean).map(([k, v]) => `<div class="pair"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    return `<article class="arc-entry arc-entry--v${(it.i % 6) + 1}" data-id="${esc(it.id)}" style="${toneStyle(it)}">
      <div class="arc-entry__stage">
        <div class="arc-entry__cover" aria-hidden="true">${pic(it.cover, '', 'arc-entry__img')}</div>
        ${strip ? `<div class="arc-entry__strip" aria-hidden="true">${strip}</div>` : ''}
        ${big(it.title, 'h3', 'arc-entry__title')}
        <p class="arc-entry__no" aria-hidden="true">/${n}</p>
        <dl class="arc-entry__meta">${meta}</dl>
        ${it.descriptor ? `<p class="arc-entry__desc">${esc(it.descriptor)}</p>` : ''}
        <span class="arc-entry__open" aria-hidden="true">${esc(A.openLabel || 'Open file')}${ARROW}</span>
      </div>
      <a class="arc-entry__hit" href="#archive/${encodeURIComponent(it.id)}" aria-label="${esc((A.openLabel || 'Open file') + ': ' + it.title + (it.year ? ', ' + it.year : ''))}"></a>
      ${it.url ? `<a class="btn btn--sm arc-entry__live" href="${esc(it.url)}" target="_blank" rel="noopener" aria-label="${esc((A.seeLive || 'See live') + ': ' + it.title)} website">${esc(A.seeLive || 'See live')}</a>` : ''}
    </article>`;
  }
  function renderArchive() {
    $('#cases').innerHTML = `<div class="cases__head arc-head" data-reveal>${head(A.kicker || 'Projects', 4)}
        ${A.intro ? `<p class="arc-head__note">${esc(A.intro)}</p>` : ''}</div>
      <div class="arc-list">${items.map(entryHTML).join('')}</div>`;
  }

  /* ---------------- profile sections ---------------- */
  const secHead = (label, n) => `<div class="pf-sec__label"><p class="kicker">${esc(label)}</p><span class="idx" aria-hidden="true">/${two(n)}</span></div>`;
  const paras = (arr) => arr.map((p) => `<p>${esc(p)}</p>`).join('');
  const timeline = (arr) => `<ol class="pf-time">${arr.map((t) =>
    `<li>${str(t.date) ? `<time>${esc(str(t.date))}</time>` : '<time></time>'}<p>${esc(str(t.text))}</p></li>`).join('')}</ol>`;

  function figs(list, gi, ctx, layoutSizes) {
    const SIZES = { full: 1, wide: 1, portrait: 1, square: 1, half: 1 };
    return list.map((g, k) => {
      const size = SIZES[g.size] ? g.size : layoutSizes[k % layoutSizes.length];
      const label = str(g.caption) || str(g.alt) || `Photograph ${k + 1}`;
      return `<li class="pf-fig pf-fig--${size} arc-r" style="--k:${k}">
        <button class="pf-fig__btn" type="button" data-lb="${gi}:${k}" aria-label="${esc('Open photograph ' + (k + 1) + ' of ' + list.length + ': ' + label)}">
          ${pic(g.src, g.alt || g.caption || '', 'pf-fig__pic')}
        </button>
        ${(str(g.caption) || str(g.date)) ? `<figcaption><span class="pf-fig__n" aria-hidden="true">${two(k + 1)}</span>${str(g.date) ? `<time>${esc(str(g.date))}</time>` : ''}${str(g.caption) ? `<span>${esc(str(g.caption))}</span>` : ''}</figcaption>` : `<span class="pf-fig__n pf-fig__n--solo" aria-hidden="true">${two(k + 1)}</span>`}
      </li>`;
    }).join('');
  }
  const SIZE_PATTERN = {
    editorial: ['full', 'portrait', 'square', 'wide', 'portrait', 'half', 'half', 'full'],
    scrapbook: ['portrait', 'square', 'wide', 'portrait', 'square'],
    minimal:   ['wide', 'portrait', 'wide', 'square'],
    archive:   ['square'],
    collage:   ['wide', 'portrait', 'square', 'portrait', 'wide', 'square']
  };

  function spotifyEmbed(u) {
    const url = safeUrl(u);
    if (!url) return null;
    let x; try { x = new URL(url); } catch (e) { return null; }
    if (x.hostname !== 'open.spotify.com' || !/^\/(embed|embed-podcast)\/(artist|playlist|album|track|show|episode)\/[A-Za-z0-9]+\/?$/.test(x.pathname)) return null;
    return { src: x.origin + x.pathname + x.search, compact: /\/(track|episode)\//.test(x.pathname) };
  }
  const EMBED_HOSTS = ['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com', 'open.spotify.com', 'w.soundcloud.com', 'bandcamp.com'];
  function embedOK(u) {
    const url = safeUrl(u);
    if (!url || !/^https:/i.test(url)) return '';
    try { return EMBED_HOSTS.includes(new URL(url).hostname) ? url : ''; } catch (e) { return ''; }
  }

  function musicHTML(it, n) {
    const m = it.music || {};
    const emb = spotifyEmbed(m.spotifyEmbed);
    const links = [['Spotify artist', m.spotifyArtist], ['Spotify playlist', m.spotifyPlaylist], ['Spotify album', m.spotifyAlbum]]
      .map(([l, u]) => [l, safeUrl(u)]).filter(([, u]) => u);
    const tracks = asArr(m.tracks).map((t) => (typeof t === 'string' ? { title: t } : t)).filter((t) => t && str(t.title));
    const desc = str(m.description);
    if (!emb && !links.length && !tracks.length && !desc) return '';
    return `<section class="pf-sec pf-music arc-r" aria-label="Music">
      ${secHead('Music', n)}
      <div class="pf-music__body">
        ${desc ? `<p class="pf-music__desc">${esc(desc)}</p>` : ''}
        ${emb ? `<div class="pf-embed pf-embed--spotify${emb.compact ? ' is-compact' : ''}"><iframe src="${esc(emb.src)}" title="Spotify player" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : ''}
        ${links.length ? `<ul class="pf-links">${links.map(([l, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer"><span>${esc(l)}</span>${NE}</a></li>`).join('')}</ul>` : ''}
        ${tracks.length ? `<ol class="pf-tracks">${tracks.map((t, k) => {
          const u = safeUrl(t.url);
          const inner = `<span class="pf-tracks__n">${two(k + 1)}</span><span class="pf-tracks__t">${esc(str(t.title))}</span>${str(t.artist) ? `<span class="pf-tracks__a">${esc(str(t.artist))}</span>` : ''}`;
          return `<li>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : `<div>${inner}</div>`}</li>`;
        }).join('')}</ol>` : ''}
      </div></section>`;
  }

  function socialsHTML(it, n) {
    const list = it.socials.map((s) => ({ label: str(s && s.label), url: safeUrl(s && s.url) })).filter((s) => s.url);
    if (!list.length) return '';
    return `<section class="pf-sec pf-social arc-r" aria-label="Links">
      ${secHead('Elsewhere', n)}
      <ul class="pf-social__list">${list.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><span class="pf-social__l">${esc(s.label || hostOf(s.url))}</span><span class="pf-social__h">${esc(hostOf(s.url))}</span>${NE}</a></li>`).join('')}</ul>
    </section>`;
  }

  function extraHTML(x, n, ctx) {
    if (!x || typeof x !== 'object') return '';
    const h = str(x.heading);
    const wrap = (cls, body, label) => `<section class="pf-sec pf-extra pf-extra--${cls} arc-r">${secHead(label || h || 'Notes', n)}<div class="pf-extra__body">${h ? `<h2 class="pf-h2">${esc(h)}</h2>` : ''}${body}</div></section>`;
    switch (str(x.type)) {
      case 'list': {
        const li = asArr(x.items).map((v) => (typeof v === 'string' ? { label: v } : v)).filter((v) => v && str(v.label));
        if (!li.length) return '';
        return wrap('list', `<ul class="pf-fav">${li.map((v, k) => {
          const u = safeUrl(v.url);
          const t = `<span class="pf-fav__n" aria-hidden="true">${two(k + 1)}</span><span class="pf-fav__l">${esc(str(v.label))}</span>${str(v.note) ? `<span class="pf-fav__note">${esc(str(v.note))}</span>` : ''}`;
          return `<li>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>` : `<div>${t}</div>`}</li>`;
        }).join('')}</ul>`);
      }
      case 'text': {
        const p = asArr(x.paragraphs).map(str).filter(Boolean);
        return p.length ? wrap('text', `<div class="pf-prose">${paras(p)}</div>`) : '';
      }
      case 'quote':
        return str(x.text) ? `<section class="pf-sec pf-extra pf-extra--quote arc-r"><blockquote class="pf-quote"><p>${esc(str(x.text))}</p>${str(x.by) ? `<cite>${esc(str(x.by))}</cite>` : ''}</blockquote></section>` : '';
      case 'timeline': {
        const t = asArr(x.items).filter((v) => v && (str(v.text) || str(v.date)));
        return t.length ? wrap('timeline', timeline(t), 'Timeline') : '';
      }
      case 'notes': {
        const nn = asArr(x.notes).filter((v) => v && str(v.text));
        return nn.length ? wrap('notes', `<div class="pf-notes">${nn.map((v) => `<article class="pf-note"><p>${esc(str(v.text))}</p>${(str(v.from) || str(v.date)) ? `<footer>${str(v.from) ? `<span>${esc(str(v.from))}</span>` : ''}${str(v.date) ? `<time>${esc(str(v.date))}</time>` : ''}</footer>` : ''}</article>`).join('')}</div>`, 'Notes') : '';
      }
      case 'links': {
        const l = asArr(x.links).map((v) => ({ label: str(v && v.label), url: safeUrl(v && v.url), note: str(v && v.note) })).filter((v) => v.url && v.label);
        return l.length ? wrap('links', `<ul class="pf-fav">${l.map((v, k) => `<li><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer"><span class="pf-fav__n" aria-hidden="true">${two(k + 1)}</span><span class="pf-fav__l">${esc(v.label)}</span>${v.note ? `<span class="pf-fav__note">${esc(v.note)}</span>` : ''}</a></li>`).join('')}</ul>`, 'Selected') : '';
      }
      case 'images': {
        const im = asArr(x.images).map((g) => (typeof g === 'string' ? { src: g } : g)).filter((g) => g && safeSrc(g.src));
        if (!im.length) return '';
        const gi = ctx.groups.push(im) - 1;
        return wrap('images', `<ol class="pf-gal pf-gal--extra">${figs(im, gi, ctx, ['square', 'portrait', 'square', 'wide'])}</ol>`, 'Collection');
      }
      case 'embed': {
        const u = embedOK(x.url);
        if (!u) return '';
        const ratio = /^\d{1,2}\/\d{1,2}$/.test(str(x.ratio)) ? str(x.ratio) : '16/9';
        return wrap('embed', `<div class="pf-embed" style="--embed-ar:${ratio.replace('/', ' / ')}"><iframe src="${esc(u)}" title="${esc(str(x.title) || h || 'Embedded media')}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${str(x.caption) ? `<p class="pf-embed__cap">${esc(str(x.caption))}</p>` : ''}`, 'Media');
      }
      default: return '';
    }
  }

  function profileHTML(it) {
    const ctx = { groups: [] };
    const total = items.length;
    const prev = items[(it.i - 1 + total) % total], next = items[(it.i + 1) % total];
    let n = 0;
    const S = it.story;
    const facts = [
      it.year && ['Year', it.year], it.category && ['Class', it.category],
      it.role && [it.roleLabel, it.role], it.award && it.award !== it.category && ['Recognition', it.award]
    ].filter(Boolean);

    const hero = `<header class="pf-hero">
      <div class="pf-hero__media" aria-hidden="${it.cover ? 'false' : 'true'}">${pic(it.cover, it.title, 'pf-hero__pic', true)}</div>
      <div class="pf-hero__text">
        <p class="pf-hero__kicker"><span>${esc(it.category || 'Archive')}</span>${it.year ? `<span>${esc(it.year)}</span>` : ''}<span class="pf-hero__no">File ${two(it.i + 1)}/${two(total)}</span></p>
        <h1 class="display pf-title" tabindex="-1" aria-label="${esc(it.title)}"><span class="line">${words(it.title)}</span></h1>
        ${it.descriptor ? `<p class="pf-hero__intro">${esc(it.descriptor)}</p>` : ''}
        <dl class="pf-hero__facts">${facts.map(([k, v]) => `<div class="pair"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        ${it.url ? `<a class="btn pf-hero__live" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">${esc(A.seeLive || 'See live')}${NE}</a>` : ''}
      </div></header>`;

    let story = '';
    if (S.heading || S.paragraphs.length || S.pullQuote || S.timeline.length || S.facts.length) {
      n++;
      const pq = S.pullQuote ? `<blockquote class="pf-quote pf-quote--in"><p>${esc(S.pullQuote.text)}</p>${S.pullQuote.by ? `<cite>${esc(S.pullQuote.by)}</cite>` : ''}</blockquote>` : '';
      const at = Math.min(2, S.paragraphs.length);
      const body = S.paragraphs.map((p, k) => `<p>${esc(p)}</p>${k + 1 === at ? pq : ''}`).join('') + (S.paragraphs.length ? '' : pq);
      story = `<section class="pf-sec pf-story arc-r">${secHead('Story', n)}
        <div class="pf-story__body">
          ${S.heading ? `<h2 class="pf-h2">${esc(S.heading)}</h2>` : ''}
          ${body ? `<div class="pf-prose">${body}</div>` : ''}
          ${S.facts.length ? `<dl class="pf-facts">${S.facts.map((f) => `<div><dt>${esc(str(f.label))}</dt><dd>${esc(str(f.value))}</dd></div>`).join('')}</dl>` : ''}
          ${S.timeline.length ? timeline(S.timeline) : ''}
        </div></section>`;
    }

    let gallery = '';
    if (it.gallery.length) {
      n++;
      const gi = ctx.groups.push(it.gallery) - 1;
      gallery = `<section class="pf-sec pf-gallery" aria-label="Photography">${secHead('Photography', n)}<ol class="pf-gal">${figs(it.gallery, gi, ctx, SIZE_PATTERN[it.layout])}</ol></section>`;
    }
    const music = (() => { const h = musicHTML(it, n + 1); if (h) n++; return h; })();
    const extras = it.extras.map((x) => { const h = extraHTML(x, n + 1, ctx); if (h && str(x.type) !== 'quote') n++; return h; }).join('');
    const social = (() => { const h = socialsHTML(it, n + 1); if (h) n++; return h; })();

    const foot = `<footer class="pf-foot arc-r">
      <a class="pf-foot__next" href="#archive/${encodeURIComponent(next.id)}" data-next>
        <span class="pf-foot__label">Next file <b>/${two(next.i + 1)}</b></span>
        <span class="display pf-foot__title">${esc(next.title)}</span>${ARROW}
      </a>
      <div class="pf-foot__row"><button class="btn btn--sm" type="button" data-arc-back>${esc(A.backLabel || 'Back to archive')}</button>
      ${items.length > 2 ? `<a class="pf-foot__prev" href="#archive/${encodeURIComponent(prev.id)}">Previous: ${esc(prev.title)}</a>` : ''}</div>
    </footer>`;

    ctx.html = `<div class="pf pf--${it.layout}" style="${toneStyle(it)}" data-layout="${it.layout}">
      <div class="pf-bar">
        <button class="btn btn--sm pf-bar__back" type="button" data-arc-back>${ARROW.replace('<svg', '<svg class="pf-flip"')}<span>${esc(A.backLabel || 'Back to archive')}</span></button>
        <span class="pf-bar__no" aria-hidden="true">${two(it.i + 1)}/${two(total)}</span>
        <nav class="pf-bar__pn" aria-label="Archive files">
          <a href="#archive/${encodeURIComponent(prev.id)}" aria-label="Previous file: ${esc(prev.title)}">${ARROW.replace('<svg', '<svg class="pf-flip"')}</a>
          <a href="#archive/${encodeURIComponent(next.id)}" aria-label="Next file: ${esc(next.title)}">${ARROW}</a>
        </nav>
      </div>
      ${hero}${story}${gallery}${music}${extras}${social}${foot}</div>`;
    return ctx;
  }

  /* ---------------- title fitting: long names shrink to the width they have ---------------- */
  function fitTitles(scope = document) {
    $$('.hero__title, .arc-entry__title, .pf-title, .pf-foot__title', scope).forEach((t) => {
      t.style.removeProperty('--tfit');
      const spans = $$('.ch', t); if (!spans.length) return;
      let natural;
      if (t.classList.contains('pf-title')) natural = Math.max(...$$('.pf-word', t).map((w) => w.getBoundingClientRect().width));
      else if (t.classList.contains('pf-foot__title')) return;
      else { const a = spans[0], z = spans[spans.length - 1]; natural = z.offsetLeft + z.offsetWidth - a.offsetLeft; }
      const avail = t.clientWidth;
      if (natural > avail && avail > 0) t.style.setProperty('--tfit', Math.max(.3, (avail / natural) * .97).toFixed(3));
    });
  }
  let fitTimer = 0;
  const refit = () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => fitTitles(), 80); };
  window.addEventListener('resize', refit);
  if (document.fonts) { document.fonts.ready.then(refit); document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', refit); }
  new MutationObserver(() => { refit(); setTimeout(refit, 500); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---------------- behaviours: index ---------------- */
  function bindArchive() {
    const list = $('.arc-list');
    if (!list) return;
    fitTitles(list);
    // supporting images drift with the pointer (as the old strip did); cursor label follows
    const cur = document.createElement('div');
    cur.className = 'arc-cursor'; cur.setAttribute('aria-hidden', 'true');
    cur.textContent = A.openLabel || 'Open file';
    document.body.appendChild(cur);
    if (fine && !reduce) {
      let raf = 0, cx = 0, cy = 0, seen = false;
      const place = () => {
        raf = 0;
        const w = cur.offsetWidth, h = cur.offsetHeight, m = 17.6;
        const x = cx + m + w + 12 > innerWidth ? cx - w - m - 12 : cx;
        const y = cy + m + h + 12 > innerHeight ? cy - h - m - 12 : cy;
        cur.style.transform = `translate3d(${x}px,${y}px,0)`;
      };
      const hide = () => cur.classList.remove('is-on');
      window.addEventListener('hashchange', hide);
      window.addEventListener('scroll', () => {   // the page moves under a still pointer
        if (!seen || !cur.classList.contains('is-on')) return;
        const el = document.elementFromPoint(cx, cy);
        if (!el || !el.closest('.arc-entry') || el.closest('.arc-entry__live')) hide();
      }, { passive: true });
      list.addEventListener('pointermove', (e) => {
        const en = e.target.closest('.arc-entry');
        if (!en) return;
        const r = en.getBoundingClientRect();
        en.style.setProperty('--sx', (((e.clientX - r.left) / r.width - .5) * -60).toFixed(1) + 'px');
        en.style.setProperty('--sy', (((e.clientY - r.top) / r.height - .5) * -24).toFixed(1) + 'px');
        cx = e.clientX; cy = e.clientY; seen = true;
        if (!raf) raf = requestAnimationFrame(place);
        const onLive = !!e.target.closest('.arc-entry__live');
        cur.classList.toggle('is-on', !onLive);
      });
      list.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
      $$('.arc-entry', list).forEach((en) => en.addEventListener('pointerleave', () => { en.style.setProperty('--sx', '0px'); en.style.setProperty('--sy', '0px'); }));
    }
  }

  /* ---------------- behaviours: profile view, router, lightbox ---------------- */
  function bindProfiles() {
    if (!items.length) return;
    const view = document.createElement('div');
    view.className = 'arc-view'; view.id = 'arcView'; view.hidden = true;
    view.setAttribute('role', 'region'); view.setAttribute('aria-label', 'Archive entry');
    const curtain = document.createElement('div');
    curtain.className = 'arc-curtain'; curtain.setAttribute('aria-hidden', 'true');
    curtain.innerHTML = '<span class="display"></span>';
    const lb = document.createElement('dialog');
    lb.className = 'arc-lb'; lb.setAttribute('aria-label', 'Photograph viewer');
    lb.innerHTML = `<div class="arc-lb__bar"><span class="arc-lb__count" aria-live="polite"></span>
        <button class="btn btn--sm" type="button" data-lb-close>Close</button></div>
      <div class="arc-lb__stage"><button class="arc-lb__nav arc-lb__nav--prev" type="button" aria-label="Previous photograph">${ARROW.replace('<svg', '<svg class="pf-flip"')}</button>
        <figure class="arc-lb__fig"><span class="arc-lb__frame"></span><figcaption class="arc-lb__cap"></figcaption></figure>
        <button class="arc-lb__nav arc-lb__nav--next" type="button" aria-label="Next photograph">${ARROW}</button></div>`;
    document.body.append(view, curtain, lb);

    let open = null, token = 0, lastScroll = null, lastFocus = null, depth = 0, pushed = false, io = null, groups = [];
    const main = $('#main'), hdr = $('#siteHeader'), counter = $('#sectionCounter'), skip = $('.skip'), root = document.documentElement;
    let lbClosedAt = 0;
    const baseTitle = D.meta.title;

    const parse = () => {
      const m = location.hash.match(/^#archive\/([^/?]+)/);
      if (!m) return null;
      try { return decodeURIComponent(m[1]); } catch (err) { return null; }   // malformed %-escapes
    };
    const scrollToArchive = (instant) => { const c = $('#cases'); if (c) c.scrollIntoView({ behavior: instant || reduce ? 'auto' : 'smooth', block: 'start' }); };

    function transition(label, fn) {
      const my = ++token;
      if (reduce) { fn(); return; }
      $('.display', curtain).textContent = label;
      curtain.className = 'arc-curtain is-in';
      setTimeout(() => {
        if (my !== token) return;
        fn();
        curtain.className = 'arc-curtain is-out';
        setTimeout(() => { if (my === token) curtain.className = 'arc-curtain'; }, 560);
      }, 430);
    }

    function paint(it) {
      const ctx = profileHTML(it);
      groups = ctx.groups;
      view.innerHTML = ctx.html;
      view.hidden = false;
      root.classList.add('arc-lock'); document.body.classList.add('arc-open');
      main.inert = true; hdr.inert = true; if (skip) skip.inert = true; counter.setAttribute('hidden', '');
      view.scrollTop = 0;
      document.title = `${it.title} — ${D.meta.title}`;
      if (io) io.disconnect();
      const rv = $$('.arc-r', view);
      if (reduce || !('IntersectionObserver' in window)) rv.forEach((n) => n.classList.add('is-in'));
      else {
        io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { root: view, threshold: .12, rootMargin: '0px 0px -6% 0px' });
        rv.forEach((n) => io.observe(n));
      }
      $$('.ch', view).forEach((el) => {
        el.style.setProperty('--r', (Math.random() * 14 - 7).toFixed(1) + 'deg');
        el.style.setProperty('--ly', (-(Math.random() * .05 + .01)).toFixed(3) + 'em');
      });
      const hero = $('.pf-hero', view);
      requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-in')));
      fitTitles(view);
      const t = $('.pf-title', view);
      if (t) t.focus({ preventScroll: true });
      open = it.id;
    }
    function unpaint() {
      view.hidden = true; view.innerHTML = '';
      root.classList.remove('arc-lock'); document.body.classList.remove('arc-open');
      main.inert = false; hdr.inert = false; if (skip) skip.inert = false; counter.removeAttribute('hidden');
      document.title = baseTitle;
      open = null; depth = 0;
      requestAnimationFrame(() => {
        if (lastScroll != null) window.scrollTo({ top: lastScroll, behavior: 'instant' }); else scrollToArchive(true);
        const back = lastFocus && document.contains(lastFocus) ? lastFocus : null;
        if (back) back.focus({ preventScroll: true });
        lastFocus = null;
      });
    }

    function route(initial) {
      const id = parse();
      if (id && byId[id]) {
        if (open === id) return;
        const it = byId[id];
        if (open == null) { lastScroll = initial ? null : window.scrollY; if (!initial && document.activeElement && document.activeElement.classList.contains('arc-entry__hit')) lastFocus = document.activeElement; }
        if (initial) paint(it); else transition(it.title, () => paint(it));
      } else {
        if (open != null) transition('Archive', unpaint);
        else if (/^#archive\/?$/.test(location.hash)) scrollToArchive(initial);
        else if (initial && location.hash.length > 1 && !/^#archive/.test(location.hash)) {
          // the browser couldn't jump to a #section that didn't exist yet at load: do it now
          let t = null; try { t = $(location.hash); } catch (err) {}
          if (t) requestAnimationFrame(() => t.scrollIntoView({ behavior: 'instant', block: 'start' }));
        }
      }
    }
    window.addEventListener('hashchange', () => { if (!pushed) depth = Math.max(0, depth - 1); pushed = false; route(false); });

    function goto(hash) { pushed = true; depth++; location.hash = hash; }
    function goBack() {
      if (depth === 1) history.back(); else { pushed = true; location.hash = '#archive'; }
    }

    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#archive/"]');
      if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
        e.preventDefault();
        if (a.classList.contains('arc-entry__hit')) lastFocus = a;
        const h = a.getAttribute('href');
        if (h !== location.hash) goto(h);
        return;
      }
      if (e.target.closest('[data-arc-back]')) { e.preventDefault(); goBack(); return; }
      const f = e.target.closest('[data-lb]');
      if (f) { const [g, i] = f.dataset.lb.split(':').map(Number); openLB(g, i); }
    });
    document.addEventListener('keydown', (e) => {
      if (open != null && !lb.open && e.key === 'Escape' && performance.now() - lbClosedAt > 150) goBack();
    });

    /* parallax on the hero photograph (skipped for reduced motion) */
    if (!reduce) {
      let raf = 0;
      view.addEventListener('scroll', () => {
        if (raf) return;
        raf = requestAnimationFrame(() => { raf = 0; view.style.setProperty('--pf-y', Math.min(view.scrollTop, 1400) + 'px'); });
      }, { passive: true });
    }

    /* ---- lightbox ---- */
    let g = 0, k = 0, tx = null;
    const frame = $('.arc-lb__frame', lb), cap = $('.arc-lb__cap', lb), count = $('.arc-lb__count', lb);
    function showLB() {
      const list = groups[g] || [], cur = list[k]; if (!cur) return;
      const it = byId[open];
      frame.className = 'arc-lb__frame arc-pic';
      frame.style.cssText = it ? toneStyle(it) : '';
      frame.innerHTML = '';
      const im = new Image();
      im.alt = str(cur.alt) || str(cur.caption) || '';
      im.addEventListener('error', () => { frame.classList.add('is-missing'); frame.innerHTML = `<span class="arc-lb__miss">Image not found<br><small>${esc(safeSrc(cur.src))}</small></span>`; });
      im.addEventListener('load', () => frame.classList.add('is-loaded'));
      im.src = safeSrc(cur.src);
      frame.appendChild(im);
      cap.innerHTML = (str(cur.date) ? `<time>${esc(str(cur.date))}</time>` : '') + (str(cur.caption) ? `<span>${esc(str(cur.caption))}</span>` : '');
      count.textContent = `${two(k + 1)} / ${two(list.length)}`;
      $$('.arc-lb__nav', lb).forEach((b) => { b.hidden = list.length < 2; });
      [k + 1, k - 1].forEach((j) => { const n = list[(j + list.length) % list.length]; if (n) new Image().src = safeSrc(n.src); });
    }
    function openLB(gi, i) { g = gi; k = i; showLB(); if (!lb.open) lb.showModal(); }
    const step = (d) => { const n = (groups[g] || []).length; if (n < 2) return; k = (k + d + n) % n; showLB(); };
    $('.arc-lb__nav--prev', lb).addEventListener('click', () => step(-1));
    $('.arc-lb__nav--next', lb).addEventListener('click', () => step(1));
    $('[data-lb-close]', lb).addEventListener('click', () => lb.close());
    lb.addEventListener('click', (e) => { if (e.target === lb || e.target.classList.contains('arc-lb__stage')) lb.close(); });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    lb.addEventListener('pointerdown', (e) => { tx = e.clientX; });
    lb.addEventListener('pointerup', (e) => {
      if (tx == null) return;
      const dx = e.clientX - tx; tx = null;
      if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    });
    lb.addEventListener('close', () => { lbClosedAt = performance.now(); frame.innerHTML = ''; });

    route(true);
  }

  render();
  bindTheme();
  bindAnchors();
  bindReveals();
  bindCounter();
  bindPanels();
  bindArchive();
  bindProfiles();
  bindMagnetic();
  bindReel();
})();
