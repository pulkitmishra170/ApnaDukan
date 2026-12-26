/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — order tracking, shared by the shop (customer tracker) and the back office (Online orders).
   Steps: Order placed → Packed → [Shipped, only for orders outside the city] → Out for delivery → Delivered.
   The shop confirms each step in Admin → Online orders: "Packed" and "Delivered" change the order's status,
   "Shipped" and "Out for delivery" are added to its history while the status stays "Packed".
   A step the shop hasn't confirmed yet is shown as an estimate worked out from the order time and its delivery zone. */
(function () {
  'use strict';
  const AD = window.AD;
  const HOUR = 3600e3, DAY = 24 * HOUR;
  const cfg = () => AD.db.settings();

  const isLive = o => o.status !== 'Delivered' && o.status !== 'Cancelled';
  const tOf = o => new Date(o.date).getTime();
  /* when the delivery clock starts: when the order was placed, or at opening time if the shop was closed (AD.clockStart) */
  const startOf = o => Math.max(tOf(o), +((o.delivery || {}).startAt) || 0);
  const hist = (o, k) => { const h = (o.history || []).find(x => x.s === k); return h ? h.at : null; };
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
  const fTime = ms => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const fDate = ms => new Date(ms).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const when = ms => sameDay(ms, Date.now()) ? fTime(ms) + ' today' : fDate(ms) + ', ' + fTime(ms);
  function ago(ms) {
    const m = Math.max(0, Math.floor((Date.now() - ms) / 60000));
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    const h = Math.floor(m / 60); if (h < 24) return h + ' hour' + (h > 1 ? 's' : '') + ' ago';
    const d = Math.floor(h / 24); return d + ' day' + (d > 1 ? 's' : '') + ' ago';
  }
  /* a span of time in words: "8 min", "2 h 5 min", "1 day 3 h" */
  function span(ms) {
    const m = Math.max(0, Math.round(ms / 60000));
    if (m < 60) return m + ' min';
    const h = Math.floor(m / 60);
    if (h < 24) return h + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
    const d = Math.floor(h / 24); return d + ' day' + (d > 1 ? 's' : '') + (h % 24 ? ' ' + (h % 24) + ' h' : '');
  }
  /* delivery window from the order's zone: "15 mins", "1–2 days", "3-6 days", "48 hours" */
  function etaRange(o) {
    const d = o.delivery || {}, s = cfg();
    if ((d.zone || 'local') === 'local') { const m = (parseFloat(d.eta) || +s.etaMins || 20) * 60e3; return { local: true, min: m, max: m }; }
    const txt = String(d.eta || (d.zone === 'state' ? s.stateEta : s.indiaEta) || '');
    const n = (txt.match(/\d+(\.\d+)?/g) || []).map(Number), unit = /hour|hr/i.test(txt) ? HOUR : DAY;
    const a = n[0] || 3, b = Math.max(a, n[1] || a);
    return { local: false, min: a * unit, max: b * unit, days: unit === DAY, a, b };
  }
  /* riders go out in the morning: 9 am on the first expected delivery day */
  const at9 = ms => { const d = new Date(ms); d.setHours(9, 0, 0, 0); return d.getTime(); };

  function plan(o) {
    const t0 = tOf(o), c0 = startOf(o), r = etaRange(o), now = Date.now(), st = o.status, wait = isLive(o) && now < c0;
    const packedAt = hist(o, 'Packed'), shipAt = hist(o, 'Shipped'), outAt = hist(o, 'Out for delivery'), delAt = hist(o, 'Delivered');
    const steps = r.local
      ? [['placed', 'Order placed', 'receipt', t0], ['packed', 'Packed', 'package', c0 + r.max / 4], ['out', 'Out for delivery', 'truck', c0 + r.max / 3], ['delivered', 'Delivered', 'home', c0 + r.max]]
      : [['placed', 'Order placed', 'receipt', t0], ['packed', 'Packed', 'package', t0 + Math.min(3 * HOUR, r.min * 0.15)], ['shipped', 'Shipped', 'truck', t0 + r.min * 0.4],
        ['out', 'Out for delivery', 'pin', r.days ? at9(t0 + r.min) : t0 + r.min], ['delivered', 'Delivered', 'home', t0 + r.max]];
    const confirmed = { placed: t0, packed: packedAt, shipped: shipAt || (outAt ? -1 : null), out: outAt, delivered: delAt };
    const list = steps.map(([k, label, icon, est]) => {
      let state = 'todo', at = null;
      if (st === 'Delivered') { state = 'done'; at = k === 'delivered' ? (delAt || est) : (confirmed[k] > 0 ? confirmed[k] : null); }
      else if (st === 'Cancelled') state = k === 'placed' || confirmed[k] ? 'done' : 'todo';
      else if (confirmed[k]) { state = 'done'; at = confirmed[k] > 0 ? confirmed[k] : null; }
      else if (k === 'packed') state = 'now';
      else if (k !== 'delivered' && st === 'Packed' && now >= est) state = 'est';
      return { k, label, icon, est, state, at };
    });
    if (st === 'Packed') { const nx = list.find(x => x.state === 'todo' || x.state === 'est'); if (nx && nx.state === 'todo') nx.state = 'now'; }
    const due = c0 + r.max, late = isLive(o) && now > due;
    const frac = k => { const x = list.find(y => y.k === k); return x ? (x.est - c0) / r.max : 0; };
    const f = (now - c0) / r.max;
    let prog;
    if (st === 'Delivered') prog = 1;
    else if (st === 'Cancelled') prog = 0;
    else if (st === 'Pending') prog = Math.min(f, frac('packed'));
    else {
      const floor = outAt ? frac('out') : shipAt ? frac('shipped') : frac('packed');
      const cap = outAt ? 0.97 : shipAt ? Math.max(frac('out'), 0.85) : 0.92;
      prog = Math.max(floor, Math.min(f, cap));
    }
    const cur = list.find(x => x.state === 'now');
    let head;
    if (st === 'Cancelled') { const ca = hist(o, 'Cancelled'); head = (o.cancelledBy === 'customer' ? 'You cancelled this order' : 'The shop cancelled this order') + (ca ? ' · ' + when(ca) : ''); }
    else if (st === 'Delivered') head = 'Delivered ' + (delAt ? when(delAt) : '') + (delAt && delAt <= due + 5 * 60e3 ? ' · on time' : '');
    else if (st === 'Pending' && wait) head = 'The shop is closed now. We pack your order when we open at ' + AD.clockText(c0);
    else if (st === 'Pending') head = r.local ? 'We’re packing your order' : 'We’re preparing your order';
    else if (outAt) head = 'Out for delivery, almost there';
    else if (shipAt) head = 'Shipped, on its way to ' + (AD.orderLoc(o).city || 'you');
    else head = r.local ? 'Packed, handing it to the rider' : 'Packed and ready to ship';
    return {
      t0, c0, wait, r, now, st, list, due, late, lateBy: late ? now - due : 0, delAt,
      prog: Math.max(0, Math.min(1, prog)), head,
      key: st + '|' + (cur ? cur.k : '') + '|' + late + '|' + wait + '|' + (o.history || []).length
    };
  }
  /* the big number in the customer tracker: a live countdown for city orders, days for the rest */
  function count(o, p) {
    if (p.st === 'Delivered') return { lbl: 'Delivered', val: fDate(p.delAt || p.due), sm: true };
    if (p.st === 'Cancelled') return { lbl: 'Status', val: 'Cancelled', sm: true };
    const left = p.due - p.now;
    if (p.r.local) {
      if (p.wait) return { lbl: 'Arriving by', val: AD.clockText(p.due), sm: true };
      if (left <= 0) return { lbl: 'Arriving', val: 'Any minute now', sm: true };
      const m = Math.floor(left / 60000), sec = Math.floor(left / 1000) % 60;
      return { lbl: 'Arriving in', val: String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0') };
    }
    const from = p.t0 + p.r.min;
    if (p.late) return { lbl: 'Expected', val: 'Any time now', sm: true };
    if (p.now >= from) return { lbl: 'Arriving', val: sameDay(p.due, p.now) ? 'Today' : 'By ' + fDate(p.due), sm: true };
    const d = Math.ceil((from - p.now) / DAY);
    return { lbl: 'Arriving in', val: p.r.days ? d + (p.r.b > p.r.a ? '–' + Math.ceil((p.due - p.now) / DAY) : '') + ' day' + (d > 1 || p.r.b > p.r.a ? 's' : '') : Math.ceil((from - p.now) / HOUR) + ' hours' };
  }
  /* the next step the shop can confirm for an order (admin button) */
  function nextStep(o) {
    if (o.status === 'Pending') return { s: 'Packed', label: 'Mark packed', icon: 'package' };
    if (o.status !== 'Packed') return null;
    const r = etaRange(o);
    if (!r.local && !hist(o, 'Shipped') && !hist(o, 'Out for delivery')) return { s: 'Shipped', label: 'Mark shipped', icon: 'truck', step: true };
    if (!hist(o, 'Out for delivery')) return { s: 'Out for delivery', label: 'Out for delivery', icon: r.local ? 'truck' : 'pin', step: true };
    return { s: 'Delivered', label: 'Mark delivered', icon: 'home' };
  }

  /* The shop's promise for city orders: if one takes longer than Settings → "free if late" minutes (30 by default),
     the whole order is free: nothing is collected, and anything already billed is refunded.
     The promise is stamped on the order when it is placed (o.promise), so changing the setting never touches older orders.
     Once the back office has applied it, the order carries lateFree {was, at} and its bill is already ₹0. */
  const lateMins = () => Math.max(0, +cfg().lateFreeMins || 0);
  const lateMinsFor = z => z.zone === 'local' ? lateMins() : 0;
  const promiseFor = z => lateMinsFor(z) ? Object.assign({ freeAfterMins: lateMinsFor(z) }, lateMax() ? { freeUpTo: lateMax() } : {}) : undefined;
  const lateMax = () => { const v = cfg().lateFreeMax; return v == null || v === '' ? 600 : Math.max(0, +v || 0); };   // 0 = no limit
  function lateFree(o) {
    if (!o || !o.t || o.status === 'Cancelled') return false;
    if (o.lateFree) return true;
    const lim = +((o.promise || {}).freeAfterMins) || 0;
    if (!lim) return false;
    const end = o.status === 'Delivered' ? hist(o, 'Delivered') : Date.now();
    return !!end && end - startOf(o) > lim * 60e3;
  }
  /* how much of a late order the shop waives: all of it, up to the limit stamped on the order when it was placed
     (Settings → "most a late order can be free", ₹600 by default). Orders placed before the limit existed have none. */
  const lateCap = o => Math.max(0, +((o && o.promise) || {}).freeUpTo || 0);
  const capped = o => { const cap = lateCap(o); return cap > 0 && (+o.t.total || 0) > cap; };
  /* the late order's new bill. Within the limit: ₹0 (a 100% discount, so GST is nil too).
     Over it: the delivery charge is dropped and the rest of the limit comes off the items as a bill discount,
     so GST is worked out on what the customer still pays. */
  const freeBill = o => {
    if (!capped(o)) return AD.computeBill(o.lines, { type: '%', val: 100 }, 0, !!o.t.inter);
    const off = Math.max(0, lateCap(o) - (+o.t.extra || 0));
    return AD.computeBill(o.lines, { type: '₹', val: off }, 0, !!o.t.inter);
  };
  /* the bill the customer actually pays */
  const payable = o => (o.lateFree || !lateFree(o)) ? o.t : freeBill(o);
  /* how much the customer is spared */
  const waived = o => o.lateFree ? +(o.lateFree.off != null ? o.lateFree.off : o.lateFree.was) || 0
    : lateFree(o) ? Math.max(0, (+o.t.total || 0) - freeBill(o).total) : 0;
  /* is the late order completely free (rather than ₹X off)? */
  const allFree = o => o.lateFree ? (o.lateFree.off == null || +o.lateFree.off >= +o.lateFree.was) : !capped(o);

  /* ---------- refunds ----------
     o.refund is the current one ({ amount, status: Due | Done }); earlier ones that were already paid back are kept in o.refunded.
     owe() adds money to give back without losing or repeating what was refunded before. */
  const refundsOf = o => ((o && o.refunded) || []).concat((o && o.refund) || []);
  const refundSum = o => AD.r2(refundsOf(o).reduce((a, r) => a + (+r.amount || 0), 0));
  function owe(o, amount, more) {
    amount = AD.r2(amount); if (!(amount > 0)) return {};
    const R = o.refund, now = Date.now();
    if (R && R.status !== 'Done') return { refund: Object.assign({}, R, more, { amount: AD.r2((+R.amount || 0) + amount) }) };
    return Object.assign({ refund: Object.assign({ amount, status: 'Due', at: now }, more) }, R ? { refunded: (o.refunded || []).concat(R) } : {});
  }
  /* one product (line i) taken out of an order → { line, lines, t, lateFree, refund }: the new bill and the money to give back.
     The delivery charge stays as it was: a smaller order never costs the customer more delivery. paid = what they paid online. */
  function withoutLine(o, i, paid) {
    const lines = o.lines.filter((l, j) => j !== i), inter = !!o.t.inter, bill = (l, x) => AD.computeBill(l, null, x, inter);
    let t = bill(lines, +o.t.extra || 0), late = o.lateFree;
    if (late) {                                              /* already free or part-free for being late: keep it so */
      const was = +late.was || 0, full = bill(lines, Math.max(0, AD.r2(was - bill(o.lines, 0).total)));
      t = freeBill(Object.assign({}, o, { lines, t: full }));
      late = Object.assign({}, late, { was: full.total, off: Math.max(0, AD.r2(full.total - t.total)) });
    }
    return { line: o.lines[i], lines, t, lateFree: late, refund: Math.max(0, AD.r2((+paid || 0) - t.total - refundSum(o))) };
  }

  AD.track = { refundsOf, refundSum, owe, withoutLine, HOUR, DAY, isLive, tOf, sameDay, fTime, fDate, when, ago, span, etaRange, plan, count, nextStep, hist, lateMins, lateMinsFor, promiseFor, lateMax, lateCap, lateFree, freeBill, payable, waived, allFree };
})();
