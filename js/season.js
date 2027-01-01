/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — the scenery of the home banner, the admin login and the dashboard: morning / evening / night colours, festival themes and monsoon rain.
   The theme is chosen in Admin → Shop settings ("Automatic" follows the dates below). Styles are at the end of css/home.css.
   Everything is decoration behind the text, and stands still for people who turn animations off. */
(function () {
  'use strict';
  const AD = window.AD;
  /* first and last day shown, Indian time. Lunar festivals need their dates added here every few years;
     without them, pick the theme by hand in Shop settings. */
  const DATES = [
    ['holi', '2027-03-18', '2027-03-23'], ['ganpati', '2027-09-02', '2027-09-14'], ['diwali', '2027-10-22', '2027-10-31'],
    ['holi', '2028-03-07', '2028-03-12'], ['ganpati', '2028-08-21', '2028-09-02'], ['diwali', '2028-10-10', '2028-10-19'],
    ['holi', '2029-02-25', '2029-03-02'], ['ganpati', '2029-09-09', '2029-09-21'], ['diwali', '2029-10-29', '2029-11-07']
  ];
  const ist = () => new Date(Date.now() + 330 * 60e3).toISOString();      /* read as Indian time, whatever the device's zone */
  function theme(s) {
    const pick = s.theme || 'auto';
    if (pick !== 'auto') return AD.THEMES.find(t => t.id === pick && t.greet) || null;
    const day = ist().slice(0, 10), md = day.slice(5);
    const hit = DATES.find(d => day >= d[1] && day <= d[2]);
    const id = hit ? hit[0] : md >= '01-10' && md <= '01-15' ? 'sankranti' : md >= '06-10' && md <= '09-30' ? 'rain' : '';
    return AD.THEMES.find(t => t.id === id) || null;
  }
  const part = () => { const h = +ist().slice(11, 13); return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'dusk' : 'night'; };

  const at = (x, y, d, k) => 'style="left:' + x + '%;top:' + y + '%;animation-delay:-' + d + 's;--k:' + (k || 1) + '"';
  const kite = (c1, c2) => '<svg viewBox="0 0 60 110"><path d="M30 2 56 34 30 70 4 34z" fill="' + c1 + '"/><path d="M30 2 56 34H4z" fill="' + c2 + '"/><path d="M30 2v68M4 34h52" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/><path d="M30 70q12 10 0 20t2 18" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none"/></svg>';
  const MODAK = '<svg viewBox="0 0 60 60"><path d="M30 3c3 10 25 20 25 38 0 11-11 16-25 16S5 52 5 41C5 23 27 13 30 3z" fill="#fff3d6"/><path d="M30 5c-4 14-14 24-14 50M30 5c4 14 14 24 14 50M30 5v52" stroke="#e0b25c" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  const DIYA = '<svg viewBox="0 0 60 60"><path class="fl" d="M30 6c7 9 8 14 8 18a8 8 0 0 1-16 0c0-4 1-9 8-18z" fill="#fbbf24"/><path class="fl" d="M30 16c3 5 4 7 4 9a4 4 0 0 1-8 0c0-2 1-4 4-9z" fill="#fff7d6"/><path d="M4 34h52c-2 14-13 20-26 20S6 48 4 34z" fill="#c2410c"/><path d="M4 34h52l-2 6H6z" fill="#f59e0b"/></svg>';
  const many = (n, f) => Array.from({ length: n }, (x, i) => f(i)).join('');
  const SCENE = {
    sankranti: () => [['#ef4444', '#facc15', 50, 4, 0], ['#3b82f6', '#f9a8d4', 88, 1, 3], ['#a855f7', '#4ade80', 45, 68, 5], ['#f97316', '#38bdf8', 94, 56, 2], ['#ec4899', '#fde047', 1, 66, 6]]
      .map((k, i) => '<i class="kite" ' + at(k[2], k[3], k[4], i % 2 ? 0.75 : 1) + '>' + kite(k[0], k[1]) + '</i>').join(''),
    holi: () => ['#ec4899', '#facc15', '#22d3ee', '#a855f7', '#fb923c', '#a3e635', '#f43f5e', '#38bdf8']
      .map((c, i) => '<i class="gulal" ' + at([4, 46, 90, 30, 70, 14, 58, 96][i], [70, 6, 12, 88, 82, 4, 50, 66][i], i * 0.9, 0.8 + (i % 3) * 0.3) + '><b style="background:' + c + '"></b></i>').join(''),
    ganpati: () => many(7, i => '<i class="modak" ' + at([46, 92, 2, 50, 96, 30, 72][i], [6, 4, 74, 58, 60, 84, 0][i], i * 0.8, 0.7 + (i % 3) * 0.2) + '>' + MODAK + '</i>'),
    diwali: () => '<div class="diyas">' + many(9, i => '<i style="--d:-' + (i * 0.37).toFixed(2) + 's">' + DIYA + '</i>') + '</div>',
    rain: () => many(26, i => '<i class="drop-r" style="left:' + (i * 37 % 100) + '%;animation-delay:-' + (i * 0.29 % 1.6).toFixed(2) + 's;animation-duration:' + (1 + (i % 5) * 0.14).toFixed(2) + 's"></i>')
  };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('still', !e.isIntersecting))) : null;
  const PLACES = '.hero,.adm-hi,.login-art';
  function watch() {                                  /* nothing moves while the banner is scrolled out of view */
    const h = document.querySelector(PLACES); if (h && io) { io.disconnect(); io.observe(h); }
  }
  AD.season = {
    theme, part,
    hello: () => { const h = +ist().slice(11, 13); return h >= 4 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening'; },
    classes(s) { const t = theme(s); requestAnimationFrame(watch); return ' t-' + part() + (t ? ' th-' + t.id : ''); },
    sky(s) {
      const t = theme(s);
      return '<div class="sky" aria-hidden="true"><i class="lum"></i>' +
        '<i class="stars">' + many(18, i => '<b style="left:' + (i * 53 % 97) + '%;top:' + (i * 29 % 60) + '%;animation-delay:-' + (i * 0.4 % 3).toFixed(1) + 's"></b>') + '</i>' +
        (t ? SCENE[t.id]() : '') + '</div>';
    }
  };
  /* a page left open: move on to evening or night colours */
  setInterval(() => {
    const h = document.querySelector(PLACES), p = part(); if (!h || h.classList.contains('t-' + p)) return;
    ['dawn', 'day', 'dusk', 'night'].forEach(x => h.classList.toggle('t-' + x, x === p));
  }, 60e3);
})();
