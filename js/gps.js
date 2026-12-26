/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan: live GPS of the delivery boy (shop and back office side; his own page is rider.html + js/rider.js).
   - link(no):  back office only. The private link staff send to the delivery boy of one order. A new delivery boy gets a new link.
   - where(o):  his last position, for the customer who placed that order, only while it is out for delivery:
                { lat, lng, acc (metres), age (seconds) }, or null.
   Only the last position is kept, never a trail; it is deleted when the order is delivered, cancelled or given to someone else.
   Live mode: functions rider_link / rider_ping / rider_where in supabase-setup.sql.
   Offline mode: kept in this browser only, so it works for trying it out on one computer, not on his phone. */
(function () {
  'use strict';
  const AD = window.AD, LOCAL = 'apnadukan-rider';   /* outside the app's storage prefix: a new position must not redraw every open page */
  const read = () => { try { return JSON.parse(localStorage.getItem(LOCAL)) || {}; } catch (e) { return {}; } };
  const write = v => { try { localStorage.setItem(LOCAL, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } };
  const out = o => o.status === 'Packed' && !!AD.track.hist(o, 'Out for delivery');

  async function link(no) {
    const o = AD.db.getOrder(no); if (!o || !o.rider) throw new Error('Assign a delivery boy first.');
    let key;
    if (AD.cloud.on) key = await AD.cloud.riderLink(no);
    else {
      const all = read();
      Object.keys(all).forEach(n => { const x = AD.db.getOrder(n); if (!x || !AD.track.isLive(x)) delete all[n]; });   /* finished orders */
      if (!all[no] || all[no].phone !== o.rider.phone) all[no] = { key: Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''), phone: o.rider.phone };
      write(all); key = all[no].key;
    }
    /* after the #: browsers never send that part to any server, so the key stays out of server logs */
    return new URL('rider.html', location.href.split('#')[0]).href.split('?')[0] + '#' + encodeURIComponent(no) + '/' + key;
  }
  async function where(o) {
    if (!out(o)) return null;
    if (AD.cloud.on) return AD.cloud.riderWhere(o);
    const x = read()[o.no];
    return x && x.at && o.rider && x.phone === o.rider.phone ? { lat: x.lat, lng: x.lng, acc: x.acc, age: (Date.now() - x.at) / 1000 } : null;
  }
  AD.gps = { link, where };
})();
