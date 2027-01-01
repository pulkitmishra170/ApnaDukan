/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — motion: scroll reveals, count-up stats, hero tilt, fly-to-cart, confetti, ripples, back-to-top,
   free-delivery celebration, savings counter, product photo zoom, swipe to remove.
   Mostly storefront only (body.store); the back office uses the photo zoom, swipe to remove, counters and the saved-bill tick. Everything is skipped when the visitor asks for reduced motion. */
(function () {
  'use strict';
  const AD = window.AD;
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
      if (done) setTimeout(() => { if (done.isConnected) confetti(done); }, calm() ? 0 : 650);   /* after the tick has drawn itself */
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

  /* ---------- free delivery reached: a banner, and the cart's bar glows ----------
     Once per cart (emptying the cart resets it). A cart that already had free delivery when the page opened stays quiet. */
  let wasFree = null, cheered = false, glowUntil = 0;
  const TRUCK = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (AD.ICONS.truck || '') + '</svg>';
  function freeDelivery(items, free) {
    const first = wasFree === null, reached = free && !wasFree;
    wasFree = free;
    if (!items) { cheered = false; return; }
    if (first || !reached || cheered || !isStore()) return;
    cheered = true;
    glowUntil = Date.now() + 1800;
    const old = document.getElementById('fd-pop'); if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'fd-pop'; el.setAttribute('role', 'status');
    el.innerHTML = '<span class="fd-truck">' + TRUCK + '</span><span><b>Free delivery unlocked!</b><small>No delivery charge on this order</small></span>';
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2800);
    setTimeout(() => el.remove(), 3200);
  }

  /* ---------- cart drawer redrawn: the bar moves on from where it was, the savings count up or down ---------- */
  let cartEl = null, barAt = 0, saveAt = 0;
  const rupees = n => '₹' + Math.round(n).toLocaleString('en-IN');
  function cartDrawn(d, pct) {
    if (d !== cartEl) { cartEl = d; barAt = 0; saveAt = 0; }   /* just opened: start from zero */
    const from = barAt, bar = d.querySelector('.fd .prog i'), box = d.querySelector('.fd'), out = d.querySelector('[data-save]');
    barAt = pct;
    if (calm()) { saveAt = out ? +out.dataset.save : 0; return; }
    if (bar && from !== pct) { bar.style.width = from + '%'; void bar.offsetWidth; bar.style.width = pct + '%'; }
    if (box && Date.now() < glowUntil) box.classList.add('won');
    if (!out) { saveAt = 0; return; }
    const a = saveAt, b = +out.dataset.save, final = out.textContent;
    if (a === b) return;
    const t0 = performance.now(), dur = 700;
    out.textContent = rupees(a);
    const step = now => {
      if (!out.isConnected) return;                  /* redrawn again: the new line carries on from saveAt */
      const p = Math.min(1, Math.max(0, (now - t0) / dur));
      saveAt = a + (b - a) * (1 - Math.pow(1 - p, 3));
      out.textContent = p < 1 ? rupees(saveAt) : final;
      if (p < 1) raf(step); else { saveAt = b; bump(out); }
    };
    raf(step);
    setTimeout(() => { if (out.isConnected) { out.textContent = final; saveAt = b; } }, dur + 300);   /* always land on the real amount */
  }

  /* ---------- product photo grows from the card into the details pop-up ---------- */
  function zoomFrom(el, target) {
    const host = el && el.closest && el.closest('.pc,.ci-row,tr'), img = host && host.querySelector('img');
    if (!img || calm() || !img.animate || !img.naturalWidth) return null;
    const a = (img.closest('.pc-img') || img).getBoundingClientRect(), src = img.currentSrc || img.src;
    if (!a.width || a.bottom < 0 || a.top > window.innerHeight) return null;
    return pop => {
      const box = pop.querySelector('.modal'), to = pop.querySelector(target || '.pd-img');
      if (!box || !to) return;
      box.classList.add('zoom');                     /* the pop-up only fades in, so the photo's place is already final */
      const b = to.getBoundingClientRect(), fly = document.createElement('img');
      if (!b.width) { box.classList.remove('zoom'); return; }
      fly.src = src; fly.alt = ''; fly.className = 'pd-fly';
      document.body.appendChild(fly);
      const at = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      Object.assign(fly.style, at(b));
      let ended = false;
      const end = () => { if (ended) return; ended = true; box.classList.add('zoomed'); fly.remove(); };
      fly.animate([at(a), at(b)], { duration: 380, easing: 'cubic-bezier(.2,.75,.2,1)' }).onfinish = end;
      setTimeout(end, 600);
    };
  }

  /* ---------- cart: swipe an item left to remove it (touch screens; the − button does the same) ---------- */
  const ROWS = '.items.sw .ci-row,.line.sw';
  let sw = null, swiped = 0, swipedRow = null;
  document.addEventListener('pointerdown', e => {
    sw = null;
    if (e.pointerType === 'mouse' || !e.isPrimary || !e.target.closest) return;
    const row = e.target.closest(ROWS);
    if (row && !e.target.closest('.step,.qty,.seg,.icon-btn,input,select')) sw = { row, x: e.clientX, y: e.clientY, id: e.pointerId, dx: 0, on: false };
  });
  document.addEventListener('pointermove', e => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }   /* scrolling the cart */
      if (dx > -10) return;
      sw.on = true; sw.row.classList.add('drag');
    }
    sw.dx = Math.min(0, dx);
    sw.row.style.transform = 'translateX(' + sw.dx + 'px)';
    sw.row.classList.toggle('far', -sw.dx > sw.row.offsetWidth * 0.35);
  }, { passive: true });
  function swipeEnd(e) {
    if (!sw || e.pointerId !== sw.id) return;
    const { row, on, dx } = sw; sw = null;
    if (!on) return;
    swiped = Date.now(); swipedRow = row;
    row.classList.remove('drag');
    const go = e.type === 'pointerup' && -dx > row.offsetWidth * 0.35;
    if (!go) { row.style.transform = ''; row.classList.remove('far'); return; }
    row.style.transform = 'translateX(-110%)';
    setTimeout(() => AD.actions[row.dataset.drop || 'drop-line'](row), calm() ? 0 : 180);   /* even if the cart was redrawn meanwhile */
  }
  document.addEventListener('pointerup', swipeEnd);
  document.addEventListener('pointercancel', swipeEnd);
  document.addEventListener('click', e => {            /* the finger lifting after a swipe is not a tap */
    if (Date.now() - swiped < 350 && swipedRow && swipedRow.contains(e.target)) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  /* ---------- back office ---------- */
  /* a number counts from one value to another; it always ends on the exact text already on the page */
  function roll(el, from) {
    const to = +el.dataset.n, final = el.textContent, money = final.indexOf('₹') >= 0;
    if (calm() || !(Math.abs(to - from) >= 1)) return;
    const t0 = performance.now(), dur = 800, show = n => { el.textContent = money ? rupees(n) : Math.round(n).toLocaleString('en-IN'); };
    show(from);
    const step = now => {
      if (!el.isConnected) return;
      const p = Math.min(1, Math.max(0, (now - t0) / dur));
      if (p < 1) { show(from + (to - from) * (1 - Math.pow(1 - p, 3))); raf(step); } else el.textContent = final;
    };
    raf(step);
    setTimeout(() => { el.textContent = final; }, dur + 200);
  }
  /* the tick after a bill is saved or an order is delivered */
  function done(title, note) {
    const old = document.getElementById('ok-pop'); if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'ok-pop'; el.setAttribute('role', 'status');
    el.innerHTML = AD.TICK + '<span><b></b><small></small></span>';
    el.querySelector('b').textContent = title; el.querySelector('small').textContent = note;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => el.remove(), 3000);
  }
  AD.fx = { freeDelivery, cartDrawn, zoomFrom, roll, done };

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
})();
