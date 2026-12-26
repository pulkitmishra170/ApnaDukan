/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan: the map on the customer's tracking page, for city orders.
   It shows the warehouse, the customer's pincode area and, once the order is out for delivery, the delivery boy:
   - his real GPS position while he shares it from his phone (js/gps.js), marked "live", or how long ago it was;
   - otherwise a place worked out from when he left and the usual ride time, marked "estimated". The page always says which one it is.
   Map: Leaflet 1.9.4, a pinned copy (js/vendor/leaflet-1.9.4.js, SHA-256 db49d009c841f5ca34a888c96511ae936fd9f5533e90d8b2c4d57596f4e5641a,
   identical on unpkg and jsDelivr), loaded only when a tracking page opens. Map pictures come from OpenStreetMap, whose
   credit must stay visible. Only the area being looked at is requested: no name, address or order number is sent. */
(function () {
  'use strict';
  const AD = window.AD, T = AD.track, { esc } = AD, ic = AD.icon;
  const FRESH = 45, OLD = 300, EVERY = 8000;           /* seconds a GPS position counts as live, then as "last seen"; how often we ask (ms) */
  let lib = null, map = null, rider = null, from = null, to = null, fix = null, asked = 0, seenIn = '';
  const isOut = o => o.status === 'Packed' && !!T.hist(o, 'Out for delivery');
  /* ask where he is; when that fails, the last answer just gets older */
  function ask(o) {
    if (!isOut(o) || document.hidden || Date.now() - asked < EVERY) return;
    asked = Date.now();
    AD.gps.where(o).then(p => { fix = p ? { no: o.no, lat: p.lat, lng: p.lng, at: Date.now() - p.age * 1000 } : null; tick(o); }, () => {});
  }
  /* { at: [lat, lng], tag, gps } of the delivery boy now, or null when there is nothing to show */
  function place(o, x) {
    if (!isOut(o)) return null;
    const age = fix && fix.no === o.no ? (Date.now() - fix.at) / 1000 : Infinity;
    if (age <= OLD) return { at: [fix.lat, fix.lng], gps: age <= FRESH ? 'live' : 'old', tag: age <= FRESH ? ' · live' : ' · ' + Math.max(1, Math.round(age / 60)) + ' min ago' };
    if (sameSpot(x)) return null;                      /* the warehouse is in the customer's own area: no way to estimate along */
    const f = along(o, x.hub), a = x.hub.xy, b = x.xy;
    return { at: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], gps: '', tag: ' (estimated)' };
  }
  const sameSpot = x => Math.abs(x.hub.xy[0] - x.xy[0]) + Math.abs(x.hub.xy[1] - x.xy[1]) < 0.004;
  function load() {
    return lib || (lib = new Promise((ok, no) => {
      const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'css/leaflet.css'; document.head.appendChild(c);
      const s = document.createElement('script'); s.src = 'js/vendor/leaflet-1.9.4.js'; s.onload = ok;
      s.onerror = () => { lib = null; no(new Error('map')); }; document.head.appendChild(s);
    }));
  }
  const info = o => {
    if (o.status === 'Cancelled' || !T.etaRange(o).local) return null;
    const l = AD.orderLoc(o), hub = AD.hubFor(l.pin, AD.db.settings(), l.area);
    return hub ? { pin: l.pin, xy: AD.placeXY(l.pin, l.area), hub } : null;
  };
  /* how far along the way he should be: never "arrived" until the shop confirms it */
  const along = (o, h) => {
    const out = T.hist(o, 'Out for delivery');
    return o.status === 'Delivered' ? 1 : out ? Math.min(0.95, (Date.now() - out) / (h.ride * 60e3)) : 0;
  };
  function note(o, x) {
    const h = x.hub, p = place(o, x);
    const who = o.rider ? o.rider.name : 'The delivery boy';
    if (o.status === 'Delivered') return 'Delivered from our ' + h.label + '.';
    if (isOut(o)) return who + ' is on the way from our ' + h.label + '. ' + (!p ? 'You will see him on the map when he shares his live location.' : p.gps === 'live' ? 'You see his live GPS position.'
      : p.gps ? 'This is where his phone’s GPS last was; it isn’t sending just now.' : 'His place on the map is an estimate from when he left, not GPS.');
    if (o.status === 'Packed') return who + ' collects your order from our ' + h.label + '.';
    return 'Your order is packed at our ' + h.label + ', the nearest one to you.';
  }
  /* the box in the tracking page (empty for orders without a map) */
  function box(o) {
    const x = info(o); if (!x) return '';
    return '<div class="box tk-mapbox"><div id="tk-map" class="tk-map" role="img" aria-label="Map from our ' + esc(x.hub.label) + ' to your area"></div>' +
      '<p class="mut sm">' + ic('pin', 14) + ' <span id="tk-map-note">' + esc(note(o, x)) + '</span>' +
      (o.status === 'Delivered' ? '' : ' About ' + x.hub.km.toFixed(1) + ' km, a ride of about ' + Math.round(x.hub.ride) + ' minutes.') +
      ' The circle is roughly your area, not your exact address.</p></div>';
  }
  const pinIcon = (cls, icon, text) => window.L.divIcon({ className: 'mk ' + cls, html: '<span>' + ic(icon, 18) + '</span><b>' + esc(text) + '</b>', iconSize: [36, 36], iconAnchor: [18, 18] });
  function draw(o) {
    if (map) { map.remove(); map = rider = null; }
    asked = 0; seenIn = '';
    const x = info(o); if (!x || !document.getElementById('tk-map')) return;
    load().then(() => {
      const el = document.getElementById('tk-map'); if (!el || el.dataset.no) return;
      el.dataset.no = o.no;
      const L = window.L;
      to = x.xy; from = x.hub.xy;
      map = L.map(el, { scrollWheelZoom: false, zoomAnimation: false, fadeAnimation: false });
      map.attributionControl.setPrefix(false);
      const area = L.circle(to, { radius: 700, color: '#15803D', weight: 2, fillOpacity: 0.12 });
      map.fitBounds(L.latLng(to).toBounds(1400).extend(from), { padding: [28, 28] });
      area.addTo(map);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' }).addTo(map);
      if (!sameSpot(x)) {
        L.polyline([from, to], { color: '#2563eb', weight: 4, opacity: 0.8, dashArray: '8 8' }).addTo(map);
        L.marker(to, { icon: pinIcon('mk-home', 'home', 'Your area'), interactive: false }).addTo(map);
      }
      L.marker(from, { icon: pinIcon('mk-hub', 'store', x.hub.name), interactive: false }).addTo(map);
      tick(o);
    }).catch(e => { console.error(e); const el = document.getElementById('tk-map'); if (el) el.hidden = true; });   /* the rest of the page works without it */
  }
  /* every second: move the delivery boy, and say whether it is GPS or an estimate */
  function tick(o) {
    const el = document.getElementById('tk-map'); if (!map || !el || el.dataset.no !== o.no) return;
    ask(o);
    const x = info(o), p = x && place(o, x);
    const n = document.getElementById('tk-map-note'), text = x ? note(o, x) : ''; if (n && n.textContent !== text) n.textContent = text;
    if (!p) { if (rider) { rider.remove(); rider = null; } return; }
    const tag = (o.rider ? o.rider.name.split(' ')[0] : 'Rider') + p.tag;
    if (!rider) { rider = window.L.marker(p.at, { zIndexOffset: 1000, interactive: false }); rider.tag = null; }
    rider.setLatLng(p.at);
    if (rider.tag !== tag) { rider.tag = tag; rider.setIcon(pinIcon('mk-rider' + (p.gps === 'live' ? ' mk-live' : ''), 'truck', tag)); }
    if (!map.hasLayer(rider)) rider.addTo(map);
    /* the first GPS position may be off the map: zoom out once, then leave the map to the customer */
    if (p.gps && seenIn !== o.no) { seenIn = o.no; if (!map.getBounds().contains(p.at)) map.fitBounds(window.L.latLngBounds([from, to, p.at]), { padding: [36, 36] }); }
  }
  AD.map = { box, draw, tick, along };
})();
