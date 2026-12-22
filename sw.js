/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan service worker: makes the shop installable and lets it open without a connection.
   - Pages, scripts and styles: network first, so every deploy shows up straight away; the saved copy is used
     only when the phone is offline.
   - Photos (img/): saved copy first, since their links change (?v=) whenever a photo changes.
   - Anything on another site (Supabase, Google Fonts, the mandi feed) is never touched: live data always comes
     straight from the network.
   Change VERSION to throw away every saved copy (normally not needed). */
const VERSION = 'v2';   // v2: drops copies saved before the sounds were removed
const CACHE = 'apnadukan-' + VERSION;
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'img/icons/icon-192.png', 'img/icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.indexOf('apnadukan-') === 0 && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const save = (req, res) => {
  if (res && res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.indexOf('/img/') >= 0) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => save(req, res))));
    return;
  }
  e.respondWith(fetch(req).then(res => save(req, res)).catch(() =>
    caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(hit =>
      hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
