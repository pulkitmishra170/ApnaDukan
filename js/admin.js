/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — admin: login, dashboard, POS billing desk, inventory & live prices, online orders, customer complaints, invoice history, settings */
(function () {
  'use strict';
  const AD = window.AD;
  const { $, $$, esc, inr, num, r2, r3 } = AD;
  const ic = AD.icon;
  const cfg = () => AD.db.settings();

  const NAV = [
    ['dashboard', 'Dashboard', 'chart'], ['sales', 'Sales Report', 'trend'], ['pos', 'POS Billing', 'receipt'], ['inventory', 'Inventory & Prices', 'package'],
    ['orders', 'Online Orders', 'truck'], ['complaints', 'Complaints', 'chat'], ['invoices', 'Invoice History', 'file'], ['settings', 'Shop Settings', 'settings']
  ];
  const TITLES = { dashboard: 'Dashboard', sales: 'Sales report', pos: 'POS billing desk', inventory: 'Inventory & live prices', orders: 'Online orders', complaints: 'Customer complaints', invoices: 'Invoice history', settings: 'Shop settings' };
  const hashFor = t => t === 'dashboard' ? '#admin' : '#admin-' + t;
  let tab = 'dashboard';
  const F = { inv: { q: '', cat: 'all', low: false }, ord: 'all', cmp: 'open', loc: { st: '', city: '', area: '' }, ih: { q: '', from: '', to: '', src: 'all' } };

  /* ======================= LOGIN ======================= */
  /* offline mode keeps no built-in login: the first visit on a device creates the owner's own */
  const needSetup = () => !AD.cloud.on && !AD.db.get('adminCred', null);
  function renderLogin() {
    if (AD.db.session() && !needSetup()) { location.hash = '#admin'; return; }
    const setup = needSetup();
    document.body.className = 'login-page';
    const s = cfg();
    $('#app').innerHTML = '<div class="login"><div class="login-art' + AD.season.classes(s) + '">' + AD.season.sky(s) +
      '<a class="logo light" href="index.html"><span class="logo-mark">' + ic('store', 22) + '</span><span class="logo-t"><b>' + AD.brand(s.shopName) + '</b><small>' + esc(s.tagline) + '</small></span></a>' +
      '<div><h1>Run the whole dukan from one screen</h1><ul class="feat">' +
      [['receipt', 'Counter billing with automatic CGST + SGST'], ['zap', 'Change today’s prices and stock, live on the website'], ['truck', 'Turn online orders into GST bills in one click'], ['printer', 'Thermal 80 mm and A4 invoices']].map(f => '<li>' + ic(f[0], 20) + f[1] + '</li>').join('') +
      '</ul></div><small>' + (AD.cloud.on ? 'Live: orders, stock and bills sync across all your devices.' : 'All data is saved in this browser on this computer.') + '</small></div>' +
      /* glass look: js/glass.js, css/styles.css */
      '<div class="login-f glass-ui glass-bg"><form class="login-card glass-card" data-submit="login" novalidate>' +
      '<div class="login-top"><a href="index.html" class="back">' + ic('arrowLeft', 16) + ' Go to the shop</a></div>' +
      (setup ? '<div><h2>Set up your admin login</h2><p class="mut">First time on this computer: choose the email and password that will open the back office here.</p></div>'
        : '<div><h2>Admin login</h2><p class="mut">For the shop owner and staff only. Customers log in on the shop page.</p></div>') +
      '<label class="f">Email<input id="lg-email" class="in" type="email" autocomplete="username" required></label>' +
      '<label class="f">' + (setup ? 'New password' : 'Password') + '<span class="pw"><input id="lg-pw" class="in" type="password" autocomplete="' + (setup ? 'new' : 'current') + '-password" required>' +
      '<button type="button" class="pw-t" data-act="pw-toggle" aria-label="Show password">' + ic('eye', 18) + '</button></span></label>' +
      (setup ? '<label class="f">Repeat password<input id="lg-pw2" class="in" type="password" autocomplete="new-password" required></label>' +
        '<p class="mut sm">At least 8 characters, with letters and numbers. Keep it safe: it is stored only as a hash on this computer.</p>' : '') +
      '<div class="err" id="lg-err" role="alert"></div>' +
      '<button class="btn block big" type="submit">' + ic('lock', 18) + (setup ? ' Create admin login' : ' Log in') + '</button></form></div></div>';
    setTimeout(() => { const e = $('#lg-email'); if (e) e.focus(); }, 30);
  }
  /* ---- login safety on this device ----
     After 5 wrong passwords in a row the login waits 1 minute, then 2, 4, 8… (at most 30) after each further miss.
     In live mode Supabase also limits sign-in attempts on its side. */
  const LOCK_AFTER = 5, LOCK_BASE = 60e3, LOCK_MAX = 30 * 60e3;
  const lockLeft = () => { const f = AD.db.get('loginFail', null); return f && f.until > Date.now() ? f.until - Date.now() : 0; };
  function noteFail() {
    const f = AD.db.get('loginFail', null) || { n: 0 };
    f.n++;
    if (f.n >= LOCK_AFTER) f.until = Date.now() + Math.min(LOCK_MAX, LOCK_BASE * Math.pow(2, f.n - LOCK_AFTER));
    AD.db.set('loginFail', f);
  }
  const clearFails = () => AD.db.del('loginFail');
  const lockMsg = ms => 'Too many wrong passwords. Please wait ' + (ms > 90e3 ? Math.ceil(ms / 60e3) + ' minutes' : Math.ceil(ms / 1e3) + ' seconds') + ' and try again.';

  /* ---- automatic log-out after 5 minutes without use, at any time of day (a shared counter computer stays safe) ----
     While logged out, new and late order alerts (js/due.js) don't show.
     The last activity is kept outside the app's storage prefix, so other tabs don't re-render on every click. */
  const IDLE_MS = 5 * 60e3, SEEN = 'apnadukan-admin-seen';
  let seenAt = 0;
  const seen = () => { const t = Date.now(); if (t - seenAt > 5e3) { seenAt = t; try { localStorage.setItem(SEEN, String(t)); } catch (e) { /* ignore */ } } };
  const lastSeen = () => { try { return +localStorage.getItem(SEEN) || 0; } catch (e) { return seenAt; } };
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(ev => document.addEventListener(ev, seen, { capture: true, passive: true }));
  if (!lastSeen()) seen();                                   /* first run of this version: start counting from now */
  /* true when the session has been idle too long; then it logs out and shows the login */
  function idleOut() {
    if (!AD.db.session() || Date.now() - Math.max(lastSeen(), seenAt) < IDLE_MS) return false;
    AD.ui.closeAll();
    AD.db.logout();
    location.hash = '#login';
    AD.ui.toast('You were logged out after 5 minutes without use.');
    return true;
  }
  setInterval(() => {
    const h = (location.hash || '').slice(1); if (h !== 'admin' && h.indexOf('admin-') !== 0) return;
    if (idleOut()) return;
    /* a login lasts 12 hours at most: renew it (about once an hour) while the back office is in use, so nobody is logged out mid-bill */
    const s = AD.db.session(); if (s && s.exp - Date.now() < 11 * 3600e3) AD.db.login(s.email);
  }, 5e3);

  function doLogin() {
    const email = $('#lg-email').value.trim().toLowerCase(), pw = $('#lg-pw').value, err = $('#lg-err');
    const shake = () => { const card = $('.login-card'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); };
    const welcome = () => { clearFails(); seenAt = 0; seen(); AD.ui.toast('Welcome back! You are logged in.'); location.hash = '#admin'; };
    if (!needSetup() && lockLeft()) { err.textContent = lockMsg(lockLeft()); shake(); return; }
    if (AD.cloud.on) {
      const b = $('.login-card button[type=submit]');
      if (!email || !pw) { err.textContent = 'Enter your admin email and password.'; shake(); return; }
      b.disabled = true; err.textContent = '';
      AD.cloud.login(email, pw).then(welcome,
        e => { b.disabled = false; noteFail(); err.textContent = lockLeft() ? lockMsg(lockLeft()) : e.message; shake(); });
      return;
    }
    const b = $('.login-card button[type=submit]');
    if (needSetup()) {
      const bad = credProblem(email, pw, $('#lg-pw2').value);
      if (bad) { err.textContent = bad; shake(); return; }
      b.disabled = true;
      storeCred(email, pw).then(() => { AD.db.login(email); clearFails(); seenAt = 0; seen(); AD.ui.toast('Admin login created. Use it next time you open the back office.'); location.hash = '#admin'; },
        e => { b.disabled = false; err.textContent = e.message; shake(); });
      return;
    }
    b.disabled = true;
    adminOk(email, pw).then(ok => {
      b.disabled = false;
      if (ok) { AD.db.login(email); welcome(); }
      else { noteFail(); err.textContent = lockLeft() ? lockMsg(lockLeft()) : 'Email or password is incorrect.'; shake(); }
    }, e => { b.disabled = false; err.textContent = e.message; shake(); });
  }
  /* admin login (offline mode): only the email + password saved on this device (as a salted hash) */
  async function adminOk(email, pw) {
    const cred = AD.db.get('adminCred', null);
    return !!cred && email === cred.email && (await AD.acct.hash(pw, cred.salt)) === cred.hash;
  }
  function credProblem(email, pw, pw2) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'Enter a valid email address for the admin login.';
    if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Use a password of at least 8 characters with letters and numbers.';
    if (pw !== pw2) return 'The two passwords don’t match.';
    return '';
  }
  async function storeCred(email, pw) {
    const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('');
    AD.db.set('adminCred', { email, salt, hash: await AD.acct.hash(pw, salt), at: Date.now() });
  }
  async function saveAdminCred() {
    const cur = $('#ac-cur').value, email = $('#ac-email').value.trim().toLowerCase(), pw = $('#ac-new').value, pw2 = $('#ac-new2').value, err = $('#ac-err');
    err.textContent = '';
    if (!(await adminOk((AD.db.session() || {}).email || '', cur))) { err.textContent = 'Your current password is incorrect.'; return; }
    const bad = credProblem(email, pw, pw2);
    if (bad) { err.textContent = bad; return; }
    await storeCred(email, pw);
    AD.db.login(email);
    AD.ui.toast('Admin login changed. Use the new email and password next time.');
    render('settings');
  }

  /* ======================= LAYOUT ======================= */
  function render(t) {
    if (idleOut()) return;
    const sess = AD.db.session();
    if (!sess || needSetup()) { location.hash = '#login'; return; }
    if (!VIEWS[t]) t = 'dashboard';
    tab = t;
    document.body.className = 'admin';
    const s = cfg();
    sweepLate();
    if (!mkStarted && AD.mandi) { mkStarted = true; AD.mandi.start(mkDone); }   /* today's mandi rates, then every 3 hours */
    /* badge: orders to pack, plus packed ones that are overdue (easy to forget to mark delivered) */
    const pend = AD.db.orders().filter(o => o.status === 'Pending' || (o.status === 'Packed' && TK.plan(o).late)).length, openC = AD.db.complaints().filter(c => c.status !== 'Resolved').length;
    const nav = NAV.map(n => '<a class="nav-i ' + (n[0] === t ? 'on' : '') + '" href="' + hashFor(n[0]) + '"' + (n[0] === t ? ' aria-current="page"' : '') + '>' + ic(n[2], 18) + '<span>' + n[1] + '</span>' +
      (n[0] === 'orders' && pend ? '<i class="bd">' + pend + '</i>' : n[0] === 'complaints' && openC ? '<i class="bd hot">' + openC + '</i>' : '') + '</a>').join('');
    const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('#app').innerHTML = '<div class="adm"><aside class="side">' +
      '<a class="logo light" href="index.html"><span class="logo-mark">' + ic('store', 22) + '</span><span class="logo-t"><b>' + AD.brand(s.shopName) + '</b><small>Back office</small></span></a>' +
      '<nav class="side-n" aria-label="Admin">' + nav + '</nav>' +
      '<div class="side-f"><a class="nav-i" href="index.html">' + ic('store', 18) + '<span>View storefront</span></a>' +
      '<div class="who">' + ic('user', 16) + '<span>' + esc(sess.email) + '</span></div>' +
      '<button type="button" class="nav-i" data-act="logout">' + ic('logout', 18) + '<span>Log out</span></button></div></aside>' +
      '<div class="amain"><div class="ahead"><header class="atop"><div><h1>' + TITLES[t] + '</h1><small>' + today + '</small></div>' +
      '<div class="atop-r"><a class="btn ghost sm hide-s" href="index.html">' + ic('store', 16) + ' Storefront</a>' +
      (t !== 'pos' ? '<a class="btn sm" href="#admin-pos">' + ic('plus', 16) + ' New bill</a>' : '') +
      '<button type="button" class="btn ghost sm show-t" data-act="logout" aria-label="Log out">' + ic('logout', 16) + '</button></div></header>' +
      '<nav class="mtabs scroll" aria-label="Admin sections">' + nav + '</nav></div>' +
      (AD.stock ? AD.stock.bar() : '') + '<main class="aview" id="aview"></main></div></div>';
    VIEWS[t]();
    const tabs = $('.mtabs'), on = tabs && tabs.querySelector('.on');
    if (on) tabs.scrollLeft = on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2;   /* narrow screens: keep the open section in view */
    if (AD.due) AD.due.tick();
    if (AD.stock) { AD.stock.badge(); AD.stock.check(); }
  }

  /* ======================= DASHBOARD ======================= */
  let dashSeen = false;
  function vDashboard() {
    const s = cfg(), inv = AD.db.invoices(), ords = AD.db.orders(), prods = AD.db.products();
    const tk = AD.dayKey();
    const todays = inv.filter(i => AD.dayKey(i.date) === tk);
    const sales = todays.reduce((a, i) => a + i.t.total, 0);
    const pend = ords.filter(o => o.status === 'Pending'), packed = ords.filter(o => o.status === 'Packed');
    const alerts = AD.stock.list(), low = alerts.filter(x => x.state !== 'soon'), soon = alerts.length - low.length;
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const k = AD.dayKey(d), list = inv.filter(x => AD.dayKey(x.date) === k);
      days.push({ label: i === 0 ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }), v: list.reduce((a, x) => a + x.t.total, 0), n: list.length, today: i === 0 });
    }
    const maxD = Math.max(1, ...days.map(d => d.v));
    const week = days.reduce((a, d) => a + d.v, 0);
    const modes = {};
    todays.forEach(i => { const m = AD.invoice.modeName(i.payment.mode); modes[m] = (modes[m] || 0) + i.t.total; });
    const since = Date.now() - 30 * 864e5, top = {};
    inv.filter(i => new Date(i.date).getTime() >= since).forEach(i => i.t.rows.forEach(r => { top[r.name] = (top[r.name] || 0) + r.net; }));
    const topList = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const maxTop = Math.max(1, ...topList.map(x => x[1]));
    const kpi = (icn, cls, n, val, label, sub, href) => '<a class="kpi ' + cls + '" href="' + href + '"><span class="k-ic">' + ic(icn, 20) + '</span><b data-n="' + n + '">' + val + '</b><span>' + label + '</span><small>' + sub + '</small></a>';

    const th = AD.season.theme(s);
    $('#aview').innerHTML = '<div class="adm-hi' + AD.season.classes(s) + '">' + AD.season.sky(s) + '<b>' + AD.season.hello() + '!</b><small>' + (th ? esc(th.greet) + ' from ' : 'Here is today at ') + esc(s.shopName) + '</small></div><div class="kpis">' +
      kpi('wallet', 'k-g', sales, inr(sales), 'Today’s total sales', todays.length + ' bill' + (todays.length === 1 ? '' : 's') + ' today', '#admin-invoices') +
      kpi('receipt', 'k-b', inv.length, num(inv.length, 0), 'Total bills generated', 'Next: ' + esc(AD.db.peekNo('INV')), '#admin-invoices') +
      kpi('truck', 'k-a' + (pend.length ? ' hot' : ''), pend.length, pend.length, 'Pending online orders', packed.length + ' packed, awaiting delivery' + (packed.filter(o => TK.plan(o).late).length ? ' · ' + packed.filter(o => TK.plan(o).late).length + ' late' : ''), '#admin-orders') +
      kpi('alert', 'k-r' + (low.length ? ' alert' : ''), low.length, low.length, 'Low-stock alerts', (low.filter(x => x.state === 'out').length ? low.filter(x => x.state === 'out').length + ' out of stock · ' : '') + (soon ? soon + ' may run out soon' : 'Below their alert level'), '#admin-inventory') +
      '</div><div class="cols">' +
      '<section class="panel"><h3>Sales, last 7 days <span class="mut">' + inr(week) + '</span> <a class="link" href="#admin-sales">Sales report ' + ic('arrowRight', 14) + '</a></h3><div class="bars">' +
      days.map(d => '<div class="brow ' + (d.today ? 'today' : '') + '"><span>' + d.label + '</span><span class="bar"><i style="width:' + (d.v / maxD * 100) + '%"></i></span><b>' + inr(d.v) + '</b></div>').join('') + '</div></section>' +
      '<section class="panel"><h3>Low-stock alerts ' + (alerts.length ? '<button type="button" class="link" data-act="st-list">Reorder list ' + ic('arrowRight', 14) + '</button>' : '<a class="link" href="#admin-inventory">Inventory ' + ic('arrowRight', 14) + '</a>') + '</h3>' +
      (alerts.length ? '<div class="lows">' + alerts.slice(0, 8).map(x => { const p = x.p;
        return '<div class="lrow"><div><b>' + esc(p.name) + '</b> ' + AD.stock.pill(x) + '<small>' + esc(p.sku) + ' · <span class="red">' + num(p.stock) + ' ' + esc(p.unit) + ' left</span> · alert below ' + num(x.level) +
          (x.rate ? ' · sells ' + AD.stock.rateText(x) + ', lasts ' + AD.stock.daysText(x).toLowerCase() : '') + '</small></div>' +
        '<span class="rs"><input class="cell-in" id="rs-' + p.id + '" type="number" min="0.5" step="' + (p.unit === 'kg' || p.unit === 'L' ? '0.5' : '1') + '" value="' + (x.suggest || x.level) + '" aria-label="Units to add for ' + esc(p.name) + '"><button type="button" class="btn sm soft" data-act="restock" data-id="' + p.id + '">Restock</button></span></div>'; }).join('') +
        (alerts.length > 8 ? '<button type="button" class="btn ghost sm" data-act="st-list">See all ' + alerts.length + ' in the reorder list</button>' : '') + '</div>'
        : '<p class="ok-msg">' + ic('checkCircle', 18) + ' Every item is above its low-stock alert level.</p>') + '</section>' +
      '<section class="panel"><h3>Online orders to handle <a class="link" href="#admin-orders">All orders ' + ic('arrowRight', 14) + '</a></h3>' +
      (pend.concat(packed).length ? pend.concat(packed).slice(0, 5).map(o => '<div class="lrow"><div><b>' + esc(o.no) + ' · ' + esc(o.customer.name) + '</b><small>' + esc(AD.fmtTime(o.date)) + ' · ' + inr(o.t.total) + ' · ' + esc(AD.invoice.modeName(o.payment.mode)) + '</small></div>' +
        '<button type="button" class="btn sm ' + (o.status === 'Pending' ? '' : 'ghost') + '" data-act="ord-status" data-no="' + esc(o.no) + '" data-s="' + (o.status === 'Pending' ? 'Packed' : 'Delivered') + '">Mark ' + (o.status === 'Pending' ? 'packed' : 'delivered') + '</button></div>').join('')
        : '<p class="ok-msg">' + ic('checkCircle', 18) + ' No orders waiting.</p>') + '</section>' +
      (function () {
        const open = AD.db.complaints().filter(c => c.status !== 'Resolved');
        return '<section class="panel"><h3>Customer complaints <a class="link" href="#admin-complaints">All complaints ' + ic('arrowRight', 14) + '</a></h3>' +
          (open.length ? open.slice(0, 5).map(c => '<div class="lrow"><div><b>' + esc(c.no) + ' · ' + esc((c.customer || {}).name || '') + '</b><small>' + esc(c.type) + ' · ' + esc(c.orderNo) + ' · ' + esc(AD.fmtDT(c.date)) + '</small></div>' +
            '<a class="btn sm ' + (c.status === 'Open' ? '' : 'ghost') + '" href="#admin-complaints">' + (c.status === 'Open' ? 'New' : 'In progress') + '</a></div>').join('')
            : '<p class="ok-msg">' + ic('checkCircle', 18) + ' No open complaints.</p>') + '</section>';
      })() +
      '<section class="panel"><h3>Top sellers, last 30 days</h3>' + (topList.length ? '<div class="bars">' + topList.map(x => '<div class="brow wide"><span>' + esc(x[0]) + '</span><span class="bar"><i style="width:' + (x[1] / maxTop * 100) + '%"></i></span><b>' + inr(x[1]) + '</b></div>').join('') + '</div>' : '<p class="mut">No sales yet.</p>') + '</section>' +
      '<section class="panel"><h3>Today by payment mode</h3>' + (Object.keys(modes).length ? '<div class="bars">' + Object.entries(modes).map(x => '<div class="brow wide"><span>' + esc(x[0]) + '</span><span class="bar amb"><i style="width:' + (x[1] / Math.max(1, sales) * 100) + '%"></i></span><b>' + inr(x[1]) + '</b></div>').join('') + '</div>' : '<p class="mut">No bills yet today. <a href="#admin-pos">Start billing</a></p>') + '</section>' +
      '<section class="panel"><h3>Recent bills <a class="link" href="#admin-invoices">History ' + ic('arrowRight', 14) + '</a></h3>' +
      (inv.length ? inv.slice(0, 5).map(i => '<div class="lrow"><div><b>' + esc(i.no) + '</b>' + (i.demo ? ' <span class="pill demo">TEST</span>' : '') + '<small>' + esc(AD.fmtDT(i.date)) + ' · ' + esc(i.customer.name || 'Walk-in Customer') + '</small></div><button type="button" class="btn sm ghost" data-act="iv-view" data-no="' + esc(i.no) + '">' + inr(i.t.total) + ' ' + ic('printer', 14) + '</button></div>').join('') : '<p class="mut">No bills yet.</p>') + '</section>' +
      '</div>' + (inv.some(i => i.demo) || ords.some(o => o.demo) ? '<p class="mut sm demo-note">These figures include TEST bills and orders (sample data or demo mode), which are not real sales. Clear them from <a href="#admin-settings">Shop settings</a> before real trading or an audit.</p>' : '');
    if (!dashSeen) {                                   /* once per visit: the dashboard redraws itself when data changes */
      dashSeen = true;
      const v = $('#aview'); v.classList.add('first');
      setTimeout(() => v.classList.remove('first'), 1600);
      v.querySelectorAll('.kpi [data-n]').forEach(b => AD.fx.roll(b, 0));
    }
  }

  /* ======================= POS BILLING ======================= */
  let P = null;
  const freshPos = () => ({ lines: [], cust: { name: '', phone: '', email: '', pin: '', state: cfg().state, city: cfg().city, area: '' }, bd: { type: '%', val: '' }, pay: { mode: 'Cash', tendered: '', ref: '' }, fmt: cfg().printFmt || 'thermal', q: '', cat: 'all' });
  function loadPos() {
    const d = AD.db.get('posDraft', null);
    P = Object.assign(freshPos(), d || {});
    P.cust = Object.assign(freshPos().cust, (d && d.cust) || {});
    P.lines = (P.lines || []).filter(l => AD.db.getProduct(l.pid));
  }
  const savePos = () => AD.db.set('posDraft', P);
  /* area dropdown: list for the larger cities, free text elsewhere */
  const posTypedArea = () => !!P.cust.city && (AD.isOtherArea(P.cust.city, P.cust.area) || !(AD.AREAS[P.cust.city] || []).length);
  function posArea(city, area) {
    const as = $('#pos-carea'); if (!as) return;
    as.innerHTML = AD.areaOptions(city, area);
    const typed = as.value === '__other';
    P.cust.area = typed ? (AD.isOtherArea(city, area) ? area : '') : as.value;
    $('#pos-aother-w').hidden = !typed; $('#pos-aother').value = typed ? P.cust.area : '';
  }
  function billLines() {
    return P.lines.map(l => {
      const p = AD.db.getProduct(l.pid); if (!p) return null;
      const v = AD.vOf(p, l.vi);
      return { key: l.key, pid: p.id, vi: l.vi, sku: p.sku, name: p.name, label: v.l, m: v.m, unit: p.unit, qty: l.qty, price: AD.vPrice(p, l.vi), mrp: AD.vMrp(p, l.vi), gst: p.gst, disc: { type: l.disc.type, val: +l.disc.val || 0 } };
    }).filter(Boolean);
  }
  const posBill = () => AD.computeBill(billLines(), { type: P.bd.type, val: +P.bd.val || 0 }, 0);
  const seg = (opts, val, act, extra) => opts.map(o => '<button type="button" class="' + (o[0] === val ? 'on' : '') + '" data-act="' + act + '" data-v="' + esc(o[0]) + '"' + (extra || '') + ' aria-pressed="' + (o[0] === val) + '">' + o[1] + '</button>').join('');

  function vPos() {
    loadPos();
    $('#aview').innerHTML = '<div class="pos"><section class="pos-l" aria-label="Products">' +
      '<div class="pos-search">' + ic('scan', 20) + '<input id="pos-q" class="in" type="search" placeholder="Search name or SKU, then Enter to add   (F2)" autocomplete="off" value="' + esc(P.q) + '" data-input="pos-q"></div>' +
      '<div class="ptabs scroll" id="pos-cats"></div><div class="tiles" id="pos-tiles"></div></section>' +
      '<section class="bill" id="pos-bill" aria-label="Current bill">' +
      '<div class="bill-h"><div><b>Current bill</b><small id="pos-next"></small></div><button type="button" class="btn ghost sm" data-act="pos-clear">' + ic('trash', 16) + ' Clear</button></div>' +
      '<div class="bill-b"><div class="g2">' +
      '<label class="f">Customer name<input id="pos-cname" class="in" placeholder="Walk-in Customer" autocomplete="off" value="' + esc(P.cust.name) + '" data-input="pos-cust" data-k="name"></label>' +
      '<label class="f">Phone<input id="pos-cphone" class="in" inputmode="numeric" maxlength="10" placeholder="10-digit mobile" autocomplete="off" value="' + esc(P.cust.phone) + '" data-input="pos-cust" data-k="phone"></label>' +
      '<label class="f">Email <small>(bill is sent here)</small><input id="pos-cemail" class="in" type="email" inputmode="email" placeholder="Optional" autocomplete="off" value="' + esc(P.cust.email || '') + '" data-input="pos-cust" data-k="email"></label>' +
      '<label class="f">Pincode<input id="pos-cpin" class="in" inputmode="numeric" maxlength="6" placeholder="Optional: fills state + city" autocomplete="off" value="' + esc(P.cust.pin || '') + '" data-input="pos-pin"></label>' +
      '<div class="pos-pinr mut sm" id="pos-pinr" aria-live="polite"></div>' +
      '<label class="f">State / UT<select id="pos-cstate" class="in" data-change="pos-state">' + AD.stateOptions(P.cust.state) + '</select></label>' +
      '<label class="f">City<select id="pos-ccity" class="in" data-change="pos-city">' + AD.cityOptions(P.cust.state, P.cust.city) + '</select></label></div>' +
      '<label class="f" id="pos-cother-w"' + (AD.isOtherCity(P.cust.state, P.cust.city) ? '' : ' hidden') + '>Customer’s city / town<input id="pos-cother" class="in" placeholder="Type the city or town" autocomplete="off" value="' + esc(AD.isOtherCity(P.cust.state, P.cust.city) ? P.cust.city : '') + '" data-input="pos-other"></label>' +
      '<div class="g2"><label class="f">Area / locality<select id="pos-carea" class="in" data-change="pos-area">' + AD.areaOptions(P.cust.city, P.cust.area) + '</select></label>' +
      '<label class="f" id="pos-aother-w"' + (posTypedArea() ? '' : ' hidden') + '>Area (type)<input id="pos-aother" class="in" placeholder="Type the area / locality" autocomplete="off" value="' + esc(posTypedArea() ? P.cust.area : '') + '" data-input="pos-aother"></label></div>' +
      '<div id="pos-lines" class="plines"></div>' +
      '<div class="bd-row"><span>Bill discount</span><input id="pos-bd" class="cell-in" inputmode="decimal" placeholder="0" value="' + esc(P.bd.val) + '" data-input="pos-bd" aria-label="Bill discount"><div class="seg" id="pos-bdt"></div></div>' +
      '<div class="tot" id="pos-tot"></div>' +
      '<div class="payw"><div class="lbl">Payment mode</div><div class="seg full" id="pos-mode"></div><div id="pos-paybox"></div></div></div>' +
      '<div class="bill-f"><div class="fmt"><span>Print as</span><div class="seg" id="pos-fmt"></div></div>' +
      '<button type="button" class="btn block big" id="pos-save" data-act="pos-save"></button></div></section></div>' +
      '<button type="button" class="fbill" id="pos-jump" data-act="pos-jump"></button>';
    posCats(); posTiles(); posLines(); posSegs(); posPaybox(); posTotals();
    setTimeout(() => { const q = $('#pos-q'); if (q && window.innerWidth > 900) q.focus(); }, 40);
  }
  function posCats() {
    const el = $('#pos-cats'); if (!el) return;
    el.innerHTML = [['all', 'All']].concat(AD.CATEGORIES.map(c => [c.id, c.short])).map(c => '<button type="button" class="ptab ' + (P.cat === c[0] ? 'on' : '') + '" data-act="pos-cat" data-v="' + c[0] + '">' + esc(c[1]) + '</button>').join('');
  }
  function posFiltered() {
    const q = P.q.trim().toLowerCase();
    return AD.db.products().filter(p => (P.cat === 'all' || p.cat === P.cat) &&
      (!q || (p.name + ' ' + p.sku + ' ' + (p.alt || '')).toLowerCase().includes(q)));
  }
  function posTiles() {
    const el = $('#pos-tiles'); if (!el) return;
    const s = cfg(), list = posFiltered();
    el.innerHTML = list.length ? list.map(p => {
      const vi = AD.defVi(p), low = p.stock < AD.stock.level(p);
      return '<button type="button" class="tile" data-act="pos-add" data-id="' + p.id + '"' + (p.stock <= 0 ? ' disabled' : '') + '>' + AD.img(p) +
        '<span><b>' + esc(p.name) + '</b><small>' + esc(p.sku) + ' · ' + esc(AD.vOf(p, vi).l) + '</small>' +
        '<span class="trw"><span class="tp">' + inr(AD.vPrice(p, vi)) + '</span><small class="' + (p.stock <= 0 ? 'red' : low ? 'amb' : '') + '">' + (p.stock <= 0 ? 'Out of stock' : num(p.stock) + ' ' + esc(p.unit) + ' left') + '</small></span></span></button>';
    }).join('') : '<p class="mut pad">No product matches “' + esc(P.q) + '”.</p>';
  }
  function posLines() {
    const el = $('#pos-lines'); if (!el) return;
    const lines = billLines();
    if (!lines.length) { el.innerHTML = '<div class="pempty">' + AD.BASKET + '<p>Tap a product or type its SKU and press Enter to start the bill.</p></div>'; return; }
    el.innerHTML = lines.map(l => {
      const p = AD.db.getProduct(l.pid), vs = AD.variants(p);
      return '<div class="line sw" id="ln-' + l.key + '" data-key="' + l.key + '" data-drop="pos-rm"><div class="line-top"><div><b>' + esc(l.name) + '</b><small>' + esc(l.sku) + ' · GST ' + l.gst + '% · MRP ' + inr(l.mrp) + '</small></div>' +
        '<button type="button" class="icon-btn sm" data-act="pos-rm" data-key="' + l.key + '" aria-label="Remove ' + esc(l.name) + '">' + ic('trash', 16) + '</button></div>' +
        '<div class="line-mid">' + (vs.length > 1 ? '<select class="cell-sel" data-change="pos-vi" data-key="' + l.key + '" aria-label="Pack size">' + vs.map((v, i) => '<option value="' + i + '"' + (i === l.vi ? ' selected' : '') + '>' + esc(v.l) + '</option>').join('') + '</select>' : '<span class="tagl">' + esc(l.label) + '</span>') +
        '<span class="mut">× ' + inr(l.price) + '</span></div>' +
        '<div class="line-mid"><div class="qty"><button type="button" data-act="pos-step" data-key="' + l.key + '" data-d="-1" aria-label="Decrease">' + ic('minus', 16) + '</button>' +
        '<input inputmode="decimal" value="' + l.qty + '" data-input="pos-qty" data-change="pos-qty-c" data-key="' + l.key + '" aria-label="Quantity of ' + esc(l.name) + '">' +
        '<button type="button" data-act="pos-step" data-key="' + l.key + '" data-d="1" aria-label="Increase">' + ic('plus', 16) + '</button></div>' +
        '<span class="ldisc"><input class="cell-in" inputmode="decimal" placeholder="Disc" value="' + esc(P.lines.find(x => x.key === l.key).disc.val) + '" data-input="pos-ldisc" data-key="' + l.key + '" aria-label="Item discount">' +
        '<span class="seg mini">' + seg([['%', '%'], ['₹', '₹']], l.disc.type, 'pos-ldt', ' data-key="' + l.key + '"') + '</span></span>' +
        '<b class="amt" id="amt-' + l.key + '"></b></div></div>';
    }).join('');
  }
  function posSegs() {
    $('#pos-bdt').innerHTML = seg([['%', '%'], ['₹', '₹ flat']], P.bd.type, 'pos-bdt');
    $('#pos-mode').innerHTML = seg([['Cash', ic('cash', 16) + ' Cash'], ['UPI', ic('phone', 16) + ' UPI'], ['Card', ic('card', 16) + ' Card']], P.pay.mode, 'pos-mode');
    $('#pos-fmt').innerHTML = seg([['thermal', 'Thermal 80 mm'], ['a4', 'A4']], P.fmt, 'pos-fmt');
  }
  function posPaybox() {
    const el = $('#pos-paybox'); if (!el) return;
    if (P.pay.mode === 'Cash') el.innerHTML = '<label class="f">Cash received from customer<input id="pos-tend" class="in" inputmode="decimal" placeholder="Leave empty for exact amount" value="' + esc(P.pay.tendered) + '" data-input="pos-tend"></label><div class="chips" id="pos-chips"></div><div id="pos-change"></div>';
    else if (P.pay.mode === 'UPI') el.innerHTML = '<label class="f">UPI transaction ref (optional)<input id="pos-ref" class="in" autocomplete="off" value="' + esc(P.pay.ref) + '" data-input="pos-ref" placeholder="12-digit UTR"></label><p class="mut sm">Confirm the credit on your UPI app before saving the bill.</p>';
    else el.innerHTML = '<label class="f">Card last 4 digits (optional)<input id="pos-ref" class="in" inputmode="numeric" maxlength="4" autocomplete="off" value="' + esc(P.pay.ref) + '" data-input="pos-ref"></label><p class="mut sm">Swipe or tap on your card machine, then save the bill.</p>';
  }
  function posCash(t) {
    const ch = $('#pos-chips'), out = $('#pos-change'); if (!ch || !out) return;
    t = t || posBill();
    const total = t.total;
    const opts = Array.from(new Set([total, Math.ceil(total / 50) * 50, Math.ceil(total / 100) * 100, 500, 1000, 2000].filter(v => v >= total && v > 0))).sort((a, b) => a - b).slice(0, 5);
    ch.innerHTML = total ? opts.map(v => '<button type="button" class="chipb" data-act="pos-chip" data-v="' + v + '">' + inr(v) + '</button>').join('') : '';
    const tend = parseFloat(P.pay.tendered);
    if (!total) out.innerHTML = '';
    else if (!(tend > 0)) out.innerHTML = '<div class="change">' + ic('cash', 18) + '<span>Exact amount</span><b>' + inr(total) + '</b></div>';
    else if (tend < total) out.innerHTML = '<div class="change bad">' + ic('alert', 18) + '<span>Short by</span><b>' + inr(total - tend, 2) + '</b></div>';
    else out.innerHTML = '<div class="change good">' + ic('cash', 18) + '<span>Balance to return</span><b>' + inr(tend - total, 2) + '</b></div>';
  }
  let saidSave = 0;
  function posTotals() {
    const t = posBill(), el = $('#pos-tot'); if (!el) return;
    t.rows.forEach(r => { const a = document.getElementById('amt-' + r.key); if (a) a.innerHTML = (r.lineDisc > 0 ? '<s>' + inr(r.gross, 2) + '</s> ' : '') + inr(r.afterLine, 2); });
    const row = (a, b, cls) => '<div class="r ' + (cls || '') + '"><span>' + a + '</span><span>' + b + '</span></div>';
    el.innerHTML = t.count ? row('Items ' + t.count + ' · Qty ' + num(t.qty, 3) + ' · MRP ' + inr(t.mrpTotal), inr(t.gross, 2)) +
      (t.itemDisc > 0 ? row('Item discounts', '−' + inr(t.itemDisc, 2), 'green') : '') +
      (t.billDisc > 0 ? row('Bill discount', '−' + inr(t.billDisc, 2), 'green') : '') +
      row('Taxable value', inr(t.taxable, 2)) + row('CGST', inr(t.cgst, 2)) + row('SGST', inr(t.sgst, 2)) +
      '<details class="slabs"><summary>GST by slab</summary>' + t.slabs.map(x => row('GST ' + x.rate + '% on ' + inr(x.taxable, 2), 'C ' + inr(x.cgst, 2) + ' · S ' + inr(x.sgst, 2))).join('') + '</details>' +
      (t.roundOff ? row('Round off', (t.roundOff > 0 ? '+' : '') + inr(t.roundOff, 2)) : '') +
      row('Grand total', inr(t.total), 'grand') + (t.savings > 0 ? '<div class="saved">' + ic('tag', 16) + '<span>Customer saves <b data-n="' + t.savings + '">' + inr(t.savings) + '</b> against MRP</span></div>' : '')
      : '<p class="mut sm">Totals, CGST and SGST appear here as you add items.</p>';
    const save = el.querySelector('.saved [data-n]');
    if (save) AD.fx.roll(save, saidSave);
    saidSave = t.count ? t.savings : 0;
    const sv = $('#pos-save');
    sv.disabled = !t.count;
    sv.innerHTML = ic('printer', 18) + ' Save & Print Bill' + (t.count ? ' · ' + inr(t.total) : '');
    const j = $('#pos-jump');
    if (j) { j.hidden = !t.count; j.innerHTML = '<span>' + ic('receipt', 18) + ' ' + t.count + ' item' + (t.count === 1 ? '' : 's') + '</span><b>' + inr(t.total) + ' · View bill</b>'; }
    $('#pos-next').textContent = 'Invoice ' + AD.db.peekNo('INV');
    posCash(t);
  }
  function usedBy(pid, exceptKey) {
    const p = AD.db.getProduct(pid);
    return P.lines.filter(l => l.pid === pid && l.key !== exceptKey).reduce((a, l) => a + l.qty * AD.vOf(p, l.vi).m, 0);
  }
  function posAdd(pid, vi) {
    const p = AD.db.getProduct(pid); if (!p) return false;
    if (vi == null) vi = AD.defVi(p);
    const m = AD.vOf(p, vi).m;
    if (usedBy(pid) + m > p.stock + 1e-9) { AD.ui.toast('Not enough stock: ' + p.name + ' has ' + num(p.stock) + ' ' + p.unit + ' left', 'warn'); return false; }
    let l = P.lines.find(x => x.pid === pid && x.vi === vi);
    if (l) l.qty = r3(l.qty + 1);
    else { l = { key: AD.uid(), pid, vi, qty: 1, disc: { type: '%', val: '' } }; P.lines.push(l); }
    savePos(); posLines(); posTotals();
    const el = document.getElementById('ln-' + l.key);
    if (el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); el.scrollIntoView({ block: 'nearest' }); }
    return true;
  }
  function quickAdd() {
    const q = P.q.trim().toLowerCase(); if (!q) return;
    const ps = AD.db.products();
    const exact = ps.find(p => p.sku.toLowerCase() === q);
    const list = exact ? [exact] : posFiltered();
    if (list.length === 1) {
      if (posAdd(list[0].id)) { P.q = ''; $('#pos-q').value = ''; savePos(); posTiles(); }
    } else if (!list.length) AD.ui.toast('No product found for “' + P.q + '”', 'warn');
    else AD.ui.toast(list.length + ' products match. Tap one, or type the full SKU.', 'warn');
  }
  function posSave() {
    const lines = billLines();
    if (!lines.length) { AD.ui.toast('Add at least one item to the bill', 'warn'); return; }
    if (P.cust.name.trim() && !AD.personName(P.cust.name)) { AD.ui.toast('Customer name must be ' + AD.NAME_HELP + ', or leave it empty for a walk-in customer', 'err'); $('#pos-cname').focus(); return; }
    const phone = P.cust.phone.replace(/\D/g, '');
    if (phone && !/^[6-9]\d{9}$/.test(phone)) { AD.ui.toast('Customer phone must be a 10-digit mobile number, or leave it empty', 'err'); $('#pos-cphone').focus(); return; }
    const email = (P.cust.email || '').trim();
    if (email && !AD.invoice.EMAIL_RE.test(email)) { AD.ui.toast('Check the customer’s email address, or leave it empty', 'err'); $('#pos-cemail').focus(); return; }
    if ($('#pos-ccity') && $('#pos-ccity').value === '__other' && !P.cust.city.trim()) { AD.ui.toast('Type the customer’s city or town, or pick one from the list', 'err'); $('#pos-cother').focus(); return; }
    const short = AD.db.stockShortfall(lines);
    if (short.length) { AD.ui.toast('Not enough stock: ' + short.map(x => x.name + ' (' + num(x.have) + ' ' + x.unit + ')').join(', '), 'err'); return; }
    const t = AD.computeBill(lines, { type: P.bd.type, val: +P.bd.val || 0 }, 0);
    let tend = parseFloat(P.pay.tendered);
    if (P.pay.mode === 'Cash') {
      if (tend > 0 && tend < t.total) { AD.ui.toast('Cash received (' + inr(tend) + ') is less than the bill total (' + inr(t.total) + ')', 'err'); $('#pos-tend').focus(); return; }
      if (!(tend > 0)) tend = t.total;
    } else tend = t.total;
    const inv = {
      id: AD.uid(), no: AD.db.nextNo('INV'), date: new Date().toISOString(), kind: 'invoice', source: 'POS',
      /* counter sale: GST stays CGST + SGST (place of supply is the shop), the customer's state + city are kept for records */
      customer: { name: AD.personName(P.cust.name) || 'Walk-in Customer', phone, email, city: P.cust.city.trim(), state: P.cust.state,
        pincode: /^\d{6}$/.test(P.cust.pin || '') ? P.cust.pin : '',
        area: (P.cust.area || '').trim(), address: [(P.cust.area || '').trim(), P.cust.city.trim(), P.cust.state].filter(Boolean).join(', ') + (P.cust.state ? ', India' : '') + (/^\d{6}$/.test(P.cust.pin || '') ? ' – ' + P.cust.pin : '') },
      lines: lines.map(l => { const o = Object.assign({}, l); delete o.key; return o; }),
      bd: { type: P.bd.type, val: +P.bd.val || 0 }, t,
      payment: { mode: P.pay.mode, tendered: r2(tend), change: r2(tend - t.total), ref: P.pay.ref.trim() },
      by: (AD.db.session() || {}).email || ''
    };
    AD.db.adjustStock(lines, -1);
    AD.db.addInvoice(inv);
    const fmt = P.fmt;
    P = freshPos(); P.fmt = fmt; savePos();
    vPos();
    document.querySelectorAll('#toast-root .undo').forEach(x => x.remove());      /* that bill is closed */
    AD.fx.done('Bill ' + inv.no + ' saved', inr(t.total) + ' · stock updated');
    AD.invoice.open(inv, { fmt, autoPrint: true });
    autoSendBill(inv);
  }
  /* live mode: email + SMS the new bill to the customer (netlify/functions/send-bill.mjs) */
  function autoSendBill(inv) {
    if (!AD.cloud.on) return;
    AD.invoice.autoSend('invoices', inv).then(r => { const s = AD.invoice.sendSummary(r); if (s) AD.ui.toast(s.msg, s.warn ? 'warn' : ''); });
  }

  /* ======================= INVENTORY ======================= */
  function vInventory() {
    const s = cfg();
    $('#aview').innerHTML = '<div class="mini" id="inv-stats"></div><div id="mk-box"></div>' +
      '<div class="toolbar"><div class="search-in">' + ic('search', 18) + '<input id="inv-q" class="in" type="search" placeholder="Search name or SKU" value="' + esc(F.inv.q) + '" data-input="inv-q" aria-label="Search inventory"></div>' +
      '<select id="inv-cat" class="in" data-change="inv-cat" aria-label="Category"><option value="all">All categories</option>' + AD.CATEGORIES.map(c => '<option value="' + c.id + '"' + (F.inv.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select>' +
      '<label class="toggle"><input type="checkbox" id="inv-low" data-change="inv-low"' + (F.inv.low ? ' checked' : '') + '><span>Low stock only</span></label><span class="grow"></span>' +
      '<button type="button" class="btn ghost" data-act="inv-csv">' + ic('download', 18) + ' Export CSV</button>' +
      '<button type="button" class="btn" data-act="inv-new">' + ic('plus', 18) + ' Add product</button></div>' +
      '<p class="hint">' + ic('zap', 16) + ' Type a new MRP, price, GST or stock straight into the table. Changes go live on the storefront the moment you leave the box. Red rows are below their low-stock alert level (' + s.lowStock + ' units unless a product sets its own). Price, MRP and stock are per unit; pack sizes are worked out from them.</p>' +
      '<div class="tbl-w"><table class="t inv-t"><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th class="num">MRP ₹</th><th class="num">Price ₹</th><th>GST</th><th class="num">Stock</th><th>Status</th><th><span class="sr">Actions</span></th></tr></thead><tbody id="inv-body"></tbody></table></div>';
    invStats(); invRows(); mkBox();
  }
  /* ---------- daily mandi prices (js/mandi.js) ---------- */
  let mkStarted = false;
  const mkWhere = sc => sc === 'd' ? cfg().city + ' mandis' : cfg().state;
  function mkTag(p) {
    if (!AD.mandi || !AD.mandi.MAP[p.sku]) return '';
    const mk = p.mkt || {};
    if (mk.off) return '<small class="mk off">Fixed price (not following the market)</small>';
    if (!mk.ratio) return '<small class="mk">Follows the market from the next update</small>';
    return '<small class="mk on" title="' + esc(mk.c + ' · ' + mkWhere(mk.sc) + ' · ' + (mk.markets || []).join(', ')) + '">' + ic('trend', 12) + ' Mandi ' + inr(AD.mandi.rateOf(p.sku, mk.modal), 2) + '/' + AD.mandi.per(p.sku) + ' · ' + esc(AD.fmtDate(mk.day)) + '</small>';
  }
  function mkBox() {
    const el = $('#mk-box'); if (!el || !AD.mandi) return;
    const s = cfg(), run = AD.db.get('mandiRun', {}), log = (AD.db.get('mandiLog', []) || [])[0];
    const n = AD.db.products().filter(p => AD.mandi.MAP[p.sku] && p.mkt && p.mkt.ratio && !p.mkt.off).length;
    const st = !AD.mandi.on() ? 'Switched off in Shop settings. Prices change only when you edit them.'
      : !log ? 'Checking today’s ' + esc(s.city) + ' mandi rates…'
      : (log.ok ? 'Updated ' + esc(AD.fmtDT(log.at)) + (log.errors ? ' (some rates didn’t load; it tries again in 3 hours)' : '') : 'Couldn’t reach the mandi price service ' + esc(AD.fmtDT(log.at)) + '. It tries again every 3 hours.') +
        ' · ' + log.changes.length + ' price' + (log.changes.length === 1 ? '' : 's') + ' changed' + (log.linked.length ? ' · ' + log.linked.length + ' newly linked' : '');
    el.innerHTML = '<div class="mk-box">' + ic('trend', 20) + '<div><b>Daily market prices</b><small>' + n + ' loose items follow the ' + esc(s.city) + ' mandi rates (Agmarknet), keeping your margin. ' + st + '</small></div>' +
      '<div class="mk-b"><button type="button" class="btn ghost sm" data-act="mk-log">' + ic('list', 16) + ' Changes</button>' +
      '<button type="button" class="btn sm" data-act="mk-run">' + ic('refresh', 16) + ' Check now</button></div></div>';
  }
  function mkDone(log) {
    if (log.changes.length) AD.ui.toast('Today’s mandi rates: ' + log.changes.length + ' price' + (log.changes.length === 1 ? '' : 's') + ' updated. See Inventory → Changes.');
    else if (log.linked.length) AD.ui.toast(log.linked.length + ' items now follow the daily mandi rates. Prices start moving from the next market day.');
    if (tab === 'inventory') { invRows(); invStats(); mkBox(); }
  }
  function mkLog() {
    const logs = AD.db.get('mandiLog', []) || [], row = (a, b, c, d) => '<tr><td>' + a + '</td><td class="num">' + b + '</td><td class="num">' + c + '</td><td>' + d + '</td></tr>';
    const items = AD.db.products().filter(p => AD.mandi.MAP[p.sku]);
    const m = AD.ui.modal({
      title: 'Daily market prices', wide: true,
      body: '<p class="mut sm">Wholesale “modal” rates from the Government of India mandi price feed (Agmarknet, data.gov.in), ' + esc(cfg().city) + ' mandis first, else ' + esc(cfg().state) + '. ' +
        'Each item keeps its margin over the mandi rate; a price you type by hand becomes its new margin. At most ±25 % a day, never above MRP.</p>' +
        (logs.length ? logs.slice(0, 7).map(l => '<h4>' + esc(AD.fmtDT(l.at)) + (l.ok ? '' : ' · <span class="red-t">couldn’t reach the price service</span>') + '</h4>' +
          (l.changes.length ? '<div class="tbl-w"><table class="t"><thead><tr><th>Item</th><th class="num">Mandi rate</th><th class="num">Price</th><th>Note</th></tr></thead><tbody>' +
            l.changes.map(c => row(esc(c.name), inr(c.perKg, 2) + '/' + AD.mandi.per(c.sku), inr(c.from) + ' → <b>' + inr(c.to) + '</b>', c.why === 'mrp' ? 'Held at MRP: raise the MRP to follow the market' : c.why === 'step' ? 'Limited to 25 % today; continues tomorrow' : esc(c.c) + ' · ' + esc(mkWhere(c.sc)))).join('') + '</tbody></table></div>' : '<p class="mut sm">No price changes.</p>') +
          (l.linked.length ? '<p class="mut sm">Linked to the market at today’s price: ' + l.linked.map(x => esc(x.name)).join(', ') + '.</p>' : '') +
          (l.missing.length ? '<p class="mut sm">No recent mandi rate for: ' + l.missing.map(esc).join(', ') + '. Their prices stay as they are.</p>' : '')).join('')
          : '<p>No updates yet.</p>') +
        '<h4>Which items follow the market</h4><div class="mk-items">' + items.map(p => '<label class="toggle"><input type="checkbox" data-change="mk-off" data-id="' + p.id + '"' + (p.mkt && p.mkt.off ? '' : ' checked') + '><span>' + esc(p.name) + '</span></label>').join('') + '</div>',
      foot: '<button type="button" class="btn" data-close>Close</button>'
    });
    return m;
  }
  function invStats() {
    const el = $('#inv-stats'); if (!el) return;
    const s = cfg(), all = AD.db.products();
    const low = all.filter(p => p.stock > 0 && p.stock < AD.stock.level(p)).length, out = all.filter(p => p.stock <= 0).length;
    const value = all.reduce((a, p) => a + p.price * p.stock, 0);
    el.innerHTML = '<div><b>' + all.length + '</b><span>Products</span></div><div class="' + (low ? 'amb' : '') + '"><b>' + low + '</b><span>Low stock</span></div>' +
      '<div class="' + (out ? 'red' : '') + '"><b>' + out + '</b><span>Out of stock</span></div><div><b>' + inr(value) + '</b><span>Stock value at selling price</span></div>';
  }
  function invRow(p) {
    const s = cfg(), c = AD.catById(p.cat) || { short: p.cat }, low = p.stock < AD.stock.level(p);
    const x = AD.expiry(p);
    const st = (x && x.expired ? '<span class="pill out" title="Expiry date ' + esc(AD.fmtYmd(p.info.exp)) + ' has passed: customers can’t buy it. Update the dates when fresh stock arrives.">Expired</span> ' :
        x && x.soon ? '<span class="pill low" title="Expiry date ' + esc(AD.fmtYmd(p.info.exp)) + '">' + (x.days ? 'Expires in ' + x.days + ' day' + (x.days > 1 ? 's' : '') : 'Expires today') + '</span> ' : '') +
      (p.stock <= 0 ? '<span class="pill out">Out of stock</span>' : low ? '<span class="pill low">Low stock</span>' : '<span class="pill okp">In stock</span>');
    const inp = (f, step) => '<input class="cell-in' + (f === 'stock' ? ' stock-in' : '') + '" type="number" min="0" step="' + step + '" value="' + p[f] + '" data-change="inv-f" data-id="' + p.id + '" data-f="' + f + '" aria-label="' + f + ' of ' + esc(p.name) + '">';
    return '<tr id="ir-' + p.id + '" class="' + (low ? 'low' : '') + '"><td><div class="pcell">' +
      '<label class="ph-up" title="Upload a photo for ' + esc(p.name) + '">' + AD.img(p) + '<span>' + ic('upload', 14) + '</span>' +
      '<input type="file" accept="image/png,image/jpeg,image/webp" data-change="inv-photo" data-id="' + p.id + '" aria-label="Upload photo for ' + esc(p.name) + '"></label><div><b>' + esc(p.name) + '</b><small>per ' + esc(p.unit) + ' · ' + AD.variants(p).map(v => esc(v.l)).join(', ') + '</small><small class="inv-more">' + esc(p.sku) + ' · ' + esc(c.short) + '</small>' + mkTag(p) + (AD.priceDrop(p) ? '<small class="pd-drop">' + ic('arrowRight', 12) + ' Price drop: was ' + inr(p.was.price) + '</small>' : '') + '</div></div></td>' +
      '<td><code>' + esc(p.sku) + '</code></td><td>' + esc(c.short) + '</td>' +
      '<td class="num">' + inp('mrp', '0.5') + '</td><td class="num">' + inp('price', '0.5') + '</td>' +
      '<td><select class="cell-sel" data-change="inv-f" data-id="' + p.id + '" data-f="gst" aria-label="GST slab of ' + esc(p.name) + '">' + AD.GST_SLABS.map(g => '<option value="' + g + '"' + (+p.gst === g ? ' selected' : '') + '>' + g + '%</option>').join('') + '</select></td>' +
      '<td class="num">' + inp('stock', '1') + '</td><td>' + st + '</td>' +
      '<td class="acts"><button type="button" class="icon-btn sm" data-act="inv-edit" data-id="' + p.id + '" aria-label="Edit ' + esc(p.name) + '">' + ic('edit', 16) + '</button>' +
      '<button type="button" class="icon-btn sm danger-t" data-act="inv-del" data-id="' + p.id + '" aria-label="Delete ' + esc(p.name) + '">' + ic('trash', 16) + '</button></td></tr>';
  }
  function invList() {
    const s = cfg(), q = F.inv.q.trim().toLowerCase();
    return AD.db.products().filter(p => (F.inv.cat === 'all' || p.cat === F.inv.cat) && (!F.inv.low || p.stock < AD.stock.level(p)) &&
      (!q || (p.name + ' ' + p.sku + ' ' + (p.alt || '')).toLowerCase().includes(q)));
  }
  function invRows() {
    const el = $('#inv-body'); if (!el) return;
    const list = invList();
    el.innerHTML = list.length ? list.map(invRow).join('') : '<tr><td colspan="9" class="mut pad">No products match these filters.</td></tr>';
  }
  function invField(el) {
    const id = el.dataset.id, f = el.dataset.f, p = AD.db.getProduct(id); if (!p) return;
    const v = f === 'gst' ? +el.value : parseFloat(el.value);
    if (!(v >= 0) || ((f === 'price' || f === 'mrp') && v <= 0)) { AD.ui.toast('Enter a valid number', 'err'); el.value = p[f]; return; }
    if (f === 'price' && v > p.mrp) { AD.ui.toast('Selling price can’t be above MRP (' + inr(p.mrp) + '). Raise the MRP first.', 'err'); el.value = p.price; return; }
    if (f === 'mrp' && v < p.price) { AD.ui.toast('MRP can’t be below the selling price (' + inr(p.price) + ')', 'err'); el.value = p.mrp; return; }
    const val = f === 'stock' ? r3(v) : f === 'gst' ? v : r2(v);
    if (val === p[f]) return;
    const patch = { [f]: val };
    if (f === 'price' && p.mkt && AD.mandi) patch.mkt = AD.mandi.relink(p, val);   /* a hand-set price is the new margin over the mandi rate */
    AD.db.updateProduct(id, patch);
    const msg = { price: p.name + ' now ' + inr(val, 2) + '/' + p.unit + ', live on the storefront', mrp: p.name + ' MRP set to ' + inr(val, 2), stock: p.name + ' stock set to ' + num(val) + ' ' + p.unit, gst: p.name + ' GST slab set to ' + val + '%' };
    AD.ui.toast(msg[f]);
    const row = document.getElementById('ir-' + id);
    if (row) { row.outerHTML = invRow(AD.db.getProduct(id)); const n = document.querySelector('#ir-' + id + ' [data-f="' + f + '"]'); if (n && document.activeElement === document.body) n.focus(); }
    invStats();
  }
  function nextSku(cat) {
    const pre = { veg: 'VEG', fruits: 'FRT', grains: 'GRN', dals: 'DAL', oils: 'OIL', dairy: 'DRY', sweets: 'SWT', spices: 'SPC', drinks: 'DRK', snacks: 'SNK' }[cat] || 'GEN';
    const n = AD.db.products().filter(p => p.sku.startsWith(pre)).map(p => parseInt(p.sku.slice(pre.length), 10) || 0);
    return pre + String((n.length ? Math.max(...n) : 0) + 1).padStart(3, '0');
  }
  function productForm(orig, from) {
    const isNew = !orig;
    const p = orig ? JSON.parse(JSON.stringify(orig)) : { id: 'p-' + AD.uid(), sku: nextSku('veg'), name: '', alt: '', cat: 'veg', unit: 'kg', mrp: '', price: '', gst: 0, stock: '', variants: [{ l: '500 g', m: 0.5 }, { l: '1 kg', m: 1 }], img: '', featured: false };
    let img = p.img || '';
    const I = p.info || {};
    const opt = (arr, val) => arr.map(a => '<option value="' + esc(a[0]) + '"' + (String(a[0]) === String(val) ? ' selected' : '') + '>' + esc(a[1]) + '</option>').join('');
    const m = AD.ui.modal({
      title: isNew ? 'Add product' : 'Edit ' + p.name, wide: true,
      body: '<form id="pf" class="pf" novalidate><div class="pf-img"><img id="pf-prev" alt="Product photo preview"><div class="pf-imgc">' +
        '<label class="f">Photo URL<input id="pf-img" class="in" type="url" placeholder="https://images.unsplash.com/photo-…" value="' + esc(img.startsWith('data:') ? '' : img) + '"></label>' +
        '<div class="row"><label class="btn ghost sm file">' + ic('upload', 16) + ' Upload photo<input type="file" id="pf-file" accept="image/png,image/jpeg,image/webp"></label>' +
        '<button type="button" class="btn ghost sm" id="pf-noimg">Remove photo (use drawing)</button></div><small class="mut">Use your own photo or a freely licensed one. Uploads are resized to 480 px and stored in this browser.</small></div></div>' +
        '<div class="g2"><label class="f">Product name<input id="pf-name" class="in" value="' + esc(p.name) + '" required></label>' +
        '<label class="f">SKU code<input id="pf-sku" class="in" value="' + esc(p.sku) + '" required></label>' +
        '<label class="f">Category<select id="pf-cat" class="in">' + opt(AD.CATEGORIES.map(c => [c.id, c.name]), p.cat) + '</select></label>' +
        '<label class="f">Stock unit<select id="pf-unit" class="in">' + opt(AD.UNITS.map(u => [u, u]), p.unit) + '</select></label>' +
        '<label class="f">MRP (₹ per unit)<input id="pf-mrp" class="in" type="number" min="0" step="0.5" value="' + esc(p.mrp) + '"></label>' +
        '<label class="f">Selling price (₹ per unit)<input id="pf-price" class="in" type="number" min="0" step="0.5" value="' + esc(p.price) + '"></label>' +
        '<label class="f">GST slab<select id="pf-gst" class="in">' + opt(AD.GST_SLABS.map(g => [g, g + '%']), p.gst) + '</select></label>' +
        '<label class="f">Stock (units)<input id="pf-stock" class="in" type="number" min="0" step="1" value="' + esc(p.stock) + '"></label>' +
        '<label class="f">Low-stock alert below <small>(units; empty = shop setting, ' + esc(cfg().lowStock) + ')</small><input id="pf-reorder" class="in" type="number" min="0" step="0.5" value="' + esc(p.reorderAt || '') + '" placeholder="' + esc(cfg().lowStock) + '"></label></div>' +
        '<label class="f">Other names for search <small>(Hindi / Marathi, comma or space separated)</small><input id="pf-alt" class="in" value="' + esc(p.alt || '') + '" placeholder="e.g. pyaz kanda"></label>' +
        '<div class="vars"><div class="lbl">Pack sizes <small class="mut">Multiplier × unit price; optional extra % off for bigger packs</small></div><div id="pf-vars"></div>' +
        '<button type="button" class="btn ghost sm" id="pf-addv">' + ic('plus', 16) + ' Add pack size</button></div>' +
        '<details class="pf-info"' + (Object.keys(p.info || {}).length ? ' open' : '') + '><summary>Details shown to customers <small class="mut">(dates, brand, maker… all optional: leave empty what you don’t know)</small></summary>' +
        '<div class="g2"><label class="f">Manufactured / packed on<input id="pf-i-mfg" class="in" type="date" value="' + esc(I.mfg || '') + '"></label>' +
        '<label class="f">Best before / expiry date <small>(of the stock you are selling now)</small><input id="pf-i-exp" class="in" type="date" value="' + esc(I.exp || '') + '"></label>' +
        '<label class="f">Shelf life<input id="pf-i-shelf" class="in" value="' + esc(I.shelf || '') + '" placeholder="e.g. 6 months from manufacture"></label>' +
        '<label class="f">Brand<input id="pf-i-brand" class="in" value="' + esc(I.brand || '') + '" placeholder="e.g. Dettol"></label>' +
        '<label class="f">Vegetarian or not<select id="pf-i-food" class="in">' + opt([['', 'Not food / don’t show'], ['veg', 'Vegetarian (green mark)'], ['nonveg', 'Non-vegetarian (brown mark)']], I.food || '') + '</select></label>' +
        '<label class="f">Country of origin<input id="pf-i-origin" class="in" value="' + esc(I.origin || '') + '" placeholder="e.g. India"></label>' +
        '<label class="f">FSSAI licence no. <small>(14 digits, on the pack)</small><input id="pf-i-fssai" class="in" inputmode="numeric" maxlength="14" value="' + esc(I.fssai || '') + '"></label>' +
        '<label class="f">How to store<input id="pf-i-storage" class="in" value="' + esc(I.storage || '') + '" placeholder="e.g. Store in a cool, dry place"></label></div>' +
        '<label class="f">Manufactured / packed by <small>(name and address, as on the pack)</small><textarea id="pf-i-maker" class="in" rows="2">' + esc(I.maker || '') + '</textarea></label>' +
        '<label class="f">About this product<textarea id="pf-i-about" class="in" rows="2" placeholder="A line or two customers will find useful">' + esc(I.about || '') + '</textarea></label>' +
        '<label class="f">Ingredients<textarea id="pf-i-ingredients" class="in" rows="2">' + esc(I.ingredients || '') + '</textarea></label>' +
        '<small class="mut">Update the dates whenever new stock arrives. Once the expiry date has passed, the product shows as <b>Expired</b> and customers can’t buy it.</small></details>' +
        '<label class="toggle"><input type="checkbox" id="pf-feat"' + (p.featured ? ' checked' : '') + '><span>Show first on the storefront (featured)</span></label>' +
        '<div class="err" id="pf-err" role="alert"></div></form>',
      foot: '<button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn" id="pf-save">' + (isNew ? 'Add product' : 'Save changes') + '</button>'
    });
    const E = s => m.el.querySelector(s);
    let vars = p.variants.map(v => Object.assign({}, v));
    const prev = () => { E('#pf-prev').src = img || AD.fallbackImg(E('#pf-name').value || 'New product', E('#pf-cat').value, E('#pf-sku').value.trim().toUpperCase()); };
    E('#pf-prev').addEventListener('error', () => { E('#pf-prev').src = AD.fallbackImg(E('#pf-name').value, E('#pf-cat').value); E('#pf-err').textContent = 'That photo URL could not be loaded; the category icon will be shown instead.'; });
    const drawVars = () => {
      const price = parseFloat(E('#pf-price').value) || 0;
      E('#pf-vars').innerHTML = vars.map((v, i) => '<div class="vrow"><input class="in" data-i="' + i + '" data-k="l" value="' + esc(v.l) + '" placeholder="Label, e.g. 500 g" aria-label="Pack label">' +
        '<input class="in" data-i="' + i + '" data-k="m" type="number" min="0.001" step="0.05" value="' + esc(v.m) + '" aria-label="Multiplier">' +
        '<input class="in" data-i="' + i + '" data-k="d" type="number" min="0" max="50" step="0.5" value="' + esc(v.d || '') + '" placeholder="% off" aria-label="Extra % off">' +
        '<span class="vp">' + inr(Math.round(price * (+v.m || 0) * (1 - (+v.d || 0) / 100))) + '</span>' +
        '<button type="button" class="icon-btn sm" data-rm="' + i + '" aria-label="Remove pack size"' + (vars.length < 2 ? ' disabled' : '') + '>' + ic('x', 16) + '</button></div>').join('');
    };
    E('#pf-vars').addEventListener('input', e => {
      const t = e.target; if (t.dataset.i == null) return;
      const v = vars[+t.dataset.i]; v[t.dataset.k] = t.dataset.k === 'l' ? t.value : parseFloat(t.value) || 0;
      const sp = t.parentElement.querySelector('.vp'), price = parseFloat(E('#pf-price').value) || 0;
      sp.textContent = inr(Math.round(price * (+v.m || 0) * (1 - (+v.d || 0) / 100)));
    });
    E('#pf-vars').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { vars.splice(+b.dataset.rm, 1); drawVars(); } });
    E('#pf-addv').addEventListener('click', () => { vars.push({ l: '', m: 1 }); drawVars(); const ins = m.el.querySelectorAll('#pf-vars .vrow:last-child input'); if (ins[0]) ins[0].focus(); });
    E('#pf-price').addEventListener('input', drawVars);
    E('#pf-name').addEventListener('input', () => { if (!img) prev(); });
    E('#pf-cat').addEventListener('change', () => { if (isNew) E('#pf-sku').value = nextSku(E('#pf-cat').value); if (!img) prev(); });
    E('#pf-img').addEventListener('change', () => { img = E('#pf-img').value.trim(); E('#pf-err').textContent = ''; AD.failedImgs.delete(img); prev(); });
    E('#pf-noimg').addEventListener('click', () => { img = ''; E('#pf-img').value = ''; prev(); });
    E('#pf-file').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { img = await AD.resizeImage(f, 480); E('#pf-img').value = ''; E('#pf-err').textContent = ''; prev(); }
      catch (er) { E('#pf-err').textContent = 'That file could not be read as an image.'; }
    });
    E('#pf-save').addEventListener('click', () => {
      const err = E('#pf-err');
      const d = {
        name: E('#pf-name').value.trim(), sku: E('#pf-sku').value.trim().toUpperCase(), cat: E('#pf-cat').value, unit: E('#pf-unit').value,
        mrp: r2(parseFloat(E('#pf-mrp').value)), price: r2(parseFloat(E('#pf-price').value)), gst: +E('#pf-gst').value,
        stock: r3(parseFloat(E('#pf-stock').value) || 0), reorderAt: Math.max(0, r3(parseFloat(E('#pf-reorder').value) || 0)), alt: E('#pf-alt').value.trim(), featured: E('#pf-feat').checked, img
      };
      const vv = vars.filter(v => String(v.l).trim() && +v.m > 0).map(v => { const o = { l: String(v.l).trim(), m: +v.m }; if (+v.d > 0) o.d = +v.d; return o; });
      const probs = [];
      if (d.name.length < 2) probs.push('a product name');
      if (!/^[A-Z0-9-]{3,20}$/.test(d.sku)) probs.push('an SKU of 3–20 letters or digits');
      else if (AD.db.products().some(x => x.sku.toUpperCase() === d.sku && x.id !== p.id)) probs.push('an SKU that no other product uses');
      if (!(d.price > 0)) probs.push('a selling price');
      if (!(d.mrp > 0)) probs.push('an MRP');
      if (d.price > d.mrp) probs.push('a selling price at or below MRP');
      if (!vv.length) probs.push('at least one pack size');
      /* details for customers: keep only what was filled in */
      const info = {};
      AD.INFO_FIELDS.forEach(k => { const f = E('#pf-i-' + k); const v = f ? f.value.trim().replace(/\s+\n/g, '\n') : ''; if (v) info[k] = v; });
      if (info.mfg && info.mfg > AD.ymd(new Date())) probs.push('a manufacture date that isn’t in the future');
      if (info.mfg && info.exp && info.exp < info.mfg) probs.push('an expiry date after the manufacture date');
      if (info.fssai && !/^\d{14}$/.test(info.fssai)) probs.push('a 14-digit FSSAI licence number, or leave it empty');
      if (probs.length) { err.textContent = 'Please give ' + probs.join(', ') + '.'; return; }
      d.info = info;
      d.variants = vv;
      if (isNew) { d.id = p.id; d.order = 900 + AD.db.products().length; AD.db.addProduct(d); }
      else { if (p.mkt && AD.mandi && d.price !== p.price) d.mkt = AD.mandi.relink(p, d.price); AD.db.updateProduct(p.id, d); }
      m.close();
      AD.ui.toast((isNew ? d.name + ' added, now live on the storefront' : d.name + ' updated') + (AD.isExpired(d) ? '. Its expiry date has passed, so customers see it as Expired and can’t buy it' : ''), AD.isExpired(d) ? 'warn' : undefined);
      invRows(); invStats();
    });
    const grow = AD.fx.zoomFrom(from, '.pf-img>img');
    prev(); drawVars();
    if (grow) grow(m.el);
  }

  /* ======================= ONLINE ORDERS ======================= */
  const STEPS = ['Pending', 'Packed', 'Delivered'];
  /* ---- live delivery tracking for every order (maths shared with the customer's tracker: js/track.js) ---- */
  const TK = AD.track;
  const short = ms => TK.sameDay(ms, Date.now()) ? TK.fTime(ms) : new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ', ' + TK.fTime(ms);
  function stageOf(o, p) {
    if (o.status === 'Cancelled') return ['x', 'Cancelled'];
    if (o.status === 'Delivered') return ['checkCircle', 'Delivered'];
    if (o.status === 'Pending') return ['package', 'Waiting to be packed'];
    if (TK.hist(o, 'Out for delivery')) return ['truck', 'Out for delivery'];
    if (TK.hist(o, 'Shipped')) return ['truck', 'In transit to ' + (AD.orderLoc(o).city || 'customer')];
    return ['package', p.r.local ? 'Packed · hand it to the rider' : 'Packed · ready to ship'];
  }
  function etaText(o, p) {
    if (o.status === 'Delivered') {
      const d = p.delAt || p.due, lateBy = d - p.due;
      return 'Delivered ' + short(d) + (lateBy > 5 * 60e3 ? ' · ' + TK.span(lateBy) + ' late' : ' · on time');
    }
    if (p.late) return 'Late by ' + TK.span(p.lateBy);
    const day = Math.min(Math.floor((p.now - p.t0) / TK.DAY) + 1, p.r.b || 1);
    if (p.wait) return 'Clock starts ' + AD.clockText(p.c0);
    if (p.r.local) { const left = p.due - p.now, m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60; return 'Due in ' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'); }
    const from = p.t0 + p.r.min;
    return (p.now < from ? 'Due ' + TK.fDate(from) + (p.r.b > p.r.a ? ' – ' + TK.fDate(p.due) : '') : 'Due by ' + TK.fDate(p.due)) + (p.r.days ? ' · day ' + day + ' of ' + p.r.b : '');
  }
  function stepTime(x, p) {
    if (x.state === 'done') return x.at ? short(x.at) : 'Done';
    if (x.k === 'delivered' && !p.r.local) return 'by ' + TK.fDate(p.due);
    return (x.state === 'est' ? '~' : 'by ') + short(x.est);
  }
  /* online UPI: what the money side of the order looks like, and the buttons to confirm it */
  const ITEM_WHY = ['Out of stock', 'Damaged or poor quality', 'Customer changed their mind', 'Added by mistake', 'Other'];
  /* one product can be cancelled for as long as the whole order can */
  const canDrop = o => !!o && !o.auto && !o.invoiceNo && o.status !== 'Delivered' && o.status !== 'Cancelled';
  const CANCEL_WHY = ['Late delivery', 'Customer changed their mind', 'Out of stock', 'Can’t deliver to this address', 'Customer not reachable', 'Other'];
  function upiBox(o) {
    const P = o.payment || {}, rf = o.refund, U = AD.upi;
    let h = '';
    if (U.isOnline(o) && !(o.status === 'Cancelled' && P.status !== 'Paid' && P.status !== 'Submitted')) {
      const ref = P.utr ? ' · UPI ref <b class="mono">' + esc(P.utr) + '</b>' : '', amt = inr(P.amount != null ? P.amount : o.t.total);
      const btns = P.status === 'Submitted' || P.status === 'Awaiting' || P.status === 'NotReceived'
        ? ' <span class="ub">' + (P.status !== 'NotReceived' || P.utr ? '<button type="button" class="btn sm" data-act="ord-upi-ok" data-no="' + esc(o.no) + '">' + ic('check', 14) + ' Payment received</button>' : '') +
          (P.status === 'Submitted' ? '<button type="button" class="btn ghost sm danger-t" data-act="ord-upi-no" data-no="' + esc(o.no) + '">Not received</button>' : '') + '</span>' : '';
      h += '<div class="atk upi ' + esc(String(P.status || '').toLowerCase()) + '">' + ic('qr', 16) + ' <span>' + ({
        Paid: '<b>Paid online ' + amt + '</b>' + ref + '. Don’t collect money at the door.',
        Submitted: '<b>Customer says they paid ' + amt + ' by UPI</b>' + ref + '. ' + (o.demo ? 'TEST order: no real money moved (demo UPI ' + esc(AD.DEMO_PAY.upiId) + ').' : 'Check it arrived in the shop’s UPI app (' + esc(cfg().upiId || 'your UPI ID') + '), then confirm.'),
        NotReceived: '<b>Payment not received</b>' + ref + '. The customer was asked to pay again or pay at the door: collect ' + amt + ' unless it arrives.',
        Awaiting: '<b>Not paid online yet</b>. If it stays unpaid, collect ' + amt + ' at the door by UPI or cash.'
      }[P.status] || '') + '</span>' + btns + '</div>';
    }
    const before = (o.refunded || []).reduce((a, r) => a + r.amount, 0);
    if (before) h += '<div class="atk free">' + ic('check', 16) + ' <span>Refunded earlier: ' + inr(before) + '.</span></div>';
    /* money owed back for a cancelled order or product (a late free order shows its refund in lateBox) */
    if (rf && !TK.lateFree(o)) h += '<div class="atk free">' + ic('refresh', 16) + ' <span>' + (rf.status === 'Done' ? 'Refunded ' + inr(rf.amount) + ' ' + esc(short(rf.doneAt)) + '.' : '<b>Refund ' + inr(rf.amount) + '</b> to the customer’s UPI' + (P.utr ? ' (they paid with ref ' + esc(P.utr) + ')' : '') + '.') + '</span>' +
      (rf.status !== 'Done' ? ' <button type="button" class="btn sm" data-act="ord-refund" data-no="' + esc(o.no) + '">' + ic('check', 14) + ' Mark refunded</button>' : '') + '</div>';
    return h;
  }
  /* money the customer has already paid online (or a GST bill made) has to go back, rather than "don't collect" */
  const paidAmount = o => AD.upi.paidOnline(o) ? +(o.payment.amount != null ? o.payment.amount : o.t.total) || 0 : 0;
  /* late city order = free: tell staff not to collect, or to refund what was paid or billed */
  function lateBox(o) {
    if (!TK.lateFree(o)) return '';
    const mins = (o.promise || {}).freeAfterMins || TK.lateMins(), rf = o.refund, all = TK.allFree(o), pay = TK.payable(o);
    return '<div class="atk free">' + ic('tag', 16) + ' <span><b>' + (all ? 'Free order' : inr(TK.waived(o)) + ' off (free up to ' + inr(TK.lateCap(o)) + ')') + ': took longer than ' + esc(mins) + ' minutes.</b> ' +
      (rf ? (rf.status === 'Done' ? 'Refunded ' + inr(rf.amount) + ' ' + esc(short(rf.doneAt)) + '.' : 'Refund ' + inr(rf.amount) + ' to the customer' + (o.invoiceNo ? ' (the GST bill stays as issued).' : '.')) :
        all ? 'Don’t collect any money (was ' + inr(TK.waived(o)) + ').' : 'Collect only ' + inr(pay.total) + ' (was ' + inr(o.lateFree ? o.lateFree.was : o.t.total) + ').') + '</span>' +
      (rf && rf.status !== 'Done' ? ' <button type="button" class="btn sm" data-act="ord-refund" data-no="' + esc(o.no) + '">' + ic('check', 14) + ' Mark refunded</button>' : '') + '</div>';
  }
  /* ---- bought at a nearby store: to deliver on time, the delivery boy buys some of the items at a shop near the
     customer with his own money, and the shop repays him. The customer still pays the shop's price.
     o.nearby = { boy {name, phone}, items [{pid, vi, name, label, qty, m, price, paid}], paid, shopValue, status Owed|Repaid, at, repaidAt }.
     Those items were never taken off the shop's shelf, so their stock goes back when the purchase is recorded. ---- */
  const nbOpen = o => o.status !== 'Cancelled' && o.status !== 'Delivered' && (o.delivery || {}).zone !== 'state' && (o.delivery || {}).zone !== 'india';
  function nearbyBox(o) {
    const nb = o.nearby, n = esc(o.no);
    if (nb) {
      const extra = r2(nb.paid - nb.shopValue);
      return '<div class="pk-box on ' + (nb.status === 'Repaid' ? 'pk-Done' : '') + '"><div class="pk-h"><b>' + ic('cart', 16) + ' Bought at a nearby store by ' + esc(nb.boy.name) + '</b>' +
        (nb.boy.phone ? '<small class="mut"><a href="tel:' + esc(nb.boy.phone) + '">' + esc(nb.boy.phone) + '</a></small>' : '') + '</div>' +
        '<small>' + nb.items.map(i => esc(i.name) + ' ' + esc(i.label || '') + ' × ' + esc(i.qty) + ' (' + inr(i.paid) + ')').join(', ') + '</small>' +
        '<small class="mut">He paid ' + inr(nb.paid) + '; the customer pays your price, ' + inr(nb.shopValue) + (extra > 0 ? ', so the shop loses ' + inr(extra) : extra < 0 ? ', so the shop gains ' + inr(-extra) : '') + '.</small>' +
        (nb.status === 'Repaid'
          ? '<small>' + ic('check', 14) + ' Repaid ' + inr(nb.paid) + ' to ' + esc(nb.boy.name) + ' ' + esc(AD.fmtDT(nb.repaidAt)) + '.</small>'
          : '<div class="oc-a"><b class="danger-t">Repay ' + inr(nb.paid) + ' to ' + esc(nb.boy.name) + '</b>' +
            '<button type="button" class="btn sm" data-act="nb-repaid" data-no="' + n + '">' + ic('check', 14) + ' Mark repaid</button>' +
            (nbOpen(o) ? '<button type="button" class="btn ghost sm" data-act="nb-undo" data-no="' + n + '">Undo</button>' : '') + '</div>') + '</div>';
    }
    if (!nbOpen(o)) return '';
    return '<details class="pk-box"><summary>' + ic('cart', 16) + ' <b>Delivery boy buys items at a nearby store</b> <small class="mut">to deliver on time; the shop repays him</small></summary>' +
      '<div class="pk-its">' + o.lines.map((l, i) => '<div class="pk-it"><label><input type="checkbox" id="nbc-' + n + '-' + i + '"> ' + esc(l.name) + ' <small class="mut">' + esc(l.label || '') + ' × ' + esc(l.qty) + ' · your price ' + inr(l.price * l.qty) + '</small></label>' +
        '<label class="f">He paid ₹<input class="in" id="nbp-' + n + '-' + i + '" type="number" min="0" step="1" inputmode="decimal" style="width:7em" aria-label="Amount he paid for ' + esc(l.name) + '"></label></div>').join('') + '</div>' +
      '<div class="row2"><label class="f">Delivery boy’s name<input class="in" id="nbb-' + n + '" list="pk-boys" maxlength="60" autocomplete="off" data-change="nb-boy" data-no="' + n + '"></label>' +
      '<label class="f">His mobile<input class="in" id="nbm-' + n + '" inputmode="numeric" maxlength="10" autocomplete="off"></label></div>' +
      '<div class="err" id="nbe-' + n + '" role="alert"></div>' +
      '<button type="button" class="btn sm" data-act="nb-save" data-no="' + n + '">' + ic('check', 16) + ' Record purchase</button></details>';
  }
  function saveNearby(no) {
    const o = AD.db.getOrder(no); if (!o || o.nearby || !nbOpen(o)) return;
    const v = id => (document.getElementById(id) || {}).value || '', err = document.getElementById('nbe-' + no);
    const name = AD.personName(v('nbb-' + no)), phone = v('nbm-' + no).replace(/\D/g, '');
    const items = o.lines.map((l, i) => (document.getElementById('nbc-' + no + '-' + i) || {}).checked
      ? { pid: l.pid, vi: l.vi, name: l.name, label: l.label || '', qty: l.qty, m: l.m || 1, price: l.price, paid: r2(parseFloat(v('nbp-' + no + '-' + i)) || 0) } : null).filter(Boolean);
    const probs = [];
    if (!items.length) probs.push('tick the items he bought');
    if (items.some(i => !(i.paid > 0))) probs.push('enter what he paid for each ticked item');
    if (items.some(i => i.paid > 100000)) probs.push('a sensible amount');
    if (!name) probs.push('enter the delivery boy’s name (' + AD.NAME_HELP + ')');
    if (!/^[6-9]\d{9}$/.test(phone)) probs.push('enter his 10-digit mobile number');
    if (probs.length) { err.textContent = 'Please ' + probs.join(', ') + '.'; return; }
    const paid = r2(items.reduce((a, i) => a + i.paid, 0)), shopValue = r2(items.reduce((a, i) => a + i.price * i.qty, 0));
    AD.db.adjustStock(items, 1);   /* not taken from the shop's shelf */
    AD.db.updateOrder(no, { nearby: { boy: { name, phone }, items, paid, shopValue, status: 'Owed', at: Date.now() } });
    AD.ui.toast('Recorded: the shop owes ' + name + ' ' + inr(paid) + '. Stock for those items is back on your shelf.');
    vOrders();
  }
  /* ---- the delivery boy taking a city order to the customer: o.rider = { name, phone, at }.
     The customer sees his name and number on their tracking page. A city order can't go out for delivery without one. ---- */
  const isCity = o => !((o.delivery || {}).zone === 'state' || (o.delivery || {}).zone === 'india');
  function riderBox(o) {
    if (!isCity(o) || o.status === 'Cancelled') return '';
    const r = o.rider, n = esc(o.no), live = o.status !== 'Delivered';
    if (r && !live) return '<div class="oc-c">' + ic('truck', 16) + '<div class="mut">Delivered by <b>' + esc(r.name) + '</b> · ' + esc(r.phone) + '</div></div>';
    if (!live) return '';
    const hub = AD.hubFor(AD.orderLoc(o).pin, cfg(), AD.orderLoc(o).area);
    const pick = hub ? '<div class="oc-c oc-hub">' + ic('store', 16) + '<div>Pick up at <b>' + esc(hub.label) + '</b><div class="mut">nearest to the customer · about ' + hub.km.toFixed(1) + ' km, ' + Math.round(hub.ride) + ' min ride</div></div></div>' : '';
    const form = '<div class="row2"><label class="f">Delivery boy’s name<input class="in" id="rdn-' + n + '" list="pk-boys" maxlength="60" autocomplete="off" data-change="rd-boy" data-no="' + n + '" value="' + esc(r ? r.name : '') + '"></label>' +
      '<label class="f">His mobile<input class="in" id="rdm-' + n + '" inputmode="numeric" maxlength="10" autocomplete="off" value="' + esc(r ? r.phone : '') + '"></label></div>' +
      '<div class="err" id="rde-' + n + '" role="alert"></div>' +
      '<button type="button" class="btn sm" data-act="rd-save" data-no="' + n + '">' + ic('check', 16) + ' ' + (r ? 'Change delivery boy' : 'Assign delivery boy') + '</button>';
    const gps = r ? '<div class="oc-gps"><button type="button" class="btn ghost sm" data-act="rd-gps" data-no="' + n + '">' + ic('pin', 16) + ' Live GPS link for ' + esc(r.name) + '</button></div>' : '';
    return pick + (r
      ? '<details class="pk-box on" id="rd-' + n + '"><summary>' + ic('truck', 16) + ' <b>Delivery boy: ' + esc(r.name) + '</b> <small class="mut"><a href="tel:' + esc(r.phone) + '">' + esc(r.phone) + '</a> · the customer can see this · change</small></summary>' + form + '</details>' + gps
      : '<details class="pk-box" id="rd-' + n + '"><summary>' + ic('truck', 16) + ' <b>Assign a delivery boy</b> <small class="mut">needed before it goes out for delivery</small></summary>' + form + '</details>');
  }
  /* the private link he opens on his phone to share his live location with this customer (js/gps.js) */
  async function gpsLink(no) {
    const o = AD.db.getOrder(no); if (!o || !o.rider) return;
    let url;
    try { url = await AD.gps.link(no); } catch (e) { AD.ui.toast('Could not make the GPS link: ' + e.message, 'err'); return; }
    const msg = 'Delivery ' + no + ': open this link, then press “Share my live location”. Keep the page open while you ride. ' + url;
    const m = AD.ui.modal({
      title: 'Live GPS · ' + no,
      body: '<p>Send this link to <b>' + esc(o.rider.name) + '</b> (' + esc(o.rider.phone) + '). He opens it on his phone and presses <b>Share my live location</b>. The customer then sees him move on the map while the order is out for delivery.</p>' +
        (AD.cloud.on ? '' : '<p class="hint warn">' + ic('alert', 16) + ' <span><b>The shop is not online yet.</b> Until it is connected to Supabase, this link works only in this browser on this computer, not on his phone.</span></p>') +
        '<label class="f">Private link<input class="in" id="gps-url" readonly value="' + esc(url) + '"></label>' +
        '<p class="mut sm">The link shows him the customer’s name, mobile and address, so send it only to him. It stops working when the order is delivered or given to someone else.</p>',
      foot: '<button type="button" class="btn ghost" id="gps-copy">' + ic('file', 16) + ' Copy link</button><a class="btn" id="gps-wa" target="_blank" rel="noopener" href="' + esc('https://wa.me/91' + o.rider.phone + '?text=' + encodeURIComponent(msg)) + '">' + ic('send', 16) + ' Send on WhatsApp</a>'
    });
    m.el.querySelector('#gps-copy').addEventListener('click', () => (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => AD.ui.toast('Link copied'),
      () => { m.el.querySelector('#gps-url').select(); AD.ui.toast('Press Ctrl+C to copy the link', 'warn'); }));
  }
  function saveRider(no) {
    const o = AD.db.getOrder(no); if (!o || o.status === 'Cancelled' || o.status === 'Delivered') return;
    const v = id => (document.getElementById(id) || {}).value || '', err = document.getElementById('rde-' + no);
    const name = AD.personName(v('rdn-' + no)), phone = v('rdm-' + no).replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
    const probs = [];
    if (!name) probs.push('the delivery boy’s name (' + AD.NAME_HELP + ')');
    if (!/^[6-9]\d{9}$/.test(phone)) probs.push('his 10-digit mobile number');
    if (phone && phone === String(o.customer.phone || '').replace(/\D/g, '').slice(-10)) probs.push('his own number, not the customer’s');
    if (probs.length) { err.textContent = 'Please give ' + probs.join(', ') + '.'; return; }
    AD.db.updateOrder(no, { rider: { name, phone, at: Date.now() } });
    AD.ui.toast(name + ' is delivering ' + no + '. The customer can see his name and number.');
    vOrders();
  }
  /* total still owed to delivery boys for nearby purchases */
  const nbOwed = () => AD.db.orders().filter(o => o.nearby && o.nearby.status === 'Owed');
  function trackBox(o) {
    if (o.status === 'Cancelled') { const c = TK.hist(o, 'Cancelled'); return '<div class="atk cancel">' + ic('x', 16) + ' <b>' + (o.cancelledBy === 'customer' ? 'Cancelled by the customer' : 'Cancelled by the shop') + '</b>' + (o.cancelReason ? ' (' + esc(o.cancelReason) + ')' : '') + (c ? ' ' + esc(short(c)) : '') + '. Items went back into stock; nothing to collect.</div>'; }
    const p = TK.plan(o), sg = stageOf(o, p);
    return '<div class="atk ' + (o.status === 'Delivered' ? 'fin' : p.late ? 'late' : '') + '" data-atk="' + esc(o.no) + '" data-key="' + esc(p.key) + '">' +
      '<div class="atk-h"><span class="atk-now">' + ic(sg[0], 16) + ' ' + esc(sg[1]) + '</span><b class="atk-eta" data-atk-eta>' + esc(etaText(o, p)) + '</b></div>' +
      '<div class="atk-bar" aria-hidden="true"><i data-atk-fill style="width:' + (p.prog * 100).toFixed(1) + '%"></i><span class="atk-truck" data-atk-truck style="left:' + (p.prog * 100).toFixed(1) + '%">' + ic(o.status === 'Delivered' ? 'check' : 'truck', 13) + '</span></div>' +
      '<ol class="atk-steps" style="--n:' + p.list.length + '">' + p.list.map(x => '<li class="k-' + x.state + '"><span class="atk-dot">' + ic(x.state === 'done' ? 'check' : x.icon, 12) + '</span><b>' + esc(x.label) + '</b><small>' + esc(stepTime(x, p)) + '</small></li>').join('') + '</ol></div>';
  }
  /* items in the order: a packing checklist while it's being packed, then the stage each item is at */
  function itemRows(o) {
    const picking = o.status === 'Pending', picked = o.picked || [], stage = stageOf(o, o.status === 'Cancelled' ? null : TK.plan(o));
    const done = o.status !== 'Pending' && o.status !== 'Cancelled';
    return '<ul class="oc-items">' + (picking ? '<li class="oc-pick-h"><span>' + ic('package', 14) + ' Packing: <b>' + picked.length + ' of ' + o.t.rows.length + '</b> items</span><span class="oc-pick-bar"><i style="width:' + (picked.length / Math.max(1, o.t.rows.length) * 100) + '%"></i></span></li>' : '') +
      o.t.rows.map((r, i) => {
        const on = picked.includes(i);
        return '<li class="' + (picking && on ? 'picked' : '') + '">' +
          (picking ? '<label class="oc-pick"><input type="checkbox" data-change="ord-pick" data-no="' + esc(o.no) + '" data-i="' + i + '"' + (on ? ' checked' : '') + '><span>' + esc(r.name) + ' <small>' + esc(r.label) + ' × ' + esc(r.qty) + '</small></span></label>'
            : '<span>' + esc(r.name) + ' <small>' + esc(r.label) + ' × ' + esc(r.qty) + '</small>' + (done ? ' <em class="it-st ' + (o.status === 'Delivered' ? 'fin' : '') + '">' + ic(stage[0], 11) + ' ' + esc(o.status === 'Delivered' ? 'Delivered' : stage[1].split(' · ')[0]) + '</em>' : '') + '</span>') +
          '<span class="it-r">' + inr(r.gross) + (canDrop(o) ? '<button type="button" class="it-x" data-act="ord-item-cancel" data-no="' + esc(o.no) + '" data-i="' + i + '" title="Cancel this product" aria-label="Cancel ' + esc(r.name) + ' in ' + esc(o.no) + '">' + ic('x', 14) + '</button>' : '') + '</span></li>';
      }).join('') +
      (o.cancelled || []).map(l => '<li class="it-c"><span><s>' + esc(l.name) + ' <small>' + esc(l.label) + ' × ' + esc(l.qty) + '</small></s> <em class="it-st bad">Cancelled</em> <small>' + (l.by === 'customer' ? 'by the customer' : 'by the shop') + ': ' + esc(l.why) + '</small></span><s>' + inr(l.price * l.qty) + '</s></li>').join('') +
      (o.t.extra ? '<li><span>Delivery charge</span><span>' + inr(o.t.extra) + '</span></li>' : '') + '</ul>';
  }
  /* every second while Online orders is open: move countdowns and bars, redraw a card only when its stage changes */
  let tkTimer = 0;
  function tkTick() {
    if (tab !== 'orders' || !document.querySelector('[data-atk]')) { clearInterval(tkTimer); tkTimer = 0; return; }
    let redraw = false;
    document.querySelectorAll('[data-atk]').forEach(el => {
      const o = AD.db.getOrder(el.dataset.atk); if (!o) return;
      const p = TK.plan(o);
      if (p.key !== el.dataset.key) { redraw = true; return; }
      const e = el.querySelector('[data-atk-eta]'); if (e) e.textContent = etaText(o, p);
      const f = el.querySelector('[data-atk-fill]'), t = el.querySelector('[data-atk-truck]');
      if (f) f.style.width = (p.prog * 100).toFixed(1) + '%';
      if (t) t.style.left = (p.prog * 100).toFixed(1) + '%';
    });
    if (sweepLate()) redraw = true;
    if (redraw) vOrders();
  }
  function orderCard(o) {
    const nx = TK.nextStep(o), late = TK.isLive(o) && TK.plan(o).late;
    const dz = o.delivery || { zone: 'local', label: 'Express · ' + cfg().city, eta: cfg().etaMins + ' mins' };
    return '<article class="ocard ' + esc(o.status) + '"><div class="oc-h"><div><b>' + esc(o.no) + '</b>' +
      '<span class="oc-pills">' + (o.demo ? '<span class="pill demo" title="Test record (demo mode or sample data): not a real sale">TEST</span>' : '') +
      '<span class="pill zone ' + esc(dz.zone) + '">' + ic(dz.zone === 'local' ? 'zap' : 'truck', 12) + ' ' + esc(dz.label) + ' · ' + esc(dz.eta) + '</span></span>' +
      '<small>' + esc(AD.fmtDT(o.date)) + (o.t.inter ? ' · IGST' : '') + (o.edited ? ' · address edited ' + esc(AD.fmtTime(o.edited)) : '') + '</small></div>' +
      '<span class="oc-st">' + (late ? '<span class="pill late">Late</span>' : '') + '<span class="pill ' + esc(o.status) + '">' + esc(o.status) + '</span></span></div>' +
      trackBox(o) +
      '<div class="oc-c">' + ic('user', 16) + '<div><b>' + esc(o.customer.name) + '</b> · ' + esc(o.customer.phone) + '<div class="mut">' + esc(o.customer.address) + '</div></div></div>' +
      (function () {
        const L = AD.orderLoc(o); if (!L.state) return '';
        const chip = (k, v, lbl) => v ? '<button type="button" class="lchip" data-act="ord-loc-pick" data-k="' + k + '" data-st="' + esc(L.state) + '" data-city="' + esc(L.city) + '" data-area="' + esc(L.area) + '" title="Show all orders for ' + esc(v) + '">' + (lbl || '') + esc(v) + '</button>' : '';
        return '<div class="oc-loc">' + ic('pin', 14) + chip('area', L.area, '<b>Area</b> ') + chip('city', L.city) + chip('st', L.state) + (L.pin ? '<span class="mut">PIN ' + esc(L.pin) + '</span>' : '') + '</div>';
      })() +
      riderBox(o) + itemRows(o) + (o.auto ? '' : nearbyBox(o)) +
      lateBox(o) + upiBox(o) + '<div class="oc-t"><span>' + esc(AD.invoice.modeName(o.payment.mode)) + ' · ' + esc(o.t.count) + ' products' + (o.status === 'Cancelled' ? ' · cancelled' : o.lateFree ? (TK.allFree(o) ? ' · free order' : ' · late: ' + inr(TK.waived(o)) + ' off') : '') + '</span><b>' + (o.status === 'Cancelled' ? '<s>' + inr(o.t.total) + '</s>' : inr(o.t.total)) + '</b></div>' +
      '<div class="oc-a">' + (nx ? '<button type="button" class="btn sm" data-act="ord-status" data-no="' + esc(o.no) + '" data-s="' + esc(nx.s) + '">' + ic(nx.icon, 16) + ' ' + esc(nx.label) + '</button>' : '') +
      (o.invoiceNo ? '<button type="button" class="btn ghost sm" data-act="iv-view" data-no="' + esc(o.invoiceNo) + '">' + ic('printer', 16) + ' ' + esc(o.invoiceNo) + '</button>'
        : o.status !== 'Cancelled' && !o.auto ? '<button type="button" class="btn ghost sm" data-act="ord-bill" data-no="' + esc(o.no) + '">' + ic('receipt', 16) + ' Convert to GST bill</button>'
        : o.status === 'Cancelled' || o.auto ? '<button type="button" class="btn ghost sm" data-act="ord-receipt" data-no="' + esc(o.no) + '">' + ic('receipt', 16) + ' Receipt</button>' : '') +
      (canEdit(o) ? '<button type="button" class="btn ghost sm" data-act="ord-edit" data-no="' + esc(o.no) + '">' + ic('pin', 16) + ' Edit address</button>' : '') +
      (o.status !== 'Delivered' && o.status !== 'Cancelled' && !o.invoiceNo && !o.auto ? '<button type="button" class="btn ghost sm danger-t" data-act="ord-cancel" data-no="' + esc(o.no) + '">Cancel</button>' : '') +
      '</div></article>';
  }
  /* State → City → Area filter, built only from places that actually have orders */
  function locBar(all) {
    const Ls = all.map(o => AD.orderLoc(o)), Fl = F.loc;
    const count = (arr, k) => { const m = {}; arr.forEach(L => { if (L[k]) m[L[k]] = (m[L[k]] || 0) + 1; }); return Object.keys(m).sort((a, b) => a.localeCompare(b)).map(n => [n, m[n]]); };
    const inSt = Ls.filter(L => !Fl.st || L.state === Fl.st), inCity = inSt.filter(L => !Fl.city || L.city === Fl.city);
    const sel = (id, k, label, opts, val, dis) => '<label class="f inline">' + label + '<select id="' + id + '" class="in" data-change="ord-loc" data-k="' + k + '"' + (dis ? ' disabled' : '') + '>' +
      '<option value="">All</option>' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[0]) + ' (' + o[1] + ')</option>').join('') + '</select></label>';
    const on = Fl.st || Fl.city || Fl.area;
    return '<div class="toolbar locbar">' + ic('pin', 18) +
      sel('ord-st', 'st', 'State', count(Ls, 'state'), Fl.st) +
      sel('ord-city', 'city', 'City', count(inSt, 'city'), Fl.city) +
      sel('ord-area', 'area', 'Area / locality', count(inCity, 'area'), Fl.area, !Fl.city) +
      (on ? '<button type="button" class="btn ghost sm" data-act="ord-loc-clear">Clear location</button>' : '') + '</div>';
  }
  const locMatch = o => { const L = AD.orderLoc(o), Fl = F.loc; return (!Fl.st || L.state === Fl.st) && (!Fl.city || L.city === Fl.city) && (!Fl.area || L.area === Fl.area); };
  function vOrders() {
    const all = AD.db.orders(), ords = all.filter(locMatch), counts = { all: ords.length };
    STEPS.concat('Cancelled').forEach(s => { counts[s] = ords.filter(o => o.status === s).length; });
    const list = AD.due.sort(F.ord === 'all' ? ords : ords.filter(o => o.status === F.ord));   /* the order due first on top (js/due.js) */
    $('#aview').innerHTML = '<div class="ftabs scroll">' + ['all'].concat(STEPS, 'Cancelled').map(s => '<button type="button" class="ftab ' + (F.ord === s ? 'on' : '') + '" data-act="ord-filter" data-v="' + s + '">' + (s === 'all' ? 'All orders' : s) + ' <i>' + counts[s] + '</i></button>').join('') + '</div>' +
      locBar(all) +
      '<p class="hint">' + ic('zap', 16) + ' New storefront orders show up here straight away, even from another browser tab. The one due first is on top. Stock is held back when the order is placed and returned if you cancel it. ' + AD.due.notifyBtn() + '</p>' +
      (function () { const ow = nbOwed(); return ow.length ? '<p class="hint warn">' + ic('wallet', 16) + ' <b>' + inr(ow.reduce((a, o) => a + o.nearby.paid, 0)) + ' owed to delivery boys</b> for items they bought at nearby stores (' + ow.map(o => esc(o.nearby.boy.name) + ': ' + inr(o.nearby.paid) + ' for ' + esc(o.no)).join(', ') + '). Repay them and click <b>Mark repaid</b> on the order.</p>' : ''; })() +
      '<datalist id="pk-boys">' + knownBoys().map(b => '<option value="' + esc(b.name) + '" label="' + esc(b.phone || '') + '">').join('') + '</datalist>' +
      (list.length ? '<div class="ocards">' + list.map(orderCard).join('') + '</div>' : '<div class="empty">' + ic('truck', 36) + '<h3>No ' + (F.ord === 'all' ? '' : F.ord.toLowerCase() + ' ') + 'orders' + (F.loc.st ? ' for ' + esc(F.loc.area || F.loc.city || F.loc.st) : '') + '</h3><p>' + (F.loc.st ? 'Try another area, city or state, or clear the location filter.' : 'Orders placed on the storefront will appear here.') + '</p>' +
        (F.loc.st ? '<button type="button" class="btn ghost" data-act="ord-loc-clear">Clear location</button>' : '<a class="btn ghost" href="index.html">Open storefront</a>') + '</div>');
    if (!tkTimer && document.querySelector('[data-atk]')) tkTimer = setInterval(tkTick, 1000);
  }
  /* ---- edit an order's delivery address: pincode → state, city, area; re-prices delivery + GST if the zone changes ---- */
  const canEdit = o => !o.invoiceNo && (o.status === 'Pending' || o.status === 'Packed');
  function streetOf(o) {
    const c = o.customer || {};
    if (c.street) return c.street;
    const L = AD.orderLoc(o);
    let s = String(c.address || '');
    const tail = [L.area, L.city, L.state, 'India'].filter(Boolean);
    s = s.replace(/[,\s–-]*(PIN\s*)?\b[1-8]\d{5}\b\s*$/i, '');           // trailing pincode
    for (let i = 0; i < 4; i++) tail.slice().reverse().forEach(t => { s = s.replace(new RegExp('[,\\s]*' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i'), ''); });
    return s.trim();
  }
  function editOrder(no) {
    const o = AD.db.getOrder(no); if (!o) return;
    if (!canEdit(o)) { AD.ui.toast(o.invoiceNo ? 'This order is already billed (' + o.invoiceNo + '), so its address can’t change' : 'Only pending or packed orders can be edited', 'warn'); return; }
    const c = o.customer, L = AD.orderLoc(o), s = cfg();
    const m = AD.ui.modal({
      title: 'Edit delivery address · ' + o.no,
      body: '<form id="eo-f" class="eo" novalidate><div class="g2">' +
        '<label class="f">Customer name<input id="eo-name" class="in" value="' + esc(c.name) + '"></label>' +
        '<label class="f">Mobile<input id="eo-phone" class="in" inputmode="numeric" maxlength="10" value="' + esc(c.phone) + '"></label></div>' +
        '<label class="f">Pincode<input id="eo-pin" class="in" inputmode="numeric" maxlength="6" value="' + esc(L.pin) + '"></label>' +
        '<div class="g2"><label class="f">State / UT<select id="eo-st" class="in">' + AD.stateOptions(L.state) + '</select></label>' +
        '<label class="f">City<select id="eo-city" class="in">' + AD.cityOptions(L.state, L.city) + '</select></label></div>' +
        '<label class="f" id="eo-cow"' + (AD.isOtherCity(L.state, L.city) ? '' : ' hidden') + '>City / town<input id="eo-co" class="in" value="' + esc(AD.isOtherCity(L.state, L.city) ? L.city : '') + '"></label>' +
        '<label class="f">Area / locality<select id="eo-area" class="in">' + AD.areaOptions(L.city, L.area) + '</select></label>' +
        '<label class="f" id="eo-aow" hidden>Area / locality (type)<input id="eo-ao" class="in" placeholder="Type the area or locality"></label>' +
        '<label class="f">House / flat, building, street, landmark<textarea id="eo-street" class="in" rows="2">' + esc(streetOf(o)) + '</textarea></label>' +
        '<div id="eo-sum" class="eo-sum" aria-live="polite"></div><div class="err" id="eo-err" role="alert"></div></form>',
      foot: '<button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn" id="eo-save">' + ic('check', 18) + ' Save address</button>'
    });
    const q = x => m.el.querySelector(x);
    const areaUI = (city, area) => {
      q('#eo-area').innerHTML = AD.areaOptions(city, area);
      const typed = q('#eo-area').value === '__other';
      q('#eo-aow').hidden = !typed; q('#eo-ao').value = typed && AD.isOtherArea(city, area) ? area : '';
    };
    areaUI(L.city, L.area);
    const city = () => q('#eo-city').value === '__other' ? q('#eo-co').value.trim() : q('#eo-city').value;
    const area = () => q('#eo-area').value === '__other' ? q('#eo-ao').value.trim() : q('#eo-area').value;
    /* what the order becomes at this pincode: zone, delivery charge, GST type, total */
    const preview = () => {
      const pin = q('#eo-pin').value, z = AD.deliveryZone(pin, s, area()), out = q('#eo-sum');
      if (!z) { out.innerHTML = pin.length === 6 ? '<span class="zn bad">' + ic('alert', 14) + ' ' + esc(pin) + ' is not a valid Indian pincode</span>' : ''; return null; }
      const sub = o.lines.concat(o.cancelled || []).reduce((a, l) => a + l.price * l.qty, 0), fee = sub >= z.freeAbove   /* a cancelled product never costs them free delivery */ ? 0 : z.fee;
      const t = AD.computeBill(o.lines, null, fee, z.inter);
      const veg = !z.perishOk ? o.lines.filter(l => { const p = AD.db.getProduct(l.pid); return p && AD.PERISHABLE.includes(p.cat); }) : [];
      const label = z.zone === 'local' ? 'Express · ' + s.city : z.label;
      out.innerHTML = '<span class="zn ' + z.zone + '">' + ic(z.zone === 'local' ? 'zap' : 'truck', 14) + ' <span><b>' + esc(label) + ' · ' + esc(z.eta) + '</b><br>Delivery ' + (fee ? inr(fee) : 'free') +
        ' · ' + (t.inter ? 'IGST' : 'CGST + SGST') + ' · Total ' + inr(t.total) + (t.total !== o.t.total ? ' <s>' + inr(o.t.total) + '</s>' : '') + '</span></span>' +
        (veg.length ? '<span class="zn bad">' + ic('alert', 14) + ' ' + esc(veg.map(l => l.name).join(', ')) + ' can only be delivered within ' + esc(s.city) + '</span>' : '');
      return { z, t, fee, veg, label };
    };
    preview();
    q('#eo-pin').addEventListener('input', () => {
      const el = q('#eo-pin'), v = el.value.replace(/\D/g, ''); if (v !== el.value) el.value = v;
      const st = v.length === 6 ? AD.pinState(v) : '';
      if (st) {
        const cityG = AD.pinCity(v) || (AD.CITIES[st] || []).map(x => x.name).find(n => AD.pinArea(v, n)) || '';
        q('#eo-st').value = st; q('#eo-city').innerHTML = AD.cityOptions(st, cityG); q('#eo-cow').hidden = true;
        areaUI(cityG, AD.pinArea(v, cityG));
      }
      preview();
    });
    q('#eo-st').addEventListener('change', () => { q('#eo-city').innerHTML = AD.cityOptions(q('#eo-st').value, ''); q('#eo-cow').hidden = true; areaUI('', ''); preview(); });
    q('#eo-city').addEventListener('change', () => {
      const o2 = q('#eo-city').value === '__other'; q('#eo-cow').hidden = !o2;
      areaUI(o2 ? '__typed' : q('#eo-city').value, o2 ? '' : AD.pinArea(q('#eo-pin').value, q('#eo-city').value)); preview();
    });
    q('#eo-area').addEventListener('change', () => { const o2 = q('#eo-area').value === '__other'; q('#eo-aow').hidden = !o2; preview(); if (o2) q('#eo-ao').focus(); });
    q('#eo-ao').addEventListener('input', preview);
    q('#eo-save').addEventListener('click', () => {
      const name = AD.personName(q('#eo-name').value), phone = q('#eo-phone').value.replace(/\D/g, ''), pin = q('#eo-pin').value, st = q('#eo-st').value;
      const ci = city(), ar = area(), street = q('#eo-street').value.trim(), pv = preview(), errs = [];
      if (!name) errs.push('the customer’s name (' + AD.NAME_HELP + ')');
      if (!/^[6-9]\d{9}$/.test(phone)) errs.push('a 10-digit mobile number');
      if (!pv) errs.push('a valid 6-digit pincode');
      else if (st !== pv.z.state) errs.push('the right state (pincode ' + pin + ' is in ' + pv.z.state + ')');
      if (!ci) errs.push('the city');
      if (!ar) errs.push('the area / locality');
      if (street.length < 4) errs.push('the house / street line');
      if (pv && pv.veg.length) errs.push('a ' + s.city + ' pincode (this order has fresh vegetables)');
      if (errs.length) { q('#eo-err').textContent = 'Please give ' + errs.join(', ') + '.'; return; }
      const cust = Object.assign({}, c, { name, phone, pincode: pin, state: pv.z.state, city: ci, area: ar, street,
        address: street + ', ' + ar + ', ' + ci + ', ' + pv.z.state + ', India – ' + pin });
      const changed = pv.t.total !== o.t.total, startAt = pv.z.zone === 'local' ? AD.clockStart(TK.tOf(o), s) : null;
      /* the late promise follows the new address: other city areas have their own time, and none applies outside the city */
      const promise = o.promise && !o.lateFree ? TK.promiseFor(pv.z) || null : o.promise;
      AD.db.updateOrder(o.no, { customer: cust, t: pv.t, promise, delivery: Object.assign({ zone: pv.z.zone, label: pv.label, eta: pv.z.eta, etaLong: pv.z.etaLong }, startAt ? { startAt } : {}), edited: Date.now() });
      m.close();
      AD.ui.toast(o.no + ' address updated' + (changed ? ', new total ' + inr(pv.t.total) : ''));
      vOrders();
    });
  }
  /* late city order = free order, up to the limit stamped on it (the promise is in js/track.js). Saves it on the order once:
     not billed yet → the order's bill drops by the waived amount (₹0 when it is within the limit), so the rider collects only the rest;
     already billed → the GST bill stays as issued and the waived amount is refunded, until marked refunded. */
  function applyLate(o) {
    if (!o || o.lateFree || !TK.lateFree(o)) return false;
    const now = Date.now(), cap = TK.lateCap(o) || Infinity, patch = { lateFree: { was: o.t.total, at: now } };
    if (o.invoiceNo) {
      const inv = AD.db.getInvoice(o.invoiceNo), off = Math.min(cap, inv ? inv.t.total : o.t.total);
      patch.lateFree.off = off;
      Object.assign(patch, TK.owe(o, off));
    } else {
      patch.t = TK.freeBill(o);
      const off = Math.max(0, r2(o.t.total - patch.t.total));
      patch.lateFree.off = off;
      /* already paid online: give back the waived part */
      if (paidAmount(o)) Object.assign(patch, TK.owe(o, Math.min(r2(paidAmount(o) - TK.refundSum(o)), off)));
    }
    AD.db.updateOrder(o.no, patch);
    return true;
  }
  function sweepLate() {
    let n = 0;
    AD.db.orders().forEach(o => { if (!o.lateFree && o.promise && applyLate(o)) n++; });
    if (n) AD.ui.toast(n === 1 ? 'An order took too long, so it is now free. See Online orders.' : n + ' orders took too long, so they are now free. See Online orders.', 'warn');
    return n;
  }
  function orderToBill(no) {
    applyLate(AD.db.getOrder(no));
    const o = AD.db.getOrder(no); if (!o || o.auto) return;
    if (o.invoiceNo) { const i = AD.db.getInvoice(o.invoiceNo); if (i) AD.invoice.open(i); return; }
    const inv = {
      id: AD.uid(), no: AD.db.nextNo('INV'), date: new Date().toISOString(), kind: 'invoice', source: 'Online', orderNo: o.no,
      customer: Object.assign({}, o.customer), lines: o.lines, bd: { type: '%', val: 0 }, t: o.t,
      payment: { mode: o.payment.mode, tendered: o.t.total, change: 0, ref: '' }, by: (AD.db.session() || {}).email || '', demo: !!o.demo
    };
    AD.db.addInvoice(inv);
    AD.db.updateOrder(o.no, { invoiceNo: inv.no });
    AD.ui.toast('GST bill ' + inv.no + ' created for ' + o.no);
    vOrders();
    AD.invoice.open(inv, { autoPrint: true });
    autoSendBill(inv);
  }

  /* ======================= INVOICE HISTORY ======================= */
  function ihList() {
    const q = F.ih.q.trim().toLowerCase();
    return AD.db.invoices().filter(i => {
      const k = AD.dayKey(i.date);
      if (F.ih.from && k < F.ih.from) return false;
      if (F.ih.to && k > F.ih.to) return false;
      if (F.ih.src !== 'all' && i.source !== F.ih.src) return false;
      return !q || (i.no + ' ' + i.customer.name + ' ' + i.customer.phone + ' ' + (i.orderNo || '')).toLowerCase().includes(q);
    });
  }
  function vInvoices() {
    $('#aview').innerHTML = auPanel() + '<div class="toolbar"><div class="search-in">' + ic('search', 18) + '<input id="ih-q" class="in" type="search" placeholder="Invoice no., customer or phone" value="' + esc(F.ih.q) + '" data-input="ih-q" aria-label="Search invoices"></div>' +
      '<label class="f inline">From<input id="ih-from" class="in" type="date" value="' + esc(F.ih.from) + '" data-change="ih-date" data-k="from"></label>' +
      '<label class="f inline">To<input id="ih-to" class="in" type="date" value="' + esc(F.ih.to) + '" data-change="ih-date" data-k="to"></label>' +
      '<select id="ih-src" class="in" data-change="ih-src" aria-label="Channel">' + [['all', 'All channels'], ['POS', 'Counter (POS)'], ['Online', 'Online orders']].map(o => '<option value="' + o[0] + '"' + (F.ih.src === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
      '<button type="button" class="btn ghost" data-act="ih-today">Today</button><button type="button" class="btn ghost" data-act="ih-clear">Clear</button><span class="grow"></span>' +
      '<button type="button" class="btn" data-act="ih-csv">' + ic('download', 18) + ' Export CSV</button></div>' +
      '<div class="mini" id="ih-sum"></div>' +
      '<div class="tbl-w"><table class="t stack"><thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th>Channel</th><th>Payment</th><th class="num">GST</th><th class="num">Total</th><th>Reprint</th></tr></thead><tbody id="ih-body"></tbody></table></div>';
    ihRows();
  }
  function ihRows() {
    const list = ihList(), el = $('#ih-body'); if (!el) return;
    const total = list.reduce((a, i) => a + i.t.total, 0), tax = list.reduce((a, i) => a + i.t.tax, 0);
    $('#ih-sum').innerHTML = '<div><b>' + list.length + '</b><span>Invoices</span></div><div><b>' + inr(total) + '</b><span>Sales</span></div><div><b>' + inr(tax, 2) + '</b><span>GST collected</span></div><div><b>' + inr(list.length ? total / list.length : 0) + '</b><span>Average bill</span></div>';
    el.innerHTML = list.length ? list.map(i => '<tr><td><button type="button" class="link" data-act="iv-view" data-no="' + esc(i.no) + '">' + esc(i.no) + '</button>' + (i.demo ? ' <span class="pill demo" title="Test record (demo mode or sample data): not a real sale">TEST</span>' : '') + '</td>' +
      '<td>' + esc(AD.fmtDT(i.date)) + '</td><td>' + esc(i.customer.name || 'Walk-in Customer') + (i.customer.phone ? '<small class="mut d-b">' + esc(i.customer.phone) + '</small>' : '') + '</td>' +
      '<td>' + (i.source === 'Online' ? 'Online · ' + esc(i.orderNo || '') : 'Counter') + '</td><td>' + esc(AD.invoice.modeName(i.payment.mode)) + '</td>' +
      '<td class="num">' + inr(i.t.tax, 2) + '</td><td class="num"><b>' + inr(i.t.total) + '</b></td>' +
      '<td class="acts"><button type="button" class="btn ghost sm" data-act="iv-print" data-no="' + esc(i.no) + '" data-f="thermal">' + ic('printer', 14) + ' 80 mm</button>' +
      '<button type="button" class="btn ghost sm" data-act="iv-print" data-no="' + esc(i.no) + '" data-f="a4">A4</button></td></tr>').join('')
      : '<tr><td colspan="8" class="mut pad">No invoices match these filters.</td></tr>';
  }
  function ihCsv() {
    const list = ihList();
    if (!list.length) { AD.ui.toast('Nothing to export for these filters', 'warn'); return; }
    const rows = [['Invoice No', 'Date', 'Time', 'Channel', 'Online Order', 'Customer', 'Phone', 'Items', 'Gross', 'Discount', 'Taxable', 'CGST', 'SGST', 'IGST', 'Place of Supply', 'Delivery', 'Round Off', 'Total', 'Payment Mode', 'Test Record']];
    list.slice().reverse().forEach(i => rows.push([i.no, AD.fmtDate(i.date), AD.fmtTime(i.date), i.source, i.orderNo || '', i.customer.name, i.customer.phone, i.t.count, i.t.gross, r2(i.t.itemDisc + i.t.billDisc), i.t.taxable, i.t.cgst, i.t.sgst, i.t.igst || 0, i.customer.state || cfg().state, i.t.extra || 0, i.t.roundOff, i.t.total, AD.invoice.modeName(i.payment.mode), i.demo ? 'TEST (not a real sale)' : '']));
    AD.csv(rows, 'apnadukan-invoices-' + AD.dayKey() + '.csv');
    AD.ui.toast(list.length + ' invoices exported');
  }

  /* ======================= AUDIT EXPORT (for the accountant) =======================
     Three CSV files for a date range, made from the records the shop already keeps:
       1. Money ledger: every rupee in or out, and every amount still owed, one row per event:
          counter bills, online UPI payments confirmed by the shop, money collected at the door, refunds,
          late-delivery waivers and repayments to delivery boys for nearby-store purchases.
       2. Sales register: every GST bill (the same columns as the bill history export).
       3. GST summary: taxable value and CGST / SGST / IGST per GST rate.
     TEST records (demo mode, sample data) are left out unless "Include TEST records" is ticked, and are labelled when included. */
  const auKey = d => AD.dayKey(new Date(d));
  const auNow = () => AD.dayKey(new Date());
  function auRange(kind) {
    const d = new Date(), y = d.getFullYear(), m = d.getMonth(), k = (yy, mm, dd) => AD.dayKey(new Date(yy, mm, dd));
    if (kind === 'last') return { from: k(y, m - 1, 1), to: k(y, m, 0) };
    if (kind === 'fy') { const fy = m >= 3 ? y : y - 1; return { from: k(fy, 3, 1), to: auNow() }; }   /* Indian financial year: 1 April */
    return { from: k(y, m, 1), to: auNow() };
  }
  if (!F.au) F.au = Object.assign({ test: false }, auRange('month'));
  const auIn = d => { if (!d) return false; const k = auKey(d); return k >= F.au.from && k <= F.au.to; };
  const auOk = x => F.au.test || !x.demo;
  const deliveredAt = o => { const h = (o.history || []).filter(x => x.s === 'Delivered').pop(); return h ? h.at : null; };
  /* money ledger rows: [date, type, reference, linked, party, mode, txn ref, in, out, pending in, pending out, waived, status, note, test] */
  function auLedger() {
    const L = [], add = (at, type, ref, link, party, mode, txn, inn, out, pin, pout, waived, status, note, test) => {
      if (auIn(at)) L.push({ at: new Date(at).getTime(), cells: [type, ref, link || '', party || '', mode || '', txn || '', inn || 0, out || 0, pin || 0, pout || 0, waived || 0, status, note || '', test ? 'TEST (not real)' : ''] });
    };
    const who = c => (c && c.name ? c.name : 'Walk-in Customer') + (c && c.phone ? ' (' + c.phone + ')' : '');
    AD.db.invoices().filter(auOk).forEach(i => {
      if (i.source !== 'POS') return;   /* online bills are paid online or at the door: those payments are listed from the order */
      add(i.date, 'Counter sale', i.no, '', who(i.customer), AD.invoice.modeName(i.payment.mode), i.payment.ref, i.t.total, 0, 0, 0, 0, 'Received', 'Counter bill (GST included)', i.demo);
    });
    AD.db.orders().filter(auOk).forEach(o => {
      const P = o.payment || {}, party = who(o.customer), bill = o.invoiceNo || '', online = P.mode === 'UPI-Online';
      if (online && P.status === 'Paid') add(P.paidAt || o.date, 'Online UPI payment', o.no, bill, party, 'Online UPI', P.utr, P.amount != null ? P.amount : o.t.total, 0, 0, 0, 0, 'Confirmed by the shop', '', o.demo);
      else if (online && P.status === 'Submitted') add(P.at || o.date, 'Online UPI payment', o.no, bill, party, 'Online UPI', P.utr, 0, 0, P.amount != null ? P.amount : o.t.total, 0, 0, 'Not confirmed yet', 'The customer says they paid: check it in the UPI account', o.demo);
      const dAt = deliveredAt(o);
      if (o.status === 'Delivered' && dAt && !(online && (P.status === 'Paid' || P.status === 'Submitted')) && o.t.total > 0)
        add(dAt, 'Collected at the door', o.no, bill, party, AD.invoice.modeName(online ? 'UPI' : P.mode), '', o.t.total, 0, 0, 0, 0, 'Received on delivery', o.rider ? 'Delivered by ' + o.rider.name : '', o.demo);
      if (o.lateFree) add(o.lateFree.at, 'Late-delivery waiver', o.no, bill, party, '', '', 0, 0, 0, 0, TK.waived(o), 'Not charged', 'Free up to the promised limit: delivery took longer than promised', o.demo);
      TK.refundsOf(o).forEach(R => {
        if (!(R.amount > 0)) return;
        const why = R.items && (o.status !== 'Cancelled' || R !== o.refund) ? 'Product cancelled: ' + (o.cancelled || []).map(l => l.name).join(', ') : o.status === 'Cancelled' ? 'Order cancelled' + (o.cancelReason ? ': ' + o.cancelReason : '') : o.lateFree ? 'Late delivery' : '';
        if (R.status === 'Done') add(R.doneAt || R.at, 'Refund to customer', o.no, bill, party, '', '', 0, R.amount, 0, 0, 0, 'Refunded', why, o.demo);
        else add(R.at, 'Refund to customer', o.no, bill, party, '', '', 0, 0, 0, R.amount, 0, 'Owed: not refunded yet', why, o.demo);
      });
      const nb = o.nearby;
      if (nb && nb.paid > 0) {
        const diff = r2(nb.paid - (nb.shopValue || 0)), note = 'Bought at a nearby store for this order; shop price ' + inr(nb.shopValue || 0) + (diff > 0 ? ', shop lost ' + inr(diff) : diff < 0 ? ', shop gained ' + inr(-diff) : '');
        if (nb.status === 'Repaid') add(nb.repaidAt || nb.at, 'Repaid to delivery boy', o.no, bill, nb.boy.name + (nb.boy.phone ? ' (' + nb.boy.phone + ')' : ''), '', '', 0, nb.paid, 0, 0, 0, 'Repaid', note, o.demo);
        else add(nb.at, 'Owed to delivery boy', o.no, bill, nb.boy.name + (nb.boy.phone ? ' (' + nb.boy.phone + ')' : ''), '', '', 0, 0, 0, nb.paid, 0, 'Owed: not repaid yet', note, o.demo);
      }
    });
    return L.sort((a, b) => a.at - b.at);
  }
  const auBills = () => AD.db.invoices().filter(i => auOk(i) && auIn(i.date)).slice().reverse();
  function auTotals() {
    const L = auLedger(), s = k => r2(L.reduce((a, r) => a + r.cells[k], 0)), bills = auBills();
    return { L, bills, inn: s(6), out: s(7), pin: s(8), pout: s(9), waived: s(10), sales: r2(bills.reduce((a, i) => a + i.t.total, 0)), tax: r2(bills.reduce((a, i) => a + (+i.t.cgst || 0) + (+i.t.sgst || 0) + (+i.t.igst || 0), 0)), tests: L.some(r => r.cells[13]) || bills.some(i => i.demo) };
  }
  const auName = kind => 'apnadukan-' + kind + '-' + F.au.from + '_to_' + F.au.to + '.csv';
  function auExport(kind) {
    if (!F.au.from || !F.au.to || F.au.from > F.au.to) { AD.ui.toast('Choose a From date on or before the To date', 'err'); return; }
    const T = auTotals(), head = ['ApnaDukan ' + (kind === 'ledger' ? 'money ledger' : kind === 'sales' ? 'sales register' : 'GST summary') + ', ' + AD.fmtDate(F.au.from + 'T00:00') + ' to ' + AD.fmtDate(F.au.to + 'T00:00') + (F.au.test ? ', TEST records included and labelled' : ', TEST records left out') + ', exported ' + AD.fmtDT(new Date().toISOString())];
    const shop = cfg();
    let rows;
    if (kind === 'ledger') {
      if (!T.L.length) { AD.ui.toast('No money movements in these dates', 'warn'); return; }
      rows = [head, ['Shop: ' + shop.shopName + (shop.gstin ? ' · GSTIN ' + shop.gstin : '')], [],
        ['Date', 'Time', 'Type', 'Reference', 'Linked Bill', 'Party', 'Payment Mode', 'UPI / Txn Ref', 'Money In', 'Money Out', 'Pending In', 'Pending Out', 'Waived (not charged)', 'Status', 'Note', 'Test Record']];
      T.L.forEach(r => rows.push([AD.fmtDate(new Date(r.at).toISOString()), AD.fmtTime(new Date(r.at).toISOString())].concat(r.cells)));
      rows.push([], ['', '', 'TOTAL', '', '', '', '', '', T.inn, T.out, T.pin, T.pout, T.waived, '', 'Net money in = ' + r2(T.inn - T.out), '']);
    } else if (kind === 'sales') {
      if (!T.bills.length) { AD.ui.toast('No bills in these dates', 'warn'); return; }
      rows = [head, [], ['Invoice No', 'Date', 'Time', 'Channel', 'Online Order', 'Customer', 'Phone', 'Items', 'Gross', 'Discount', 'Taxable', 'CGST', 'SGST', 'IGST', 'Place of Supply', 'Delivery', 'Round Off', 'Total', 'Payment Mode', 'Test Record']];
      T.bills.forEach(i => rows.push([i.no, AD.fmtDate(i.date), AD.fmtTime(i.date), i.source === 'POS' ? 'Counter' : 'Online', i.orderNo || '', i.customer.name, i.customer.phone, i.t.count, i.t.gross, r2(i.t.itemDisc + i.t.billDisc), i.t.taxable, i.t.cgst, i.t.sgst, i.t.igst || 0, i.customer.state || shop.state, i.t.extra || 0, i.t.roundOff, i.t.total, AD.invoice.modeName(i.payment.mode), i.demo ? 'TEST (not a real sale)' : '']));
      const s = k => r2(T.bills.reduce((a, i) => a + (+i.t[k] || 0), 0));
      rows.push([], ['TOTAL', '', '', '', '', '', '', '', s('gross'), r2(s('itemDisc') + s('billDisc')), s('taxable'), s('cgst'), s('sgst'), s('igst'), '', s('extra'), s('roundOff'), s('total'), '', '']);
    } else {
      if (!T.bills.length) { AD.ui.toast('No bills in these dates', 'warn'); return; }
      const by = {};
      T.bills.forEach(i => (i.t.slabs || []).forEach(sl => {
        const k = sl.rate + (i.t.inter ? '|inter' : '|intra'), b = by[k] || (by[k] = { rate: sl.rate, inter: !!i.t.inter, bills: new Set(), taxable: 0, cgst: 0, sgst: 0, igst: 0 });
        b.bills.add(i.no); b.taxable += sl.taxable; b.cgst += sl.cgst; b.sgst += sl.sgst; b.igst += sl.igst;
      }));
      const list = Object.values(by).sort((a, b) => a.rate - b.rate || a.inter - b.inter);
      rows = [head, ['Shop: ' + shop.shopName + (shop.gstin ? ' · GSTIN ' + shop.gstin : '') + ' · ' + shop.state], [],
        ['GST Rate %', 'Supply', 'Bills', 'Taxable Value', 'CGST', 'SGST', 'IGST', 'Total Tax', 'Value incl. GST']];
      list.forEach(b => { const tax = r2(b.cgst + b.sgst + b.igst); rows.push([b.rate, b.inter ? 'Inter-state (IGST)' : 'Within ' + shop.state + ' (CGST + SGST)', b.bills.size, r2(b.taxable), r2(b.cgst), r2(b.sgst), r2(b.igst), tax, r2(b.taxable + tax)]); });
      const s = k => r2(list.reduce((a, b) => a + b[k], 0));
      rows.push([], ['TOTAL', '', T.bills.length, s('taxable'), s('cgst'), s('sgst'), s('igst'), r2(s('cgst') + s('sgst') + s('igst')), r2(s('taxable') + s('cgst') + s('sgst') + s('igst'))]);
      rows.push([], ['Bill totals include delivery charges and round-off, which are not part of the taxable value above.']);
    }
    AD.csv(rows, auName(kind === 'ledger' ? 'money-ledger' : kind === 'sales' ? 'sales-register' : 'gst-summary'));
    AD.ui.toast((kind === 'ledger' ? 'Money ledger' : kind === 'sales' ? 'Sales register' : 'GST summary') + ' exported');
  }
  /* on-screen UPI account: every UPI payment and refund in the chosen dates, newest first, with a running balance */
  function auUpi(T) {
    const online = {}; AD.db.orders().forEach(o => { if (AD.upi.isOnline(o)) online[o.no] = (o.payment || {}).utr || ''; });
    const L = T.L.filter(r => /UPI/.test(r.cells[4]) || (r.cells[0] === 'Refund to customer' && r.cells[1] in online));
    let bal = 0; const rows = L.map(r => { const c = r.cells; bal = r2(bal + c[6] - c[7]); return { r, c, bal }; }).reverse();
    const s = k => r2(L.reduce((a, r) => a + r.cells[k], 0)), amt = v => v ? inr(v) : '—';
    return '<div class="au-upi"><h3>' + ic('qr', 20) + ' UPI transactions &amp; ledger</h3>' +
      '<p class="mut sm">For viewing and checking only: no money moves from this page. Received ' + inr(s(6)) + ' · refunded ' + inr(s(7)) + ' · <b>balance ' + inr(bal) + '</b>' +
      (s(8) ? ' · waiting to be confirmed ' + inr(s(8)) : '') + (s(9) ? ' · refunds still owed ' + inr(s(9)) : '') + '</p>' +
      (rows.length ? '<div class="tbl-w"><table class="t"><thead><tr><th>Date</th><th>Transaction</th><th>Customer</th><th>UPI ref</th><th class="num">In</th><th class="num">Out</th><th class="num">Balance</th><th>Status</th></tr></thead><tbody>' +
        rows.slice(0, 100).map(x => '<tr><td>' + esc(AD.fmtDT(new Date(x.r.at).toISOString())) + '</td><td>' + esc(x.c[0]) + '<small class="mut"> ' + esc(x.c[1]) + '</small>' + (x.c[13] ? ' <span class="pill low">TEST</span>' : '') + '</td><td>' + esc(x.c[3]) + '</td><td class="mono">' + esc(x.c[5] || '—') + '</td><td class="num">' + amt(x.c[6]) + '</td><td class="num">' + amt(x.c[7]) + '</td><td class="num"><b>' + inr(x.bal) + '</b></td><td>' + esc(x.c[11]) + (x.c[8] || x.c[9] ? ' (' + inr(x.c[8] || x.c[9]) + ')' : '') + '</td></tr>').join('') +
        '</tbody></table></div>' + (rows.length > 100 ? '<p class="mut sm">Showing the latest 100 of ' + rows.length + '. Download the money ledger for all of them.</p>' : '')
        : '<p class="mut sm">No UPI transactions in these dates.' + (F.au.test ? '' : ' Tick “Include TEST records” to see the sample ones.') + '</p>') + '</div>';
  }
  function auPanel() {
    const T = auTotals(), cell = (v, l) => '<div><b>' + v + '</b><span>' + l + '</span></div>';
    return '<section class="panel au"><h3>' + ic('file', 20) + ' Audit export for your accountant</h3>' +
      '<p class="mut sm">Every rupee in and out for the dates you choose, ready to match against your bank and UPI statements: counter bills, online UPI payments, money collected at the door, refunds, late-delivery waivers and repayments to delivery boys. Amounts still owed are listed separately.</p>' +
      '<div class="toolbar"><label class="f inline">From<input id="au-from" class="in" type="date" value="' + esc(F.au.from) + '" data-change="au-date" data-k="from"></label>' +
      '<label class="f inline">To<input id="au-to" class="in" type="date" value="' + esc(F.au.to) + '" data-change="au-date" data-k="to"></label>' +
      '<button type="button" class="btn ghost sm" data-act="au-range" data-r="month">This month</button><button type="button" class="btn ghost sm" data-act="au-range" data-r="last">Last month</button><button type="button" class="btn ghost sm" data-act="au-range" data-r="fy">This financial year</button>' +
      '<label class="toggle"><input type="checkbox" id="au-test" data-change="au-test"' + (F.au.test ? ' checked' : '') + '><span>Include TEST records</span></label></div>' +
      '<div class="mini" id="au-sum">' + cell(inr(T.sales), 'Sales billed') + cell(inr(T.tax, 2), 'GST on bills') + cell(inr(T.inn), 'Money in') + cell(inr(T.out), 'Money out') + cell(inr(r2(T.inn - T.out)), 'Net money in') + cell(inr(T.pout), 'Still owed out') + cell(inr(T.pin), 'Unconfirmed in') + cell(inr(T.waived), 'Waived') + '</div>' +
      (T.tests ? '<p class="mut sm demo-note">These figures include TEST records, labelled “TEST (not real)” in the files.</p>' : '') +
      '<div class="dtools"><button type="button" class="btn" data-act="au-csv" data-k="ledger">' + ic('download', 18) + ' Money ledger CSV</button>' +
      '<button type="button" class="btn ghost" data-act="au-csv" data-k="sales">' + ic('download', 18) + ' Sales register CSV</button>' +
      '<button type="button" class="btn ghost" data-act="au-csv" data-k="gst">' + ic('download', 18) + ' GST summary CSV</button></div>' + auUpi(T) + '</section>';
  }
  function auRefresh() { const el = document.querySelector('.panel.au'); if (el) el.outerHTML = auPanel(); }

  /* ======================= SETTINGS ======================= */
  function vSettings() {
    const s = cfg();
    const fld = (k, label, type, extra) => '<label class="f">' + label + '<input id="set-' + k + '" class="in" type="' + (type || 'text') + '" value="' + esc(s[k]) + '"' + (extra || '') + '></label>';
    $('#aview').innerHTML = '<div class="cols set"><form class="panel" data-submit="settings" novalidate><h3>Shop details</h3><p class="mut sm">Printed on every invoice and shown on the storefront.</p><div class="g2">' +
      fld('shopName', 'Shop name') + fld('tagline', 'Tagline') + fld('address', 'Address') + fld('city', 'City') + fld('state', 'State') + fld('pincode', 'Pincode', 'text', ' inputmode="numeric" maxlength="6"') +
      fld('phone', 'Phone') + fld('gstin', 'GSTIN', 'text', ' maxlength="15"') + fld('hours', 'Opening hours') +
      fld('lowStock', 'Low-stock alert below (units)', 'number', ' min="1" step="1"') +
      fld('stockDays', 'Warn when stock lasts under (days)', 'number', ' min="0" max="60" step="1"') +
      fld('reorderDays', 'Reorder list: order enough for (days)', 'number', ' min="1" max="90" step="1"') +
      '<label class="f">Default print format<select id="set-printFmt" class="in"><option value="thermal"' + (s.printFmt === 'thermal' ? ' selected' : '') + '>Thermal 80 mm</option><option value="a4"' + (s.printFmt === 'a4' ? ' selected' : '') + '>A4</option></select></label>' +
      '<label class="f">Home banner theme<select id="set-theme" class="in">' + AD.THEMES.map(t => '<option value="' + t.id + '"' + (t.id === (s.theme || 'auto') ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select></label></div>' +
      '<label class="f">Invoice footer note<input id="set-footerNote" class="in" value="' + esc(s.footerNote) + '"></label>' +
      '<div class="err" id="set-err" role="alert"></div><button class="btn" type="submit">' + ic('check', 18) + ' Save settings</button></form>' +
      '<div class="set-r"><form class="panel dlv" id="dlv" data-submit="settings" novalidate><h3>' + ic('truck', 20) + ' Delivery across India</h3>' +
      '<label class="tgl"><input type="checkbox" id="set-perishLocal"' + (s.perishLocal ? ' checked' : '') + '><span class="tgl-ui" aria-hidden="true"></span>' +
      '<span><b>Deliver fresh vegetables only within ' + esc(s.city) + '</b><small>Untick to sell vegetables all over India too. Fruits, dairy and packed groceries always ship everywhere.</small></span></label>' +
      '<p class="mut sm">The zone comes from the customer’s pincode. Orders to another state are billed with IGST automatically.</p>' +
      '<div class="zgrid">' +
      '<b>All of ' + esc(s.city) + '</b>' + fld('etaMins', '<span class="sr">' + esc(s.city) + ' </span>Time (minutes)', 'number', ' min="5" step="1"') + fld('deliveryFee', '<span class="sr">' + esc(s.city) + ' </span>Charge', 'number', ' min="0" step="1"') + fld('freeAbove', '<span class="sr">' + esc(s.city) + ' </span>Free above', 'number', ' min="0" step="1"') +
      '<b>Rest of ' + esc(s.state) + '</b>' + fld('stateEta', '<span class="sr">State </span>Time') + fld('stateFee', '<span class="sr">State </span>Charge', 'number', ' min="0" step="1"') + fld('stateFreeAbove', '<span class="sr">State </span>Free above', 'number', ' min="0" step="1"') +
      '<b>Rest of India</b>' + fld('indiaEta', '<span class="sr">India </span>Time') + fld('indiaFee', '<span class="sr">India </span>Charge', 'number', ' min="0" step="1"') + fld('indiaFreeAbove', '<span class="sr">India </span>Free above', 'number', ' min="0" step="1"') + '</div>' +
      '<label class="f">' + esc(s.city) + ' warehouses <small>(one per line: name and pincode)</small><textarea id="set-hubs" class="in" rows="6" spellcheck="false" placeholder="Karve Nagar 411052">' + esc(s.hubs) + '</textarea></label>' + coverageNote(s) +
      '<div class="g2">' + fld('openTime', 'Delivery starts at', 'time') + fld('closeTime', 'Delivery stops at', 'time') + '</div>' +
      '<p class="mut sm">A ' + esc(s.city) + ' order placed while the shop is closed starts its clock at the next opening time. Leave both times empty to deliver day and night.</p>' +
      fld('lateFreeMins', 'Free order if a ' + esc(s.city) + ' delivery takes longer than (minutes, 0 = off)', 'number', ' min="0" step="1"') +
      fld('lateFreeMax', 'Most a late order can be free (₹, delivery charge included, 0 = no limit)', 'number', ' min="0" step="1"') +
      '<p class="mut sm">A late ' + esc(s.city) + ' order is free up to this amount: the rider collects only what is above it, and a bill already made is refunded up to it. Both settings apply to orders placed while they are on.</p>' +
      '<div class="err" id="dlv-err" role="alert"></div><button class="btn" type="submit">' + ic('check', 18) + ' Save delivery settings</button></form>' +
      '<form class="panel" data-submit="settings" novalidate><h3>' + ic('trend', 20) + ' Daily market prices</h3>' +
      '<label class="tgl"><input type="checkbox" id="set-marketPrices"' + (s.marketPrices !== false ? ' checked' : '') + '><span class="tgl-ui" aria-hidden="true"></span>' +
      '<span><b>Follow the daily ' + esc(s.city) + ' mandi rates</b><small>Vegetables, fruits, grains, dals, sugar and jaggery move with the government’s daily mandi prices (Agmarknet), keeping each item’s margin. At most ±25 % a day, never above MRP. It updates when this back office is open: every morning, and every 3 hours. Branded and packed goods keep the prices you set.</small></span></label>' +
      '<label class="f">Your data.gov.in API key <small>(optional; without one the public demo key is used)</small><input id="mk-key" class="in" autocomplete="off" spellcheck="false" value="' + esc(AD.db.get('mandiKey', '')) + '" placeholder="Free from data.gov.in → Sign up → My account → API key"></label>' +
      '<div class="dtools"><button class="btn" type="submit">' + ic('check', 18) + ' Save</button><button type="button" class="btn ghost" data-act="mk-log">' + ic('list', 18) + ' See price changes</button></div></form>' +
      /* demo mode: TEST labels everywhere, placeholder payment details, real ones kept safe for when it is switched off */
      '<form class="panel" data-submit="settings" novalidate><h3>' + ic('alert', 20) + ' Demo mode (TEST)</h3>' +
      '<label class="tgl"><input type="checkbox" id="set-demoMode"' + (s.demoMode ? ' checked' : '') + '><span class="tgl-ui" aria-hidden="true"></span>' +
      '<span><b>Run the shop in demo mode</b><small>For showing or testing the shop. A <b>TEST</b> bar shows on every page, customers are shown the placeholder account below instead of your real UPI ID, and every order and bill made while it is on is stamped <b>TEST</b> for good: on screen, on printed bills and in CSV exports. Your real UPI ID is kept and comes back when you switch it off.</small></span></label>' +
      '<label class="tgl"><input type="checkbox" id="set-demoDaily"' + (s.demoDaily ? ' checked' : '') + '><span class="tgl-ui" aria-hidden="true"></span>' +
      '<span><b>Daily TEST orders</b><small>While demo mode is on, 3 made-up orders a day appear in Online orders, each with 3 to 5 products from your inventory. They never take stock, become GST bills or count as sales, and they all disappear when you switch this or demo mode off.' + (AD.cloud.on ? ' <b>Not available while the shop is online.</b>' : '') + '</small></span></label>' +
      '<div class="demo-pay"><b>Placeholder TEST account (not real, cannot receive money)</b><span>UPI ID: ' + esc(AD.DEMO_PAY.upiId) + ' · ' + esc(AD.DEMO_PAY.upiName) + '</span><span>' + esc(AD.DEMO_PAY.bank) + ' · ' + esc(AD.DEMO_PAY.holder) + '</span><span>A/c ' + esc(AD.DEMO_PAY.account) + ' · IFSC ' + esc(AD.DEMO_PAY.ifsc) + '</span></div>' +
      '<p class="mut sm">TEST records are not real sales. Before real trading or an audit, switch this off and use <b>Clear demo bills &amp; orders</b> below; it removes every TEST record and leaves your real ones.</p>' +
      '<button class="btn" type="submit">' + ic('check', 18) + ' Save</button></form>' +
      '<form class="panel" data-submit="settings" novalidate><h3>' + ic('qr', 20) + ' Online UPI payment</h3>' +
      '<p class="mut sm">Give your shop’s UPI ID and customers can pay at checkout with GPay, PhonePe, Paytm or any UPI app, straight to your account with no fees. ' +
      'They enter the UPI reference after paying; check it arrived in your UPI app, then click <b>Payment received</b> on the order. Leave it empty to take payment only at the door.</p>' +
      '<div class="g2">' + fld('upiId', 'Shop UPI ID', 'text', ' placeholder="e.g. apnadukan@okaxis" autocomplete="off" spellcheck="false"') + fld('upiName', 'Name shown in the UPI app', 'text', ' placeholder="' + esc(s.shopName) + '"') + '</div>' +
      (!AD.cloud.on && !AD.upi.demo() ? '<p class="mut sm"><b>Online payment is switched off for customers</b> until the shop is connected to its database (Supabase), because their orders would not reach you. They pay at the door. UPI transactions are listed in Invoice History.</p>' : '') +
      (AD.upi.demo() ? '<p class="mut sm">Demo mode is on: customers see the placeholder TEST account, not this UPI ID.</p>' : '') +
      (AD.upi.on() && !AD.upi.demo() ? '<div class="upi-test">' + AD.upi.qrSvg(AD.upi.link(1, 'Test payment'), 132) + '<p class="mut sm">Scan with your phone to check: it should open a ₹1 payment to <b>' + esc(s.upiName || s.shopName) + '</b> (' + esc(s.upiId) + '). You don’t have to pay it.</p></div>' : '') +
      '<div class="err" id="upi-err" role="alert"></div><button class="btn" type="submit">' + ic('check', 18) + ' Save</button></form>' +
      '<form class="panel" data-submit="settings" novalidate><h3>' + ic('send', 20) + ' Send bills to customers</h3>' +
      '<label class="tgl"><input type="checkbox" id="set-autoSend"' + (s.autoSend !== false ? ' checked' : '') + '><span class="tgl-ui" aria-hidden="true"></span>' +
      '<span><b>Email and SMS every bill automatically</b><small>When a customer places an order, and when you save a counter bill or make a GST bill. The email goes to the customer’s email address, the SMS to their mobile.</small></span></label>' +
      '<p class="mut sm" id="as-st">' + (AD.cloud.on ? 'Live mode is on. Click “Check setup” to see whether email and SMS are ready.'
        : 'Offline mode: bills can’t be sent automatically until the shop is connected to Supabase (see DEPLOY.md). Until then, use the Email bill and SMS bill buttons in each bill.') + '</p>' +
      '<div class="dtools"><button class="btn" type="submit">' + ic('check', 18) + ' Save</button><button type="button" class="btn ghost" data-act="as-check">' + ic('refresh', 18) + ' Check setup</button></div></form>' +
      '<section class="panel"><h3>Data & backup</h3><p class="mut sm">Everything is stored in this browser’s local storage on this computer. Take a backup regularly, and before clearing browser data.</p>' +
      '<p class="mut sm">ApnaDukan version <b id="app-ver">' + AD.VERSION + '</b></p><div class="dtools"><button type="button" class="btn ghost" data-act="backup">' + ic('download', 18) + ' Download backup (.json)</button>' +
      '<label class="btn ghost file">' + ic('upload', 18) + ' Restore from backup<input type="file" accept="application/json,.json" data-change="restore"></label>' +
      '<button type="button" class="btn ghost" data-act="inv-csv">' + ic('download', 18) + ' Export inventory CSV</button>' +
      '<button type="button" class="btn ghost" data-act="demo-stamps">' + ic('receipt', 18) + ' Show bill stamps (sample orders)</button>' +
      '<button type="button" class="btn ghost" data-act="clear-demo">' + ic('trash', 18) + ' Clear demo bills & orders</button>' +
      '<button type="button" class="btn danger" data-act="reset-all">' + ic('refresh', 18) + ' Reset everything to the starting catalogue</button></div>' +
      '</section>' +
      (AD.cloud.on ? '<section class="panel"><h3>' + ic('lock', 20) + ' Admin login</h3><p class="mut sm">Live mode: admins sign in with their Supabase account. To add staff, create a user in Supabase → Authentication and add their email to the ad_admins table.</p></section>' :
        '<form class="panel" data-submit="admin-cred" novalidate><h3>' + ic('lock', 20) + ' Admin login</h3>' +
        '<p class="mut sm">Only people with this email and password can open the back office (admin.html) on this computer. After 5 minutes without use you are logged out.</p>' +
        '<label class="f">Current password<input id="ac-cur" class="in" type="password" autocomplete="current-password"></label>' +
        '<label class="f">Admin email<input id="ac-email" class="in" type="email" autocomplete="username" value="' + esc((AD.db.session() || {}).email || '') + '"></label>' +
        '<div class="g2"><label class="f">New password<input id="ac-new" class="in" type="password" autocomplete="new-password"></label>' +
        '<label class="f">Repeat new password<input id="ac-new2" class="in" type="password" autocomplete="new-password"></label></div>' +
        '<div class="err" id="ac-err" role="alert"></div><button class="btn" type="submit">' + ic('check', 18) + ' Change admin login</button></form>') +
      '</div></div>';
  }
  /* can the warehouses keep the city's delivery time everywhere? (an estimate: js/hubs.js) */
  function coverageNote(s) {
    const c = AD.coverage(s), n = c.missed.length, k = AD.hubs(s).length;
    return '<p class="hint' + (n ? ' warn' : '') + '" id="hub-cov">' + ic(n ? 'alert' : 'checkCircle', 16) + ' <span>' + (n
      ? '<b>' + n + ' of ' + c.pins.length + ' ' + esc(s.city) + ' pincodes are too far for ' + esc(s.etaMins) + ' minutes.</b> Add a warehouse near: ' +
        c.missed.slice(0, 8).map(x => esc((x.area ? x.area.replace(/\b[a-z]/g, c => c.toUpperCase()) : AD.pinArea(x.pin, s.city) || 'area') + ' ' + x.pin) + (x.hub ? ' (about ' + Math.ceil(x.hub.total) + ' min)' : '')).join(', ') + (n > 8 ? ' and ' + (n - 8) + ' more' : '') + '.'
      : '<b>All ' + c.pins.length + ' ' + esc(s.city) + ' pincodes can be reached in ' + esc(s.etaMins) + ' minutes</b> from ' + (k === 1 ? 'this warehouse.' : 'these ' + k + ' warehouses.')) +
      ' Estimated: 5 minutes to pack and leave, then riding at 20 km/h. List only warehouses that exist and hold your stock, with a delivery boy ready.</span></p>';
  }
  function saveSettings() {
    const s = Object.assign({}, cfg());
    ['shopName', 'tagline', 'address', 'city', 'state', 'pincode', 'phone', 'gstin', 'hours', 'footerNote', 'printFmt', 'theme', 'stateEta', 'indiaEta', 'hubs', 'openTime', 'closeTime', 'upiId', 'upiName'].forEach(k => { s[k] = $('#set-' + k).value.trim(); });
    ['etaMins', 'freeAbove', 'deliveryFee', 'stateFee', 'stateFreeAbove', 'indiaFee', 'indiaFreeAbove', 'lowStock', 'stockDays', 'reorderDays', 'lateFreeMins', 'lateFreeMax'].forEach(k => { s[k] = Math.max(0, parseFloat($('#set-' + k).value) || 0); });
    s.perishLocal = $('#set-perishLocal').checked;
    s.demoMode = $('#set-demoMode').checked;
    s.demoDaily = $('#set-demoDaily').checked;
    s.autoSend = $('#set-autoSend').checked;
    s.marketPrices = $('#set-marketPrices').checked;
    const mkKey = $('#mk-key').value.trim();
    const keyBad = !!mkKey && !/^[0-9a-f]{20,80}$/i.test(mkKey);
    if (!keyBad) AD.db.set('mandiKey', mkKey);         /* kept on this device only, never in the shared settings */
    const probs = keyBad ? ['a data.gov.in API key (letters a–f and digits), or leave it empty'] : [];
    if (!s.shopName) probs.push('a shop name');
    if (!AD.pinState(s.pincode)) probs.push('a valid 6-digit Indian pincode');
    if (!(s.etaMins >= 1)) probs.push('a delivery time in ' + (s.city || 'your city') + ' of at least 1 minute');
    const badHub = s.hubs.split('\n').map(x => x.trim()).filter(x => x && !AD.pinXY((/\d{6}$/.exec(x) || [])[0]));
    if (badHub.length) probs.push('a name and a ' + (s.city || 'city') + ' pincode for each warehouse (check “' + badHub[0].slice(0, 40) + '”)');
    if (!s.openTime !== !s.closeTime || (s.openTime && s.openTime >= s.closeTime)) probs.push('a delivery start time earlier than the stop time (or leave both empty)');
    if (!s.stateEta || !s.indiaEta) probs.push('delivery times for your state and the rest of India');
    if (s.gstin && !/^[0-9A-Z]{15}$/i.test(s.gstin)) probs.push('a 15-character GSTIN');
    if (!(s.lowStock >= 1)) probs.push('a low-stock level of at least 1');
    if (!(s.reorderDays >= 1)) probs.push('a reorder period of at least 1 day');
    if (s.upiId && !AD.upi.VPA.test(s.upiId)) probs.push('a UPI ID like yourshop@okaxis (or leave it empty)');
    if (probs.length) { $('#set-err').textContent = $('#dlv-err').textContent = $('#upi-err').textContent = 'Please give ' + probs.join(', ') + '.'; return; }
    s.gstin = s.gstin.toUpperCase();
    const was = !!cfg().demoMode;
    AD.db.saveSettings(s);
    AD.ui.toast(s.demoMode && !was ? 'Demo mode is on: new orders and bills are stamped TEST' : !s.demoMode && was ? 'Demo mode is off: payments go to your real UPI ID again' : 'Settings saved');
    if (AD.demoBar) AD.demoBar();
    if (AD.demo) AD.demo.sync();
    render('settings');
  }

  /* ======================= CUSTOMER COMPLAINTS ======================= */
  const CST = ['Open', 'In progress', 'Resolved'];
  const cKey = s => s.replace(/\s+/g, '');
  function complaintCard(c) {
    const st = c.status || 'Open', cu = c.customer || {}, o = AD.db.getOrder(c.orderNo), items = c.items || [];
    const tel = String(cu.phone || '').replace(/[^\d+]/g, '');
    const hist = (c.history || []).map(h => esc(h.s) + ' ' + esc(AD.fmtDT(h.at))).join(' → ');
    return '<article class="ocard cmp st-' + cKey(st) + '" id="cmp-' + esc(c.no) + '"><div class="oc-h"><div><b>' + esc(c.no) + '</b>' +
      '<span class="oc-pills"><span class="pill cp-type">' + ic('alert', 12) + ' ' + esc(c.type) + '</span>' + (c.want ? '<span class="pill zone">Wants: ' + esc(c.want) + '</span>' : '') + '</span>' +
      '<small>' + esc(AD.fmtDT(c.date)) + '</small></div><span class="oc-st"><span class="pill cp-' + cKey(st) + '">' + esc(st) + '</span></span></div>' +
      '<div class="oc-c">' + ic('user', 16) + '<div><b>' + esc(cu.name || '') + '</b> · ' + (tel ? '<a href="tel:' + esc(tel) + '">' + esc(cu.phone) + '</a>' : '') +
      '<div class="mut">Order <b>' + esc(c.orderNo) + '</b>' + (o ? ' · ' + inr(o.t.total) + ' · ' + esc(o.status) + ' · ' + esc(AD.fmtDT(o.date)) : ' · order not found') + '</div></div></div>' +
      (items.length ? '<ul class="oc-items">' + items.map(i => '<li><span>' + esc(i.name) + ' <small>' + esc(i.label || '') + (i.qty ? ' × ' + esc(i.qty) : '') + '</small></span></li>').join('') + '</ul>' : '') +
      '<p class="cp-msg">' + esc(c.msg) + '</p>' +
      (/^data:image\//.test(c.photo || '') ? '<button type="button" class="cp-thumb" data-act="cmp-photo" data-no="' + esc(c.no) + '" aria-label="Open the customer’s photo"><img src="' + esc(c.photo) + '" alt="Photo from the customer"></button>' : '') +
      pickupPanel(c) +
      '<label class="f">Reply to the customer <small>(they see it in Help & complaints)</small><textarea class="in" id="cr-' + esc(c.no) + '" rows="2" maxlength="1000" placeholder="e.g. Sorry about this! We’ll send a fresh pack with your next order and refund ₹40 by UPI.">' + esc(c.reply || '') + '</textarea></label>' +
      '<div class="oc-a">' +
      (st === 'Open' ? '<button type="button" class="btn sm" data-act="cmp-status" data-no="' + esc(c.no) + '" data-s="In progress">' + ic('clock', 16) + ' Start working on it</button>' : '') +
      (st !== 'Resolved' ? '<button type="button" class="btn sm ' + (st === 'Open' ? 'ghost' : '') + '" data-act="cmp-status" data-no="' + esc(c.no) + '" data-s="Resolved">' + ic('checkCircle', 16) + ' Mark resolved</button>'
        : '<button type="button" class="btn ghost sm" data-act="cmp-status" data-no="' + esc(c.no) + '" data-s="Open">' + ic('refresh', 16) + ' Reopen</button>') +
      '<button type="button" class="btn ghost sm" data-act="cmp-reply" data-no="' + esc(c.no) + '">' + ic('chat', 16) + ' Save reply</button>' +
      (tel ? '<a class="btn ghost sm" href="tel:' + esc(tel) + '">' + ic('phone', 16) + ' Call</a>' : '') + '</div>' +
      (hist ? '<small class="mut cp-hist">' + hist + '</small>' : '') + '</article>';
  }
  /* ---- replacement pickup: a delivery boy brings fresh items (or a corrected bill) and collects the bad ones ----
     Only for these types (same list in store.js). Quantities come from the order itself, never more than was bought. */
  const PICKUP_TYPES = ['Damaged item', 'Expired or near expiry', 'Wrong item sent', 'Poor quality / not fresh', 'Billing problem'];
  const PK_ST = { Assigned: 'Delivery boy assigned', Out: 'Out for pickup', Done: 'Picked up & replaced', Cancelled: 'Pickup cancelled' };
  function pickupLines(c) {
    const o = AD.db.getOrder(c.orderNo); if (!o) return [];
    return (c.items || []).map(i => {
      const l = o.lines.find(x => x.pid === i.pid && (x.label === i.label || x.vi === i.vi)) || o.lines.find(x => x.pid === i.pid);
      return l ? { pid: l.pid, name: l.name, label: l.label || '', qty: Math.max(1, Math.min(+i.qty || l.qty, l.qty)), max: l.qty, m: l.m || 1 } : null;
    }).filter(Boolean);
  }
  function knownBoys() {
    const seen = {};
    AD.db.complaints().forEach(c => { const b = c.pickup && c.pickup.boy; if (b && b.name && !seen[b.name.toLowerCase()]) seen[b.name.toLowerCase()] = b; });
    AD.db.orders().forEach(o => [o.rider, o.nearby && o.nearby.boy].forEach(b => { if (b && b.name && !seen[b.name.toLowerCase()]) seen[b.name.toLowerCase()] = b; }));
    return Object.values(seen).slice(0, 20);
  }
  function pickupPanel(c) {
    if (!PICKUP_TYPES.includes(c.type)) return '';
    const p = c.pickup, n = esc(c.no);
    if (!p || p.status === 'Cancelled') {
      if (c.status === 'Resolved') return '';
      const lines = pickupLines(c), bill = c.type === 'Billing problem' && !lines.length;
      if (!lines.length && !bill) return '<div class="pk-box"><b>' + ic('truck', 16) + ' Replacement pickup</b><p class="mut sm">The items in this complaint are not in order ' + esc(c.orderNo) + ', so a pickup can’t be set up.</p></div>';
      return '<details class="pk-box"><summary>' + ic('truck', 16) + ' <b>Send a delivery boy</b> <small class="mut">' + (bill ? 'to give a corrected bill and collect the old one' : 'to bring a replacement and collect the ' + (c.type === 'Wrong item sent' ? 'wrong' : 'bad') + ' items') + '</small></summary>' +
        (p ? '<p class="mut sm">The last pickup was cancelled. You can assign a new one.</p>' : '') +
        (bill ? '' : '<div class="pk-its">' + lines.map((l, i) => {
          const pr = AD.db.getProduct(l.pid), have = pr ? Math.floor(pr.stock / l.m + 1e-9) : 0;
          return '<label class="pk-it"><span><b>' + esc(l.name) + '</b> <small>' + esc(l.label) + ' · bought ' + esc(l.max) + ' · ' + (have > 0 ? have + ' in stock' : '<em class="red">out of stock</em>') + '</small></span>' +
            '<span class="pk-q">Replace <input class="in" type="number" min="0" max="' + esc(l.max) + '" step="1" value="' + esc(l.qty) + '" id="pkq-' + n + '-' + i + '" aria-label="How many ' + esc(l.name) + ' to replace"></span></label>';
        }).join('') + '</div>') +
        '<div class="row2"><label class="f">Delivery boy’s name<input class="in" id="pkb-' + n + '" data-change="pk-boy" data-no="' + n + '" list="pk-boys" maxlength="60" autocomplete="off" placeholder="e.g. Ramesh"></label>' +
        '<label class="f">His mobile<input class="in" id="pkp-' + n + '" inputmode="numeric" maxlength="10" placeholder="10-digit mobile"></label></div>' +
        '<div class="row2"><label class="f">When<select class="in" id="pkw-' + n + '">' + ['Today, within 2 hours', 'Today evening (4–8 pm)', 'Tomorrow morning (9–12)', 'Tomorrow evening (4–8 pm)'].map(w => '<option>' + w + '</option>').join('') + '</select></label>' +
        '<label class="f">Note for the customer <small>(optional)</small><input class="in" id="pkn-' + n + '" maxlength="140" placeholder="' + (bill ? 'e.g. He will return ₹40 in cash' : 'e.g. Keep the packet with the expiry date') + '"></label></div>' +
        '<div class="err" id="pke-' + n + '" role="alert"></div>' +
        '<button type="button" class="btn sm" data-act="pk-assign" data-no="' + n + '">' + ic('truck', 16) + ' Assign delivery boy</button>' +
        (bill ? '' : '<small class="mut">Fresh stock is set aside when you assign. Collected items don’t go back into stock.</small>') + '</details>';
    }
    const boy = p.boy || {}, tel = String(boy.phone || '').replace(/[^\d+]/g, ''), items = p.items || [], ticks = p.ticks || [];
    const rows = items.length ? items.map((l, i) => ({ t: 'Collect ' + (c.type === 'Wrong item sent' ? 'the wrong item sent for ' : 'old ') + l.name + ' × ' + l.qty + ', give fresh ' + l.name + ' ' + l.label + ' × ' + l.qty, i }))
      : [{ t: 'Collect the old bill, give the corrected bill' + (p.note ? ' (' + p.note + ')' : ''), i: 0 }];
    const all = rows.every(r => ticks.includes(r.i));
    return '<div class="pk-box on pk-' + esc(p.status) + '"><div class="pk-h"><b>' + ic(p.status === 'Done' ? 'checkCircle' : 'truck', 16) + ' ' + esc(PK_ST[p.status] || p.status) + '</b>' +
      '<small class="mut">' + esc(boy.name || '') + (tel ? ' · <a href="tel:' + esc(tel) + '">' + esc(boy.phone) + '</a>' : '') + ' · ' + esc(p.status === 'Done' ? AD.fmtDT(p.doneAt) : p.when || '') + '</small></div>' +
      '<ul class="pk-list">' + rows.map(r => '<li>' + (p.status === 'Out' ? '<label><input type="checkbox" data-change="pk-tick" data-no="' + n + '" data-i="' + r.i + '"' + (ticks.includes(r.i) ? ' checked' : '') + '> ' + esc(r.t) + '</label>'
        : (p.status === 'Done' ? ic('check', 12) + ' ' : '') + esc(r.t)) + '</li>').join('') + '</ul>' +
      (p.note && items.length ? '<small class="mut">Note: ' + esc(p.note) + '</small>' : '') +
      (p.status === 'Done' ? '' : '<div class="oc-a">' +
        (p.status === 'Assigned' ? '<button type="button" class="btn sm" data-act="pk-step" data-no="' + n + '" data-s="Out">' + ic('truck', 16) + ' He has left for pickup</button>'
          : '<button type="button" class="btn sm" data-act="pk-step" data-no="' + n + '" data-s="Done"' + (all ? '' : ' aria-disabled="true"') + '>' + ic('checkCircle', 16) + ' Picked up & replaced</button>') +
        '<button type="button" class="btn ghost sm" data-act="pk-step" data-no="' + n + '" data-s="Cancelled">' + ic('x', 16) + ' Cancel pickup</button>' +
        (tel ? '<a class="btn ghost sm" href="tel:' + esc(tel) + '">' + ic('phone', 16) + ' Call him</a>' : '') + '</div>') + '</div>';
  }
  function assignPickup(no) {
    const c = AD.db.getComplaint(no); if (!c || !PICKUP_TYPES.includes(c.type)) return;
    const err = document.getElementById('pke-' + no), v = id => (document.getElementById(id + no) || {}).value || '';
    const name = AD.personName(v('pkb-')), phone = v('pkp-').replace(/\D/g, ''), when = v('pkw-'), note = v('pkn-').trim();
    const items = pickupLines(c).map((l, i) => Object.assign(l, { qty: Math.floor(+(document.getElementById('pkq-' + no + '-' + i) || {}).value || 0) })).filter(l => l.qty > 0);
    const probs = [];
    if (!name) probs.push('the delivery boy’s name (' + AD.NAME_HELP + ')');
    if (!/^[6-9]\d{9}$/.test(phone)) probs.push('his 10-digit mobile number');
    if (c.type !== 'Billing problem' && !items.length) probs.push('at least one item to replace');
    if (items.some(l => l.qty > l.max)) probs.push('no more items than the customer bought');
    if (probs.length) { err.textContent = 'Please give ' + probs.join(', ') + '.'; return; }
    const short = AD.db.stockShortfall(items);
    if (short.length) { err.textContent = 'Not enough stock for: ' + short.map(s => s.name + ' (' + num(s.have) + ' ' + s.unit + ' left)').join(', ') + '. Restock it first in Inventory.'; return; }
    items.forEach(l => { delete l.max; });
    AD.db.adjustStock(items, -1);
    const patch = { pickup: { status: 'Assigned', boy: { name, phone }, when, note, items, ticks: [], at: Date.now() } };
    const hist = (c.history || []).concat({ s: 'Delivery boy ' + name + ' assigned', at: Date.now() });
    if (c.status === 'Open') { patch.status = 'In progress'; hist.push({ s: 'In progress', at: Date.now() }); }
    patch.history = hist;
    AD.db.updateComplaint(no, patch);
    AD.ui.toast(name + ' assigned to ' + no + '. The customer can see it in their account.');
    render('complaints');
  }
  async function pickupStep(no, s) {
    const c = AD.db.getComplaint(no), p = c && c.pickup; if (!p) return;
    const rows = (p.items || []).length || 1;
    if (s === 'Done' && (p.ticks || []).length < rows && !(await AD.ui.confirm('Not every item is ticked off. Mark the pickup for ' + no + ' done anyway?', { ok: 'Mark done' }))) return;
    if (s === 'Cancelled' && !(await AD.ui.confirm('Cancel the pickup for ' + no + '? The fresh stock set aside goes back into stock.', { ok: 'Cancel pickup' }))) return;
    const now = Date.now(), np = Object.assign({}, p, { status: s }), patch = { pickup: np };
    const boy = (p.boy || {}).name || 'Delivery boy';
    const hist = (c.history || []).concat({ s: s === 'Out' ? boy + ' left for pickup' : s === 'Done' ? 'Picked up & replaced' : 'Pickup cancelled', at: now });
    if (s === 'Cancelled') AD.db.adjustStock(p.items || [], 1);
    if (s === 'Done') {
      np.doneAt = now;
      if (c.status !== 'Resolved') { patch.status = 'Resolved'; hist.push({ s: 'Resolved', at: now }); }
      const ta = document.getElementById('cr-' + no), typed = ta ? ta.value.trim() : '';
      patch.reply = typed || c.reply || ('Sorry for the trouble! ' + boy + ' ' + ((p.items || []).length ? 'brought you fresh ' + p.items.map(i => i.name).join(', ') + ' and collected the old ones.' : 'gave you a corrected bill.'));
    }
    patch.history = hist;
    AD.db.updateComplaint(no, patch);
    AD.ui.toast(s === 'Out' ? boy + ' is on the way' : s === 'Done' ? no + ' replaced and resolved' : 'Pickup cancelled, stock returned');
    render('complaints');
  }
  function vComplaints() {
    const all = AD.db.complaints(), counts = { open: 0, all: all.length };
    CST.forEach(s => { counts[s] = all.filter(c => (c.status || 'Open') === s).length; });
    counts.open = counts.Open + counts['In progress'];
    const list = F.cmp === 'all' ? all : F.cmp === 'open' ? all.filter(c => c.status !== 'Resolved') : all.filter(c => (c.status || 'Open') === F.cmp);
    const tabs = [['open', 'Needs attention'], ['Open', 'New'], ['In progress', 'In progress'], ['Resolved', 'Resolved'], ['all', 'All']];
    $('#aview').innerHTML = '<div class="ftabs scroll">' + tabs.map(x => '<button type="button" class="ftab ' + (F.cmp === x[0] ? 'on' : '') + '" data-act="cmp-filter" data-v="' + esc(x[0]) + '">' + esc(x[1]) + ' <i>' + counts[x[0]] + '</i></button>').join('') + '</div>' +
      '<p class="hint">' + ic('chat', 16) + ' Customers raise complaints from the shop page (Help & complaints) about their own orders. Your reply and the status show up in their account.</p>' + deliveryHint() +
      '<datalist id="pk-boys">' + knownBoys().map(b => '<option value="' + esc(b.name) + '" label="' + esc(b.phone || '') + '">').join('') + '</datalist>' +
      (list.length ? '<div class="ocards">' + list.map(complaintCard).join('') + '</div>'
        : '<div class="empty">' + ic('checkCircle', 36) + '<h3>' + (F.cmp === 'open' ? 'No complaints need attention' : 'No complaints here') + '</h3><p>New complaints from customers will appear here.</p></div>');
  }
  /* "Order not received" and "Late delivery" complaints are settled by the delivery itself: once the order is marked delivered they
     are resolved, with a reply. Left for staff: a refund was asked for, or the customer complained after the order was marked
     delivered (it may never have reached them). */
  const DELIVERY_TYPES = ['Order not received', 'Late delivery'];
  const deliveryOpen = () => AD.db.complaints().filter(c => c.status !== 'Resolved' && DELIVERY_TYPES.includes(c.type));
  function settledAt(c) {
    const o = AD.db.getOrder(c.orderNo), at = o && o.status === 'Delivered' ? TK.hist(o, 'Delivered') : null;
    return at && c.want !== 'Refund' && at > new Date(c.date).getTime() ? at : null;
  }
  function settleDelivered(orderNo) {
    const done = deliveryOpen().filter(c => (!orderNo || c.orderNo === orderNo) && settledAt(c));
    done.forEach(c => AD.db.updateComplaint(c.no, {
      status: 'Resolved', reply: c.reply || 'Sorry for the delay. Your order ' + c.orderNo + ' was delivered on ' + AD.fmtDT(settledAt(c)) + '. If it hasn’t reached you, please call the shop.',
      history: (c.history || []).concat({ s: 'Resolved', at: Date.now() })
    }));
    return done.length;
  }
  function deliveryHint() {
    const l = deliveryOpen(); if (!l.length) return '';
    const n = l.filter(settledAt).length, left = l.length - n;
    return '<p class="hint warn">' + ic('truck', 16) + ' <span><b>' + l.length + ' open delivery complaint' + (l.length > 1 ? 's' : '') + '</b> (not received or late). ' +
      (left ? left + ' need' + (left > 1 ? '' : 's') + ' you: deliver the order, or call the customer if it is already marked delivered or they want a refund. ' : '') +
      (n ? '<button type="button" class="btn sm" data-act="cmp-settle">' + ic('checkCircle', 14) + ' Resolve ' + n + ' delivered since the complaint</button>' : '') + '</span></p>';
  }
  function setComplaint(no, status) {
    const c = AD.db.getComplaint(no); if (!c) return;
    const ta = document.getElementById('cr-' + no), reply = ta ? ta.value.trim() : (c.reply || '');
    const patch = { reply };
    if (status && status !== c.status) { patch.status = status; patch.history = (c.history || []).concat({ s: status, at: Date.now() }); }
    AD.db.updateComplaint(no, patch);
    AD.ui.toast(status === 'Resolved' ? no + ' marked resolved' : status === 'In progress' ? no + ' is now in progress' : status === 'Open' ? no + ' reopened' : 'Reply saved. The customer will see it in their account.');
    render('complaints');
  }

  /* ======================= ACTIONS ======================= */
  const findLine = key => P && P.lines.find(l => l.key === key);
  Object.assign(AD.actions, {
    'login': doLogin,
    /* customer complaints */
    'cmp-filter': el => { F.cmp = el.dataset.v; vComplaints(); },
    'cmp-status': async el => {
      const no = el.dataset.no, s = el.dataset.s, c = AD.db.getComplaint(no); if (!c) return;
      const ta = document.getElementById('cr-' + no);
      if (s === 'Resolved' && ta && !ta.value.trim() && !(await AD.ui.confirm('Mark ' + no + ' resolved without a reply? The customer will only see “Resolved”.', { ok: 'Mark resolved' }))) return;
      setComplaint(no, s);
    },
    'cmp-settle': () => { const n = settleDelivered(); AD.ui.toast(n + ' delivery complaint' + (n === 1 ? '' : 's') + ' resolved. The customers see your reply.'); render('complaints'); },
    'cmp-reply': el => { setComplaint(el.dataset.no, null); },
    'pk-assign': el => { assignPickup(el.dataset.no); },
    'pk-step': el => { pickupStep(el.dataset.no, el.dataset.s); },
    'rd-save': el => saveRider(el.dataset.no),
    'rd-gps': el => gpsLink(el.dataset.no),
    'rd-boy': el => {
      const b = knownBoys().find(x => x.name.toLowerCase() === el.value.trim().toLowerCase()), ph = document.getElementById('rdm-' + el.dataset.no);
      if (b && ph && !ph.value) ph.value = b.phone || '';
    },
    'nb-save': el => saveNearby(el.dataset.no),
    'nb-boy': el => {
      const b = knownBoys().find(x => x.name.toLowerCase() === el.value.trim().toLowerCase()), ph = document.getElementById('nbm-' + el.dataset.no);
      if (b && ph && !ph.value) ph.value = b.phone || '';
    },
    'nb-repaid': async el => {
      const o = AD.db.getOrder(el.dataset.no), nb = o && o.nearby; if (!nb || nb.status !== 'Owed') return;
      if (!(await AD.ui.confirm('Did you give ' + inr(nb.paid) + ' back to ' + nb.boy.name + ' for ' + o.no + '?', { title: 'Repay delivery boy', ok: 'Yes, repaid' }))) return;
      AD.db.updateOrder(o.no, { nearby: Object.assign({}, nb, { status: 'Repaid', repaidAt: Date.now() }) });
      AD.ui.toast('Repaid ' + inr(nb.paid) + ' to ' + nb.boy.name);
      vOrders();
    },
    'nb-undo': async el => {
      const o = AD.db.getOrder(el.dataset.no), nb = o && o.nearby; if (!nb || nb.status !== 'Owed') return;
      const short = AD.db.stockShortfall(nb.items);
      if (short.length) { AD.ui.toast('Not enough stock to take those items from your shelf again: ' + short.map(s => s.name).join(', ') + '.', 'err'); return; }
      if (!(await AD.ui.confirm('Remove the nearby purchase from ' + o.no + '? The items are taken from your own stock again.', { ok: 'Remove' }))) return;
      AD.db.adjustStock(nb.items, -1);
      AD.db.updateOrder(o.no, { nearby: null });
      vOrders();
    },
    'pk-boy': el => {
      const b = knownBoys().find(x => x.name.toLowerCase() === el.value.trim().toLowerCase()), ph = document.getElementById('pkp-' + el.dataset.no);
      if (b && ph && !ph.value) ph.value = b.phone || '';
    },
    'pk-tick': el => {
      const c = AD.db.getComplaint(el.dataset.no); if (!c || !c.pickup) return;
      const set = new Set(c.pickup.ticks || []), i = +el.dataset.i;
      el.checked ? set.add(i) : set.delete(i);
      AD.db.updateComplaint(c.no, { pickup: Object.assign({}, c.pickup, { ticks: [...set].sort((a, b) => a - b) }) });
      vComplaints();
    },
    'cmp-photo': el => {
      const c = AD.db.getComplaint(el.dataset.no); if (!c || !/^data:image\//.test(c.photo || '')) return;
      AD.ui.modal({ title: 'Photo for ' + c.no, wide: true, body: '<img class="cp-big" src="' + esc(c.photo) + '" alt="Photo from ' + esc((c.customer || {}).name || 'the customer') + '">' });
    },
    'admin-cred': () => { saveAdminCred(); },
    'as-check': async () => {
      const el = $('#as-st'); el.textContent = 'Checking…';
      const r = await AD.invoice.ping();
      el.textContent = !r ? 'The send-bill function is not deployed yet. It goes live with the next push to GitHub (Netlify deploys it).'
        : !r.db ? 'The function is deployed, but SUPABASE_URL and SUPABASE_ANON_KEY are not set in Netlify → Environment variables.'
        : 'Email: ' + (r.email ? 'ready' : 'not set up (add BREVO_API_KEY and BILL_FROM_EMAIL in Netlify)') + ' · SMS: ' + (r.sms ? 'ready' : 'not set up (add FAST2SMS_API_KEY in Netlify)') + (AD.cloud.on ? '' : ' · but this site is still in offline mode, so nothing is sent automatically.');
    },
    'pw-toggle': el => { const i = $('#lg-pw'); i.type = i.type === 'password' ? 'text' : 'password'; el.setAttribute('aria-label', i.type === 'password' ? 'Show password' : 'Hide password'); },
    'logout': async () => { if (await AD.ui.confirm('Log out of the ' + cfg().shopName + ' back office?', { ok: 'Log out' })) { AD.db.logout(); AD.ui.toast('You have been logged out'); location.hash = '#login'; } },
    'restock': el => {
      const p = AD.db.getProduct(el.dataset.id), n = parseFloat(($('#rs-' + el.dataset.id) || {}).value);
      if (!p || !(n > 0)) { AD.ui.toast('Enter how many units to add', 'warn'); return; }
      /* updateProduct changes p itself, so work out the new stock first (the toast used to add n twice) */
      const now = r3(p.stock + n);
      AD.db.updateProduct(p.id, { stock: now });
      AD.ui.toast(p.name + ' restocked: now ' + num(now) + ' ' + p.unit);
      vDashboard();
    },
    /* POS */
    'pos-q': el => { P.q = el.value; savePos(); posTiles(); },
    'pos-cat': el => { P.cat = el.dataset.v; savePos(); posCats(); posTiles(); },
    'pos-add': el => posAdd(el.dataset.id),
    'pos-rm': el => {
      const i = P.lines.findIndex(l => l.key === el.dataset.key); if (i < 0) return;
      const line = P.lines.splice(i, 1)[0], p = AD.db.getProduct(line.pid), show = () => { savePos(); if (tab === 'pos') { posLines(); posTotals(); } };
      const bill = AD.db.peekNo('INV'); show();
      AD.ui.undo((p ? p.name : 'Item') + ' removed from the bill', () => {
        if (AD.db.peekNo('INV') !== bill || P.lines.some(l => l.key === line.key || (l.pid === line.pid && l.vi === line.vi))) return;   /* a new bill, or added again */
        P.lines.splice(i, 0, line); show();
      });
    },
    'pos-step': el => {
      const l = findLine(el.dataset.key); if (!l) return;
      const d = +el.dataset.d, p = AD.db.getProduct(l.pid), m = AD.vOf(p, l.vi).m;
      const nq = r3(l.qty + d);
      if (nq <= 0) { P.lines = P.lines.filter(x => x !== l); }
      else if (d > 0 && usedBy(l.pid, l.key) + nq * m > p.stock + 1e-9) { AD.ui.toast('Not enough stock: ' + p.name + ' has ' + num(p.stock) + ' ' + p.unit + ' left', 'warn'); return; }
      else l.qty = nq;
      savePos(); posLines(); posTotals();
    },
    'pos-qty': el => {
      const l = findLine(el.dataset.key); if (!l) return;
      const v = parseFloat(el.value); if (!(v > 0)) return;
      const p = AD.db.getProduct(l.pid), m = AD.vOf(p, l.vi).m, max = (p.stock - usedBy(l.pid, l.key)) / m;
      el.classList.toggle('bad', v > max + 1e-9);
      if (v > max + 1e-9) return;
      l.qty = r3(v); savePos(); posTotals();
    },
    'pos-qty-c': el => {
      const l = findLine(el.dataset.key); if (!l) return;
      const v = parseFloat(el.value), p = AD.db.getProduct(l.pid);
      if (!(v > 0)) { el.value = l.qty; el.classList.remove('bad'); return; }
      const max = (p.stock - usedBy(l.pid, l.key)) / AD.vOf(p, l.vi).m;
      if (v > max + 1e-9) { AD.ui.toast('Only ' + num(p.stock) + ' ' + p.unit + ' of ' + p.name + ' in stock', 'warn'); el.value = l.qty; el.classList.remove('bad'); }
    },
    'pos-vi': el => {
      const l = findLine(el.dataset.key); if (!l) return;
      const vi = +el.value, p = AD.db.getProduct(l.pid);
      if (usedBy(l.pid, l.key) + l.qty * AD.vOf(p, vi).m > p.stock + 1e-9) { AD.ui.toast('Not enough stock for that pack size', 'warn'); el.value = l.vi; return; }
      const same = P.lines.find(x => x !== l && x.pid === l.pid && x.vi === vi);
      if (same) { same.qty = r3(same.qty + l.qty); P.lines = P.lines.filter(x => x !== l); } else l.vi = vi;
      savePos(); posLines(); posTotals();
    },
    'pos-ldisc': el => { const l = findLine(el.dataset.key); if (!l) return; l.disc.val = el.value; savePos(); posTotals(); },
    'pos-ldt': el => { const l = findLine(el.dataset.key); if (!l) return; l.disc.type = el.dataset.v; savePos(); posLines(); posTotals(); },
    'pos-bd': el => { P.bd.val = el.value; savePos(); posTotals(); },
    'pos-bdt': el => { P.bd.type = el.dataset.v; savePos(); posSegs(); posTotals(); },
    'pos-cust': el => { P.cust[el.dataset.k] = el.value; savePos(); },
    'pos-state': el => {
      P.cust.state = el.value; P.cust.city = ''; P.cust.area = '';
      if (P.cust.pin && AD.pinState(P.cust.pin) !== el.value) { P.cust.pin = ''; $('#pos-cpin').value = ''; $('#pos-pinr').textContent = ''; }
      $('#pos-ccity').innerHTML = AD.cityOptions(P.cust.state, ''); $('#pos-cother-w').hidden = true; $('#pos-cother').value = '';
      posArea('', '');
      savePos();
    },
    'pos-city': el => {
      const o = el.value === '__other';
      P.cust.city = o ? $('#pos-cother').value.trim() : el.value;
      $('#pos-cother-w').hidden = !o; if (o) $('#pos-cother').focus();
      posArea(o ? '__typed' : el.value, o ? '' : AD.pinArea(P.cust.pin, el.value));
      savePos();
    },
    'pos-other': el => { P.cust.city = el.value; savePos(); },
    'pos-area': el => {
      const o = el.value === '__other';
      P.cust.area = o ? $('#pos-aother').value.trim() : el.value;
      $('#pos-aother-w').hidden = !o; if (o) $('#pos-aother').focus();
      savePos();
    },
    'pos-aother': el => { P.cust.area = el.value; savePos(); },
    'pos-pin': el => {
      const v = el.value.replace(/\D/g, ''); if (v !== el.value) el.value = v;
      P.cust.pin = v;
      const out = $('#pos-pinr'), lk = v.length === 6 ? AD.pinLookup(v) : null;
      if (lk) {
        P.cust.state = lk.state; P.cust.city = lk.city;
        $('#pos-cstate').value = lk.state; $('#pos-ccity').innerHTML = AD.cityOptions(lk.state, lk.city);
        $('#pos-cother-w').hidden = true; $('#pos-cother').value = '';
        posArea(lk.city, lk.area);
        out.className = 'pos-pinr ok'; out.textContent = [lk.area, lk.city, lk.state].filter(Boolean).join(', ') + ', India';
      } else { out.className = 'pos-pinr ' + (v.length === 6 ? 'bad' : 'mut sm'); out.textContent = v.length === 6 ? v + ' is not a valid Indian pincode' : ''; }
      savePos();
    },    'pos-mode': el => { P.pay.mode = el.dataset.v; P.pay.ref = ''; savePos(); posSegs(); posPaybox(); posTotals(); },
    'pos-tend': el => { P.pay.tendered = el.value; savePos(); posCash(); },
    'pos-ref': el => { P.pay.ref = el.value; savePos(); },
    'pos-chip': el => { P.pay.tendered = el.dataset.v; $('#pos-tend').value = el.dataset.v; savePos(); posCash(); },
    'pos-fmt': el => { P.fmt = el.dataset.v; savePos(); posSegs(); },
    'pos-clear': async () => {
      if (!P.lines.length && !P.cust.name && !P.cust.phone) return;
      if (await AD.ui.confirm('Clear this bill? Items and customer details will be removed.', { ok: 'Clear bill', danger: true })) { const f = P.fmt; P = freshPos(); P.fmt = f; savePos(); vPos(); }
    },
    'pos-save': posSave,
    'pos-jump': () => { const b = $('#pos-bill'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    /* inventory */
    'inv-q': el => { F.inv.q = el.value; invRows(); },
    'inv-cat': el => { F.inv.cat = el.value; invRows(); },
    'inv-low': el => { F.inv.low = el.checked; invRows(); },
    'inv-f': invField,
    'inv-photo': async el => {
      const f = el.files[0], p = AD.db.getProduct(el.dataset.id); if (!f || !p) return;
      if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) { AD.ui.toast('Choose a JPG, PNG or WebP photo', 'err'); return; }
      try {
        const data = await AD.resizeImage(f, 480);
        AD.db.updateProduct(p.id, { img: data });
        AD.ui.toast('Photo updated for ' + p.name + ', live on the storefront');
        const row = document.getElementById('ir-' + p.id); if (row) row.outerHTML = invRow(AD.db.getProduct(p.id));
      } catch (e) { AD.ui.toast('That file could not be read as an image', 'err'); }
    },
    'inv-new': () => productForm(null),
    'inv-edit': el => { const p = AD.db.getProduct(el.dataset.id); if (p) productForm(p, el); },
    'inv-del': async el => {
      const p = AD.db.getProduct(el.dataset.id); if (!p) return;
      if (await AD.ui.confirm('Delete ' + p.name + ' (' + p.sku + ')? It disappears from the storefront and POS. Past invoices are not affected.', { ok: 'Delete product', danger: true })) {
        AD.db.deleteProduct(p.id); AD.ui.toast(p.name + ' deleted'); invRows(); invStats();
      }
    },
    'inv-csv': () => {
      const rows = [['SKU', 'Product', 'Category', 'Unit', 'MRP', 'Selling Price', 'GST %', 'Stock', 'Pack Sizes', 'Status']];
      const lv = p => AD.stock.level(p);
      AD.db.products().forEach(p => rows.push([p.sku, p.name, (AD.catById(p.cat) || {}).name || p.cat, p.unit, p.mrp, p.price, p.gst, p.stock, AD.variants(p).map(v => v.l).join(' | '), p.stock <= 0 ? 'Out of stock' : p.stock < lv(p) ? 'Low stock' : 'In stock']));
      AD.csv(rows, 'apnadukan-inventory-' + AD.dayKey() + '.csv');
    },
    /* orders */
    'ord-filter': el => { F.ord = el.dataset.v; vOrders(); },
    'ord-loc': el => {
      const k = el.dataset.k; F.loc[k] = el.value;
      if (k === 'st') { F.loc.city = ''; F.loc.area = ''; }
      if (k === 'city') F.loc.area = '';
      vOrders(); const s = $('#ord-' + k); if (s) s.focus();
    },
    'ord-due': () => { F.ord = 'all'; F.loc = { st: '', city: '', area: '' }; if (tab === 'orders') { vOrders(); window.scrollTo({ top: 0 }); } else location.hash = '#admin-orders'; },
    'ord-edit': el => editOrder(el.dataset.no),
    'ord-loc-clear': () => { F.loc = { st: '', city: '', area: '' }; vOrders(); },
    'ord-loc-pick': el => {
      const k = el.dataset.k;
      F.loc = { st: el.dataset.st, city: k === 'st' ? '' : el.dataset.city, area: k === 'area' ? el.dataset.area : '' };
      vOrders(); window.scrollTo({ top: 0 });
    },
    'ord-status': el => {
      const o = AD.db.getOrder(el.dataset.no); if (!o) return;
      const s = el.dataset.s, history = (o.history || []).concat({ s, at: Date.now() });
      if (s === 'Out for delivery' && isCity(o) && !o.rider) {
        const d = document.getElementById('rd-' + o.no); if (d) { d.open = true; const e = document.getElementById('rde-' + o.no); if (e) e.textContent = 'Assign the delivery boy first, so the customer knows who is coming.'; const f = document.getElementById('rdn-' + o.no); if (f) f.focus(); }
        AD.ui.toast('Assign a delivery boy to ' + o.no + ' before it goes out for delivery', 'warn'); return;
      }
      /* Shipped / Out for delivery are tracking steps: the status stays "Packed" */
      AD.db.updateOrder(o.no, s === 'Shipped' || s === 'Out for delivery' ? { history } : { status: s, history });
      if (s === 'Delivered' && applyLate(AD.db.getOrder(o.no))) { const lo = AD.db.getOrder(o.no); AD.ui.toast(o.no + ' took longer than ' + ((o.promise || {}).freeAfterMins || TK.lateMins()) + ' minutes, so ' + (TK.allFree(lo) ? 'it is free' : inr(TK.waived(lo)) + ' is waived') + ': ' + (lo.refund ? 'refund ' + inr(lo.refund.amount) : TK.allFree(lo) ? 'don’t collect any money' : 'collect only ' + inr(lo.t.total)) + '.', 'warn'); }
      if (s === 'Delivered' && settleDelivered(o.no)) AD.ui.toast('The delivery complaint about ' + o.no + ' is resolved, with a reply to the customer');
      if (s === 'Delivered') AD.fx.done(o.no + ' delivered', 'To ' + o.customer.name);
      else AD.ui.toast(o.no + (s === 'Out for delivery' ? ' is out for delivery' : ' marked ' + s.toLowerCase()));
      render(tab);
    },
    'ord-pick': el => {
      const o = AD.db.getOrder(el.dataset.no); if (!o) return;
      const i = +el.dataset.i, set = new Set(o.picked || []);
      el.checked ? set.add(i) : set.delete(i);
      AD.db.updateOrder(o.no, { picked: [...set].sort((a, b) => a - b) });
      vOrders();
      if (set.size === o.t.rows.length) AD.ui.toast('All ' + set.size + ' items packed for ' + o.no + '. Click “Mark packed”.');
    },
    'ord-cancel': el => {
      const o = AD.db.getOrder(el.dataset.no); if (!o || o.status === 'Cancelled' || o.auto) return;   /* TEST orders never took stock, so none may go back */
      const paid = Math.max(0, r2(paidAmount(o) - TK.refundSum(o))), late = TK.isLive(o) && TK.plan(o).late;
      const opt = (v, t, on) => '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + esc(t) + '</option>';
      const m = AD.ui.modal({
        title: 'Cancel ' + o.no,
        body: '<p>Order for <b>' + esc(o.customer.name) + '</b> · ' + inr(o.t.total) + '. Its items go back into stock.' + (paid ? ' The customer paid <b>' + inr(paid) + '</b> online, so that is marked to refund.' : '') + '</p>' +
          '<label class="f">Who asked to cancel?<select class="in" id="cx-by">' + opt('customer', 'The customer', late) + opt('shop', 'The shop', !late) + '</select></label>' +
          '<label class="f">Reason<select class="in" id="cx-why">' + CANCEL_WHY.map(w => opt(w, w, late && w === 'Late delivery')).join('') + '</select></label>' +
          '<label class="f" id="cx-ow" hidden>Other reason<input class="in" id="cx-other" maxlength="120" placeholder="Short reason the customer will see"></label>',
        foot: '<button type="button" class="btn ghost" data-close>Keep order</button><button type="button" class="btn danger" id="cx-go">Cancel order</button>'
      });
      const $m = s => m.el.querySelector(s);
      $m('#cx-why').addEventListener('change', () => { $m('#cx-ow').hidden = $m('#cx-why').value !== 'Other'; });
      $m('#cx-go').addEventListener('click', () => {
        const cur = AD.db.getOrder(o.no); if (!cur || cur.status === 'Cancelled') { m.close(); return; }
        const by = $m('#cx-by').value === 'customer' ? 'customer' : 'shop';
        let why = $m('#cx-why').value; if (why === 'Other') why = $m('#cx-other').value.trim();
        if (!why) { $m('#cx-other').setAttribute('aria-invalid', 'true'); $m('#cx-other').focus(); return; }
        AD.db.adjustStock(cur.lines, 1);
        const now = Date.now(), patch = { status: 'Cancelled', cancelledBy: by, cancelReason: why, history: (cur.history || []).concat({ s: 'Cancelled', at: now, by, why }) };
        if (paid) Object.assign(patch, TK.owe(cur, Math.max(0, r2(paidAmount(cur) - TK.refundSum(cur)))));
        AD.db.updateOrder(cur.no, patch);
        m.close();
        AD.ui.toast(cur.no + ' cancelled (' + (by === 'customer' ? 'by the customer' : 'by the shop') + ': ' + why + '), stock returned' + (paid ? '. Refund ' + inr(paid) + ' to the customer.' : '.'));
        render('orders');
      });
    },
    /* cancel one product: the bill, GST, stock and refund follow, and the rest of the order carries on */
    'ord-item-cancel': el => {
      const o = AD.db.getOrder(el.dataset.no), i = +el.dataset.i; if (!canDrop(o) || !o.lines[i]) return;
      if (o.lines.length === 1) { AD.actions['ord-cancel']({ dataset: { no: o.no } }); return; }      /* the last product: that is the whole order */
      const l = o.lines[i], x = TK.withoutLine(o, i, paidAmount(o));
      const opt = (v, t, on) => '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + esc(t) + '</option>';
      const m = AD.ui.modal({
        title: 'Cancel one product',
        body: '<p><b>' + esc(l.name) + '</b> <small class="mut">' + esc(l.label || '') + ' × ' + esc(l.qty) + '</small> from ' + esc(o.no) + ' for ' + esc(o.customer.name) + '. ' + (o.lines.length > 2 ? 'The other ' + (o.lines.length - 1) + ' products stay' : 'The other product stays') + ' in the order.</p>' +
          '<p>New total <b id="ci-total">' + inr(x.t.total) + '</b> <s class="mut">' + inr(o.t.total) + '</s>' + (x.refund > 0 ? ' · refund <b id="ci-refund">' + inr(x.refund) + '</b> to the customer' : '') + '</p>' +
          '<label class="f">Who asked to cancel?<select class="in" id="ci-by">' + opt('shop', 'The shop', true) + opt('customer', 'The customer') + '</select></label>' +
          '<label class="f">Reason<select class="in" id="ci-why">' + ITEM_WHY.map(w => opt(w, w)).join('') + '</select></label>' +
          '<label class="f" id="ci-ow" hidden>Other reason<input class="in" id="ci-other" maxlength="120" placeholder="Short reason the customer will see"></label>' +
          '<label class="tgl"><input type="checkbox" id="ci-stock"><span class="tgl-ui" aria-hidden="true"></span><span><b>Put it back into stock</b><small class="mut">Leave off if it is out of stock or damaged</small></span></label>',
        foot: '<button type="button" class="btn ghost" data-close>Keep product</button><button type="button" class="btn danger" id="ci-go">Cancel this product</button>'
      });
      const $m = s => m.el.querySelector(s);
      $m('#ci-why').addEventListener('change', () => { const v = $m('#ci-why').value; $m('#ci-ow').hidden = v !== 'Other'; $m('#ci-stock').checked = v !== ITEM_WHY[0] && v !== ITEM_WHY[1]; });
      $m('#ci-go').addEventListener('click', () => {
        const cur = AD.db.getOrder(o.no), same = cur && cur.lines[i] && cur.lines.length === o.lines.length && cur.lines[i].pid === l.pid && cur.lines[i].vi === l.vi;
        if (!canDrop(cur) || !same) { m.close(); AD.ui.toast('This order changed in the meantime. Please look at it again.', 'warn'); render('orders'); return; }
        let why = $m('#ci-why').value; if (why === 'Other') why = $m('#ci-other').value.trim();
        if (!why) { $m('#ci-other').setAttribute('aria-invalid', 'true'); $m('#ci-other').focus(); return; }
        const y = TK.withoutLine(cur, i, paidAmount(cur)), back = $m('#ci-stock').checked;
        const patch = Object.assign({
          lines: y.lines, t: y.t, picked: (cur.picked || []).filter(j => j !== i).map(j => j > i ? j - 1 : j),
          cancelled: (cur.cancelled || []).concat(Object.assign({}, y.line, { at: Date.now(), by: $m('#ci-by').value === 'customer' ? 'customer' : 'shop', why, refund: y.refund }))
        }, y.lateFree ? { lateFree: y.lateFree } : {}, TK.owe(cur, y.refund, { items: true }));
        /* still to be paid online: ask for the new total */
        if (AD.upi.isOnline(cur) && !AD.upi.paidOnline(cur)) patch.payment = Object.assign({}, cur.payment, { amount: y.t.total });
        if (back) AD.db.adjustStock([y.line], 1);
        AD.db.updateOrder(cur.no, patch);
        m.close();
        AD.ui.toast(l.name + ' cancelled in ' + cur.no + '. New total ' + inr(y.t.total) + (y.refund > 0 ? ', refund ' + inr(y.refund) + ' to the customer' : '') + (back ? ', stock returned.' : '.'));
        render('orders');
      });
    },
    'ord-bill': el => orderToBill(el.dataset.no),
    'demo-stamps': () => {
      const L = AD.demo.samples();
      if (!L) { AD.ui.toast(AD.cloud.on ? 'Sample orders are off while the shop is online' : AD.db.settings().demoMode ? 'Add some stock first: sample orders use your products' : 'Tick “Demo mode” and save the settings first', 'warn'); return; }
      const m = AD.ui.modal({
        title: 'Bill stamps',
        body: '<p class="mut sm">Six TEST orders, one for each case. They are also in Online orders. They don’t change your stock or sales, and go away when you switch demo mode off.</p><ul class="st-key">' +
          L.map(x => '<li><div><b>' + esc(x.title) + '</b><small>' + esc(x.note) + '</small></div>' +
            (x.stamp ? '<span class="stamp-x ' + x.stamp.cls + '">' + x.stamp.word + '</span><small>' + x.stamp.name + '</small>' : '<small>No stamp</small>') +
            '<button type="button" class="btn ghost sm" data-act="ord-receipt" data-no="' + esc(x.no) + '">' + ic('receipt', 16) + ' Open bill</button></li>').join('') + '</ul>',
        foot: '<button type="button" class="btn" data-close>Close</button>'
      });
      return m;
    },
    'ord-receipt': el => { const o = AD.db.getOrder(el.dataset.no); if (o) AD.invoice.open(o); },
    'mk-run': async el => {
      if (!AD.mandi) return;
      el.disabled = true; el.textContent = 'Checking…';
      const l = await AD.mandi.run({ force: true });
      if (l) { mkDone(l); if (!l.changes.length && !l.linked.length) AD.ui.toast(l.ok ? 'Prices are already up to date with today’s mandi rates.' : 'Couldn’t reach the mandi price service. Check the internet connection and try again.', l.ok ? 'ok' : 'err'); }
      if (tab === 'inventory') { invRows(); invStats(); mkBox(); }
    },
    'mk-log': () => mkLog(),
    'mk-off': el => {
      const p = AD.db.getProduct(el.dataset.id); if (!p) return;
      /* switching it back on re-links the item at its current price */
      AD.db.updateProduct(p.id, { mkt: Object.assign({}, p.mkt || {}, el.checked ? { off: false, ratio: 0 } : { off: true }) });
      AD.ui.toast(p.name + (el.checked ? ' follows the daily mandi rates again.' : ' keeps the price you set; it no longer follows the market.'));
      if (tab === 'inventory') { invRows(); mkBox(); }
    },
    'ord-upi-ok': async el => {
      const o = AD.db.getOrder(el.dataset.no); if (!o || !AD.upi.isOnline(o)) return;
      const amt = o.payment.amount != null ? o.payment.amount : o.t.total;
      if (!(await AD.ui.confirm('Did ' + inr(amt) + ' for ' + o.no + ' arrive in the shop’s UPI account' + (o.payment.utr ? ' with reference ' + o.payment.utr : '') + '?', { title: 'Confirm UPI payment', ok: 'Yes, payment received' }))) return;
      const patch = { payment: Object.assign({}, o.payment, { status: 'Paid', paidAt: Date.now() }) };
      /* paid for an order that's already free or cancelled: that money goes back */
      if (!o.refund && (o.status === 'Cancelled' || o.lateFree)) patch.refund = { amount: amt, status: 'Due', at: Date.now() };
      AD.db.updateOrder(o.no, patch);
      AD.ui.toast(o.no + ' marked paid online. The rider collects nothing.' + (patch.refund ? ' Refund ' + inr(amt) + ': the order is ' + (o.status === 'Cancelled' ? 'cancelled.' : 'free.') : ''));
      vOrders();
    },
    'ord-upi-no': async el => {
      const o = AD.db.getOrder(el.dataset.no); if (!o || !AD.upi.isOnline(o)) return;
      if (!(await AD.ui.confirm('Mark the UPI payment for ' + o.no + ' as not received? The customer is asked to pay again, or to pay at the door.', { title: 'Payment not received', ok: 'Not received', danger: true }))) return;
      const patch = { payment: Object.assign({}, o.payment, { status: 'NotReceived', checkedAt: Date.now() }) };
      if (o.refund && o.refund.status !== 'Done') patch.refund = null;          /* nothing arrived, so nothing to give back */
      if (o.cancelled) { patch.payment.amount = o.t.total; patch.cancelled = o.cancelled.map(l => Object.assign({}, l, { refund: 0 })); }
      AD.db.updateOrder(o.no, patch);
      AD.ui.toast(o.no + ': payment marked not received.', 'warn');
      vOrders();
    },
    'ord-refund': async el => {
      const o = AD.db.getOrder(el.dataset.no); if (!o || !o.refund) return;
      if (!(await AD.ui.confirm('Mark ' + inr(o.refund.amount) + ' as refunded to ' + o.customer.name + ' for ' + o.no + '?', { ok: 'Mark refunded' }))) return;
      AD.db.updateOrder(o.no, { refund: Object.assign({}, o.refund, { status: 'Done', doneAt: Date.now() }) });
      AD.ui.toast('Refund for ' + o.no + ' recorded. The customer sees it in their order.');
      vOrders();
    },
    /* invoices */
    'iv-view': el => { const i = AD.db.getInvoice(el.dataset.no); if (i) AD.invoice.open(i); },
    'iv-print': el => { const i = AD.db.getInvoice(el.dataset.no); if (i) AD.invoice.print(i, el.dataset.f); },
    'ih-q': el => { F.ih.q = el.value; ihRows(); },
    'ih-date': el => { F.ih[el.dataset.k] = el.value; ihRows(); },
    'ih-src': el => { F.ih.src = el.value; ihRows(); },
    'ih-today': () => { F.ih.from = F.ih.to = AD.dayKey(); vInvoices(); },
    'au-csv': el => auExport(el.dataset.k),
    'au-range': el => { Object.assign(F.au, auRange(el.dataset.r)); auRefresh(); },
    'au-date': el => { F.au[el.dataset.k] = el.value; auRefresh(); },
    'au-test': el => { F.au.test = el.checked; auRefresh(); },
    'ih-clear': () => { F.ih = { q: '', from: '', to: '', src: 'all' }; vInvoices(); },
    'ih-csv': ihCsv,
    /* settings */
    'settings': saveSettings,
    'backup': () => { AD.downloadFile(JSON.stringify(AD.db.exportAll(), null, 1), 'apnadukan-backup-' + AD.dayKey() + '.json', 'application/json'); AD.ui.toast('Backup downloaded'); },
    'restore': el => {
      const f = el.files[0]; if (!f) return;
      const fr = new FileReader();
      fr.onload = async () => {
        try {
          const d = JSON.parse(fr.result);
          if (!d || d.app !== 'ApnaDukan') throw new Error('This file is not an ApnaDukan backup.');
          if (!(await AD.ui.confirm('Replace all products, orders, invoices and settings with the backup from ' + (d.exportedAt ? AD.fmtDT(d.exportedAt) : 'this file') + '?', { ok: 'Restore backup', danger: true }))) return;
          AD.db.importAll(d); AD.ui.toast('Backup restored'); render('settings');
        } catch (e) { AD.ui.toast(e.message || 'Could not read that backup file', 'err'); }
        el.value = '';
      };
      fr.readAsText(f);
    },
    'clear-demo': async () => {
      if (await AD.ui.confirm('Remove all sample bills and orders marked “Demo”? Your own bills and orders stay.', { ok: 'Clear demo records' })) { AD.db.clearDemo(); AD.ui.toast('Demo records cleared'); render('settings'); }
    },
    'reset-all': async () => {
      if (await AD.ui.confirm('Reset everything? All products, prices, stock, orders, invoices and settings go back to the starting catalogue. Download a backup first if you need it.', { ok: 'Reset everything', danger: true })) {
        AD.db.resetAll(); AD.ui.toast('Store reset to the starting catalogue'); render('settings');
      }
    }
  });

  const VIEWS = { dashboard: vDashboard, sales: () => AD.sales.view($('#aview')), pos: vPos, inventory: vInventory, orders: vOrders, complaints: vComplaints, invoices: vInvoices, settings: vSettings };

  /* called when another tab changes data */
  function refresh(key) {
    if (!AD.db.session()) { location.hash = '#login'; return; }
    if (AD.due) AD.due.tick();   /* also while a bill is being typed at the counter */
    const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.closest('#aview');
    if (tab === 'pos') { posTiles(); if (!typing) { loadPos(); posLines(); posTotals(); } return; }
    if (!typing && !AD.ui.top()) render(tab);
  }

  AD.admin = { render, renderLogin, refresh, quickAdd, current: () => tab };
})();
