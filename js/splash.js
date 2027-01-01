/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — the opening screen (markup in index.html, styles in css/splash.css).
   Loaded straight after its markup, before the rest of the shop. It lifts once the shop is drawn and the
   animation has played; a tap or key press lifts it sooner. It never stays longer than MAX. */
(function () {
  'use strict';
  const el = document.getElementById('splash'), app = document.getElementById('app');
  if (!el || !app) return;
  const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const MIN = calm ? 600 : +el.dataset.min || 1900, MAX = 8000;
  const root = document.documentElement;
  let played = false, ready = false, done = false;

  /* the shop's own name and tagline, if changed in Admin → Shop settings */
  try {
    const s = JSON.parse(localStorage.getItem('apnadukan.v1.settings')) || {};
    const name = String(s.shopName || '').trim();
    if (name) {
      const m = name.match(/^(.+?)([A-Z].*)$/), box = el.querySelector('.sp-name');   /* two colours, like AD.brand */
      box.textContent = m ? m[1] : name;
      if (m) { const b = document.createElement('span'); b.textContent = m[2]; box.appendChild(b); }
    }
    if (s.tagline && !('keep' in el.querySelector('.sp-tag').dataset)) el.querySelector('.sp-tag').textContent = s.tagline;
  } catch (e) { /* storage blocked or empty: keep the standard name */ }

  root.classList.add('splash-on');
  function leave() {
    if (done) return;
    done = true;
    watch.disconnect();
    document.removeEventListener('keydown', skip);
    root.classList.remove('splash-on');
    el.classList.add('out');
    setTimeout(() => el.remove(), 700);
  }
  const check = () => { if (played && ready) leave(); };
  const skip = () => { played = true; check(); };
  /* app.js replaces the "Loading" line with the shop, or with an error message: both must be seen */
  const watch = new MutationObserver(() => { ready = true; check(); });
  watch.observe(app, { childList: true });
  el.addEventListener('click', skip);
  document.addEventListener('keydown', skip);
  setTimeout(skip, MIN);
  setTimeout(leave, MAX);
})();
