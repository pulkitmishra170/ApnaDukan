/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — storefront motion: scroll reveals, count-up stats, hero tilt, fly-to-cart, confetti, ripples, back-to-top.
   Storefront only (body.store). Everything is skipped when the visitor asks for reduced motion. */
(function () {
  'use strict';
  const calm = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const isStore = () => document.body.classList.contains('store');
  const raf = fn => requestAnimationFrame(fn);

  /* ---------- scroll reveal ---------- */
  const seen = new Set();                       /* elements already revealed: a redraw shows them without animating again */
  const key = el => el.dataset.rv || el.id || '';
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting)
      .sort((a, b) => (a.boundingClientRect.top - b.boundingClientRect.top) || (a.boundingClientRect.left - b.boundingClientRect.left))
      .forEach((e, i) => {
        const el = e.target, d = Math.min(i, 10) * 60;
        io.unobserve(el);
        if (d) el.style.transitionDelay = d + 'ms';
        el.classList.add('in');
        const k = key(el); if (k) seen.add(k);
        /* drop the stagger delay afterwards so hover effects stay instant */
        if (d) setTimeout(() => { el.style.transitionDelay = ''; }, d + 900);
      });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }) : null;

  function scan(root, replay) {
    if (!io || calm() || !root.querySelectorAll) return;
    const els = Array.from(root.querySelectorAll('[data-rv],.pc'));
    if (root.matches('[data-rv],.pc')) els.unshift(root);
    els.forEach(el => {
      if (el.classList.contains('rv')) return;
      if (!replay && seen.has(key(el))) return;
      el.classList.add('rv'); io.observe(el);
    });
  }

  /* ---------- count-up numbers ---------- */
  const fmt = (el, n) => (el.dataset.pre || '') + Math.round(n).toLocaleString('en-IN') + (el.dataset.suf || '');
  const cio = io && new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1500;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = fmt(el, to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf(step);
    };
    raf(step);
    setTimeout(() => { el.textContent = fmt(el, to); }, dur + 300);   /* always land on the real number, even if frames were skipped */
  }), { threshold: 0.5 });
  function counters(root) {
    if (!cio || calm() || !root.querySelectorAll) return;
    root.querySelectorAll('[data-count]').forEach(el => { el.textContent = fmt(el, 0); cio.observe(el); });
  }

  /* ---------- confetti when an order is placed ---------- */
  const partied = new Set();
  function confetti(box) {
    const k = box.textContent;
    if (calm() || partied.has(k)) return;
    partied.add(k);
    const r = box.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + 70;
    const cols = ['#16a34a', '#f59e0b', '#dc2626', '#2563eb', '#a855f7', '#facc15', '#22c55e'];
    for (let i = 0; i < 80; i++) {
      const p = document.createElement('i');
      p.className = 'confetti';
      Object.assign(p.style, { left: cx + 'px', top: cy + 'px', background: cols[i % cols.length], borderRadius: i % 3 ? '2px' : '50%' });
      document.body.appendChild(p);
      const a = Math.random() * Math.PI * 2, v = 110 + Math.random() * 230;
      const dx = Math.cos(a) * v, dy = Math.sin(a) * v - 170, rot = Math.random() * 900 - 450;
      p.animate([
        { transform: 'translate(-50%,-50%) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rot / 2 + 'deg)', opacity: 1, offset: 0.45 },
        { transform: 'translate(' + dx * 1.25 + 'px,' + (dy + 360) + 'px) rotate(' + rot + 'deg)', opacity: 0 }
      ], { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.2,.6,.4,1)' }).onfinish = () => p.remove();
    }
  }

  /* ---------- watch the page for new content ---------- */
  function settle(card) {                       /* a card redrawn after + / −: no hover jump */
    card.classList.add('no-t');
    raf(() => raf(() => card.classList.remove('no-t')));
  }
  new MutationObserver(muts => {
    if (!isStore()) return;
    muts.forEach(m => m.addedNodes.forEach(n => {
      if (n.nodeType !== 1) return;
      const t = m.target;
      if (n.classList.contains('pc') && t.classList && t.classList.contains('grid')) { settle(n); return; }
      if (t.id === 'app') { seen.clear(); raf(onScroll); }
      scan(n, t.id === 'app' || t.id === 'grid');
      counters(n);
      const done = n.matches('.box.done') ? n : n.querySelector('.box.done');
      if (done) raf(() => confetti(done));
    }));
  }).observe(document.body, { childList: true, subtree: true });

  /* ---------- header shadow + back-to-top ring ---------- */
  let ticking = false;
  function onScroll() {
    ticking = false;
    if (!isStore()) return;
    const y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    const sh = document.querySelector('.sh'); if (sh) sh.classList.toggle('scrolled', y > 10);
    const tt = document.getElementById('totop');
    if (tt) { tt.classList.toggle('show', y > 700); tt.style.setProperty('--p', h > 0 ? Math.min(1, y / h).toFixed(4) : 0); }
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; raf(onScroll); } }, { passive: true });

  /* ---------- hero: 3D tilt + parallax with the mouse ---------- */
  let tilted = false, pend = null;
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || calm() || !isStore()) return;
    pend = e;
    raf(() => {
      if (!pend) return;
      const ev = pend; pend = null;
      const w = document.querySelector('.hero-art-w'), art = w && w.querySelector('.hero-art');
      if (!art) return;
      const inHero = ev.target.closest && ev.target.closest('.hero');
      if (!inHero) {
        if (tilted) { tilted = false; ['--rx', '--ry'].forEach(p => art.style.removeProperty(p)); ['--mx', '--my'].forEach(p => w.style.removeProperty(p)); }
        return;
      }
      const r = w.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (ev.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      const y = Math.max(-1, Math.min(1, (ev.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      art.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg');
      art.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg');
      w.style.setProperty('--mx', x.toFixed(3));
      w.style.setProperty('--my', y.toFixed(3));
      tilted = true;
    });
  }, { passive: true });

  /* ---------- fly the product picture into the cart ---------- */
  const cartCount = () => { const c = document.getElementById('cart-count'); return c && !c.hidden ? (+c.textContent || 0) : 0; };
  const visible = el => el && el.getClientRects().length > 0;
  function cartTarget() {
    return ['.cart-btn', '#fcart', '.bnav [data-act="open-cart"]'].map(s => document.querySelector(s)).find(visible);
  }
  function bump(el) {
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    setTimeout(() => el.classList.remove('bump'), 650);
  }
  function fly(src, r) {
    const t = cartTarget(); if (!t) return;
    const tr = t.getBoundingClientRect(), s = Math.min(r.width, r.height, 120);
    const x0 = r.left + r.width / 2 - s / 2, y0 = r.top + r.height / 2 - s / 2;
    const el = document.createElement('img');
    el.src = src; el.alt = ''; el.className = 'fly';
    Object.assign(el.style, { left: x0 + 'px', top: y0 + 'px', width: s + 'px', height: s + 'px' });
    document.body.appendChild(el);
    const dx = tr.left + tr.width / 2 - (x0 + s / 2), dy = tr.top + tr.height / 2 - (y0 + s / 2);
    el.animate([
      { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
      { transform: 'translate(' + dx * 0.45 + 'px,' + (dy * 0.45 - 90) + 'px) scale(.7) rotate(-12deg)', opacity: 1, offset: 0.45 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.16) rotate(10deg)', opacity: 0.5 }
    ], { duration: 760, easing: 'cubic-bezier(.5,0,.35,1)' }).onfinish = () => { el.remove(); bump(t); };
  }
  document.addEventListener('click', e => {
    if (!isStore() || calm()) return;
    const b = e.target.closest('[data-act="add"],[data-act="inc"],[data-act="ac-add"]');
    if (!b || b.disabled || b.closest('.drawer')) return;
    const host = b.closest('.pc,.ac-item'), img = host && host.querySelector('img');
    if (!img) return;
    const r = img.getBoundingClientRect(), src = img.currentSrc || img.src, before = cartCount();
    /* the store's own click handler runs after this one: fly only if the item really went in */
    setTimeout(() => { if (cartCount() > before) fly(src, r); }, 0);
  }, true);

  /* ---------- product pictures: shimmer while loading, then fade in from a blur ---------- */
  document.documentElement.classList.add('fx');
  const loaded = new Set();                       /* pictures already shown once appear instantly when a card is redrawn */
  const IMG_SEL = '.pc-img img,.ct-imgs img';
  const markImg = img => { img.classList.add('ld'); loaded.add(img.getAttribute('src')); };
  document.addEventListener('load', e => { const t = e.target; if (t.tagName === 'IMG' && t.matches(IMG_SEL)) markImg(t); }, true);
  function prepImgs(root) {
    if (!root.querySelectorAll) return;
    const list = root.matches(IMG_SEL) ? [root] : Array.from(root.querySelectorAll(IMG_SEL));
    list.forEach(img => { if (loaded.has(img.getAttribute('src')) || (img.complete && img.naturalWidth)) markImg(img); });
  }
  new MutationObserver(muts => muts.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) prepImgs(n); })))
    .observe(document.body, { childList: true, subtree: true });
  /* broken photo swapped for the drawing: keep it visible */
  document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.matches(IMG_SEL)) setTimeout(() => { if (t.complete && t.naturalWidth) markImg(t); }, 50); }, true);

  /* ---------- product cards: gentle 3D tilt, picture pans with the mouse ---------- */
  let tiltCard = null, cardEv = null;
  const untilt = c => ['--px', '--py'].forEach(p => c.style.removeProperty(p));
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || calm() || !isStore()) return;
    cardEv = e;
    raf(() => {
      if (!cardEv) return;
      const ev = cardEv; cardEv = null;
      const c = ev.target.closest && ev.target.closest('.pc:not(.oos)');
      if (tiltCard && tiltCard !== c) untilt(tiltCard);
      tiltCard = c;
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--px', (((ev.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      c.style.setProperty('--py', (((ev.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    });
  }, { passive: true });

  /* ---------- pack size changed: roll the new price in ---------- */
  document.addEventListener('change', e => {
    const s = e.target;
    if (!isStore() || !s.matches || !s.matches('.vsel')) return;
    const id = s.dataset.id;
    setTimeout(() => {
      const c = document.getElementById('pc-' + id); if (!c) return;
      c.classList.remove('vchg'); void c.offsetWidth; c.classList.add('vchg');
      setTimeout(() => c.classList.remove('vchg'), 800);
    }, 0);
  });
  /* price slider and toggles in the filter bar */
  document.addEventListener('input', e => {
    if (!isStore() || e.target.id !== 'price') return;
    const v = document.getElementById('price-v'); if (v) bump(v);
  });

  /* ---------- ripple on buttons and tiles ---------- */
  document.addEventListener('pointerdown', e => {
    if (!isStore() || calm()) return;
    const b = e.target.closest('.btn,.offer,.ctile');
    if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2;
    const sp = document.createElement('span');
    sp.className = 'rpl';
    Object.assign(sp.style, { width: s + 'px', height: s + 'px', left: (e.clientX - r.left - s / 2) + 'px', top: (e.clientY - r.top - s / 2) + 'px' });
    b.appendChild(sp);
    setTimeout(() => sp.remove(), 700);
  });

  /* ---------- login / sign-up: glass sounds and a light that follows the mouse ----------
     Sounds are made in the browser with Web Audio (no files to download). They play only for mouse use on the
     login pop-up, quietly, and the speaker button in its header turns them off (remembered on this device). */
  const SFX_KEY = 'apnadukan.sfx';
  let actx = null;
  const sfxOn = () => { try { return localStorage.getItem(SFX_KEY) !== '0'; } catch (e) { return true; } };
  function audio() {
    if (!actx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; actx = new A(); }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  /* one bell-like tone: freq Hz, peak volume, decay seconds, start delay, optional glide to another pitch */
  function tone(a, freq, vol, dur, at, to, type) {
    const t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.8);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  const SOUNDS = {
    /* a light tap on glass: two bright partials, slightly different each time */
    hover: a => { const f = 2400 * (0.97 + Math.random() * 0.06); tone(a, f, 0.03, 0.12); tone(a, f * 1.5, 0.012, 0.08); },
    /* a clear glass chime */
    click: a => { tone(a, 1568, 0.06, 0.32); tone(a, 2349, 0.03, 0.26); tone(a, 3136, 0.012, 0.18); },
    /* a soft upward swish between Log in and Create account */
    tab: a => { tone(a, 900, 0.04, 0.16, 0, 1700); tone(a, 1800, 0.015, 0.14, 0.02, 2600); },
    /* a low, gentle "no" when a form is rejected */
    error: a => { tone(a, 330, 0.07, 0.18, 0, 260, 'triangle'); tone(a, 247, 0.07, 0.26, 0.12, 196, 'triangle'); },
    /* three rising notes when you're logged in */
    ok: a => [1047, 1319, 1568, 2093].forEach((f, i) => tone(a, f, 0.05, 0.35, i * 0.07))
  };
  function play(kind) {
    if (!sfxOn() || !SOUNDS[kind]) return;
    try { const a = audio(); if (a) SOUNDS[kind](a); } catch (e) { /* no sound is fine */ }
  }
  AD.sfx = { on: sfxOn, set(v) { try { localStorage.setItem(SFX_KEY, v ? '1' : '0'); } catch (e) { /* private mode */ } }, play };

  const AUTH_HOT = 'button,a,.in,.link,[role="tab"]';
  let lastHot = null, lastHotAt = 0, glassEv = null;
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const el = e.target.closest && e.target.closest('.auth-w ' + AUTH_HOT.split(',').join(',.auth-w '));
    if (!el || el === lastHot) { if (!el) lastHot = null; return; }
    lastHot = el;
    const now = performance.now();
    if (now - lastHotAt < 55 || el.disabled) return;          /* sweeping across many controls: don't chatter */
    lastHotAt = now;
    play('hover');
  });
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = e.target.closest && e.target.closest('.auth-w button,.auth-w a');
    if (!el || el.disabled || el.matches('.sfx-btn')) return;   /* the speaker button plays its own sound */
    play(el.matches('[data-act="auth-tab"]') ? 'tab' : 'click');
  });
  /* the glass catches the light where the mouse is */
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || calm()) return;
    glassEv = e;
    raf(() => {
      if (!glassEv) return;
      const ev = glassEv; glassEv = null;
      const m = ev.target.closest && ev.target.closest('.auth-m'); if (!m) return;
      const r = m.getBoundingClientRect();
      m.style.setProperty('--gx', ((ev.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      m.style.setProperty('--gy', ((ev.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  }, { passive: true });
})();
