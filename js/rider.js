/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan: the delivery boy's page (rider.html#ORD-2026-0001/key). Opened from the private link the shop sends him.
   He sees where the order goes and shares his location by pressing a button; nothing is sent before that.
   It stops when he presses Stop, closes the page, or the shop marks the order delivered.
   A phone gives a web page its location only while the page is open on screen, so the screen is kept awake. */
(function () {
  'use strict';
  const C = window.AD_CONFIG || {}, live = !!(C.supabaseUrl && C.supabaseKey), LOCAL = 'apnadukan-rider';
  const EVERY = 6000, GOOD = 300;                       /* send at most every 6 s; ignore positions vaguer than 300 m */
  const $ = id => document.getElementById(id);
  const m = /^#([^/]+)\/([0-9a-f]{32})$/.exec(location.hash) || [], no = m[1] ? decodeURIComponent(m[1]) : '', key = m[2] || '';
  let watch = null, timer = 0, fix = null, sent = 0, sentAt = 0, busy = false, lock = null, state = '';

  /* → { state: wait (not sent out yet) | out | done | bad, name, phone, address } */
  async function ping(p) {
    if (live) {
      const r = await fetch(C.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/rider_ping', {
        method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.supabaseKey },
        body: JSON.stringify({ p_no: no, p_key: key, p_lat: p ? p.lat : null, p_lng: p ? p.lng : null, p_acc: p ? p.acc : null })
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }
    const all = JSON.parse(localStorage.getItem(LOCAL) || '{}'), x = all[no];
    const o = JSON.parse(localStorage.getItem('apnadukan.v1.orders') || '[]').find(i => i.no === no);
    if (!x || x.key !== key || !o || !o.rider || o.rider.phone !== x.phone) return { state: 'bad' };
    if (o.status === 'Delivered' || o.status === 'Cancelled') { delete all[no]; localStorage.setItem(LOCAL, JSON.stringify(all)); return { state: 'done' }; }
    const isOut = (o.history || []).some(h => h.s === 'Out for delivery');
    if (p && isOut) { Object.assign(x, p, { at: Date.now() }); localStorage.setItem(LOCAL, JSON.stringify(all)); }
    return { state: isOut ? 'out' : 'wait', name: o.customer.name, phone: o.customer.phone, address: o.customer.address };
  }

  function show(r) {
    if (r.state === 'bad' && (state === 'out' || state === 'wait' || state === 'done')) r = { state: 'done' };   /* the database removes the link once the order is over */
    state = r.state;
    const over = state === 'done' || state === 'bad';
    $('job').hidden = $('share').hidden = over; $('over').hidden = !over;
    if (over) {
      stop();
      $('name').textContent = $('addr').textContent = ''; $('call').removeAttribute('href'); $('maps').removeAttribute('href');
      $('over').textContent = state === 'done' ? 'This delivery is over for you: it was delivered, cancelled or given to someone else. Your location is no longer shared. Thank you!' : 'This link doesn’t work any more. Ask the shop for a new one.';
      return;
    }
    $('no').textContent = no; $('name').textContent = r.name || ''; $('addr').textContent = r.address || '';
    $('call').href = 'tel:+91' + String(r.phone || '').replace(/\D/g, '').slice(-10);
    $('maps').href = 'https://www.google.com/maps/dir/?api=1&travelmode=two-wheeler&destination=' + encodeURIComponent(r.address || '');
    paint();
  }
  function paint(err) {
    const on = watch !== null;
    $('go').hidden = on; $('stop').hidden = !on;
    $('st').className = err ? 'st bad' : on && state === 'out' && sentAt ? 'st on' : 'st';
    $('st').textContent = err || (!on ? 'Your location is NOT shared.'
      : state === 'wait' ? 'Ready. Sharing starts when the shop marks this order “Out for delivery”.'
      : !fix ? 'Finding your location…'
      : sentAt ? 'The customer can see where you are. Last sent ' + Math.round((Date.now() - sentAt) / 1000) + ' s ago.' : 'Sending your location…');
  }

  async function tick() {
    if (busy) return; busy = true;
    try {
      const f = fix && fix.t !== sent ? fix : null;
      if (watch !== null && !f && (!fix || Date.now() - fix.t > 15000)) navigator.geolocation.getCurrentPosition(got, () => {}, { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 });   /* standing still: ask again */
      const r = await ping(watch !== null ? f : null);
      if (f && r.state === 'out') { sent = f.t; sentAt = Date.now(); }
      show(r);
    } catch (e) { paint('No internet connection. Trying again…'); }
    busy = false;
  }
  function got(p) {
    if (watch === null) return;
    if (p.coords.accuracy > GOOD) { if (!fix) paint('The GPS signal is weak. Go outdoors or switch on “Precise location”.'); return; }
    fix = { lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5), acc: Math.round(p.coords.accuracy), t: Date.now() };
    if (!sentAt) tick();
  }
  async function awake() { try { if (watch !== null && !document.hidden && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch (e) { /* not allowed, e.g. low battery */ } }
  function start() {
    if (watch !== null) return;
    if (!navigator.geolocation) { paint('This browser can’t share a location. Open the link in Chrome or Safari.'); return; }
    fix = null; sent = sentAt = 0;
    watch = navigator.geolocation.watchPosition(got, e => {
      if (e.code === 1) { stop(); paint('Location is blocked. Allow it for this site in the browser’s settings, then press the button again.'); }
      else if (!fix) paint('Can’t find your location. Switch on GPS on your phone.');
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    awake(); paint();
  }
  function stop() {
    if (watch !== null) navigator.geolocation.clearWatch(watch);
    watch = null; fix = null; sentAt = 0;
    if (lock) { lock.release().catch(() => {}); lock = null; }
    paint();
  }

  $('go').addEventListener('click', start);
  $('stop').addEventListener('click', stop);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { awake(); if (no) tick(); } });
  window.addEventListener('hashchange', () => location.reload());
  if (!no) { show({ state: 'bad' }); return; }
  tick(); timer = setInterval(() => { if (state === 'done' || state === 'bad') clearInterval(timer); else tick(); }, EVERY);
  setInterval(() => { if (watch !== null && sentAt && !$('st').classList.contains('bad')) paint(); }, 1000);
})();
