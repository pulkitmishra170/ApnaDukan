/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — admin: Sales report (Admin → Sales).
   Sales = GST bills issued in the period (counter bills and billed online orders), GST included, after discounts.
   Refunds, late-delivery waivers and money still to collect are in the accountant's audit export (Invoice history).
   TEST bills (sample data, demo mode) are left out unless "Include TEST" is ticked. */
(function () {
  'use strict';
  const AD = window.AD;
  const { esc, inr, num, dayKey } = AD;
  const ic = AD.icon;
  const DAY = 864e5;
  const F = { r: 'month', from: '', to: '', test: false };

  /* ---------- periods ---------- */
  const kd = (y, m, d) => dayKey(new Date(y, m, d));
  const keyDate = k => { const p = String(k).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  const addDays = (k, n) => { const d = keyDate(k); d.setDate(d.getDate() + n); return dayKey(d); };
  const span = (a, b) => Math.round((keyDate(b) - keyDate(a)) / DAY) + 1;
  function preset(r) {
    const d = new Date(), y = d.getFullYear(), m = d.getMonth(), t = dayKey();
    switch (r) {
      case 'today': return { from: t, to: t };
      case 'yday': { const k = kd(y, m, d.getDate() - 1); return { from: k, to: k }; }
      case '7': return { from: kd(y, m, d.getDate() - 6), to: t };
      case 'last': return { from: kd(y, m - 1, 1), to: kd(y, m, 0) };
      case 'fy': { const fy = m >= 3 ? y : y - 1; return { from: kd(fy, 3, 1), to: t }; }   /* Indian financial year: 1 April */
      default: return { from: kd(y, m, 1), to: t };
    }
  }
  const PRESETS = [['today', 'Today'], ['yday', 'Yesterday'], ['7', 'Last 7 days'], ['month', 'This month'], ['last', 'Last month'], ['fy', 'This financial year']];
  if (!F.from) Object.assign(F, preset(F.r));
  const fmtK = (k, o) => keyDate(k).toLocaleDateString('en-IN', o || { day: 'numeric', month: 'short', year: 'numeric' });
  const periodName = () => F.from === F.to ? fmtK(F.from, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : fmtK(F.from) + ' – ' + fmtK(F.to);

  /* ---------- the numbers ---------- */
  const ok = i => F.test || !i.demo;
  const inRange = (i, a, b) => { const k = dayKey(i.date); return k >= a && k <= b; };
  const prodOf = r => AD.db.getProduct(r.pid) || AD.db.products().find(p => p.sku && p.sku === r.sku) || null;
  const SOURCE = { POS: 'Counter (POS)', Online: 'Online orders' };
  function stats(a, b) {
    const bills = AD.db.invoices().filter(i => ok(i) && inRange(i, a, b));
    const S = { bills, sales: 0, n: bills.length, packs: 0, gst: 0, prod: {}, cat: {}, src: {}, mode: {}, hour: new Array(24).fill(0) };
    bills.forEach(i => {
      const t = i.t || {}, tot = +t.total || 0, h = new Date(i.date).getHours();
      S.sales += tot; S.hour[h] += tot;
      const sk = SOURCE[i.source] || i.source || 'Other';
      S.src[sk] = (S.src[sk] || 0) + tot;
      const mk = AD.invoice.modeName(i.payment && i.payment.mode);
      S.mode[mk] = (S.mode[mk] || 0) + tot;
      (t.rows || []).forEach(r => {
        const p = prodOf(r), key = (p && p.id) || r.pid || r.sku || r.name, net = +r.net || 0, q = +r.qty || 0;
        S.packs += q; S.gst += +r.tax || 0;
        const x = S.prod[key] || (S.prod[key] = { key, name: (p && p.name) || r.name, sku: (p && p.sku) || r.sku || '', unit: (p && p.unit) || r.unit || '', cat: p ? p.cat : '', sales: 0, packs: 0, units: 0, bills: new Set() });
        x.sales += net; x.packs += q; x.units += q * (+r.m || 1); x.bills.add(i.no);
        const c = p ? ((AD.catById(p.cat) || {}).name || p.cat) : 'Products no longer sold';
        S.cat[c] = (S.cat[c] || 0) + net;
      });
    });
    S.avg = S.n ? S.sales / S.n : 0;
    return S;
  }
  /* sales over time: by hour for one day, by day up to two months, else by month */
  function series(S, a, b) {
    const n = span(a, b);
    if (n === 1) {
      const pts = [];
      for (let h = 0; h < 24; h++) pts.push({ v: S.hour[h], tip: hourName(h) + '–' + hourName(h + 1), tick: h % 3 === 0 ? hourName(h) : '', n: S.bills.filter(i => new Date(i.date).getHours() === h).length });
      return { pts, unit: 'hour' };
    }
    const monthly = n > 62, map = new Map();
    for (let k = a; k <= b; k = monthly ? kd(keyDate(k).getFullYear(), keyDate(k).getMonth() + 1, 1) : addDays(k, 1)) {
      const d = keyDate(k), id = monthly ? d.getFullYear() + '-' + d.getMonth() : k;
      if (!map.has(id)) map.set(id, { v: 0, n: 0, d });
    }
    S.bills.forEach(i => { const d = new Date(i.date), id = monthly ? d.getFullYear() + '-' + d.getMonth() : dayKey(d); const x = map.get(id); if (x) { x.v += +i.t.total || 0; x.n++; } });
    const every = monthly ? 1 : n <= 10 ? 1 : n <= 31 ? 5 : 10;
    const pts = [...map.values()].map((x, j) => ({
      v: x.v, n: x.n,
      tip: monthly ? x.d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : x.d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
      tick: monthly ? x.d.toLocaleDateString('en-IN', { month: 'short' }) : (j % every === 0 ? (n <= 10 ? x.d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }) : String(x.d.getDate())) : '')
    }));
    return { pts, unit: monthly ? 'month' : 'day' };
  }
  const hourName = h => { h = h % 24; return (h % 12 || 12) + (h < 12 ? ' am' : ' pm'); };

  /* ---------- pieces ---------- */
  const trim0 = s => s.replace(/\.0(?=[^0-9])/, '');
  const compact = v => trim0(v >= 1e7 ? '₹' + (v / 1e7).toFixed(v >= 1e8 ? 0 : 1) + ' Cr' : v >= 1e5 ? '₹' + (v / 1e5).toFixed(v >= 1e6 ? 0 : 1) + ' L' : v >= 1e3 ? '₹' + (v / 1e3).toFixed(v >= 1e4 ? 0 : 1) + 'K' : '₹' + Math.round(v));
  const pct = (x, of) => of > 0 ? Math.round(x / of * 1000) / 10 : 0;
  /* a stat tile with its change against the period just before (arrow + sign, so it isn't colour alone) */
  function tile(label, val, now, before, sub, upGood) {
    let d = '';
    if (before != null) {
      if (!before && !now) d = '<small class="sl-d">Same as the ' + esc(prevName()) + '</small>';
      else if (!before) d = '<small class="sl-d">Nothing in the ' + esc(prevName()) + '</small>';
      else {
        const ch = (now - before) / before * 100, up = ch >= 0, good = upGood ? up : !up;
        d = '<small class="sl-d ' + (Math.abs(ch) < 0.5 ? '' : good ? 'up' : 'down') + '">' + (up ? '▲ +' : '▼ −') + Math.abs(ch).toFixed(Math.abs(ch) < 10 ? 1 : 0) + '% vs the ' + esc(prevName()) + '</small>';
      }
    }
    return '<div class="kpi sl-k"><span>' + esc(label) + '</span><b>' + val + '</b>' + d + (sub ? '<small>' + sub + '</small>' : '') + '</div>';
  }
  const prevName = () => { const n = span(F.from, F.to); return n === 1 ? 'day before' : n + ' days before'; };

  /* column chart: one series, one baseline, value shown only on the best column, average as a dashed reference line */
  function columns(id, se, label) {
    const pts = se.pts, max = Math.max(...pts.map(p => p.v), 0);
    if (!max) return '<p class="mut">No sales in this period.</p>';
    const top = niceMax(max), withSales = pts.filter(p => p.v > 0).length, avg = pts.reduce((a, p) => a + p.v, 0) / pts.length;
    const best = pts.reduce((bi, p, i) => p.v > pts[bi].v ? i : bi, 0);
    const avgName = 'Average per ' + se.unit;
    return '<div class="sl-chart" id="' + id + '" role="group" aria-label="' + esc(label) + '">' +
      '<div class="sl-y" aria-hidden="true"><span>' + compact(top) + '</span><span>' + compact(top / 2) + '</span><span>₹0</span></div>' +
      '<div class="sl-plot"><div class="sl-grid" aria-hidden="true"><i></i><i></i><i></i></div>' +
      '<div class="sl-cols" style="--n:' + pts.length + '">' +
      '<div class="sl-avg" style="bottom:' + (avg / top * 100).toFixed(2) + '%" aria-hidden="true"><span>Avg ' + inr(Math.round(avg)) + '<br>per ' + se.unit + '</span></div>' + pts.map((p, i) =>
        '<div class="sl-col" tabindex="0" data-tv="' + esc(inr(Math.round(p.v))) + '" data-tl="' + esc(p.tip + ' · ' + p.n + ' bill' + (p.n === 1 ? '' : 's')) + '" aria-label="' + esc(p.tip + ': ' + inr(Math.round(p.v)) + ', ' + p.n + ' bills') + '">' +
          (i === best && p.v ? '<em style="bottom:calc(' + (p.v / top * 100).toFixed(2) + '% + 4px)">' + compact(p.v) + '</em>' : '') + '<i style="height:' + (p.v / top * 100).toFixed(2) + '%"></i></div>').join('') + '</div>' +
      '<div class="sl-x" aria-hidden="true" style="--n:' + pts.length + '">' + pts.map(p => '<span>' + esc(p.tick) + '</span>').join('') + '</div></div></div>' +
      '<small class="mut">' + withSales + ' of ' + pts.length + ' ' + se.unit + 's had sales · best ' + esc(pts[best].tip) + ' (' + inr(Math.round(pts[best].v)) + ') · dashed line: ' + esc(avgName.toLowerCase()) + '</small>' +
      tableView(['When', 'Sales', 'Bills'], pts.map(p => [esc(p.tip), inr(Math.round(p.v)), p.n]));
  }
  const niceMax = v => { const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
  /* horizontal bars for a breakdown: value at the bar's end, share in the tooltip and the table */
  function hbars(obj, total, cls) {
    const list = Object.entries(obj).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    if (!list.length) return '<p class="mut">No sales in this period.</p>';
    const max = list[0][1];
    return '<div class="bars">' + list.map(x => '<div class="brow wide sl-h" tabindex="0" data-tv="' + esc(inr(Math.round(x[1]))) + '" data-tl="' + esc(x[0] + ' · ' + pct(x[1], total) + '% of sales') + '"><span>' + esc(x[0]) + '</span>' +
      '<span class="bar ' + (cls || '') + '"><i style="width:' + (x[1] / max * 100).toFixed(2) + '%"></i></span><b>' + inr(Math.round(x[1])) + '</b></div>').join('') + '</div>' +
      tableView(['', 'Sales', 'Share'], list.map(x => [esc(x[0]), inr(Math.round(x[1])), pct(x[1], total) + '%']));
  }
  const tableView = (head, rows) => '<details class="sl-tv"><summary>Show as a table</summary><div class="tbl-wrap"><table class="t"><thead><tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div></details>';
  const qtyText = x => {
    const u = x.unit, v = x.units;
    if (u === 'kg' || u === 'L') return num(Math.round(v * 100) / 100) + ' ' + u;
    return num(x.packs) + ' pack' + (x.packs === 1 ? '' : 's');
  };

  /* ---------- the view ---------- */
  function view(el) {
    const S = stats(F.from, F.to), n = span(F.from, F.to);
    const pTo = addDays(F.from, -1), P = stats(addDays(pTo, -(n - 1)), pTo);
    const se = series(S, F.from, F.to);
    const prods = Object.values(S.prod).sort((a, b) => b.sales - a.sales);
    /* lastSold across every bill, to say how long a product has gone without selling */
    const last = {};
    AD.db.invoices().filter(ok).forEach(i => (i.t.rows || []).forEach(r => { const p = prodOf(r); if (p && (!last[p.id] || i.date > last[p.id])) last[p.id] = i.date; }));
    const idle = AD.db.products().filter(p => p.stock > 0 && !S.prod[p.id]).map(p => ({ p, value: p.price * p.stock, last: last[p.id] })).sort((a, b) => b.value - a.value);
    const idleValue = idle.reduce((a, x) => a + x.value, 0);
    const busy = n > 1 ? S.hour.map((v, h) => ({ v, h })).filter(x => x.v > 0).sort((a, b) => b.v - a.v)[0] : null;
    const testN = AD.db.invoices().filter(i => i.demo && inRange(i, F.from, F.to)).length;

    el.innerHTML = '<div class="sl">' +
      '<div class="toolbar sl-bar" role="group" aria-label="Period">' + PRESETS.map(p => '<button type="button" class="btn sm ' + (F.r === p[0] ? '' : 'ghost') + '" data-act="sl-range" data-r="' + p[0] + '" aria-pressed="' + (F.r === p[0]) + '">' + p[1] + '</button>').join('') +
        '<span class="sl-dates"><label class="sl-date">From <input class="in" type="date" id="sl-from" value="' + F.from + '" max="' + dayKey() + '" data-change="sl-date"></label>' +
        '<label class="sl-date">To <input class="in" type="date" id="sl-to" value="' + F.to + '" max="' + dayKey() + '" data-change="sl-date"></label></span>' +
        '<label class="toggle"><input type="checkbox" id="sl-test"' + (F.test ? ' checked' : '') + ' data-change="sl-test"><span>Include TEST bills' + (testN ? ' (' + testN + ')' : '') + '</span></label>' +
        '<button type="button" class="btn ghost sm" data-act="sl-csv">' + ic('download', 16) + ' Export CSV</button></div>' +
      '<p class="sl-period"><b>' + esc(periodName()) + '</b> <span class="mut">· ' + n + ' day' + (n === 1 ? '' : 's') + ' · compared with the ' + esc(prevName()) + '</span></p>' +
      '<div class="kpis">' +
        tile('Sales', inr(Math.round(S.sales)), S.sales, P.sales, 'GST included, after discounts', true) +
        tile('Bills', num(S.n, 0), S.n, P.n, S.n ? Math.round(S.n / n * 10) / 10 + ' a day' : '', true) +
        tile('Average bill', inr(Math.round(S.avg)), S.avg, P.n ? P.avg : 0, '', true) +
        tile('Items sold', num(S.packs, 0), S.packs, P.packs, 'packs and loose items', true) +
        tile('GST collected', inr(Math.round(S.gst)), S.gst, null, 'in these sales · details in Invoice history', true) +
      '</div>' +
      '<section class="panel"><h3>Sales by ' + se.unit + '</h3>' + columns('sl-time', se, 'Sales by ' + se.unit + ', ' + periodName()) + '</section>' +
      '<div class="cols">' +
        '<section class="panel"><h3>Counter or online</h3>' + hbars(S.src, S.sales) + '</section>' +
        '<section class="panel"><h3>How customers paid</h3>' + hbars(S.mode, S.sales, 'amb') + '</section>' +
        '<section class="panel"><h3>By category</h3>' + hbars(S.cat, S.sales) + '</section>' +
        (n > 1 ? '<section class="panel"><h3>Busiest time of day</h3>' + (busy ? '<p class="sl-big">' + hourName(busy.h) + '–' + hourName(busy.h + 1) + '</p><small class="mut">' + inr(Math.round(busy.v)) + ' of sales in that hour across the period. Keep the counter staffed then.</small>' +
          columns('sl-hours', { pts: S.hour.map((v, h) => ({ v, n: S.bills.filter(i => new Date(i.date).getHours() === h).length, tip: hourName(h) + '–' + hourName(h + 1), tick: h % 3 === 0 ? hourName(h) : '' })), unit: 'hour' }, 'Sales by hour of the day') : '<p class="mut">No sales in this period.</p>') + '</section>' : '') +
      '</div>' +
      '<section class="panel"><h3>Best sellers <span class="mut">' + prods.length + ' product' + (prods.length === 1 ? '' : 's') + ' sold</span></h3>' +
        (prods.length ? '<div class="tbl-wrap"><table class="t sl-t"><thead><tr><th>#</th><th>Product</th><th>Sold</th><th>Bills</th><th>Sales</th><th>Share</th></tr></thead><tbody>' +
          prods.slice(0, 15).map((x, i) => '<tr><td>' + (i + 1) + '</td><td><b>' + esc(x.name) + '</b><small class="mut"> ' + esc(x.sku) + '</small></td><td>' + esc(qtyText(x)) + '</td><td>' + x.bills.size + '</td><td><b>' + inr(Math.round(x.sales)) + '</b></td>' +
            '<td><span class="sl-share"><i style="width:' + pct(x.sales, prods[0].sales) + '%"></i></span> ' + pct(x.sales, S.sales) + '%</td></tr>').join('') + '</tbody></table></div>' +
          (prods.length > 15 ? '<small class="mut">Top 15 shown. Export CSV for every product.</small>' : '') : '<p class="mut">No sales in this period.</p>') + '</section>' +
      '<section class="panel"><h3>In stock but not selling <span class="mut">' + idle.length + ' product' + (idle.length === 1 ? '' : 's') + ' · ' + inr(Math.round(idleValue)) + ' of stock at selling price</span></h3>' +
        '<p class="mut sm">No sales in this period. Consider an offer, a better photo or details, or ordering less next time.</p>' +
        (idle.length ? '<div class="tbl-wrap"><table class="t sl-t"><thead><tr><th>Product</th><th>In stock</th><th>Stock value</th><th>Last sold</th></tr></thead><tbody>' +
          idle.slice(0, 15).map(x => '<tr><td><b>' + esc(x.p.name) + '</b><small class="mut"> ' + esc(x.p.sku) + '</small></td><td>' + num(x.p.stock) + ' ' + esc(x.p.unit) + '</td><td>' + inr(Math.round(x.value)) + '</td><td>' +
            (x.last ? esc(AD.fmtDate(x.last)) + ' <small class="mut">(' + Math.floor((Date.now() - new Date(x.last)) / DAY) + ' days ago)</small>' : '<span class="mut">Never</span>') + '</td></tr>').join('') + '</tbody></table></div>' +
          (idle.length > 15 ? '<small class="mut">The 15 with the most money tied up are shown. Export CSV for all of them.</small>' : '')
          : '<p class="ok-msg">' + ic('checkCircle', 18) + ' Every product in stock sold at least once.</p>') + '</section>' +
      '<p class="mut sm">Sales are the GST bills issued in the period: counter bills and online orders once they are billed. Refunds, late-delivery waivers and money still to collect are in the audit export in <a href="#admin-invoices">Invoice history</a>.' +
        (F.test || !testN ? '' : ' ' + testN + ' TEST bill' + (testN === 1 ? ' is' : 's are') + ' left out.') + '</p>' +
      '</div><div class="sl-tip" id="sl-tip" role="tooltip" hidden><b></b><small></small></div>';
    tips(el);
  }

  /* one tooltip for every column and bar: value first, then what it is. Also on keyboard focus. */
  function tips(el) {
    if (el.dataset.slTips) return;   // bound once: the report redraws inside the same element
    el.dataset.slTips = '1';
    const tipEl = () => el.querySelector('#sl-tip');
    const show = t => {
      const tip = tipEl(); if (!tip) return;
      tip.querySelector('b').textContent = t.dataset.tv; tip.querySelector('small').textContent = t.dataset.tl; tip.hidden = false;
      const bar = t.querySelector('.sl-col > i'), r = (bar && bar.offsetHeight ? bar : t).getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      tip.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
      tip.style.top = (r.top - h - 8 < 8 ? r.bottom + 8 : r.top - h - 8) + 'px';
    };
    const hide = () => { const tip = tipEl(); if (tip) tip.hidden = true; };
    const at = e => { const t = e.target.closest && e.target.closest('.sl [data-tv]'); return t && el.contains(t) ? t : null; };
    el.addEventListener('pointerover', e => { const t = at(e); if (t) show(t); });
    el.addEventListener('pointerout', e => { const t = at(e); if (t && !t.contains(e.relatedTarget)) hide(); });
    el.addEventListener('focusin', e => { const t = at(e); if (t) show(t); else hide(); });
    el.addEventListener('focusout', hide);
    window.addEventListener('scroll', hide, { passive: true });
  }

  function exportCsv() {
    const S = stats(F.from, F.to), prods = Object.values(S.prod).sort((a, b) => b.sales - a.sales);
    const rows = [['ApnaDukan sales by product', periodName() + (F.test ? ' (TEST bills included)' : '')], [],
      ['SKU', 'Product', 'Category', 'Packs sold', 'Quantity', 'Unit', 'Bills', 'Sales (Rs, GST incl.)', 'Share of sales %']];
    prods.forEach(x => rows.push([x.sku, x.name, (AD.catById(x.cat) || {}).name || x.cat || 'Products no longer sold', x.packs, Math.round(x.units * 1000) / 1000, x.unit, x.bills.size, Math.round(x.sales * 100) / 100, pct(x.sales, S.sales)]));
    rows.push([], ['', 'Total', '', S.packs, '', '', S.n + ' bills', Math.round(S.sales * 100) / 100, 100], []);
    rows.push(['In stock but not sold in this period'], ['SKU', 'Product', 'Category', 'In stock', 'Unit', 'Stock value (Rs, selling price)']);
    AD.db.products().filter(p => p.stock > 0 && !S.prod[p.id]).forEach(p => rows.push([p.sku, p.name, (AD.catById(p.cat) || {}).name || p.cat, p.stock, p.unit, Math.round(p.price * p.stock * 100) / 100]));
    AD.csv(rows, 'apnadukan-sales-' + F.from + '-to-' + F.to + '.csv');
  }

  const redraw = () => { const el = document.getElementById('aview'); if (el) view(el); };
  AD.sales = { view };
  Object.assign(AD.actions, {
    'sl-range': el => { F.r = el.dataset.r; Object.assign(F, preset(F.r)); redraw(); },
    'sl-date': () => {
      let a = document.getElementById('sl-from').value, b = document.getElementById('sl-to').value;
      if (!a || !b) return;
      if (a > b) { const t = a; a = b; b = t; }
      if (span(a, b) > 3 * 366) { AD.ui.toast('Pick at most three years at a time', 'warn'); return; }
      Object.assign(F, { r: 'custom', from: a, to: b }); redraw();
    },
    'sl-test': el => { F.test = el.checked; redraw(); },
    'sl-csv': exportCsv
  });
})();
