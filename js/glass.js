/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — interface sounds everywhere (shop and admin) and the glass login screens.
   Sounds: quiet glass tones for mouse use (hover and click), made in the browser with Web Audio (no files to download).
   The speaker buttons (AD.sfx.button(): shop header, admin top bar, login screens) turn them off, remembered on this device.
   .glass-card the glass panel on the login screens: its bright spot follows the mouse (--gx / --gy).
   Styles are in css/styles.css. */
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
    o.connect(g); g.connect(a.destination);        /* not chained: older Safari returns nothing from connect() */
    o.start(t); o.stop(t + dur + 0.02);
  }
  const SOUNDS = {
    /* a light tap on glass: two bright partials, slightly different each time */
    hover: a => { const f = 2400 * (0.97 + Math.random() * 0.06); tone(a, f, 0.022, 0.11); tone(a, f * 1.5, 0.008, 0.07); },
    /* softer and lower: moving across product cards, rows and fields */
    soft: a => { const f = 1500 * (0.97 + Math.random() * 0.06); tone(a, f, 0.014, 0.09); },
    /* a clear glass chime */
    click: a => { tone(a, 1568, 0.05, 0.28); tone(a, 2349, 0.025, 0.22); tone(a, 3136, 0.01, 0.16); },
    /* a soft upward swish (tabs, categories, menus, sound turned on) */
    tab: a => { tone(a, 900, 0.035, 0.16, 0, 1700); tone(a, 1800, 0.012, 0.14, 0.02, 2600); },
    /* a bright rising pop: something added (cart, stock, new item) */
    add: a => { tone(a, 1175, 0.05, 0.14); tone(a, 1760, 0.045, 0.22, 0.06); },
    /* a falling pop: one less, removed, closed */
    remove: a => { tone(a, 1480, 0.04, 0.14); tone(a, 988, 0.04, 0.2, 0.06); },
    /* a short click for switches and ticks */
    toggle: a => { tone(a, 2200, 0.03, 0.05, 0, 0, 'triangle'); tone(a, 1650, 0.02, 0.06, 0.03, 0, 'triangle'); },
    /* a lower, careful tone before something that deletes or cancels */
    danger: a => { tone(a, 523, 0.05, 0.22, 0, 0, 'triangle'); tone(a, 392, 0.045, 0.3, 0.08, 0, 'triangle'); },
    /* a low, gentle "no" when something is refused */
    error: a => { tone(a, 330, 0.07, 0.18, 0, 260, 'triangle'); tone(a, 247, 0.07, 0.26, 0.12, 196, 'triangle'); },
    /* rising notes when something worked (logged in, order placed) */
    ok: a => [1047, 1319, 1568, 2093].forEach((f, i) => tone(a, f, 0.05, 0.35, i * 0.07))
  };
  function play(kind) {
    if (!sfxOn() || !SOUNDS[kind]) return;
    if (AD.sfx.onplay) AD.sfx.onplay(kind);                 /* optional listener (tests) */
    try { const a = audio(); if (a) SOUNDS[kind](a); } catch (e) { /* no sound is fine */ }
  }
  /* the speaker buttons (shop header, admin top bar, login screens): on/off, all kept in step, focus kept */
  const btnAttrs = on => ({ 'aria-pressed': String(on), 'aria-label': on ? 'Turn sounds off' : 'Turn sounds on', title: on ? 'Sounds on' : 'Sounds off' });
  function button(cls) {
    const on = sfxOn(), at = btnAttrs(on);
    return '<button type="button" class="icon-btn sfx-btn' + (cls ? ' ' + cls : '') + '"' + Object.keys(at).map(k => ' ' + k + '="' + at[k] + '"').join('') + '>' + AD.icon(on ? 'volume' : 'volumeX') + '</button>';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.sfx-btn'); if (!b) return;
    const on = !sfxOn(), at = btnAttrs(on); setOn(on);
    document.querySelectorAll('.sfx-btn').forEach(x => { Object.keys(at).forEach(k => x.setAttribute(k, at[k])); x.innerHTML = AD.icon(on ? 'volume' : 'volumeX'); });
    if (on) play('tab');
  });
  AD.sfx = { on: sfxOn, set: setOn, play, button };

  /* ---- sounds for mouse use everywhere in the shop and the admin ----
     Browsers keep sound locked until the first click or key press; it is unlocked then, so hover sounds follow. */
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { if (sfxOn()) try { audio(); } catch (e) { /* no sound */ } }, { capture: true, passive: true }));
  const HOT = 'button,a[href],[data-act],[role="tab"],summary,select,.in,label.toggle,label.tgl,.pc,.lrow,.ocard,tbody tr';
  const SOFT = '.in,select,.pc,.lrow,.ocard,tbody tr';
  let lastHot = null, lastHotAt = 0;
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const hot = e.target.closest && e.target.closest(HOT);
    if (!hot || hot === lastHot) { if (!hot) lastHot = null; return; }
    /* moving inside a card onto its own button counts as a new spot; moving within the same element does not */
    lastHot = hot;
    const now = performance.now();
    if (now - lastHotAt < 70 || hot.disabled || hot.getAttribute('aria-disabled') === 'true') return;   /* sweeping across many controls: don't chatter */
    lastHotAt = now;
    play(hot.matches(SOFT) && !hot.closest('.glass-ui') ? 'soft' : 'hover');
  });
  /* which sound a click makes */
  function clickKind(el) {
    const act = (el.dataset && el.dataset.act) || '';
    if (el.matches('[role="tab"],summary') || /tab|filter|cat|^go-|^nav|open-|-open$|range|view$/.test(act)) return 'tab';
    if (el.matches('.danger,.danger-t') || /delete|remove|^rm|reset|clear|cancel|undo|del-/.test(act)) return 'danger';
    if (/^(add|inc|ac-add|pos-add|.*-add)$|^add-|new|save|place|^nb-save|rd-save|pk-save/.test(act) || el.matches('.add')) return 'add';
    if (/^(dec|.*-dec)$|close/.test(act) || el.matches('[data-close]')) return 'remove';
    return 'click';
  }
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const t = e.target;
    if (t.closest && t.closest('input[type="checkbox"],input[type="radio"],label.toggle,label.tgl')) { play('toggle'); return; }
    const el = t.closest && t.closest('button,a[href],[data-act],[role="tab"],summary');
    if (!el || el.disabled || el.matches('.sfx-btn')) return;   /* the speaker button plays its own sound */
    if (el.matches('[data-act="auth-tab"]')) { play('tab'); return; }
    play(clickKind(el));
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
