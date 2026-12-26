/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan: daily TEST orders for showing the shop or training staff (back office only).
   They appear only while demo mode is on and "Daily TEST orders" is ticked, never when the shop is online (Supabase).
   - 3 a day, each with 3 to 5 different products that are really in the inventory, under made-up names with no phone number.
   - Numbered TEST-2026-0001, stamped demo + auto. They never take stock, can't become a GST bill, and so never reach the sales reports.
   - Switching either one off removes them all, and only them. The back office must be open: nothing runs on a closed computer.
   Sample orders, one for each stamp a bill can have, are made when staff press "Show bill stamps" in Shop settings. Same rules; they need only demo mode. */
(function () {
  'use strict';
  const AD = window.AD, DAY = 864e5, KEEP = 30;
  const TIMES = [9 * 60 + 20, 13 * 60 + 5, 18 * 60 + 40], TOOK = 13;      /* minutes after midnight; minutes until delivered */
  const FIRST = ['Asha', 'Rohan', 'Sneha', 'Amit', 'Pooja', 'Kiran', 'Neha', 'Sagar', 'Priya', 'Nikhil', 'Swati', 'Omkar'];
  const LAST = ['Patil', 'Jadhav', 'Kulkarni', 'Shinde', 'More', 'Pawar', 'Joshi', 'Kale', 'Gaikwad', 'Deshpande'];
  const PLACES = [['Kothrud', '411038'], ['Aundh', '411007'], ['Baner', '411045'], ['Hadapsar', '411028'], ['Viman Nagar', '411014'], ['Camp', '411001']];
  const pick = l => l[Math.floor(Math.random() * l.length)];
  const on = s => !!(s.demoMode && s.demoDaily) && !(AD.cloud && AD.cloud.on);

  function lines() {
    const left = AD.db.products().filter(p => p.stock > 0 && !AD.isExpired(p)), out = [], want = 3 + Math.floor(Math.random() * 3);
    while (left.length && out.length < want) {
      const p = left.splice(Math.floor(Math.random() * left.length), 1)[0], v = AD.vOf(p, 0);
      if (v.m > p.stock) continue;
      out.push({ pid: p.id, vi: 0, sku: p.sku, name: p.name, label: v.l, m: v.m, unit: p.unit, qty: v.m * 2 <= p.stock && Math.random() < 0.4 ? 2 : 1, price: AD.vPrice(p, 0), mrp: AD.vMrp(p, 0), gst: p.gst, disc: { type: '%', val: 0 } });
    }
    return out.length > 2 ? out : null;
  }
  function make(at, slot, s) {
    const l = lines(); if (!l) return null;
    const pl = pick(PLACES), sub = l.reduce((a, x) => a + x.price * x.qty, 0), end = at + TOOK * 6e4;
    return {
      id: AD.uid(), no: AD.db.nextNo('TEST'), date: new Date(at).toISOString(), kind: 'order', source: 'Online',
      customer: { name: pick(FIRST) + ' ' + pick(LAST), phone: '', address: 'TEST address, ' + pl[0] + ', Pune, Maharashtra, India – ' + pl[1], pincode: pl[1], area: pl[0], city: 'Pune', state: 'Maharashtra' },
      lines: l, t: AD.computeBill(l, null, sub >= +s.freeAbove ? 0 : +s.deliveryFee), payment: { mode: 'COD' },
      delivery: { zone: 'local', label: 'Express · ' + s.city, eta: s.etaMins + ' mins', etaLong: 'in about ' + s.etaMins + ' minutes' },
      status: 'Delivered', history: [{ s: 'Pending', at }, { s: 'Packed', at: at + 3 * 6e4 }, { s: 'Out for delivery', at: at + 5 * 6e4 }, { s: 'Delivered', at: end }],
      invoiceNo: null, demo: true, auto: slot
    };
  }
  /* one sample order for each way a bill can be stamped */
  const CASES = [
    ['Paid at the door', 'Cash on delivery, delivered', { word: 'PAID', cls: 'paid', name: 'Green' }, now => ({})],
    ['Paid online', 'UPI payment confirmed by the shop', { word: 'PAID', cls: 'paid', name: 'Green' }, now => ({ payment: { mode: 'UPI-Online', status: 'Paid', at: now - 50 * 6e4, paidAt: now - 48 * 6e4 } })],
    ['Not paid yet', 'Waiting for the customer’s UPI payment', null, now => ({ status: 'Pending', date: new Date(now).toISOString(), history: [{ s: 'Pending', at: now }], payment: { mode: 'UPI-Online', status: 'Awaiting' }, delivery: { zone: 'state', label: 'Standard', eta: '1–2 days', etaLong: 'in 1–2 days' } })],
    ['Cancelled and refunded', 'Paid online, cancelled, money sent back', { word: 'REFUNDED', cls: 'refunded', name: 'Blue' }, now => ({ status: 'Cancelled', cancelledBy: 'shop', cancelReason: 'Sample', history: [{ s: 'Pending', at: now - 50 * 6e4 }, { s: 'Cancelled', at: now - 40 * 6e4, by: 'shop' }], payment: { mode: 'UPI-Online', status: 'Paid', at: now - 50 * 6e4, paidAt: now - 48 * 6e4 }, refund: { status: 'Done', at: now - 40 * 6e4, doneAt: now - 30 * 6e4 } })],
    ['Cancelled, nothing was paid', 'Cash on delivery, cancelled before delivery', { word: 'CANCELLED', cls: 'cancelled', name: 'Red' }, now => ({ status: 'Cancelled', cancelledBy: 'customer', cancelReason: 'Sample', history: [{ s: 'Pending', at: now - 50 * 6e4 }, { s: 'Cancelled', at: now - 40 * 6e4, by: 'customer' }] })]
  ];
  CASES.push(['One product cancelled', 'Paid online; the money for that product was sent back', { word: 'PAID', cls: 'paid', name: 'Green' }, (now, o) => {
    const paid = o.t.total, x = AD.track.withoutLine(o, 0, paid);
    return { lines: x.lines, t: x.t, payment: { mode: 'UPI-Online', status: 'Paid', amount: paid, at: now - 50 * 6e4, paidAt: now - 48 * 6e4 },
      cancelled: [Object.assign({}, x.line, { at: now - 46 * 6e4, by: 'shop', why: 'Out of stock', refund: x.refund })], refund: { amount: x.refund, status: 'Done', items: true, at: now - 46 * 6e4, doneAt: now - 30 * 6e4 } };
  }]);
  const isSample = o => /^stamp#/.test(o.auto || '');
  /* → [{ title, note, stamp, no }], or null when demo mode is off, the shop is online or there is no stock to show */
  function samples() {
    const s = AD.db.settings();
    if (!s.demoMode || (AD.cloud && AD.cloud.on)) return null;
    const find = i => AD.db.orders().find(o => o.auto === 'stamp#' + i);
    if (!CASES.every((c, i) => find(i))) {
      const now = Date.now(), made = CASES.map((c, i) => {
        const o = make(now - 50 * 6e4, 'stamp#' + i, s); if (!o) return null;
        Object.assign(o, c[3](now, o));
        if (o.payment.mode === 'UPI-Online' && o.payment.amount == null) o.payment.amount = o.t.total;
        if (o.refund && o.refund.amount == null) o.refund.amount = o.t.total;
        return o;
      });
      if (made.includes(null)) return null;
      AD.db.set('orders', made.concat(AD.db.orders().filter(o => !isSample(o))).sort((a, b) => new Date(b.date) - new Date(a.date)));
    }
    return CASES.map((c, i) => ({ title: c[0], note: c[1], stamp: c[2], no: find(i).no }));
  }
  /* bring the TEST orders in line with the settings: remove them, or add the ones due so far today */
  function sync() {
    if (AD.cloud && AD.cloud.on) return;
    const s = AD.db.settings(), now = Date.now();
    AD.db.forget('orders');                                   /* another tab may have added them already */
    const all = AD.db.orders(), keep = all.filter(o => !o.auto || (isSample(o) ? s.demoMode : on(s) && now - new Date(o.date) < KEEP * DAY)), add = [];
    if (on(s)) {
      const d = new Date(); d.setHours(0, 0, 0, 0);
      const day = AD.dayKey(d), done = AD.db.get('demoDone', []);   /* survives "Clear demo", so cleared ones don't come straight back */
      TIMES.forEach((m, i) => {
        const at = d.getTime() + m * 6e4, slot = day + '#' + i;
        if (now < at + TOOK * 6e4 || done.includes(slot)) return;
        const o = make(at, slot, s); if (o) { add.push(o); done.push(slot); }
      });
      if (add.length) AD.db.set('demoDone', done.filter(x => x.startsWith(day)));
    } else AD.db.del('demoDone');
    if (!add.length && keep.length === all.length) return;
    AD.db.set('orders', add.concat(keep).sort((a, b) => new Date(b.date) - new Date(a.date)));
    if (AD.db.session()) AD.admin.refresh(AD.db.NS + 'orders');
  }
  AD.demo = { sync, samples };
  setTimeout(() => { sync(); setInterval(sync, 60e3); }, 1500);
})();
