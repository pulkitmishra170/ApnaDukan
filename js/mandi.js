/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — daily market prices from the Government of India's mandi price feed (Agmarknet, on data.gov.in).
   Runs in the back office: when admin.html opens, and every few hours while it stays open, it fetches today's
   wholesale (modal) price for each loose item from the shop's own district (Pune), or the state if the district
   has none, and moves the selling price with it.
   - Margin: the first time an item is linked, its current selling price fixes its ratio to the mandi rate. After
     that, price = ratio × today's mandi rate, so the shop's own margin is kept as the market moves. Editing a price
     by hand sets a new ratio.
   - Limits: at most ±25 % in one day, never above MRP, whole rupees, and only from rates of the last 3 days.
   - Branded / packed goods (oils, dairy, snacks…) are not in the feed and keep the prices set by hand.
   The feed allows browser requests. Without a key of your own it uses data.gov.in's public demo key
   (10 records per request: enough for one district). Each change is logged (Inventory → Market prices). */
(function () {
  'use strict';
  const AD = window.AD;
  const API = 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070';
  const DEMO_KEY = '579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b';
  const MAX_STEP = 0.25, STALE_DAYS = 3, EVERY_MS = 3 * 3600e3;
  /* SKU → Agmarknet commodity names, best match first (as the feed spells them) */
  const MAP = {
    VEG001: ['Onion'], VEG002: ['Tomato'], VEG003: ['Potato'], VEG004: ['Cauliflower'], VEG005: ['Brinjal'],
    VEG006: ['Cabbage'], VEG007: ['Capsicum', 'Chilly Capsicum'], VEG008: ['Garlic'], VEG009: ['Ginger(Green)'], VEG010: ['Green Chilli'],
    VEG011: ['Carrot'], VEG012: ['Bhindi(Ladies Finger)'], VEG013: ['Bottle gourd'], VEG014: ['Bitter gourd'], VEG015: ['Cucumbar(Kheera)'],
    VEG016: ['Green Peas', 'Peas Wet'], VEG017: ['Beetroot'], VEG018: ['Raddish'], VEG019: ['Beans'], VEG020: ['Drumstick'],
    VEG021: ['Sweet Potato'], VEG022: ['Lime', 'Lemon'], VEG023: ['Ridgeguard(Tori)'], VEG024: ['Pumpkin', 'Sweet Pumpkin'], VEG025: ['Little gourd(Kundru)'],
    VEG026: ['Guar', 'Cluster beans'], VEG027: ['Pointed gourd(Parval)'], VEG028: ['Chow Chow'], VEG029: ['Elephant Yam(Suran)/Amorphophallus'],
    VEG030: ['Spinach'], VEG031: ['Coriander(Leaves)'], VEG032: ['Methi(Leaves)'], VEG033: ['Mint(Pudina)'],
    VEG038: ['Banana - Green'], VEG039: ['Colacasia'],
    FRT001: ['Banana'], FRT002: ['Apple'], FRT003: ['Pomegranate'], FRT004: ['Orange'],
    FRT005: ['Amla(Nelli Kai)'], FRT006: ['Chikoos(Sapota)'], FRT007: ['Grapes'], FRT008: ['Guava'], FRT009: ['Mousambi(Sweet Lime)'],
    FRT010: ['Papaya'], FRT011: ['Pineapple'], FRT012: ['Seetapal', 'Custard Apple (Sharifa)'], FRT013: ['Water Melon'], FRT014: ['Karbuja(Musk Melon)'],
    FRT017: ['Pear(Marasebu)'], FRT021: ['Ber(Zizyphus/Borehannu)'],
    GRN001: ['Wheat'], GRN002: ['Rice'], GRN004: ['Bengal Gram(Gram)(Whole)'], GRN005: ['Wheat'], GRN006: ['Jowar(Sorghum)'],
    GRN007: ['Bajra(Pearl Millet/Cumbu)'], GRN008: ['Ragi(Finger Millet)'], GRN010: ['Maize'], GRN011: ['Wheat'], GRN012: ['Wheat'], GRN013: ['Wheat'],
    GRN014: ['Rice'], GRN015: ['Rice'], GRN016: ['Rice'], GRN017: ['Rice'], GRN018: ['Rice'], GRN022: ['Barley (Jau)'],
    DAL001: ['Arhar Dal(Tur Dal)', 'Red gram split/Arhar dal/Tur dal', 'Arhar (Tur/Red Gram)(Whole)', 'Red gram/Arhar/Tur(whole)'],
    DAL002: ['Black Gram Dal (Urd Dal)', 'Black Gram(Urd Beans)(Whole)'],
    DAL003: ['Green Gram Dal (Moong Dal)', 'Green Gram(Moong)(Whole)'],
    DAL004: ['Bengal Gram Dal (Chana Dal)', 'Bengal Gram(Gram)(Whole)'],
    DAL005: ['Masur Dal', 'Lentil(Masur)(Whole)'],
    DAL007: ['Bengal Gram(Gram)(Whole)'], DAL009: ['Green Gram(Moong)(Whole)'], DAL011: ['Cowpea(Lobia/Karamani)'],
    DAL015: ['Black Gram(Urd Beans)(Whole)'], DAL016: ['Soyabean'],
    SPC001: ['Sugar'], SPC003: ['Gur(Jaggery)'],
    SPC011: ['Black pepper'], SPC012: ['Mustard'], SPC015: ['Cinamon(Dalchini)'], SPC017: ['Methi Seeds'], SPC018: ['Tamarind Fruit'],
    SPC030: ['Sesamum(Sesame,Gingelly,Til)']
  };
  /* leafy greens and radish are quoted per bunch / piece in the mandi, everything else per quintal */
  const EACH = { VEG018: 'pc', VEG030: 'bunch', VEG031: 'bunch', VEG032: 'bunch', VEG033: 'bunch' };
  const per = sku => EACH[sku] || 'kg';
  const rateOf = (sku, modal) => EACH[sku] ? modal : modal / 100;
  const cfg = () => AD.db.settings();
  const key = () => String(AD.db.get('mandiKey', '') || '').trim() || DEMO_KEY;
  const on = () => cfg().marketPrices !== false;
  /* "18/12/2026" → local midnight */
  const parseDay = s => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s || '')); return m ? new Date(+m[3], +m[2] - 1, +m[1]).getTime() : 0; };
  const median = a => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : 0; };

  /* the free feed throttles bursts: space requests out and retry a failed one twice */
  const pause = ms => new Promise(r => setTimeout(r, ms));
  let lastAt = 0;
  async function patient(c, sc) {
    for (let i = 0; ; i++) {
      const wait = lastAt + 1200 - Date.now(); if (wait > 0) await pause(wait);
      lastAt = Date.now();
      try { return await quote(c, sc); }
      catch (e) { if (i >= 2) throw e; await pause(5000 * (i + 1)); }
    }
  }
  /* one commodity's rate today: median of the modal prices of every market reporting on the latest day */
  async function quote(commodity, scope) {
    const s = cfg(), q = new URLSearchParams({ 'api-key': key(), format: 'json', limit: '100' });
    q.set('filters[state.keyword]', s.state || 'Maharashtra');
    if (scope === 'd') q.set('filters[district]', s.city || 'Pune');
    q.set('filters[commodity]', commodity);
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(API + '?' + q.toString(), { signal: ctl.signal, cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const rows = ((await r.json()) || {}).records || [];
      const day = Math.max(0, ...rows.map(x => parseDay(x.arrival_date)));
      const today = rows.filter(x => parseDay(x.arrival_date) === day && +x.modal_price > 0 && x.commodity === commodity);
      if (!day || !today.length) return null;
      return { c: commodity, sc: scope, modal: median(today.map(x => +x.modal_price)), day, n: today.length, markets: today.map(x => String(x.market).trim()).slice(0, 6) };
    } finally { clearTimeout(t); }
  }

  let busy = false;
  /* opts.force: run even if it already ran today (the "Check now" button) */
  async function run(opts) {
    opts = opts || {};
    if (busy || (!on() && !opts.force)) return null;
    const today = AD.dayKey(new Date()), last = AD.db.get('mandiRun', {});
    if (!opts.force && last.day === today && last.ok) return null;
    busy = true;
    const now = Date.now(), cache = {}, ask = (c, sc) => (cache[c + '|' + sc] = cache[c + '|' + sc] || patient(c, sc).catch(e => ({ err: e.message || String(e) })));
    const log = { at: now, day: today, changes: [], linked: [], missing: [], errors: 0 };
    try {
      for (const p of AD.db.products()) {
        const names = MAP[p.sku]; if (!names || p.active === false) continue;
        const mk = p.mkt || {};
        if (mk.off) continue;                                                     /* staff chose a fixed price for this item */
        const tries = mk.c ? [[mk.c, mk.sc]] : names.map(c => [c, 'd']).concat(names.map(c => [c, 's']));
        let q = null, weak = null;
        for (const [c, sc] of tries) {
          const r = await ask(c, sc);
          if (r && r.err) { log.errors++; log.err = log.err || r.err; continue; }
          if (!r || now - r.day > STALE_DAYS * 864e5) continue;
          /* a district rate from a single market is noisy: when linking, prefer the state-wide rate if it has more */
          if (!mk.c && r.sc === 'd' && r.n < 2) { weak = weak || r; continue; }
          q = r; break;
        }
        if (!q || (weak && q.n <= weak.n)) q = weak || q;
        if (!q) { log.missing.push(p.name); continue; }
        const perKg = rateOf(p.sku, q.modal);                                     /* ₹ per kg (the feed is per quintal), or per bunch / piece */
        const base = { c: q.c, sc: q.sc, modal: q.modal, day: q.day, n: q.n, markets: q.markets, at: now };
        if (!(mk.ratio > 0)) {
          const ratio = p.price / perKg;
          if (!(ratio > 0.3 && ratio < 10)) { log.missing.push(p.name + ' (mandi rate doesn’t match the pack unit)'); continue; }
          AD.db.updateProduct(p.id, { mkt: Object.assign(base, { ratio, since: now }) });
          log.linked.push({ sku: p.sku, name: p.name, price: p.price, perKg, c: q.c, sc: q.sc });
          continue;
        }
        if (q.day <= (mk.day || 0) && !opts.force) continue;                     /* already priced from this day's rates */
        const target = mk.ratio * perKg;
        let np = Math.min(Math.max(target, p.price * (1 - MAX_STEP)), p.price * (1 + MAX_STEP)), why = '';
        if (np !== target) why = 'step';
        if (np > p.mrp) { np = p.mrp; why = 'mrp'; }
        np = Math.max(1, Math.round(np));
        const was = p.price;                                                      /* updateProduct may change p itself */
        AD.db.updateProduct(p.id, Object.assign({ mkt: Object.assign({}, mk, base) }, np !== was ? { price: np } : {}));
        if (np !== was) log.changes.push({ sku: p.sku, name: p.name, unit: p.unit, from: was, to: np, perKg, c: q.c, sc: q.sc, why });
      }
      log.ok = log.errors === 0 || log.changes.length + log.linked.length > 0;
    } catch (e) { log.ok = false; log.err = e.message || String(e); }
    finally { busy = false; }
    /* any item the feed failed on is tried again in 3 hours (items already priced today are skipped) */
    AD.db.set('mandiRun', { day: today, ok: !!log.ok && !log.errors, at: now });
    AD.db.set('mandiLog', [log].concat(AD.db.get('mandiLog', []) || []).slice(0, 30));
    return log;
  }
  /* a price typed by hand becomes the item's new margin over the mandi rate */
  function relink(p, price) {
    const mk = p && p.mkt;
    return mk && mk.modal > 0 ? Object.assign({}, mk, { ratio: price / rateOf(p.sku, mk.modal), at: Date.now() }) : undefined;
  }
  let timer = 0;
  function start(onDone) {
    const go = () => run().then(l => { if (l && onDone) onDone(l); }).catch(() => {});
    go();
    clearInterval(timer); timer = setInterval(go, EVERY_MS);
  }

  AD.mandi = { MAP, EACH, per, rateOf, run, start, relink, on, DEMO_KEY, isDemoKey: () => key() === DEMO_KEY, median, parseDay };
})();
