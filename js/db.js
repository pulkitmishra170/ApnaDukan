/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — data layer.
   Every read and write goes through AD.db, so this one file can later be swapped for
   Supabase / Firebase calls without touching the storefront or admin screens.
   Storage keys:  apnadukan.v1.<collection>   (products, orders, invoices, settings, counters, cart, session …) */
(function () {
  'use strict';
  const AD = window.AD;
  const NS = 'apnadukan.v1.';
  const cache = {};
  let ok = true;
  try { localStorage.setItem(NS + '_t', '1'); localStorage.removeItem(NS + '_t'); } catch (e) { ok = false; }

  const clone = o => JSON.parse(JSON.stringify(o));
  /* cloud hook (js/cloud.js): shared collections live in the online database, not in this browser */
  let hook = null;
  function get(k, def) {
    if (k in cache) return cache[k];
    if (hook && hook.shared(k)) return def;
    let v = def;
    if (ok) { try { const s = localStorage.getItem(NS + k); if (s != null) v = JSON.parse(s); } catch (e) { /* corrupt value: use default */ } }
    cache[k] = v;
    return v;
  }
  let stockPing = false;
  function set(k, v) {
    cache[k] = v;
    if (k === 'products' && !stockPing) { stockPing = true; setTimeout(() => { stockPing = false; window.dispatchEvent(new Event('ad:products')); }, 0); }   /* low-stock alerts (js/stock.js) */
    if (hook && hook.shared(k)) { hook.push(k, v); return true; }
    if (!ok) return false;
    try { localStorage.setItem(NS + k, JSON.stringify(v)); return true; }
    catch (e) {
      if (AD.ui) AD.ui.toast('Browser storage is full. Remove some uploaded product photos, or export a backup and clear old invoices.', 'err');
      return false;
    }
  }
  function del(k) { delete cache[k]; try { localStorage.removeItem(NS + k); } catch (e) { /* ignore */ } }
  const fmtNo = (prefix, y, n) => prefix + '-' + y + '-' + String(n).padStart(4, '0');

  const db = {
    NS, ok, get, set, del,
    forget(k) { if (!(hook && hook.shared(k))) delete cache[k]; },   /* re-read a key another tab changed */
    useCloud(h) { hook = h; },
    put(k, v) { cache[k] = v; },           // cloud data arriving: update memory only, no write-back
    has(k) { return k in cache; },
    invalidate(fullKey) {
      if (fullKey && fullKey.startsWith(NS)) delete cache[fullKey.slice(NS.length)];
      else Object.keys(cache).forEach(k => delete cache[k]);
    },
    init() {
      if (hook) { hook.init(); return; }
      if (!get('products')) {
        set('products', clone(AD.SEED_PRODUCTS));
        const demo = AD.buildDemo();
        set('invoices', demo.invoices);
        set('orders', demo.orders);
        set('counters', demo.counters);
      }
      set('settings', Object.assign({}, AD.DEFAULT_SETTINGS, get('settings', {})));
      /* once: the city promise went from 15 to 20 minutes, and the starting warehouse list grew. A shop's own values stay. */
      if (!get('promise20')) {
        const s = this.settings();
        if (+s.etaMins === 15) s.etaMins = 20;
        if (s.hubs !== AD.DEFAULT_SETTINGS.hubs && String(s.hubs).split('\n').length > 20 && AD.DEFAULT_SETTINGS.hubs.startsWith(s.hubs + '\n')) s.hubs = AD.DEFAULT_SETTINGS.hubs;
        set('settings', s); set('promise20', 1);
      }
      /* catalogue upgrade: move seeded products onto the bundled local photos,
         keeping the shop's own prices, stock and any photo uploaded by the admin */
      const cv = get('catalogVersion', 1);
      if (cv < AD.CATALOG_VERSION) {
        const list = this.products();
        list.forEach(p => {
          const seed = AD.SEED_PRODUCTS.find(s => s.id === p.id);
          if (seed && (!p.img || /^https:\/\/images\.unsplash\.com\/|^img\//.test(p.img))) p.img = seed.img;
        });
        /* products added to the catalogue after this browser was set up (never re-adds one the admin deleted later) */
        AD.SEED_PRODUCTS.forEach(s => {
          if ((AD.SEED_ADDED || {})[s.sku] > cv && !list.some(p => p.id === s.id || p.sku === s.sku)) list.push(clone(s));
        });
        /* 19: drinking water moves to the new Drinks section; its GST becomes 5% (from 22 Sep 2025) unless the shop changed it */
        if (cv < 19) list.forEach(p => { if (p.sku === 'SPC007' && p.cat === 'spices') { p.cat = 'drinks'; if (+p.gst === 18) p.gst = 5; } });
        /* 21: the toilet cleaner takes its brand name, unless the shop renamed it */
        if (cv < 21) list.forEach(p => { if (p.sku === 'SNK028' && p.name === 'Toilet Cleaner') p.name = 'Harpic Power Plus Toilet Cleaner'; });
        /* 22: the hand wash becomes Dettol, unless the shop renamed it; SNK035 (a second, Dettol hand wash added in
           version 20) merges into it, so it goes unless the shop changed its name or price */
        if (cv < 22) {
          list.forEach(p => { if (p.sku === 'SNK020' && p.name === 'Liquid Hand Wash') p.name = 'Dettol Liquid Handwash'; });
          for (let i = list.length - 1; i >= 0; i--) {
            const p = list[i];
            if (p.id === 'p-snk035' && +p.price === 89 && /^(Dettol )?Liquid Handwash$/.test(p.name)) list.splice(i, 1);
          }
        }
        /* 23: Sweets & Mithai section; the shrikhand, chikki and soan papdi move into it (unless the shop moved them already) */
        if (cv < 23) {
          const was = { DRY011: 'dairy', SNK012: 'snacks', SNK034: 'snacks' };
          list.forEach(p => { if (was[p.sku] && p.cat === was[p.sku]) p.cat = 'sweets'; });
        }
        /* 24: sweets photos corrected (Kandi Pedha added; Mawa Modak and Mawa Barfi replaced, as they showed other
           sweets): a sweet still on a catalogue photo, or with none, gets the current one; a photo the shop uploaded stays */
        if (cv < 24) {
          const seed = {}; AD.SEED_PRODUCTS.forEach(s => { seed[s.sku] = s; });
          list.forEach(p => {
            const s = seed[p.sku]; if (!/^SWT/.test(p.sku) || !s) return;
            if (!p.img || p.img.indexOf('img/' + p.sku + '.jpg') === 0) p.img = s.img;
          });
        }
        /* 25: the shop's own Mawa Modak and Mawa Barfi photos replace the catalogue ones; a photo uploaded in the admin stays */
        if (cv < 25) {
          const seed = {}; AD.SEED_PRODUCTS.forEach(s => { seed[s.sku] = s; });
          list.forEach(p => {
            if ((p.sku === 'SWT015' || p.sku === 'SWT016') && seed[p.sku] && (!p.img || p.img.indexOf('img/' + p.sku + '.jpg') === 0)) p.img = seed[p.sku].img;
          });
        }
        /* 26: Anjeer Barfi gets its photo; a photo uploaded in the admin stays */
        if (cv < 26) {
          const s = AD.SEED_PRODUCTS.find(x => x.sku === 'SWT007');
          list.forEach(p => { if (s && p.sku === 'SWT007' && !p.img) p.img = s.img; });
        }
        set('products', list);
        set('catalogVersion', AD.CATALOG_VERSION);
      }
      if (!ok) setTimeout(() => AD.ui.toast('This browser is blocking storage, so changes will last only until the tab is closed.', 'warn'), 600);
    },

    /* settings */
    /* saved settings, with any setting added in a later version filled in from the defaults */
    settings() { return Object.assign({}, AD.DEFAULT_SETTINGS, get('settings', null) || {}); },
    saveSettings(s) { set('settings', s); },

    /* products */
    products() { return get('products', []); },
    getProduct(id) { return this.products().find(p => p.id === id); },
    saveProducts(list) { set('products', list); },
    addProduct(p) { const l = this.products(); l.push(p); set('products', l); },
    updateProduct(id, patch) {
      const l = this.products(), p = l.find(x => x.id === id);
      if (!p) return null;
      const old = p.price, unit = p.unit, was = p.was, now = Date.now();
      Object.assign(p, patch, { updatedAt: now });
      /* a cheaper price: remember what it was (the first price of the day) for the shop's "Price drop" tag */
      if (p.unit !== unit) delete p.was;
      else if (old > 0 && p.price !== old) {
        const day = AD.ymd(new Date(now)), base = was && AD.ymd(new Date(was.at)) === day ? was.price : old;
        if (p.price < base) p.was = { price: base, at: now }; else delete p.was;
      }
      set('products', l);
      return p;
    },
    deleteProduct(id) { set('products', this.products().filter(p => p.id !== id)); },
    /* lines: [{pid, qty, m}] — m converts a pack into base stock units */
    adjustStock(lines, sign) {
      const l = this.products();
      lines.forEach(x => {
        const p = l.find(y => y.id === x.pid);
        if (p) p.stock = Math.max(0, AD.r3(p.stock + sign * x.qty * (x.m || 1)));
      });
      set('products', l);
    },
    stockShortfall(lines) {
      const need = {};
      lines.forEach(x => { need[x.pid] = (need[x.pid] || 0) + x.qty * (x.m || 1); });
      return Object.keys(need).map(pid => {
        const p = this.getProduct(pid);
        if (!p) return { name: 'A removed product', have: 0, unit: '' };
        return need[pid] > p.stock + 1e-9 ? { name: p.name, have: p.stock, unit: p.unit } : null;
      }).filter(Boolean);
    },

    /* online orders (newest first) */
    orders() { return get('orders', []); },
    getOrder(no) { return this.orders().find(o => o.no === no); },
    /* demo mode: every order and bill made while it is on is stamped TEST (demo: true) for good */
    addOrder(o) { if (this.settings().demoMode) o.demo = true; const l = this.orders(); l.unshift(o); set('orders', l); },
    updateOrder(no, patch) {
      const l = this.orders(), o = l.find(x => x.no === no);
      if (o) { Object.assign(o, patch); set('orders', l); }
      return o;
    },

    /* customer complaints about an order (newest first): CMP-2026-0001 */
    complaints() { return get('complaints', []); },
    getComplaint(no) { return this.complaints().find(c => c.no === no); },
    addComplaint(c) { const l = this.complaints(); l.unshift(c); set('complaints', l); },
    updateComplaint(no, patch) {
      const l = this.complaints(), c = l.find(x => x.no === no);
      if (c) { Object.assign(c, patch, { updatedAt: Date.now() }); set('complaints', l); }
      return c;
    },

    /* GST invoices (newest first) */
    invoices() { return get('invoices', []); },
    getInvoice(no) { return this.invoices().find(i => i.no === no); },
    addInvoice(i) { if (this.settings().demoMode) i.demo = true; const l = this.invoices(); l.unshift(i); set('invoices', l); },
    updateInvoice(no, patch) {
      const l = this.invoices(), i = l.find(x => x.no === no);
      if (i) { Object.assign(i, patch); set('invoices', l); }
      return i;
    },

    /* running numbers per prefix per year: INV-2026-0001, ORD-2026-0001 */
    peekNo(prefix) { const y = new Date().getFullYear(); return fmtNo(prefix, y, (get('counters', {})[prefix + y] || 0) + 1); },
    nextNo(prefix) {
      const y = new Date().getFullYear(), c = Object.assign({}, get('counters', {}));
      c[prefix + y] = (c[prefix + y] || 0) + 1;
      set('counters', c);
      return fmtNo(prefix, y, c[prefix + y]);
    },
    recount() {
      const c = {};
      this.invoices().concat(this.orders(), this.complaints()).forEach(d => {
        const m = /^([A-Z]+)-(\d{4})-(\d+)$/.exec(d.no || '');
        if (m) c[m[1] + m[2]] = Math.max(c[m[1] + m[2]] || 0, +m[3]);
      });
      set('counters', c);
    },

    /* admin session (12 hours) */
    session() { const s = get('session', null); return s && s.exp > Date.now() ? s : null; },
    login(email) { set('session', { email, at: Date.now(), exp: Date.now() + 12 * 3600 * 1000 }); },
    logout() { del('session'); },

    /* maintenance */
    clearDemo() {
      set('invoices', this.invoices().filter(i => !i.demo));
      set('orders', this.orders().filter(o => !o.demo));
      this.recount();
    },
    resetAll() {
      /* logins survive a catalogue reset: the admin session + password and the customers' accounts */
      const keep = ['session', 'adminCred', 'customers', 'custSession'];
      try { Object.keys(localStorage).filter(k => k.startsWith(NS) && !keep.includes(k.slice(NS.length))).forEach(k => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
      Object.keys(cache).filter(k => !keep.includes(k)).forEach(k => delete cache[k]);
      this.init();
    },
    exportAll() {
      return { app: 'ApnaDukan', version: 1, exportedAt: new Date().toISOString(), products: this.products(), orders: this.orders(), invoices: this.invoices(), complaints: this.complaints(), settings: this.settings(), counters: get('counters', {}) };
    },
    importAll(d) {
      if (!d || d.app !== 'ApnaDukan' || !Array.isArray(d.products)) throw new Error('This file is not an ApnaDukan backup.');
      set('products', d.products);
      set('orders', Array.isArray(d.orders) ? d.orders : []);
      set('invoices', Array.isArray(d.invoices) ? d.invoices : []);
      set('complaints', Array.isArray(d.complaints) ? d.complaints : []);
      set('settings', Object.assign({}, AD.DEFAULT_SETTINGS, d.settings || {}));
      if (d.counters) set('counters', d.counters); else this.recount();
    }
  };
  AD.db = db;
})();
