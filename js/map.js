/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan: the map on the customer's tracking page, for city orders.
   It shows the warehouse, the customer's pincode area and, once the order is out for delivery, the delivery boy.
   His position is worked out from the time he left and the usual ride time. It is NOT GPS, and the page says so.
   Map: Leaflet 1.9.4, a pinned copy (js/vendor/leaflet-1.9.4.js, SHA-256 db49d009c841f5ca34a888c96511ae936fd9f5533e90d8b2c4d57596f4e5641a,
   identical on unpkg and jsDelivr), loaded only when a tracking page opens. Map pictures come from OpenStreetMap, whose
   credit must stay visible. Only the area being looked at is requested: no name, address or order number is sent. */
(function () {
  'use strict';
  const AD = window.AD, T = AD.track, { esc } = AD, ic = AD.icon;
  let lib = null, map = null, rider = null, from = null, to = null;
  function load() {
    return lib || (lib = new Promise((ok, no) => {
      const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'css/leaflet.css'; document.head.appendChild(c);
      const s = document.createElement('script'); s.src = 'js/vendor/leaflet-1.9.4.js'; s.onload = ok;
      s.onerror = () => { lib = null; no(new Error('map')); }; document.head.appendChild(s);
    }));
  }
  const info = o => {
    if (o.status === 'Cancelled' || !T.etaRange(o).local) return null;
    const pin = AD.orderLoc(o).pin, hub = AD.hubFor(pin, AD.db.settings());
    return hub ? { pin, hub } : null;
  };
  /* how far along the way he should be: never "arrived" until the shop confirms it */
  const along = (o, h) => {
    const out = T.hist(o, 'Out for delivery');
    return o.status === 'Delivered' ? 1 : out ? Math.min(0.95, (Date.now() - out) / (h.ride * 60e3)) : 0;
  };
  function note(o, h) {
    const who = o.rider ? o.rider.name : 'The delivery boy';
    if (o.status === 'Delivered') return 'Delivered from our ' + h.label + '.';
    if (T.hist(o, 'Out for delivery')) return who + ' is on the way from our ' + h.label + '. His place on the map is an estimate from when he left, not GPS.';
    if (o.status === 'Packed') return who + ' collects your order from our ' + h.label + '.';
    return 'Your order is packed at our ' + h.label + ', the nearest one to you.';
  }
  /* the box in the tracking page (empty for orders without a map) */
  function box(o) {
    const x = info(o); if (!x) return '';
    return '<div class="box tk-mapbox"><div id="tk-map" class="tk-map" role="img" aria-label="Map from our ' + esc(x.hub.label) + ' to your area"></div>' +
      '<p class="mut sm">' + ic('pin', 14) + ' ' + esc(note(o, x.hub)) +
      (o.status === 'Delivered' ? '' : ' About ' + x.hub.km.toFixed(1) + ' km, a ride of about ' + Math.round(x.hub.ride) + ' minutes.') +
      ' The circle is your pincode area, not your exact address.</p></div>';
  }
  const pinIcon = (cls, icon, text) => window.L.divIcon({ className: 'mk ' + cls, html: '<span>' + ic(icon, 18) + '</span><b>' + esc(text) + '</b>', iconSize: [36, 36], iconAnchor: [18, 18] });
  function draw(o) {
    if (map) { map.remove(); map = rider = null; }
    const x = info(o); if (!x || !document.getElementById('tk-map')) return;
    load().then(() => {
      const el = document.getElementById('tk-map'); if (!el || el.dataset.no) return;
      el.dataset.no = o.no;
      const L = window.L;
      to = AD.pinXY(x.pin); from = AD.pinXY(x.hub.pin);
      map = L.map(el, { scrollWheelZoom: false, zoomAnimation: false, fadeAnimation: false });
      map.attributionControl.setPrefix(false);
      const area = L.circle(to, { radius: 700, color: '#15803D', weight: 2, fillOpacity: 0.12 });
      map.fitBounds(L.latLng(to).toBounds(1400).extend(from), { padding: [28, 28] });
      area.addTo(map);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' }).addTo(map);
      if (x.hub.pin !== x.pin) {
        L.polyline([from, to], { color: '#2563eb', weight: 4, opacity: 0.8, dashArray: '8 8' }).addTo(map);
        L.marker(to, { icon: pinIcon('mk-home', 'home', 'Your area'), interactive: false }).addTo(map);
      }
      L.marker(from, { icon: pinIcon('mk-hub', 'store', x.hub.name), interactive: false }).addTo(map);
      tick(o);
    }).catch(e => { console.error(e); const el = document.getElementById('tk-map'); if (el) el.hidden = true; });   /* the rest of the page works without it */
  }
  /* every second: move the delivery boy along the way. When the warehouse is in the customer's own area there is no way to show. */
  function tick(o) {
    if (!map || !document.getElementById('tk-map')) return;
    const x = info(o); if (!x || x.hub.pin === x.pin || o.status === 'Delivered' || !T.hist(o, 'Out for delivery')) return;
    const f = along(o, x.hub), at = [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f];
    if (rider) rider.setLatLng(at);
    else rider = window.L.marker(at, { icon: pinIcon('mk-rider', 'truck', (o.rider ? o.rider.name.split(' ')[0] : 'Rider') + ' (estimated)'), zIndexOffset: 1000, interactive: false }).addTo(map);
  }
  AD.map = { box, draw, tick, along };
})();
