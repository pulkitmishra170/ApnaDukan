/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — install the shop as an app on the home screen (PWA).
   - Registers sw.js (only on https:// or localhost: a page opened as a file can't be installed).
   - Chrome, Edge and Samsung Internet on Android and computers offer their own install prompt: we hold it and show
     it when the customer taps "Install the app" (top banner, footer, My account).
   - iPhone and iPad Safari have no prompt, so the same button shows the steps: Share → Add to Home Screen.
   - Once installed (the app is open on its own, without the browser), every install button hides itself. */
(function () {
  'use strict';
  const AD = window.AD;
  const esc = AD.esc, ic = AD.icon;
  const HIDE_DAYS = 14;   // "not now" on the banner hides it for this long
  let deferred = null;    // the browser's install prompt, kept until the customer asks for it

  const standalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  const ua = navigator.userAgent || '';
  const ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const iosSafari = ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
  const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';

  /* 'installed' | 'prompt' (the browser can install it now) | 'ios' (show the Safari steps) | 'manual' (other browsers: menu steps) | 'off' */
  function state() {
    if (standalone()) return 'installed';
    if (!secure) return 'off';
    if (deferred) return 'prompt';
    if (ios) return 'ios';
    return 'manual';
  }
  const canOffer = () => { const s = state(); return s !== 'installed' && s !== 'off'; };

  async function install() {
    const s = state();
    if (s === 'prompt') {
      const e = deferred; deferred = null;
      try {
        await e.prompt();   // refused (for example not from a real tap): fall through to the written steps
        const r = await e.userChoice;
        if (r && r.outcome === 'accepted') hideBar(); else changed();
      } catch (er) { steps(); }
      return;
    }
    if (s === 'installed') { AD.ui.toast('You are already using the ApnaDukan app'); return; }
    steps();
  }

  /* how to install where the browser has no prompt (or it was already used up) */
  function steps() {
    const list = ios ? (iosSafari ?
        ['Tap the <b>Share</b> button ' + share + ' at the bottom (iPad: top right) of Safari.', 'Scroll down and tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>. ApnaDukan appears on your home screen like any other app.'] :
        ['Open this page in <b>Safari</b>: only Safari can add apps to the home screen on iPhone and iPad.', 'Tap <b>Share</b> ' + share + ', then <b>Add to Home Screen</b>, then <b>Add</b>.'])
      : ['Open your browser’s menu (<b>⋮</b> at the top right in Chrome, <b>…</b> in Edge).', 'Tap <b>Install app</b> or <b>Add to Home screen</b>.', 'Tap <b>Install</b>. ApnaDukan opens from your home screen or app list.'];
    AD.ui.modal({
      title: 'Install the ApnaDukan app',
      body: '<div class="pwa-steps"><img src="img/icons/icon-192.png" alt="" width="72" height="72"><p>Order in a tap from your home screen. The app opens on its own, without the browser, and works even on a weak connection.</p>' +
        '<ol>' + list.map(x => '<li>' + x + '</li>').join('') + '</ol><p class="mut sm">It’s free and takes almost no space. Nothing to download from an app store.</p></div>',
      foot: '<button type="button" class="btn" data-close>Got it</button>'
    });
  }
  const share = '<svg class="pwa-share" viewBox="0 0 24 24" width="16" height="16" aria-label="Share" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

  /* ---------- the banner at the top of the shop ---------- */
  const isShop = () => document.body.dataset.app !== 'admin';
  const hiddenUntil = () => +(AD.db.get('pwaHideUntil', 0)) || 0;
  function showBar() {
    if (!isShop() || !canOffer() || state() === 'manual' || Date.now() < hiddenUntil() || document.getElementById('pwa-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'pwa-bar'; bar.className = 'pwa-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Install the app');
    bar.innerHTML = '<img src="img/icons/icon-192.png" alt="" width="40" height="40"><div><b>Get the ApnaDukan app</b><small>Order in a tap from your home screen</small></div>' +
      '<button type="button" class="btn sm" data-act="pwa-install">' + ic('download', 16) + ' Install</button>' +
      '<button type="button" class="icon-btn sm" data-act="pwa-later" aria-label="Not now">' + ic('x', 16) + '</button>';
    document.body.insertBefore(bar, document.body.firstChild);
  }
  function hideBar() { const b = document.getElementById('pwa-bar'); if (b) b.remove(); }
  /* tell the shop to redraw its install buttons */
  function changed() {
    const on = canOffer();
    document.querySelectorAll('[data-pwa-offer]').forEach(el => { el.hidden = !on; });
    document.dispatchEvent(new CustomEvent('ad-pwa'));
  }

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; changed(); showBar(); });
  window.addEventListener('appinstalled', () => { deferred = null; hideBar(); changed(); try { AD.ui.toast('ApnaDukan app installed. Find it on your home screen.'); } catch (er) { /* not ready */ } });

  if ('serviceWorker' in navigator && secure) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* the shop works without it */ }); });
  }
  /* iPhone has no install event: offer the steps a few seconds after the page opens */
  if (iosSafari) setTimeout(showBar, 4000);

  AD.pwa = { state, canOffer, install, steps };
  Object.assign(AD.actions || (AD.actions = {}), {
    'pwa-install': () => install(),
    'pwa-later': () => { AD.db.set('pwaHideUntil', Date.now() + HIDE_DAYS * 864e5); hideBar(); }
  });
})();
