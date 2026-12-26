/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — admin: low-stock alerts and the reorder list.
   A product needs attention when it is
     - out:  nothing left;
     - low:  below its alert level (its own "Low-stock alert below", else Shop settings → Low-stock alert below);
     - soon: still above the level, but at its recent selling speed it runs out within Shop settings → "Warn this many days
             before" (3 by default).
   Selling speed = units sold in the last 14 days (GST bills, plus online orders not billed yet; TEST records only count
   while demo mode is on).
   Suggested order = enough for "Order enough for" days of sales (7 by default) on top of the alert level.
   Alerts show in the back office: a bar on every page, a count on Inventory, a pop-up when an item newly drops low, and,
   if switched on for this computer, a desktop notification. */
(function () {
  'use strict';
  const AD = window.AD;
  const { esc, num, inr } = AD;
  const ic = AD.icon;
  const DAY = 864e5, WINDOW = 14;
  const cfg = () => AD.db.settings();
  const warnDays = () => { const v = cfg().stockDays; return v === '' || v == null || isNaN(+v) ? 3 : +v; };   // 0 turns the "runs out soon" warning off
  const coverDays = () => +cfg().reorderDays || 7;

  const level = p => { const v = +p.reorderAt; return v > 0 ? v : (+cfg().lowStock || 10); };
  /* units sold per product in the last 14 days */
  function rates() {
    const since = Date.now() - WINDOW * DAY, sold = {}, skip = r => r.auto || (r.demo && !cfg().demoMode);   // TEST records count only while demo mode is on
    const add = (pid, u) => { if (pid) sold[pid] = (sold[pid] || 0) + u; };
    AD.db.invoices().forEach(i => { if (skip(i) || new Date(i.date).getTime() < since) return; ((i.t && i.t.rows) || []).forEach(r => add(r.pid, (+r.qty || 0) * (+r.m || 1))); });
    AD.db.orders().forEach(o => { if (skip(o) || o.invoiceNo || o.status === 'Cancelled' || new Date(o.date).getTime() < since) return; (o.lines || []).forEach(l => add(l.pid, (+l.qty || 0) * (+l.m || 1))); });
    const out = {}; Object.keys(sold).forEach(k => { out[k] = sold[k] / WINDOW; });
    return out;
  }
  const roundUp = (v, unit) => unit === 'kg' || unit === 'L' ? Math.ceil(v * 2) / 2 : Math.ceil(v);
  function info(p, R) {
    const s = cfg(), lv = level(p), rate = (R || rates())[p.id] || 0, stock = +p.stock || 0;
    const daysLeft = rate > 0 ? stock / rate : null;
    const state = stock <= 0 ? 'out' : stock < lv ? 'low' : (daysLeft != null && daysLeft <= warnDays() && warnDays() > 0) ? 'soon' : 'ok';
    const target = Math.max(lv * 2, rate * coverDays() + lv);
    return { p, level: lv, rate, daysLeft, state, suggest: Math.max(0, roundUp(target - stock, p.unit)) };
  }
  /* out of stock first; then whatever runs out soonest at its selling speed; then low items that aren't selling, emptiest first */
  const urgency = x => x.state === 'out' ? -1 : x.daysLeft != null ? x.daysLeft : 1e6 + x.p.stock / x.level;
  /* everything that needs attention, most urgent first */
  function list() {
    const R = rates();
    return AD.db.products().map(p => info(p, R)).filter(x => x.state !== 'ok')
      .sort((a, b) => urgency(a) - urgency(b));
  }
  const daysText = x => x.daysLeft == null ? (x.p.stock <= 0 ? 'Out now' : 'No sales') : x.daysLeft < 1 ? 'Less than a day' : '~' + Math.floor(x.daysLeft) + ' day' + (Math.floor(x.daysLeft) === 1 ? '' : 's');
  const rateText = x => x.rate ? num(Math.round(x.rate * 10) / 10) + ' ' + x.p.unit + '/day' : '—';
  const STATE = { out: ['out', 'Out of stock'], low: ['low', 'Low stock'], soon: ['soon', 'Runs out soon'] };
  const pill = x => '<span class="pill ' + STATE[x.state][0] + '">' + STATE[x.state][1] + '</span>';

  /* ---------- the bar at the top of every back-office page ---------- */
  function bar() {
    const L = list(); if (!L.length) return '';
    if (AD.db.get('stockBarHidden', '') === AD.dayKey() + ':' + L.length) return '';   // hidden for today, until the count changes
    const n = k => L.filter(x => x.state === k).length, out = n('out'), low = n('low'), soon = n('soon');
    const parts = [out && '<b>' + out + '</b> out of stock', low && '<b>' + low + '</b> running low', soon && '<b>' + soon + '</b> may run out within ' + warnDays() + ' days'].filter(Boolean);
    return '<div class="st-bar ' + (out ? 'hot' : '') + '" role="status">' + ic('alert', 18) + '<span>' + parts.join(' · ') + '</span>' +
      '<button type="button" class="btn sm" data-act="st-list">' + ic('list', 16) + ' Reorder list</button>' +
      '<button type="button" class="icon-btn sm" data-act="st-hide" aria-label="Hide until tomorrow">' + ic('x', 16) + '</button></div>';
  }

  /* ---------- the reorder list ---------- */
  function reorderModal() {
    const L = list(), when = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const notifyOn = AD.db.get('stockNotify', false) && 'Notification' in window && Notification.permission === 'granted';
    const m = AD.ui.modal({
      title: 'Reorder list', wide: true,
      body: L.length ? '<p class="mut sm">Suggested amounts cover ' + coverDays() + ' days of sales on top of each alert level (selling speed from the last ' + WINDOW + ' days). Change any amount before you send the list.</p>' +
        '<div class="tbl-w"><table class="t st-t"><thead><tr><th>Product</th><th>Status</th><th>In stock</th><th>Alert below</th><th>Sells</th><th>Lasts</th><th>Order</th></tr></thead><tbody>' +
        L.map(x => '<tr><td><b>' + esc(x.p.name) + '</b><small class="mut"> ' + esc(x.p.sku) + '</small></td><td>' + pill(x) + '</td><td>' + num(x.p.stock) + ' ' + esc(x.p.unit) + '</td><td>' + num(x.level) + '</td><td>' + rateText(x) + '</td><td>' + daysText(x) + '</td>' +
          '<td><span class="st-q"><input class="cell-in" type="number" min="0" step="' + (x.p.unit === 'kg' || x.p.unit === 'L' ? '0.5' : '1') + '" value="' + x.suggest + '" data-id="' + x.p.id + '" aria-label="Amount to order of ' + esc(x.p.name) + '"> ' + esc(x.p.unit) + '</span></td></tr>').join('') +
        '</tbody></table></div>' +
        '<div class="st-notify">' + ic('alert', 16) + '<span>' + (notifyOn ? 'Desktop alerts are on for this computer: you’ll get a notification when an item drops low, even in another tab.' : 'Get a desktop notification on this computer when an item drops low, even while you’re in another tab.') + '</span>' +
        '<button type="button" class="btn ghost sm" data-act="st-notify">' + (notifyOn ? 'Turn off' : 'Turn on') + '</button></div>'
        : '<p class="ok-msg">' + ic('checkCircle', 18) + ' Nothing to reorder: every item is above its alert level and won’t run out in the next ' + warnDays() + ' days.</p>',
      foot: L.length ? '<button type="button" class="btn ghost" data-act="st-csv">' + ic('download', 16) + ' CSV</button><button type="button" class="btn ghost" data-act="st-copy">' + ic('file', 16) + ' Copy list</button>' +
        '<a class="btn" id="st-wa" target="_blank" rel="noopener" href="#">' + ic('send', 16) + ' Send on WhatsApp</a>' : '<button type="button" class="btn" data-close>Close</button>'
    });
    const wa = m.el.querySelector('#st-wa');
    const sync = () => { if (wa) wa.href = 'https://wa.me/?text=' + encodeURIComponent(text(m.el, when)); };
    m.el.addEventListener('input', sync); sync();
    return m;
  }
  /* the amounts as typed in the reorder list (only rows with something to order) */
  const picked = el => [...el.querySelectorAll('.st-t input[data-id]')].map(i => ({ p: AD.db.getProduct(i.dataset.id), q: parseFloat(i.value) || 0 })).filter(x => x.p && x.q > 0);
  function text(el, when) {
    const rows = picked(el);
    return cfg().shopName + ' reorder list, ' + when + ':\n' + rows.map(x => '• ' + x.p.name + ': ' + num(x.q) + ' ' + x.p.unit).join('\n') + (rows.length ? '' : '(nothing selected)');
  }

  /* ---------- new alerts: pop-up, and desktop notification if switched on ---------- */
  function check() {
    const now = list().filter(x => x.state === 'out' || x.state === 'low');
    const seen = AD.db.get('stockSeen', null), ids = now.map(x => x.p.id);
    AD.db.set('stockSeen', ids);
    if (!seen) return;   // first visit on this computer: remember, don't announce everything at once
    const fresh = now.filter(x => !seen.includes(x.p.id));
    if (!fresh.length) return;
    const msg = fresh.slice(0, 3).map(x => x.p.name + (x.state === 'out' ? ' is out of stock' : ' is low: ' + num(x.p.stock) + ' ' + x.p.unit + ' left')).join(' · ') + (fresh.length > 3 ? ' · and ' + (fresh.length - 3) + ' more' : '');
    AD.ui.toast(msg, 'warn');
    if (AD.db.get('stockNotify', false) && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification('Stock alert: ' + cfg().shopName, { body: msg, tag: 'apnadukan-stock', icon: 'img/icons/icon-192.png' }); } catch (e) { /* not supported here */ }
    }
  }

  /* redraw the bar and the Inventory count in place, and announce new alerts (back office only) */
  const count = L => L.filter(x => x.state !== 'soon').length;
  function badge() {
    const n = count(list());
    document.querySelectorAll('a.nav-i[href="#admin-inventory"]').forEach(a => {
      let b = a.querySelector('.bd'); if (!n) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('i'); b.className = 'bd hot'; a.appendChild(b); }
      b.textContent = n; b.title = n + ' item' + (n === 1 ? '' : 's') + ' low or out of stock';
    });
  }
  function refresh() {
    const view = document.getElementById('aview'); if (!view || !document.body.classList.contains('admin')) return;
    const old = document.querySelector('.st-bar'), html = bar();
    if (old) { if (html) old.outerHTML = html; else old.remove(); }
    else if (html) view.insertAdjacentHTML('beforebegin', html);
    badge(); check();
  }
  window.addEventListener('ad:products', refresh);
  /* the shop open in another tab on this computer (an online order, say) */
  window.addEventListener('storage', e => { if (e.key === AD.db.NS + 'products') { AD.db.forget('products'); refresh(); } });

  AD.stock = { level, info, list, rates, bar, badge, refresh, check, daysText, rateText, pill, reorderModal };
  Object.assign(AD.actions, {
    'st-list': () => reorderModal(),
    'st-hide': () => { AD.db.set('stockBarHidden', AD.dayKey() + ':' + list().length); const b = document.querySelector('.st-bar'); if (b) b.remove(); },
    'st-copy': el => {
      const t = text(el.closest('.modal'), new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }));
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => AD.ui.toast('Reorder list copied: paste it into a message to your supplier'),
        () => AD.ui.toast('Couldn’t copy here. Use Send on WhatsApp or CSV instead.', 'warn'));
    },
    'st-csv': el => {
      const rows = [['SKU', 'Product', 'Status', 'In stock', 'Unit', 'Alert below', 'Sells per day', 'Lasts', 'Order']];
      const q = {}; picked(el.closest('.modal')).forEach(x => { q[x.p.id] = x.q; });
      list().forEach(x => rows.push([x.p.sku, x.p.name, STATE[x.state][1], x.p.stock, x.p.unit, x.level, Math.round(x.rate * 10) / 10, daysText(x), q[x.p.id] || 0]));
      AD.csv(rows, 'apnadukan-reorder-' + AD.dayKey() + '.csv');
    },
    'st-notify': async el => {
      if (AD.db.get('stockNotify', false)) { AD.db.set('stockNotify', false); AD.ui.toast('Desktop alerts turned off on this computer'); }
      else if (!('Notification' in window)) { AD.ui.toast('This browser can’t show desktop notifications', 'warn'); return; }
      else {
        const r = await Notification.requestPermission();
        if (r !== 'granted') { AD.ui.toast('Notifications are blocked for this site. Allow them in the browser’s site settings, then try again.', 'warn'); return; }
        AD.db.set('stockNotify', true); AD.ui.toast('Desktop alerts are on for this computer');
      }
      const m = el.closest('.modal-w'); if (m) { const top = AD.ui.top(); if (top) top.close(); }
      reorderModal();
    }
  });
})();
