/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — the glass login screens (customer login / sign-up pop-up and the admin login page).
   .glass-ui   an area whose controls make quiet glass sounds when used with a mouse
   .glass-card the glass panel: its bright spot follows the mouse (--gx / --gy)
   Sounds are made in the browser with Web Audio (no files to download). The speaker button (AD.sfx.button())
   turns them off, remembered on this device. Styles are in css/styles.css. */
(function () {
  'use strict';
  const AD = window.AD;
  const calm = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const SFX_KEY = 'apnadukan.sfx';
  let actx = null;
  const sfxOn = () => { try { return localStorage.getItem(SFX_KEY) !== '0'; } catch (e) { return true; } };
  const setOn = v => { try { localStorage.setItem(SFX_KEY, v ? '1' : '0'); } catch (e) { /* private mode */ } };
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
    /* a soft upward swish (switching tabs, sound turned on) */
    tab: a => { tone(a, 900, 0.04, 0.16, 0, 1700); tone(a, 1800, 0.015, 0.14, 0.02, 2600); },
    /* a low, gentle "no" when a login is refused */
    error: a => { tone(a, 330, 0.07, 0.18, 0, 260, 'triangle'); tone(a, 247, 0.07, 0.26, 0.12, 196, 'triangle'); },
    /* rising notes when the login worked */
    ok: a => [1047, 1319, 1568, 2093].forEach((f, i) => tone(a, f, 0.05, 0.35, i * 0.07))
  };
  function play(kind) {
    if (!sfxOn() || !SOUNDS[kind]) return;
    try { const a = audio(); if (a) SOUNDS[kind](a); } catch (e) { /* no sound is fine */ }
  }
  /* the speaker button: on/off, keeps keyboard focus when pressed */
  const btnAttrs = on => ({ 'aria-pressed': String(on), 'aria-label': on ? 'Turn sounds off' : 'Turn sounds on', title: on ? 'Sounds on' : 'Sounds off' });
  function button() {
    const on = sfxOn(), at = btnAttrs(on);
    return '<button type="button" class="icon-btn sfx-btn"' + Object.keys(at).map(k => ' ' + k + '="' + at[k] + '"').join('') + '>' + AD.icon(on ? 'volume' : 'volumeX') + '</button>';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.sfx-btn'); if (!b) return;
    const on = !sfxOn(); setOn(on);
    const at = btnAttrs(on); Object.keys(at).forEach(k => b.setAttribute(k, at[k]));
    b.innerHTML = AD.icon(on ? 'volume' : 'volumeX');
    if (on) play('tab');
  });
  AD.sfx = { on: sfxOn, set: setOn, play, button };

  /* mouse sounds inside a .glass-ui area */
  const HOT = 'button,a,.in,.link,[role="tab"]';
  let lastHot = null, lastHotAt = 0;
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const el = e.target.closest && e.target.closest(HOT);
    const hot = el && el.closest('.glass-ui') ? el : null;
    if (!hot || hot === lastHot) { if (!hot) lastHot = null; return; }
    lastHot = hot;
    const now = performance.now();
    if (now - lastHotAt < 55 || hot.disabled) return;           /* sweeping across many controls: don't chatter */
    lastHotAt = now;
    play('hover');
  });
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = e.target.closest && e.target.closest('button,a');
    if (!el || el.disabled || !el.closest('.glass-ui') || el.matches('.sfx-btn')) return;   /* the speaker button plays its own sound */
    play(el.matches('[role="tab"]') ? 'tab' : 'click');
  });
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
