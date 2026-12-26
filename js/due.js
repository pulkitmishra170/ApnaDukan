/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — admin: the delivery clock for orders in the shop's own city.
   The customer's countdown (20 minutes by default) starts the moment they order, so the back office shows, on every page,
   how long the most urgent order has left and what to do next. It warns staff once per order when
     - a new order arrives (one placed while the shop is closed starts its clock at opening time);
     - it should be packed by now, or on its way by now (the step times in js/track.js);
     - its time is up.
   Warnings are pop-ups and, if switched on for this computer, desktop notifications. There are no sounds.
   TEST records only count while demo mode is on. */
(function () {
  'use strict';
  const AD = window.AD, TK = AD.track, ic = AD.icon, { esc } = AD;
  const MIN = 60e3;
  const cfg = () => AD.db.settings();
  const counts = o => !o.demo || cfg().demoMode;
  const canNotify = () => 'Notification' in window && Notification.permission === 'granted';
  const notifyOn = () => !!AD.db.get('orderNotify', false) && canNotify();

  /* the next step for an order, when it should be done by, and how urgent it is */
  function info(o) {
    const p = TK.plan(o), est = k => p.list.find(x => x.k === k).est;
    const out = !!TK.hist(o, 'Out for delivery');
    const step = o.status === 'Pending' ? 'pack' : out ? 'deliver' : 'send';
    const by = step === 'pack' ? est('packed') : step === 'send' ? est('out') : p.due;
    return { o, p, step, by, left: p.due - p.now, state: p.wait ? 'wait' : p.late ? 'late' : p.now > by ? 'behind' : 'ok' };
  }
  /* live orders in the shop's own city, the one due first on top */
  const list = () => AD.db.orders().filter(o => TK.isLive(o) && counts(o) && TK.etaRange(o).local).map(info).sort((a, b) => a.p.due - b.p.due);
  /* Online orders page: orders still to deliver first, by due time (TEST samples below real ones); finished ones after, newest first */
  const sort = l => l.map(o => ({ o, live: TK.isLive(o) ? (counts(o) ? 2 : 1) : 0, due: TK.isLive(o) ? TK.plan(o).due : 0 }))
    .sort((a, b) => (b.live - a.live) || (a.live ? a.due - b.due : TK.tOf(b.o) - TK.tOf(a.o))).map(x => x.o);

  const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const at = o => { const h = AD.hubFor(AD.orderLoc(o).pin, cfg(), AD.orderLoc(o).area); return h ? ' at ' + h.label : ''; };
  const TODO = {
    pack: x => (x.p.wait ? 'pack it when the shop opens' : 'pack it now') + at(x.o),
    send: x => (x.o.rider ? 'hand it to ' + x.o.rider.name : 'assign a delivery boy and send it out') + at(x.o),
    deliver: x => (x.o.rider ? x.o.rider.name + ' is' : 'it is') + ' on the way. Mark it delivered when it is handed over'
  };
  const timeText = x => x.p.wait ? 'Starts ' + AD.clockText(x.p.c0) : x.left > 0 ? clock(x.left) + ' left' : 'late by ' + TK.span(-x.left);

  /* ---------- the bar on every back-office page ---------- */
  function draw() {
    const view = document.getElementById('aview'); if (!view || !document.body.classList.contains('admin')) return;
    const L = list(), x = L[0];
    let el = document.querySelector('.du-bar');
    if (!x) { if (el) el.remove(); return; }
    const late = L.filter(y => y.state === 'late').length;
    /* rebuilt only when something other than the countdown changes, so its button never loses a click or the focus */
    const key = [x.o.no, x.step, (x.o.rider || {}).name, L.length, late, x.state].join('|');
    if (!el) { el = document.createElement('div'); view.parentNode.insertBefore(el, view); }
    if (el.dataset.key !== key) {
      el.dataset.key = key;
      el.className = 'du-bar ' + x.state;
      el.innerHTML = ic(x.state === 'ok' || x.state === 'wait' ? 'clock' : 'alert', 18) + '<b class="du-t"></b><span><b>' + esc(x.o.no) + '</b> · ' + esc(TODO[x.step](x)) + '.' +
        (L.length > 1 ? ' <small>' + L.length + ' ' + esc(cfg().city) + ' orders to deliver' + (late ? ', ' + late + ' late' : '') + '</small>' : '') + '</span>' +
        '<button type="button" class="btn sm" data-act="ord-due">' + ic('truck', 16) + ' Open orders</button>';
    }
    el.querySelector('.du-t').textContent = timeText(x);
  }
  /* the count on Online orders, kept right on pages that don't redraw (a bill being typed at the counter, say) */
  function badge() {
    const n = AD.db.orders().filter(o => o.status === 'Pending' || (o.status === 'Packed' && TK.plan(o).late)).length;
    document.querySelectorAll('a.nav-i[href="#admin-orders"]').forEach(a => {
      let b = a.querySelector('.bd');
      if (!n) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('i'); b.className = 'bd'; a.appendChild(b); }
      if (b.textContent !== String(n)) b.textContent = n;
    });
  }

  /* ---------- warnings, once per order and stage ---------- */
  function tell(msg, warn, tag) {
    AD.ui.toast(msg, warn ? 'warn' : undefined);
    if (notifyOn()) { try { new Notification('Order alert: ' + cfg().shopName, { body: msg, tag: 'apnadukan-' + tag, icon: 'img/icons/icon-192.png' }); } catch (e) { /* not supported here */ } }
  }
  function check() {
    const live = AD.db.orders().filter(o => TK.isLive(o) && counts(o)), old = AD.db.get('orderSeen', null), seen = {};
    let changed = !old || Object.keys(old).length !== live.length;
    live.forEach(o => {
      const local = TK.etaRange(o).local, x = local ? info(o) : null, was = (old || {})[o.no];
      const now = !x ? 'new' : x.state === 'wait' ? 'wait' : x.state === 'late' ? 'late' : x.state === 'behind' ? x.step : 'new';
      const done = was ? was.slice() : [];
      if (!done.includes(now)) {
        done.push(now); changed = true;
        const who = o.no + ' for ' + ((o.customer || {}).name || 'a customer');
        /* first visit on this computer: the bar shows what is waiting, no need to announce every order */
        if (!old) { /* remember only */ }
        else if (now === 'late') tell(who + ' is late: ' + TODO[x.step](x) + '.', true, o.no);
        else if (now === 'new' && was) tell('The delivery clock has started for ' + who + ', ' + timeText(x) + ': ' + TODO[x.step](x) + '.', false, o.no);   /* the shop just opened */
        else if (now !== 'new' && now !== 'wait') tell(who + ' is falling behind, ' + timeText(x) + ': ' + TODO[x.step](x) + '.', true, o.no);
        else if (!was) tell('New order ' + who + ' · ' + AD.inr((o.t || {}).total || 0) + (x ? '. ' + timeText(x) + ': ' + TODO[x.step](x) + '.' : ''), false, o.no);
      }
      seen[o.no] = done;
    });
    if (changed) AD.db.set('orderSeen', seen);
  }

  function tick() {
    if (!AD.db.session()) return;
    draw(); badge(); check();
  }
  setInterval(tick, 1000);
  /* background tabs slow their timers down: also look as soon as an order arrives or changes */
  window.addEventListener('ad:orders', tick);

  const notifyBtn = () => 'Notification' in window ? '<button type="button" class="btn ghost sm" data-act="ord-notify">' + (notifyOn() ? 'Turn off desktop alerts' : 'Turn on desktop alerts') + '</button>' : '';

  AD.due = { list, sort, tick, notifyBtn };
  Object.assign(AD.actions, {
    'ord-notify': async el => {
      if (notifyOn()) { AD.db.set('orderNotify', false); AD.ui.toast('Desktop order alerts turned off on this computer'); }
      else {
        const r = await Notification.requestPermission();
        if (r !== 'granted') { AD.ui.toast('Notifications are blocked for this site. Allow them in the browser’s site settings, then try again.', 'warn'); return; }
        AD.db.set('orderNotify', true); AD.ui.toast('Desktop order alerts are on for this computer');
      }
      el.outerHTML = notifyBtn();
    }
  });
})();
