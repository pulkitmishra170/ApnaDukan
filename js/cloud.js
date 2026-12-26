/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — live online mode (Supabase).
   Stays OFF until js/config.js has your Supabase project URL and key. Then products, prices, stock,
   orders, invoices and settings live in one online database, and every open phone / computer
   updates live. Cart, saved address and the POS draft stay on each device.
   One table: ad_docs (coll, id, data jsonb). Set it up with supabase-setup.sql. */
(function () {
  'use strict';
  const AD = window.AD, C = window.AD_CONFIG || {};
  const on = !!(C.supabaseUrl && C.supabaseKey);
  AD.cloud = { on };
  if (!on) return;

  const db = AD.db, T = 'ad_docs';
  const SHARED = { products: 1, orders: 1, invoices: 1, complaints: 1, settings: 1, counters: 1 };
  let sb = null, admin = null, chan = null, snap = {}, ready = false, tmr = 0;

  /* key order differs between JS and Postgres jsonb, so compare with sorted keys */
  const canon = v => JSON.stringify(v, function (k, x) {
    return x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, kk) => { o[kk] = x[kk]; return o; }, {}) : x;
  });
  const clone = o => JSON.parse(JSON.stringify(o));
  const keyOf = (coll, id) => coll + '/' + id;
  const sortProducts = l => l.sort((a, b) => (a.order == null ? 999 : a.order) - (b.order == null ? 999 : b.order));
  const byDate = l => l.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const isAdminView = () => { const h = (location.hash || '').slice(1); return h === 'admin' || h.indexOf('admin-') === 0; };

  function fail(res, what) {
    if (res && res.error) {
      console.error(res.error);
      AD.ui.toast('Could not ' + what + ' online: ' + res.error.message + '. Check the internet connection and try again.', 'err');
      return true;
    }
    return false;
  }

  /* ---- shared collections ⇄ rows ---- */
  function rowsOf(k, v) {
    if (k === 'settings') return [['settings', v || {}]];
    if (k === 'counters') return Object.keys(v || {}).map(n => [n, v[n]]);
    const idf = k === 'products' ? 'id' : 'no';
    return (v || []).filter(x => x && x[idf]).map(x => [String(x[idf]), x]);
  }
  /* admin saved something: send only the rows that changed, delete rows that went away */
  function push(k, v) {
    if (!ready || !admin) return;                     // customers never write shared data directly
    const now = new Date().toISOString(), seen = {}, ins = [], up = [], gone = [];
    rowsOf(k, v).forEach(([id, d]) => {
      const key = keyOf(k, id), j = canon(d); seen[key] = 1;
      if (snap[key] === j) return;
      (k === 'invoices' && !(key in snap) ? ins : up).push({ coll: k, id, data: d, updated_at: now });
      snap[key] = j;
    });
    Object.keys(snap).forEach(key => { if (key.indexOf(k + '/') === 0 && !seen[key]) { delete snap[key]; gone.push(key.slice(k.length + 1)); } });
    for (let i = 0; i < up.length; i += 100) sb.from(T).upsert(up.slice(i, i + 100)).then(r => fail(r, 'save'));
    /* a new bill number must never overwrite a bill made on another counter */
    ins.forEach(r => sb.from(T).insert(r).then(res => {
      if (res.error && res.error.code === '23505') AD.ui.toast('Bill number ' + r.id + ' was just used on another device. Reload the page, then make this bill again.', 'err');
      else fail(res, 'save bill');
    }));
    for (let i = 0; i < gone.length; i += 100) sb.from(T).delete().eq('coll', k).in('id', gone.slice(i, i + 100)).then(r => fail(r, 'delete'));
  }

  /* a row changed in the database (live update or first load) */
  function apply(coll, id, data, removed) {
    const key = keyOf(coll, id);
    if (removed) delete snap[key]; else snap[key] = canon(data);
    if (coll === 'settings') { if (!removed) db.put('settings', Object.assign({}, AD.DEFAULT_SETTINGS, data)); return; }
    if (coll === 'counters') { const c = Object.assign({}, db.get('counters', {})); if (removed) delete c[id]; else c[id] = data; db.put('counters', c); return; }
    const idf = coll === 'products' ? 'id' : 'no';
    const l = (db.get(coll, []) || []).filter(x => String(x[idf]) !== id);
    if (!removed) l.push(data);
    db.put(coll, coll === 'products' ? sortProducts(l) : byDate(l));
  }

  async function loadMine() {
    const keys = db.get('myOrderKeys', []);
    if (!keys.length) return [];
    const r = await sb.rpc('my_orders', { keys });
    return r.error ? (db.get('orders', []) || []) : byDate(r.data || []);
  }
  async function loadMyComplaints() {
    const keys = db.get('myComplaintKeys', []);
    if (!keys.length) return [];
    const r = await sb.rpc('my_complaints', { keys });
    return r.error ? (db.get('complaints', []) || []) : byDate(r.data || []);
  }
  async function fetchAll() {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      const r = await sb.from(T).select('coll,id,data').order('coll').order('id').range(from, from + 999);
      if (r.error) throw new Error(r.error.message);
      rows.push.apply(rows, r.data);
      if (r.data.length < 1000) break;
    }
    snap = {};
    ['products', 'orders', 'invoices', 'complaints'].forEach(k => db.put(k, []));
    db.put('counters', {}); db.put('settings', Object.assign({}, AD.DEFAULT_SETTINGS));
    rows.forEach(r => { if (SHARED[r.coll]) apply(r.coll, r.id, r.data, false); });
    if (!admin) { db.put('orders', await loadMine()); db.put('complaints', await loadMyComplaints()); }   // a customer sees only their own orders and complaints
  }

  function later() {
    clearTimeout(tmr);
    tmr = setTimeout(() => {
      if (isAdminView()) { if (admin) AD.admin.refresh(); }
      else if ((location.hash || '') !== '#login') AD.store.refresh();
    }, 200);
  }
  function subscribe() {
    if (chan) sb.removeChannel(chan);
    chan = sb.channel('ad-live-' + Date.now()).on('postgres_changes', { event: '*', schema: 'public', table: T }, async p => {
      const del = p.eventType === 'DELETE', row = del ? p.old : p.new;
      if (!row || !SHARED[row.coll]) return;
      let data = row.data;
      if (!del && data === undefined) {               // very large rows arrive without data: fetch them
        const r = await sb.from(T).select('data').eq('coll', row.coll).eq('id', row.id).maybeSingle();
        if (r.error || !r.data) return; data = r.data.data;
      }
      const key = keyOf(row.coll, row.id);
      if (del ? !(key in snap) : snap[key] === canon(data)) return;   // our own save coming back
      const fresh = !del && !(key in snap);
      apply(row.coll, row.id, data, del);
      if (admin && fresh && row.coll === 'complaints') AD.ui.toast('New complaint ' + row.id + ' from ' + ((data.customer || {}).name || 'a customer') + ': ' + (data.type || 'order problem'), 'warn');
      if (admin && row.coll === 'orders') window.dispatchEvent(new Event('ad:orders'));   // new-order and late alerts (js/due.js)
      later();
    }).subscribe();
  }
  /* customers: refresh the status of their own orders and complaints now and then */
  let lastPoll = 0;
  async function poll() {
    lastPoll = Date.now();
    if (admin || document.hidden) return;
    let changed = false;
    if (db.get('myOrderKeys', []).length) {
      const l = await loadMine();
      if (canon(l) !== canon(db.get('orders', []))) { db.put('orders', l); changed = true; }
    }
    if (db.get('myComplaintKeys', []).length) {
      const c = await loadMyComplaints();
      if (canon(c) !== canon(db.get('complaints', []))) { db.put('complaints', c); changed = true; }
    }
    if (changed) later();
  }

  async function isAdmin() { const r = await sb.rpc('is_admin'); return !r.error && r.data === true; }
  function initCloud() {
    ready = true;
    if (!admin) return;
    if (!db.get('products', []).length && !Object.keys(snap).some(k => k.indexOf('products/') === 0)) {
      db.set('products', clone(AD.SEED_PRODUCTS));   // first login on an empty database: load the starting catalogue
      AD.ui.toast('Starting catalogue saved to your online database');
    }
    if (!snap['settings/settings']) db.set('settings', db.settings());
  }
  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });
  }

  function patchDb() {
    db.session = () => admin ? { email: admin.email, at: 0, exp: Infinity } : null;
    db.login = () => {};
    db.logout = () => { AD.cloud.logout(); };
    db.adjustStock = function (lines, sign) {
      const l = this.products();
      lines.forEach(x => {
        const p = l.find(y => y.id === x.pid);
        if (p) { p.stock = Math.max(0, AD.r3(p.stock + sign * x.qty * (x.m || 1))); snap[keyOf('products', p.id)] = canon(p); }
      });
      db.put('products', l);
      if (admin) sb.rpc('adjust_stock', { lines, sign }).then(r => fail(r, 'update stock'));   // done in the database, so two counters never clash
    };
    db.resetAll = function () {
      db.set('products', clone(AD.SEED_PRODUCTS)); db.set('orders', []); db.set('invoices', []); db.set('complaints', []); db.set('counters', {});
      db.set('settings', Object.assign({}, AD.DEFAULT_SETTINGS));
    };
  }

  Object.assign(AD.cloud, {
    async start() {
      /* a pinned copy served from this site, never a CDN's "latest": a new or tampered release can't reach the back office.
         supabase-js 2.120.1 (dist/umd/supabase.js), SHA-256 cd6b2c20154d569a06b18f3e73493db0e2d59b2ae44dd8317a046a8613ca5246,
         identical on jsDelivr and unpkg. To update: download the new version's dist/umd/supabase.js, check it, rename, change this line. */
      if (!window.supabase) await loadScript('js/vendor/supabase-js-2.120.1.js');
      sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: true, storageKey: 'apnadukan-auth' } });
      db.useCloud({ shared: k => !!SHARED[k], push, init: initCloud });
      patchDb();
      const s = await sb.auth.getSession(), u = s.data && s.data.session && s.data.session.user;
      if (u) { if (await isAdmin()) admin = { email: u.email }; else await sb.auth.signOut(); }
      await fetchAll();
      subscribe();
      /* a shopper's own orders: every 15 s while one is on its way (delivery boy, status), otherwise every 45 s */
      setInterval(() => { const live = (db.get('orders', []) || []).some(o => AD.track && AD.track.isLive(o)); if (live || Date.now() - lastPoll > 44000) poll(); }, 15000);
      document.addEventListener('visibilitychange', poll);
    },
    async login(email, password) {
      const r = await sb.auth.signInWithPassword({ email, password });
      if (r.error) throw new Error(/invalid/i.test(r.error.message) ? 'Email or password is incorrect.' : r.error.message);
      if (!(await isAdmin())) { await sb.auth.signOut(); throw new Error('This account is not on the shop’s admin list. In Supabase, add its email to the ad_admins table.'); }
      admin = { email: r.data.user.email };
      await fetchAll(); subscribe(); initCloud();
    },
    async logout() {
      admin = null;
      await sb.auth.signOut();
      await fetchAll(); subscribe();
    },
    /* storefront order: the database gives it the next ORD number and takes the stock off in one step */
    async placeOrder(order) {
      const a = new Uint8Array(16); crypto.getRandomValues(a);
      order.key = Array.from(a, b => b.toString(16).padStart(2, '0')).join('');   // private key: lets this phone read its own order back
      const r = await sb.rpc('place_order', { o: order });
      if (r.error) {
        const msg = r.error.message || '', hit = re => { const x = re.exec(msg); return x ? x[1].trim() : null; };
        const m = hit(/NO_STOCK:(.*)/), g = hit(/PRODUCT_GONE:(.*)/), pc = hit(/PRICE_CHANGED:(.*)/), lo = hit(/LOCAL_ONLY:(.*)/), bad = hit(/BAD_ORDER: (.*)/), ex = hit(/EXPIRED:(.*)/);
        /* the database prices every order itself: a stale page gets a fresh copy of the prices */
        if (pc != null || /TOTAL_CHANGED/.test(msg)) fetchAll().then(() => AD.store.refresh(), () => {});
        if (/TOO_MANY:/.test(msg)) {   /* abuse limits in supabase-setup.sql (3b) */
          const ph = AD.db.settings().phone;
          throw new Error('Too many orders were placed from this ' + (/order-mobile/.test(msg) ? 'mobile number' : 'connection') +
            ' in the last hour. Please try again later' + (ph ? ', or call the shop on ' + ph : '') + '.');
        }
        throw new Error(m ? 'Sorry, ' + m + ' just ran short of stock. Please update your cart.' :
          g ? 'Sorry, ' + g + ' is no longer sold. Please remove it from your cart.' :
          ex ? 'Sorry, ' + ex + ' has expired and can’t be sold. Please remove it from your cart.' :
          pc != null ? 'The price of ' + pc + ' just changed. Please check your cart and place the order again.' :
          /TOTAL_CHANGED/.test(msg) ? 'Prices or the delivery charge just changed. Please check the new total and place the order again.' :
          lo ? lo + ' is delivered only within ' + AD.db.settings().city + '. Please remove it from your cart.' :
          bad ? 'Could not place the order (' + bad + '). Please check your details and try again.' :
          'Could not place the order (' + msg + '). Check your internet and try again.');
      }
      const saved = r.data;
      db.set('myOrderKeys', [saved.key].concat(db.get('myOrderKeys', [])).slice(0, 10));
      db.put('orders', byDate([saved].concat((db.get('orders', []) || []).filter(o => o.no !== saved.no))));
      if (admin) snap[keyOf('orders', saved.no)] = canon(saved);
      const l = db.products();
      saved.lines.forEach(x => { const p = l.find(y => y.id === x.pid); if (p) { p.stock = Math.max(0, AD.r3(p.stock - x.qty * (x.m || 1))); snap[keyOf('products', p.id)] = canon(p); } });
      db.put('products', l);
      return saved;
    },
    /* the customer cancels their own order: the database checks the order's private key and that it hasn't left the shop,
       then puts the stock back. Nothing was paid (payment is on delivery), so there is nothing to refund. */
    async cancelOrder(order) {
      const r = await sb.rpc('cancel_my_order', { p_no: order.no, p_key: order.key || '' });
      if (r.error) {
        const m = /CANT_CANCEL: (.*)/.exec(r.error.message || '');
        throw new Error(m ? m[1].trim() : 'Could not cancel the order (' + r.error.message + '). Check your internet and try again.');
      }
      const saved = r.data;
      db.put('orders', byDate([saved].concat((db.get('orders', []) || []).filter(o => o.no !== saved.no))));
      const l = db.products();
      (saved.lines || []).forEach(x => { const p = l.find(y => y.id === x.pid); if (p) { p.stock = AD.r3(p.stock + x.qty * (x.m || 1)); snap[keyOf('products', p.id)] = canon(p); } });
      db.put('products', l);
      return saved;
    },
    /* online UPI: send the 12-digit UPI reference for one of this phone's own orders (checked by its private key) */
    async upiSubmit(order, utr) {
      const r = await sb.rpc('upi_submit', { p_no: order.no, p_key: order.key || '', p_utr: utr });
      if (r.error) {
        const m = /UPI: (.*)/.exec(r.error.message || '');
        throw new Error(m ? m[1].trim() : 'Could not send the UPI reference (' + r.error.message + '). Check your internet and try again.');
      }
      const saved = r.data;
      db.put('orders', byDate([saved].concat((db.get('orders', []) || []).filter(o => o.no !== saved.no))));
      return saved;
    },
    /* email + SMS the bill to the customer automatically (netlify/functions/send-bill.mjs).
       Returns { email: {status, to}, sms: {status, to} }; status: sent | off | no_address | already_sent | failed */
    async sendBill(coll, no, key, force) {
      const s = await sb.auth.getSession(), tok = s.data && s.data.session && s.data.session.access_token;
      const headers = { 'Content-Type': 'application/json' };
      if (tok && admin) headers.Authorization = 'Bearer ' + tok;
      for (let i = 0; i < 5; i++) {   // a new counter bill can take a moment to reach the database
        let r;
        try { r = await fetch('/.netlify/functions/send-bill', { method: 'POST', headers, body: JSON.stringify({ coll, no, key: key || '', force: !!force }) }); }
        catch (e) { return { error: 'offline' }; }
        const j = /json/.test(r.headers.get('content-type') || '') ? await r.json().catch(() => null) : null;
        if (!j) return { error: 'not_deployed' };
        if (!j.retry) return j;
        await new Promise(res => setTimeout(res, 1500));
      }
      return { error: 'not_found' };
    },
    /* live GPS of the delivery boy (js/gps.js): his private link (admins), and where he is (the customer, with the order's private key) */
    async riderLink(no) {
      const r = await sb.rpc('rider_link', { p_no: no });
      if (r.error) throw new Error(/rider_link/.test(r.error.message) ? 'Run the latest supabase-setup.sql in Supabase first.' : r.error.message);
      return r.data;
    },
    async riderWhere(order) {
      const r = await sb.rpc('rider_where', { p_no: order.no, p_key: order.key || '' });
      if (r.error) throw new Error(r.error.message);
      return r.data;
    },
    /* storefront complaint: the database checks the order's private key, so only the person who
       placed an order can complain about it, and gives the complaint the next CMP number */
    async raiseComplaint(c, order) {
      const a = new Uint8Array(16); crypto.getRandomValues(a);
      c.key = Array.from(a, b => b.toString(16).padStart(2, '0')).join('');
      c.orderKey = order.key || '';
      const r = await sb.rpc('raise_complaint', { c });
      if (r.error) {
        const m = /BAD_COMPLAINT: (.*)/.exec(r.error.message || '');
        if (/TOO_MANY:/.test(r.error.message || '')) {
          const ph = AD.db.settings().phone;
          throw new Error('Too many complaints were sent from this connection in the last hour. Please try again later' + (ph ? ', or call the shop on ' + ph : '') + '.');
        }
        throw new Error(m ? 'Could not send the complaint: ' + m[1].trim() + '.' : 'Could not send the complaint (' + r.error.message + '). Check your internet and try again.');
      }
      const saved = r.data;
      db.set('myComplaintKeys', [saved.key].concat(db.get('myComplaintKeys', [])).slice(0, 20));
      db.put('complaints', byDate([saved].concat((db.get('complaints', []) || []).filter(x => x.no !== saved.no))));
      if (admin) snap[keyOf('complaints', saved.no)] = canon(saved);
      return saved;
    }
  });
})();
