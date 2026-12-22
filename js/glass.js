/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — the glass login screens.
   .glass-card the glass panel on the login screens: its bright spot follows the mouse (--gx / --gy).
   The shop and the admin play no sounds (all interface sounds were removed at the shop's request).
   Styles are in css/styles.css. */
(function () {
  'use strict';
  const calm = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  /* the glass catches the light where the mouse is */
  let glassEv = null;
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || calm()) return;
    glassEv = e;
    requestAnimationFrame(() => {
      if (!glassEv) return;
      const ev = glassEv; glassEv = null;
      const m = ev.target.closest && ev.target.closest('.glass-card'); if (!m) return;
      const r = m.getBoundingClientRect();
      m.style.setProperty('--gx', ((ev.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      m.style.setProperty('--gy', ((ev.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  }, { passive: true });
})();
