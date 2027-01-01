/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — customer storefront: header, search, filters, product cards, cart drawer, checkout */
(function () {
  'use strict';
  const AD = window.AD;
  const { $, $$, esc, inr, num } = AD;
  const ic = AD.icon;

  const S = { cat: 'all', q: '', sort: 'featured', inStock: false, maxPrice: 0, sel: {}, acIdx: -1, drawer: null, step: 'cart', lastOrder: null, pay: 'UPI' };
  const cfg = () => AD.db.settings();
  const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- cart model ---------------- */
  const getCart = () => AD.db.get('cart', []);
  function saveCart(c) { AD.db.set('cart', c); updateCartUI(); }
  function selVi(p) { const i = S.sel[p.id]; return (i != null && i < AD.variants(p).length) ? i : AD.defVi(p); }
  function cartQty(pid, vi) { const l = getCart().find(x => x.pid === pid && x.vi === vi); return l ? l.qty : 0; }
  function cartLines() {
    const out = [];
    getCart().forEach(c => {
      const p = AD.db.getProduct(c.pid); if (!p) return;
      const v = AD.vOf(p, c.vi);
      out.push({ pid: p.id, vi: c.vi, sku: p.sku, name: p.name, label: v.l, m: v.m, unit: p.unit, qty: c.qty, price: AD.vPrice(p, c.vi), mrp: AD.vMrp(p, c.vi), gst: p.gst, _p: p });
    });
    return out;
  }
  /* delivery zone for the customer's saved pincode (the shop's own city until they set one) */
  function zone() {
    const s = cfg();
    return AD.deliveryZone(AD.db.get('custPin', '') || s.pincode, s) ||
      { pin: String(s.pincode), zone: 'local', state: s.state, inter: false, perishOk: true, mins: +s.etaMins, eta: s.etaMins + ' mins', etaLong: 'in about ' + s.etaMins + ' minutes', fee: +s.deliveryFee, freeAbove: +s.freeAbove, label: s.city };
  }
  /* "Delivery in 15 mins", or "Delivery by 7:15 am" while the shop is closed */
  const etaHead = z => z.startAt ? 'Delivery ' + z.etaLong.replace('about ', '') : 'Delivery in ' + z.eta;
  /* the city's delivery times, for the shop's own texts */
  const cityEta = s => s.etaMins + ' minutes across ' + s.city;
  const blocked = (p, z) => !z.perishOk && AD.PERISHABLE.includes(p.cat);
  const where = z => z.place || (z.zone === 'local' ? cfg().city + ', ' : '') + z.state + ', India';
  function cartTotals() {
    const lines = cartLines(), z = zone();
    const sub = lines.reduce((a, l) => a + l.price * l.qty, 0);
    const fee = (!lines.length || sub >= z.freeAbove) ? 0 : z.fee;
    const plain = lines.map(l => { const o = Object.assign({}, l); delete o._p; return o; });
    return { lines, plain, sub, fee, z, held: lines.filter(l => blocked(l._p, z)), t: AD.computeBill(plain, null, fee, z.inter) };
  }
  function changeQty(pid, vi, d) {
    const p = AD.db.getProduct(pid); if (!p) return;
    const c = getCart();
    let l = c.find(x => x.pid === pid && x.vi === vi);
    if (d > 0 && AD.isExpired(p)) { AD.ui.toast(p.name + ' has expired and is not for sale until fresh stock arrives', 'warn'); return; }
    if (d > 0 && blocked(p, zone())) { AD.ui.toast(p.name + ' is delivered only within ' + cfg().city, 'warn'); return; }
    if (d > 0) {
      const used = c.filter(x => x.pid === pid).reduce((a, x) => a + x.qty * AD.vOf(p, x.vi).m, 0);
      if (used + AD.vOf(p, vi).m > p.stock + 1e-9) {
        AD.ui.toast(p.stock <= 0 ? p.name + ' is out of stock' : 'Only ' + num(p.stock) + ' ' + p.unit + ' of ' + p.name + ' is available', 'warn');
        return;
      }
    }
    if (!l) { if (d <= 0) return; l = { pid, vi, qty: 0 }; c.push(l); }
    l.qty += d;
    if (l.qty <= 0) c.splice(c.indexOf(l), 1);
    saveCart(c);
    refreshCard(pid);
    if (S.drawer === 'cart' && S.step === 'cart') renderDrawer();
    const ac = $('#ac'); if (ac && !ac.hidden) renderAC(true);
  }

  /* swiped out of the cart (js/fx.js): the whole line goes, with a few seconds to undo */
  function dropLine(pid, vi) {
    const c = getCart(), i = c.findIndex(x => x.pid === pid && x.vi === vi); if (i < 0) return;
    const line = c.splice(i, 1)[0], p = AD.db.getProduct(pid);
    const show = list => { saveCart(list); refreshCard(pid); if (S.drawer === 'cart' && S.step === 'cart') renderDrawer(); };
    show(c);
    AD.ui.undo((p ? p.name : 'Item') + ' removed', () => {
      const now = getCart(); if (S.step !== 'cart' || now.some(x => x.pid === pid && x.vi === vi)) return;
      now.splice(i, 0, line); show(now);
    });
  }

  /* ---------------- search ---------------- */
  const norm = s => String(s || '').toLowerCase();
  function match(p, q) {
    const c = AD.catById(p.cat);
    const hay = norm(p.name + ' ' + p.sku + ' ' + (p.alt || '') + ' ' + (c ? c.name : ''));
    return norm(q).split(/\s+/).filter(Boolean).every(t => hay.includes(t));
  }
  function highlight(name, q) {
    const tok = norm(q).split(/\s+/).filter(Boolean)[0];
    const i = tok ? norm(name).indexOf(tok) : -1;
    if (i < 0) return esc(name);
    return esc(name.slice(0, i)) + '<mark>' + esc(name.slice(i, i + tok.length)) + '</mark>' + esc(name.slice(i + tok.length));
  }
  /* the search bar also finds the shop's own features: "help", "damaged", "track", "password", "pincode"…
     [action, icon, title, subtitle, keywords (English, Hindi, Marathi)] */
  const QUICK = [
    ['help-new', 'alert', 'Raise a complaint', 'Damaged, expired, wrong, missing or poor-quality items', 'complaint complain problem issue damaged broken leaking expired expiry wrong missing quality rotten stale spoiled refund replace replacement return exchange bill billing overcharged shikayat kharab galat kharaab'],
    ['help', 'help', 'Help & complaints', 'See your complaints and the shop’s replies', 'help support complaint complaints contact problem query madad sahayata shikayat customer care'],
    ['open-track', 'truck', 'Track my order', 'See where your delivery is', 'track tracking order orders delivery status where kahan parcel shipment'],
    ['acct', 'user', 'My account', 'Profile, saved address, orders and password', 'account profile login log sign signin signup register password address logout my me khata'],
    ['open-cart', 'cart', 'My cart', 'Review items and check out', 'cart basket bag checkout pay payment jhola thaila'],
    ['loc', 'pin', 'Change delivery pincode', 'Check delivery time and charges for your area', 'pincode pin location area deliver delivery charge charges zone city pata'],
    ['call-shop', 'phone', 'Call the shop', 'Talk to us directly', 'call phone contact number mobile whatsapp talk baat']
  ];
  function quickHits(term) {
    const toks = norm(term).split(/\s+/).filter(t => t.length >= 3);
    if (!toks.length) return [];
    return QUICK.filter(x => {
      const kws = (x[2] + ' ' + x[4]).toLowerCase().split(/\s+/);
      return toks.some(t => kws.some(k => k === t || (t.length >= 4 && k.startsWith(t)) || (t.length >= 5 && t.startsWith(k) && k.length >= 4)));
    }).slice(0, 3);
  }
  function renderAC(keepIdx) {
    const ac = $('#ac'), q = $('#q'); if (!ac || !q) return;
    const term = q.value.trim();
    if (!term) { closeAC(); return; }
    const quick = quickHits(term), nq = quick.length;
    const hits = AD.db.products().filter(p => match(p, term)).slice(0, nq ? 5 : 7);
    if (!keepIdx) S.acIdx = -1;
    const qHtml = quick.map((x, i) => '<div class="ac-item ac-go ' + (i === S.acIdx ? 'on' : '') + '" role="option" id="aco-' + i + '" data-act="ac-go" data-go="' + x[0] + '">' +
      '<span class="ac-gi">' + ic(x[1], 20) + '</span><div class="ac-t"><b>' + esc(x[2]) + '</b><small>' + esc(x[3]) + '</small></div>' + ic('arrowRight', 16) + '</div>').join('');
    ac.innerHTML = qHtml + (hits.length ? (nq ? '<div class="ac-sep">Products</div>' : '') + hits.map((p, j) => { const i = j + nq;
      const vi = selVi(p), qn = cartQty(p.id, vi);
      return '<div class="ac-item ' + (i === S.acIdx ? 'on' : '') + '" role="option" id="aco-' + i + '" data-act="ac-pick" data-id="' + p.id + '">' + AD.img(p) +
        '<div class="ac-t"><b>' + highlight(p.name, term) + '</b><small>' + esc(AD.vOf(p, vi).l) + ' · ' + esc((AD.catById(p.cat) || {}).short || '') + '</small></div>' +
        '<div class="ac-p"><b>' + inr(AD.vPrice(p, vi)) + '</b>' +
        (p.stock <= 0 ? '<small class="stock out">Sold out</small>' :
          '<button type="button" class="add sm" data-act="ac-add" data-id="' + p.id + '" data-vi="' + vi + '">' + (qn ? qn + ' in cart' : 'ADD') + '</button>') +
        '</div></div>';
    }).join('') : nq ? '' : '<div class="ac-empty">No products found for “' + esc(term) + '”. Try “dal”, “atta” or “pyaz”, or “help”, “track” or “account”.</div>');
    ac.hidden = false;
    q.setAttribute('aria-expanded', 'true');
  }
  function closeAC() { const ac = $('#ac'); if (ac) ac.hidden = true; const q = $('#q'); if (q) q.setAttribute('aria-expanded', 'false'); S.acIdx = -1; }
  function searchKey(e) {
    const items = $$('.ac-item');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!items.length) return;
      e.preventDefault();
      S.acIdx = e.key === 'ArrowDown' ? Math.min(items.length - 1, S.acIdx + 1) : Math.max(-1, S.acIdx - 1);
      items.forEach((el, i) => el.classList.toggle('on', i === S.acIdx));
      if (S.acIdx >= 0) { items[S.acIdx].scrollIntoView({ block: 'nearest' }); $('#q').setAttribute('aria-activedescendant', 'aco-' + S.acIdx); }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (S.acIdx >= 0 && items[S.acIdx]) { const it = items[S.acIdx]; if (it.dataset.go) quickGo(it.dataset.go); else reveal(it.dataset.id); }
      else { closeAC(); renderGrid(); scrollToShop(); }
    } else if (e.key === 'Escape') { closeAC(); }
  }
  function quickGo(act) {
    closeAC();
    const q = $('#q'); if (q) { q.value = ''; q.blur(); }
    if (S.q) { S.q = ''; renderGrid(); }
    if (act === 'open-track' && AD.acct.me()) act = 'open-track-list';
    if (act === 'call-shop') { location.href = 'tel:' + telOf(); return; }
    const f = AD.actions[act]; if (f) f({ dataset: {} });
  }
  function reveal(pid) {
    closeAC();
    S.cat = 'all'; S.q = ''; S.inStock = false; S.maxPrice = 0;
    const q = $('#q'); if (q) q.value = '';
    renderPills(); renderTools(); renderGrid();
    const el = document.getElementById('pc-' + pid);
    if (el) {
      el.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' });
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    }
  }
  const gridSoon = AD.debounce(() => renderGrid(), 140);

  /* ---------------- filters ---------------- */
  function filtered() {
    let list = AD.db.products().slice();
    if (S.cat !== 'all') list = list.filter(p => p.cat === S.cat);
    if (S.q.trim()) list = list.filter(p => match(p, S.q));
    if (S.inStock) list = list.filter(p => p.stock > 0);
    const pv = p => AD.vPrice(p, selVi(p));
    if (S.maxPrice) list = list.filter(p => pv(p) <= S.maxPrice);
    const off = p => { const vi = selVi(p); return AD.offPct(AD.vMrp(p, vi), AD.vPrice(p, vi)); };
    if (S.sort === 'low') list.sort((a, b) => pv(a) - pv(b));
    else if (S.sort === 'high') list.sort((a, b) => pv(b) - pv(a));
    else if (S.sort === 'disc') list.sort((a, b) => off(b) - off(a));
    else list.sort((a, b) => (b.featured - a.featured) || ((a.order == null ? 999 : a.order) - (b.order == null ? 999 : b.order)));
    return list;
  }
  function priceMax() {
    const m = Math.max(0, ...AD.db.products().map(p => AD.vPrice(p, selVi(p))));
    return Math.max(50, Math.ceil(m / 50) * 50);
  }
  function stockInfo(p) {
    if (AD.isExpired(p)) return { c: 'out', t: 'Expired: not for sale' };
    if (p.stock <= 0) return { c: 'out', t: 'Out of stock' };
    if (p.stock < (+p.reorderAt > 0 ? +p.reorderAt : cfg().lowStock)) return { c: 'low', t: 'Only ' + num(p.stock) + ' ' + p.unit + ' left' };
    return { c: 'ok', t: 'In stock' };
  }

  /* ---------------- product card ---------------- */
  const dropOf = AD.priceDrop;
  function card(p) {
    const vi = selVi(p), price = AD.vPrice(p, vi), mrp = AD.vMrp(p, vi), off = AD.offPct(mrp, price);
    const vs = AD.variants(p), st = stockInfo(p), s = cfg(), z = zone(), held = blocked(p, z);
    return '<article class="pc ' + (p.stock <= 0 || AD.isExpired(p) ? 'oos' : '') + '" id="pc-' + p.id + '">' +
      '<button type="button" class="pc-img" data-act="pd-open" data-id="' + p.id + '" aria-label="Details of ' + esc(p.name) + '">' + AD.img(p) + (off ? '<span class="off">' + off + '% OFF</span>' : '') + (dropOf(p) ? '<span class="pdrop">' + ic('arrowRight', 12) + 'Price drop</span>' : '') + '</button>' +
      '<div class="pc-b"><span class="eta">' + (held ? ic('pin', 12) + ' ' + esc(s.city) + ' delivery' : ic('clock', 12) + ' ' + esc(z.eta)) + '</span>' +
      '<h3 title="' + esc(p.name) + '"><button type="button" class="pc-name" data-act="pd-open" data-id="' + p.id + '">' + esc(p.name) + '</button></h3>' +
      (vs.length > 1 ? '<select class="vsel" aria-label="Pack size for ' + esc(p.name) + '" data-change="variant" data-id="' + p.id + '">' +
        vs.map((v, i) => '<option value="' + i + '"' + (i === vi ? ' selected' : '') + '>' + esc(v.l) + ' — ' + inr(AD.vPrice(p, i)) + '</option>').join('') + '</select>'
        : '<div class="vlabel">' + esc(vs[0].l) + '</div>') +
      '<span class="stock ' + st.c + '">' + st.t + '</span>' +
      '<div class="pc-f"><div class="price"><b>' + inr(price) + '</b>' + (mrp > price ? '<s>' + inr(mrp) + '</s>' : '') + '</div>' + buyBtn(p, vi) + '</div>' +
      '</div></article>';
  }
  /* ADD / quantity stepper for one pack size: on the product card and in the product details */
  function buyBtn(p, vi) {
    const q = cartQty(p.id, vi), s = cfg(), held = blocked(p, zone());
    let btn;
    if (AD.isExpired(p)) btn = '<button type="button" class="add" disabled>Expired</button>';
    else if (p.stock <= 0) btn = '<button type="button" class="add" disabled>Sold out</button>';
    else if (held && !q) btn = '<button type="button" class="add city" disabled title="Fresh vegetables are delivered only within ' + esc(s.city) + '">' + esc(s.city) + ' only</button>';
    else if (q) btn = '<div class="step" role="group" aria-label="Quantity of ' + esc(p.name) + '">' +
      '<button type="button" data-act="dec" data-id="' + p.id + '" data-vi="' + vi + '" aria-label="Remove one">' + ic('minus', 16) + '</button>' +
      '<span aria-live="polite">' + q + '</span>' +
      '<button type="button" data-act="inc" data-id="' + p.id + '" data-vi="' + vi + '" aria-label="Add one more">' + ic('plus', 16) + '</button></div>';
    else btn = '<button type="button" class="add" data-act="add" data-id="' + p.id + '" data-vi="' + vi + '" aria-label="Add ' + esc(p.name) + ' to cart">ADD</button>';
    return btn;
  }
  function refreshCard(pid) {
    const el = document.getElementById('pc-' + pid), p = AD.db.getProduct(pid);
    if (el && p) el.outerHTML = card(p);
    if (S.pd && S.pd.pid === pid) drawDetail();
  }

  /* ---------------- product details (opened from a card's photo or name, or from the cart) ----------------
     Price for every pack, dates of the batch on sale, and whatever the shop entered in Admin → Products.
     Only what the shop entered is shown: nothing here is guessed. */
  const FOOD = { veg: ['veg', 'Vegetarian'], nonveg: ['nonveg', 'Non-vegetarian'] };
  const PER_UNIT = { kg: 'kg', L: 'litre' };
  function openDetail(pid, from) {
    const p = AD.db.getProduct(pid); if (!p) return;
    if (S.pd) S.pd.m.close();
    const m = AD.ui.modal({ title: p.name, wide: true, body: '<div id="pd"></div>', onClose: () => { if (S.pd && S.pd.m === m) S.pd = null; } });
    m.el.querySelector('.modal').classList.add('pd-modal');
    S.pd = { pid, m };
    const grow = AD.fx && AD.fx.zoomFrom(from);   /* measured before the pop-up covers the page */
    drawDetail();
    if (grow) grow(m.el);
  }
  function drawDetail() {
    const box = S.pd && S.pd.m.el.isConnected && S.pd.m.el.querySelector('#pd'); if (!box) { S.pd = null; return; }
    const p = AD.db.getProduct(S.pd.pid); if (!p) { S.pd.m.close(); return; }
    const I = p.info || {}, vs = AD.variants(p), vi = selVi(p), price = AD.vPrice(p, vi), mrp = AD.vMrp(p, vi), off = AD.offPct(mrp, price);
    const st = stockInfo(p), z = zone(), held = blocked(p, z), x = AD.expiry(p), c = AD.catById(p.cat) || { name: p.cat }, food = FOOD[I.food];
    const per = PER_UNIT[p.unit];
    const row = (k, v) => v ? '<div><dt>' + esc(k) + '</dt><dd>' + v + '</dd></div>' : '';
    const t = s => esc(String(s || '').trim());
    /* dates: the batch on sale, as the shop entered it */
    let dates;
    if (I.mfg || I.exp || I.shelf) {
      const left = !x ? '' : x.expired ? '<span class="pill out">Expired</span>' : x.days === 0 ? '<span class="pill low">Expires today</span>' :
        '<span class="pill ' + (x.soon ? 'low' : 'okp') + '">' + x.days + ' day' + (x.days > 1 ? 's' : '') + ' left</span>';
      dates = '<dl class="pd-dl">' + row('Manufactured / packed on', I.mfg ? esc(AD.fmtYmd(I.mfg)) : '') + row('Best before / expiry', I.exp ? esc(AD.fmtYmd(I.exp)) + ' ' + left : '') +
        row('Shelf life', t(I.shelf)) + '</dl>' +
        (x && x.expired ? '<p class="pd-warn">' + ic('alert', 16) + ' This batch has expired, so it is not for sale until fresh stock arrives.</p>' : '') +
        '<p class="mut sm">Dates of the stock the shop is selling now. The dates printed on your pack are the final word.</p>';
    } else dates = '<p class="mut sm">' + (p.cat === 'veg' || p.cat === 'fruits' ? 'Fresh produce has no printed manufacture or expiry date.' : p.cat === 'sweets' && I.shelf ? 'Made fresh in small batches and packed when you order (shelf life: ' + esc(String(I.shelf).toLowerCase()) + '). The date it was made is on the box label.' :
      'The shop hasn’t added dates for this product yet. Check the manufacture and expiry dates printed on the pack, or call the shop on ' + esc(cfg().phone) + '.') + '</p>';
    box.innerHTML =
      '<div class="pd-top"><div class="pd-img">' + AD.img(p) + (off ? '<span class="off">' + off + '% OFF</span>' : '') + '</div>' +
      '<div class="pd-main">' +
        '<small class="pd-cat">' + (I.brand ? '<b>' + t(I.brand) + '</b> · ' : '') + esc(c.name) + '</small>' +
        (food ? '<span class="pd-food ' + food[0] + '"><i aria-hidden="true"></i>' + food[1] + '</span>' : '') +
        '<div class="pd-price"><b>' + inr(price) + '</b>' + (mrp > price ? '<s>MRP ' + inr(mrp) + '</s><span class="pd-off">' + off + '% off</span>' : '<small>MRP</small>') + '</div>' +
        (dropOf(p) ? '<small class="pd-drop">' + ic('arrowRight', 12) + ' Price dropped by ' + inr(dropOf(p)) + '/' + esc(p.unit) + ' (was ' + inr(p.was.price) + ')</small>' : '') +
        '<small class="mut">Inclusive of all taxes (GST ' + esc(p.gst) + '%)' + (per ? ' · ' + inr(Math.round(price / (AD.vOf(p, vi).m || 1))) + ' per ' + per : '') + '</small>' +
        (vs.length > 1 ? '<label class="f">Pack size<select class="vsel" data-change="variant" data-id="' + p.id + '">' +
          vs.map((v, i) => '<option value="' + i + '"' + (i === vi ? ' selected' : '') + '>' + esc(v.l) + ' — ' + inr(AD.vPrice(p, i)) + '</option>').join('') + '</select></label>'
          : '<div class="vlabel">' + esc(vs[0].l) + '</div>') +
        '<span class="stock ' + st.c + '">' + st.t + '</span>' +
        '<small class="pd-eta">' + ic(held ? 'pin' : 'clock', 14) + ' ' + (held ? 'Delivered only within ' + esc(cfg().city) : 'Delivery ' + esc(z.etaLong || z.eta)) + '</small>' +
        '<div class="pd-buy">' + buyBtn(p, vi) + '</div>' +
      '</div></div>' +
      (I.about ? '<p class="pd-about">' + t(I.about) + '</p>' : '') +
      '<section class="pd-sec"><h3>' + ic('calendar', 18) + ' Dates</h3>' + dates + '</section>' +
      '<section class="pd-sec"><h3>' + ic('tag', 18) + ' Prices for every pack</h3><table class="pd-tbl"><thead><tr><th>Pack</th><th>Price</th><th>MRP</th><th>You save</th>' + (per ? '<th>Per ' + per + '</th>' : '') + '</tr></thead><tbody>' +
        vs.map((v, i) => { const pr = AD.vPrice(p, i), mr = AD.vMrp(p, i); return '<tr' + (i === vi ? ' class="on"' : '') + '><td>' + esc(v.l) + '</td><td><b>' + inr(pr) + '</b></td><td>' + inr(mr) + '</td><td>' + (mr > pr ? inr(mr - pr) : '—') + '</td>' +
          (per ? '<td>' + inr(Math.round(pr / (+v.m || 1))) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></section>' +
      '<section class="pd-sec"><h3>' + ic('package', 18) + ' Product information</h3><dl class="pd-dl">' +
        row('Brand', t(I.brand)) + row('Ingredients', t(I.ingredients)) + row('How to store', t(I.storage)) + row('Country of origin', t(I.origin)) +
        row('Manufactured / packed by', t(I.maker)) + row('FSSAI licence no.', t(I.fssai)) +
        row('Category', esc(c.name)) + row('GST', esc(p.gst) + '%') + row('Product code (SKU)', '<code>' + esc(p.sku) + '</code>') + '</dl></section>';
  }

  /* ---------------- hover preview (mouse only) ----------------
     Pointing at a product card for a moment pops up a card beside it with the product's details: every pack with its
     price, stock, delivery, dates and what the shop entered. Clicking still opens the full details. Phones and tablets
     have no hover, so there a tap opens the full details as before. */
  const canHover = () => !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const PEEK_DELAY = 350;   // ms before it opens, so sweeping the mouse across the grid doesn't flash cards
  let peekT = 0, peekFor = null;
  function peekHtml(p) {
    const I = p.info || {}, vs = AD.variants(p), vi = selVi(p), price = AD.vPrice(p, vi), mrp = AD.vMrp(p, vi), off = AD.offPct(mrp, price);
    const st = stockInfo(p), z = zone(), held = blocked(p, z), x = AD.expiry(p), c = AD.catById(p.cat) || { name: p.cat }, food = FOOD[I.food], per = PER_UNIT[p.unit];
    const t = s => esc(String(s || '').trim());
    const row = (k, v) => v ? '<div><dt>' + esc(k) + '</dt><dd>' + v + '</dd></div>' : '';
    const left = !x ? '' : x.expired ? ' <span class="pill out">Expired</span>' : x.days === 0 ? ' <span class="pill low">Today</span>' :
      ' <span class="pill ' + (x.soon ? 'low' : 'okp') + '">' + x.days + ' day' + (x.days > 1 ? 's' : '') + ' left</span>';
    const facts = row('Packed on', I.mfg ? esc(AD.fmtYmd(I.mfg)) : '') + row('Best before', I.exp ? esc(AD.fmtYmd(I.exp)) + left : '') + row('Shelf life', t(I.shelf)) +
      row('Origin', t(I.origin)) + row('Store', t(I.storage)) + row('GST', esc(p.gst) + '%');
    return '<div class="pk-img">' + AD.img(p) + (off ? '<span class="off">' + off + '% OFF</span>' : '') + '</div>' +
      '<div class="pk-b">' +
        '<small class="pk-cat">' + (I.brand ? '<b>' + t(I.brand) + '</b> · ' : '') + esc(c.name) + '</small>' +
        '<b class="pk-name">' + esc(p.name) + '</b>' +
        (food ? '<span class="pd-food ' + food[0] + '"><i aria-hidden="true"></i>' + food[1] + '</span>' : '') +
        '<div class="pk-price"><b>' + inr(price) + '</b>' + (mrp > price ? '<s>' + inr(mrp) + '</s><span class="pd-off">' + off + '% off</span>' : '') + '</div>' +
        (per ? '<small class="mut">' + inr(Math.round(price / (AD.vOf(p, vi).m || 1))) + ' per ' + per + ' · GST included</small>' : '<small class="mut">GST included</small>') +
        (vs.length > 1 ? '<ul class="pk-packs">' + vs.map((v, i) => { const pr = AD.vPrice(p, i), mr = AD.vMrp(p, i);
          return '<li' + (i === vi ? ' class="on"' : '') + '><span>' + esc(v.l) + '</span><b>' + inr(pr) + '</b>' + (mr > pr ? '<s>' + inr(mr) + '</s>' : '<s></s>') + '</li>'; }).join('') + '</ul>' : '') +
        '<span class="stock ' + st.c + '">' + st.t + '</span>' +
        '<small class="pd-eta">' + ic(held ? 'pin' : 'clock', 13) + ' ' + (held ? 'Delivered only within ' + esc(cfg().city) : 'Delivery ' + esc(z.etaLong || z.eta)) + '</small>' +
        (I.about ? '<p class="pk-about">' + t(I.about) + '</p>' : '') +
        '<dl class="pk-dl">' + facts + '</dl>' +
        (!I.mfg && !I.exp ? '<small class="mut">' + (p.cat === 'veg' || p.cat === 'fruits' ? 'Fresh produce: no printed dates.' : p.cat === 'sweets' ? 'Made fresh; date on the box label.' : 'Dates: see the pack.') + '</small>' : '') +
        '<small class="pk-more">' + ic('arrowRight', 13) + ' Click for full details</small>' +
      '</div>';
  }
  function showPeek(card) {
    const p = AD.db.getProduct(card.id.slice(3)); if (!p) return;
    let el = document.getElementById('pc-peek');
    if (!el) { el = document.createElement('div'); el.id = 'pc-peek'; el.className = 'pk'; el.setAttribute('role', 'tooltip'); document.body.appendChild(el); }
    el.classList.remove('show', 'left', 'mid');
    el.innerHTML = peekHtml(p);
    /* beside the card: to the right if it fits, else to the left, else over the card; kept inside the window */
    const r = card.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, gap = 12, vw = window.innerWidth, vh = window.innerHeight;
    let x = r.right + gap, side = '';
    if (x + w > vw - 8) { x = r.left - gap - w; side = 'left'; }
    if (x < 8) { x = Math.max(8, Math.min(vw - w - 8, r.left + r.width / 2 - w / 2)); side = 'mid'; }
    const y = Math.max(8, Math.min(vh - h - 8, r.top));
    el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
    if (side) el.classList.add(side);
    void el.offsetWidth;   // start the animation from the hidden state
    el.classList.add('show');
    card.setAttribute('aria-describedby', 'pc-peek');
  }
  function hidePeek() {
    clearTimeout(peekT);
    if (peekFor) peekFor.removeAttribute('aria-describedby');
    peekFor = null;
    const el = document.getElementById('pc-peek'); if (el) el.classList.remove('show');
  }
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || !canHover()) return;
    const card = e.target.closest && e.target.closest('.pc');
    if (card === peekFor) return;
    hidePeek();
    if (!card || !card.id) return;
    peekFor = card;
    peekT = setTimeout(() => { if (peekFor === card && card.isConnected && !S.drawer && !AD.ui.top()) showPeek(card); }, PEEK_DELAY);
  });
  document.addEventListener('pointerout', e => { if (peekFor && !peekFor.contains(e.relatedTarget)) hidePeek(); });
  document.addEventListener('pointerdown', hidePeek, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hidePeek(); });
  window.addEventListener('scroll', hidePeek, { passive: true });
  window.addEventListener('blur', hidePeek);

  /* ---------------- page sections ---------------- */
  const HERO_SVG = '<svg class="hero-ill" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
    '<linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bbf7d0"/><stop offset="1" stop-color="#86efac"/></linearGradient>' +
    '<linearGradient id="hc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d97706"/><stop offset="1" stop-color="#92400e"/></linearGradient></defs>' +
    '<rect width="400" height="300" fill="url(#hs)"/><circle cx="330" cy="62" r="34" fill="#fde68a"/>' +
    '<ellipse cx="200" cy="276" rx="170" ry="14" fill="#14532d" opacity=".25"/>' +
    '<path d="M92 176c-22-42 0-86 32-96-6 32 6 64 22 96z" fill="#16a34a"/><path d="M124 176c0-54 32-86 64-86-16 32-16 64-10 86z" fill="#15803d"/>' +
    '<path d="M244 178 296 96l14 9-42 81z" fill="#f97316"/><path d="M297 98l-8-24M299 97l16-18M300 100l22 2" stroke="#16a34a" stroke-width="6" stroke-linecap="round"/>' +
    '<ellipse cx="214" cy="140" rx="22" ry="42" transform="rotate(-25 214 140)" fill="#6b21a8"/><path d="M229 102l10-16 8 12z" fill="#15803d"/>' +
    '<circle cx="152" cy="172" r="30" fill="#dc2626"/><circle cx="141" cy="161" r="8" fill="#fecaca" opacity=".7"/>' +
    '<circle cx="198" cy="180" r="26" fill="#ef4444"/><circle cx="262" cy="178" r="24" fill="#f59e0b"/><circle cx="254" cy="170" r="6" fill="#fde68a" opacity=".8"/>' +
    '<path d="M60 182h280l-20 90H80z" fill="url(#hc)"/><path d="M70 208h260M76 238h248" stroke="#78350f" stroke-width="4" opacity=".45"/><path d="M58 178h284v12H58z" fill="#b45309"/></svg>';

  function locInner() {
    const z = zone();
    return ic(z.zone === 'local' ? 'zap' : 'truck', 18) + '<span><b>' + esc(etaHead(z)) + '</b><small>' + ic('pin', 12) + ' ' + esc(where(z)) + ' ' + esc(z.pin) + '</small></span>';
  }
  function header(s) {
    return '<header class="sh" id="top"><div class="wrap sh-top">' +
      '<a class="logo" href="#home" data-act="go-home" aria-label="' + esc(s.shopName) + ' home"><span class="logo-mark">' + ic('store', 22) + '</span>' +
      '<span class="logo-t"><b>' + AD.brand(s.shopName) + '</b><small>' + esc(s.tagline) + '</small></span></a>' +
      '<button type="button" class="loc" data-act="loc" aria-label="Delivery location: change pincode">' + locInner() + '</button>' +
      '<div class="search" role="search">' + ic('search', 18) +
      '<input id="q" class="in" type="search" placeholder="Search “atta”, “paneer”, or “help”, “track order”…" autocomplete="off" aria-label="Search products, help, orders and account" aria-autocomplete="list" aria-controls="ac" aria-expanded="false" value="' + esc(S.q) + '" data-input="q-input">' +
      '<div class="ac" id="ac" role="listbox" hidden></div></div>' +
      '<button type="button" class="btn ghost hide-m trk-btn" data-act="open-track" aria-label="Track order">' + ic('truck', 18) + '<span class="bt">Track order</span><i class="trk-n" id="trk-n" hidden></i></button>' +
      '<span class="acct-w" id="acct-w">' + acctBtns() + '</span>' +
      '<button type="button" class="cart-btn hide-m" data-act="open-cart" aria-label="Open cart"><span class="cb-ic">' + ic('cart') + '<i id="cart-count" hidden>0</i></span><span id="cart-total">My Cart</span></button>' +
      '</div><nav class="wrap sh-links scroll" aria-label="Category quick links">' +
      AD.CATEGORIES.map(c => '<button type="button" data-act="set-cat" data-cat="' + c.id + '">' + esc(c.short) + '</button>').join('') +
      '</nav></header>';
  }
  function rates() {
    const ps = AD.db.products();
    const rows = ['VEG001', 'VEG002', 'VEG003', 'FRT001'].map(k => ps.find(p => p.sku === k)).filter(Boolean);
    return '<b><i class="dot" aria-hidden="true"></i>' + ic('zap', 14) + ' Today’s rates</b>' + rows.map(p => '<div><span>' + esc(p.name) + '</span><b>' + inr(p.price) + '/' + esc(p.unit) + '</b></div>').join('');
  }
  function ticker(s) {
    const items = [['zap', 'Delivery in ' + cityEta(s)], ['truck', 'Free delivery above ' + inr(s.freeAbove) + ' in ' + s.city],
      ['pin', 'Now delivering to every pincode in India'], ['leaf', 'Fresh sabzi from the mandi every morning'],
      ['shield', '0% GST on fresh vegetables and fruits'], ['wallet', 'Pay by UPI, cash or card on delivery']];
    const row = items.map(i => '<span>' + ic(i[0], 14) + ' ' + esc(i[1]) + '</span>').join('');
    return '<div class="ticker" role="note" aria-label="Store highlights"><div class="ticker-in"><div class="ticker-t">' + row + '</div><div class="ticker-t" aria-hidden="true">' + row + '</div></div></div>';
  }
  function hero(s) {
    const th = AD.season.theme(s);
    return '<section class="hero' + AD.season.classes(s) + '"><div class="hero-bg" aria-hidden="true"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>' + AD.season.sky(s) + '<div class="wrap hero-in"><div class="hero-txt">' +
      '<span class="chip live"><i class="dot" aria-hidden="true"></i>' + ic('leaf', 16) + ' ' + (th ? esc(th.greet) : 'Fresh from the ' + esc(s.city) + ' mandi every morning') + '</span>' +
      '<h1>Daily rashan at your door in <span class="hl">' + esc(s.etaMins) + ' minutes<svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 9C55 3 140 2 197 6"/></svg></span></h1>' +
      '<p>Sabzi, fruits, atta, dals, oils, dairy and home essentials from ' + esc(s.shopName) + ', priced at today’s market rates with GST shown on every bill.</p>' +
      '<div class="hero-chips"><button type="button" class="chip" data-act="loc">' + ic('pin', 16) + ' Now delivering all over India</button>' +
      '<span class="chip">' + ic('truck', 16) + ' Free delivery above ' + inr(s.freeAbove) + ' in ' + esc(s.city) + '</span>' +
      '<span class="chip">' + ic('shield', 16) + ' 0% GST on fresh produce</span><span class="chip">' + ic('wallet', 16) + ' UPI, cash or card</span></div>' +
      '<div class="hero-cta"><button type="button" class="btn amber big" data-act="scroll-shop">Start shopping ' + ic('arrowRight', 18) + '</button>' +
      '<button type="button" class="btn line big" data-act="set-cat" data-cat="' + (th ? th.cat : 'veg') + '">' + (th ? esc(th.cta) : 'Today’s sabzi') + '</button></div></div>' +
      '<div class="hero-art-w"><div class="hero-art">' + HERO_SVG + (AD.HERO_IMG ? '<img data-hero src="' + AD.HERO_IMG + '" alt="Onions, potatoes and fresh vegetables at a market stall">' : '') +
      '<div class="rates" id="rates">' + rates() + '</div></div>' +
      '<div class="float f1" aria-hidden="true"><span class="fi">' + ic('zap', 20) + '</span><span><b>' + esc(s.etaMins) + ' min delivery</b><small>in ' + esc(s.city) + '</small></span></div>' +
      '<div class="float f2" aria-hidden="true"><span class="fi">' + ic('shield', 20) + '</span><span><b>0% GST</b><small>on fresh produce</small></span></div>' +
      '<span class="orb o1" aria-hidden="true">' + ic('carrot', 24) + '</span><span class="orb o2" aria-hidden="true">' + ic('apple', 24) + '</span><span class="orb o3" aria-hidden="true">' + ic('wheat', 24) + '</span>' +
      '</div></div></section>';
  }
  function stats(s) {
    const n = v => parseInt(v, 10) || 0;
    const it = [['package', AD.db.products().length, '', '', 'products at today’s rates'], ['pin', AD.STATES.length + AD.UTS.length, '', '', 'states & UTs we deliver to'],
      ['zap', n(s.etaMins), '', ' min', 'delivery across ' + s.city], ['truck', n(s.freeAbove), '₹', '+', 'orders ship free in ' + s.city]];
    return '<section class="wrap stats" aria-label="ApnaDukan at a glance">' + it.map((x, i) =>
      '<div class="stat" data-rv="stat' + i + '"><span class="s-ic">' + ic(x[0], 22) + '</span><span><b data-count="' + x[1] + '" data-pre="' + x[2] + '" data-suf="' + x[3] + '">' +
      x[2] + x[1].toLocaleString('en-IN') + x[3] + '</b><small>' + esc(x[4]) + '</small></span></div>').join('') + '</section>';
  }
  function catTiles() {
    const ps = AD.db.products();
    return '<section class="wrap ctiles-w" id="ctiles"><div class="sec-t"><span class="eyebrow">Shop by category</span><h2>Everything your kitchen needs</h2></div><div class="ctiles">' +
      AD.CATEGORIES.map(c => {
        const mine = ps.filter(p => p.cat === c.id), pics = mine.filter(p => p.img).concat(mine.filter(p => !p.img)).slice(0, 3);
        return '<button type="button" class="ctile" data-rv="ct-' + c.id + '" data-act="set-cat" data-cat="' + c.id + '" style="--c:' + c.color + ';--t:' + c.tint + '">' +
          '<span class="ct-ic">' + ic(c.icon, 24) + '</span><b>' + esc(c.name) + '</b><small>' + mine.length + ' item' + (mine.length === 1 ? '' : 's') + '</small>' +
          '<span class="ct-imgs" aria-hidden="true">' + pics.map(p => AD.img(p)).join('') + '</span><span class="ct-go" aria-hidden="true">' + ic('arrowRight', 16) + '</span></button>';
      }).join('') + '</div></section>';
  }
  function steps(s) {
    const it = [['search', 'Pick your rashan', 'Search in English, Hindi or Marathi. “pyaz”, “chawal” and “tup” all work.'],
      ['package', 'We pack it fresh', 'Sabzi from this morning’s mandi, staples checked and sealed.'],
      ['truck', 'At your door', 'In ' + cityEta(s) + ', anywhere in India in ' + s.indiaEta + '. Pay when it arrives.']];
    return '<section class="wrap how"><div class="sec-t center"><span class="eyebrow">How it works</span><h2>From the mandi to your kitchen</h2></div><ol class="steps">' +
      it.map((x, i) => '<li data-rv="how' + i + '"><span class="st-n" aria-hidden="true">0' + (i + 1) + '</span><span class="st-ic">' + ic(x[0], 28) + '</span><b>' + esc(x[1]) + '</b><p>' + esc(x[2]) + '</p></li>').join('') + '</ol></section>';
  }
  function offers() {
    const ps = AD.db.products();
    const maxOff = ids => Math.max(0, ...ps.filter(p => ids.includes(p.cat)).map(p => AD.offPct(p.mrp, p.price)));
    const list = [
      ['grains', ['grains', 'dals'], 'Atta, rice & dals', 'Monthly staples in 1, 5 and 10 kg packs'],
      ['oils', ['oils'], 'Oils & desi ghee', 'Bigger savings on 5 L cans'],
      ['fruits', ['fruits', 'dairy'], 'Fruits & dairy', 'Delivered chilled every morning']
    ];
    return '<section class="wrap offers" id="offers">' + list.map(o => {
      const c = AD.catById(o[0]);
      return '<button type="button" class="offer" data-rv="of-' + o[0] + '" style="--c:' + c.color + ';--t:' + c.tint + '" data-act="set-cat" data-cat="' + o[0] + '">' +
        '<span class="o-txt"><small class="o-badge">Up to ' + maxOff(o[1]) + '% off</small><b>' + o[2] + '</b><span>' + o[3] + '</span><span class="o-cta">Shop now ' + ic('arrowRight', 14) + '</span></span>' +
        '<span class="o-ic">' + ic(c.icon, 56) + '</span></button>';
    }).join('') + '</section>';
  }
  /* home page: where customers raise a complaint about an order */
  function helpSec(s) {
    return '<section class="wrap hp-sec" id="help"><div class="hp-card" data-rv="help">' +
      '<div class="hp-t"><span class="eyebrow">Help & complaints</span><h2>Something wrong with your order?</h2>' +
      '<p>Damaged pack, expired food, a wrong or missing item? Tell us what happened, add a photo if you can, and ' + esc(s.shopName) + ' will get back to you.</p>' +
      '<ul class="hp-chips">' + ['Damaged item', 'Expired food', 'Wrong item', 'Missing item', 'Not fresh'].map(x => '<li>' + ic('alert', 14) + ' ' + esc(x) + '</li>').join('') + '</ul></div>' +
      '<div class="hp-a"><button type="button" class="btn amber big" data-act="help-new">' + ic('chat', 18) + ' Raise a complaint</button>' +
      '<button type="button" class="btn line big" data-act="help">My complaints</button>' +
      '<a class="hp-call" href="tel:' + esc(telOf()) + '">' + ic('phone', 16) + ' Or call ' + esc(s.phone) + ' · ' + esc(s.hours) + '</a></div></div></section>';
  }
  function why(s) {
    const items = [['zap', 'Delivery in ' + s.etaMins + ' minutes', 'Across ' + s.city + ', from the warehouse nearest to you. Rest of ' + s.state + ' in ' + s.stateEta + ', anywhere in India in ' + s.indiaEta + '.'],
      ['leaf', 'Fresh every morning', 'Vegetables and fruits bought at the mandi each day.'],
      ['tag', 'Fair, live prices', 'Rates follow the daily market, always at or below MRP.'],
      ['wallet', 'Pay your way', 'UPI, cash or card when your order arrives.']];
    return '<section class="why"><div class="wrap why-in">' + items.map((i, n) => '<div data-rv="why' + n + '"><span class="w-ic">' + ic(i[0], 22) + '</span><b>' + esc(i[1]) + '</b><p>' + esc(i[2]) + '</p></div>').join('') + '</div></section>';
  }
  function footer(s) {
    return '<footer class="foot"><svg class="foot-wave" viewBox="0 0 1440 48" preserveAspectRatio="none" aria-hidden="true"><path d="M0 48V24C180 4 360 4 540 20s360 28 540 12 270-28 360-20V48Z"/></svg><div class="wrap foot-in">' +
      '<div><a class="logo light" href="#home" data-act="go-home"><span class="logo-mark">' + ic('store', 22) + '</span><span class="logo-t"><b>' + AD.brand(s.shopName) + '</b><small>' + esc(s.tagline) + '</small></span></a>' +
      '<p>' + esc(s.address) + ', ' + esc(s.city) + ' ' + esc(s.pincode) + '</p><p>Phone: ' + esc(s.phone) + '<br>Open ' + esc(s.hours) + '</p></div>' +
      '<div><h4>Shop by category</h4>' + AD.CATEGORIES.map(c => '<button type="button" class="flink" data-act="set-cat" data-cat="' + c.id + '">' + esc(c.name) + '</button>').join('') + '</div>' +
      '<div><h4>Delivery & payment</h4><p>We deliver to every pincode in India.</p>' +
      '<p>' + esc(s.city) + ': ' + esc(s.etaMins) + ' mins, ' + inr(s.deliveryFee) + ', free above ' + inr(s.freeAbove) + '.<br>Rest of ' + esc(s.state) + ': ' + esc(s.stateEta) + ', ' + inr(s.stateFee) + ', free above ' + inr(s.stateFreeAbove) + '.<br>Rest of India: ' + esc(s.indiaEta) + ', ' + inr(s.indiaFee) + ', free above ' + inr(s.indiaFreeAbove) + '.</p>' +
      (s.perishLocal ? '<p>Fresh vegetables go only within ' + esc(s.city) + ', to keep them fresh. Fruits and dairy ship everywhere.</p>' : '') +
      '<p>Pay by UPI, cash or card at your doorstep. All prices include GST.</p></div>' +
      '<div><h4>Your account</h4><button type="button" class="flink" data-act="acct">' + (AD.acct.me() ? 'My account' : 'Log in / Create account') + '</button>' +
      '<button type="button" class="flink" data-act="open-track-list">My orders</button><button type="button" class="flink" data-act="open-track-list">Track an order</button>' +
      '<button type="button" class="flink" data-act="help">Help & complaints</button>' +
      '<button type="button" class="flink" data-act="pwa-install" data-pwa-offer' + (AD.pwa && AD.pwa.canOffer() ? '' : ' hidden') + '>Install the app</button>' +
      '<a class="flink" href="img/CREDITS.md" target="_blank" rel="noopener">Photo credits (Wikimedia Commons)</a></div>' +
      '</div><div class="wrap foot-b">© ' + new Date().getFullYear() + ' ' + esc(s.shopName) + ', ' + esc(s.city) + '. GSTIN ' + esc(s.gstin) + '.</div></footer>';
  }
  function bnav() {
    return '<nav class="bnav" aria-label="Quick navigation">' +
      '<button type="button" data-act="go-home" class="on">' + ic('home') + '<span>Home</span></button>' +
      '<button type="button" data-act="open-cats">' + ic('grid') + '<span>Categories</span></button>' +
      '<button type="button" data-act="focus-search">' + ic('search') + '<span>Search</span></button>' +
      '<button type="button" data-act="open-cart">' + ic('cart') + '<span>Cart</span><i class="bdg" id="bn-count" hidden></i></button>' +
      '<button type="button" data-act="open-track">' + ic('package') + '<span>Orders</span><i class="bdg" id="bn-trk" hidden></i></button></nav>';
  }

  function render() {
    document.body.className = 'store';
    const s = cfg();
    $('#app').innerHTML = ticker(s) + header(s) + '<main id="main">' + hero(s) + stats(s) + offers() + catTiles() +
      '<section class="wrap shop" id="shop"><div class="sec-t"><span class="eyebrow">Today’s market</span><h2>Fresh picks at live prices</h2></div>' +
      '<div class="cats scroll" id="cats" role="tablist" aria-label="Categories"></div><div id="tools"></div><div id="grid" aria-live="polite"></div></section>' +
      steps(s) + why(s) + helpSec(s) + '</main>' + footer(s) + bnav() + '<button type="button" class="fcart" id="fcart" data-act="open-cart" hidden></button>' +
      '<button type="button" class="totop" id="totop" data-act="to-top" aria-label="Back to top"><svg class="ring" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" pathLength="1"/></svg>' + ic('arrowRight', 20) + '</button>';
    renderPills(); renderTools(); renderGrid(); updateCartUI();
  }
  function renderPills() {
    const el = $('#cats'); if (!el) return;
    const ps = AD.db.products();
    const all = [{ id: 'all', short: 'All', icon: 'grid', color: '#15803D', tint: '#dcfce7' }].concat(AD.CATEGORIES);
    el.innerHTML = all.map(c => '<button type="button" class="cat ' + (S.cat === c.id ? 'on' : '') + '" role="tab" aria-selected="' + (S.cat === c.id) + '" data-act="set-cat" data-cat="' + c.id + '" style="--c:' + c.color + ';--t:' + c.tint + '">' +
      '<span class="ci">' + ic(c.icon, 18) + '</span>' + esc(c.short) + '<small>' + (c.id === 'all' ? ps.length : ps.filter(p => p.cat === c.id).length) + '</small></button>').join('');
    $$('.sh-links button').forEach(b => b.classList.toggle('on', b.dataset.cat === S.cat));
  }
  function renderTools() {
    const el = $('#tools'); if (!el) return;
    const mx = priceMax(); if (S.maxPrice >= mx) S.maxPrice = 0;
    el.innerHTML = '<div class="tools"><div class="res" id="res"></div><div class="tools-r">' +
      '<label class="range" for="price"><span>Max price</span><input type="range" id="price" min="10" max="' + mx + '" step="10" value="' + (S.maxPrice || mx) + '" data-input="price"><b id="price-v">' + (S.maxPrice ? inr(S.maxPrice) : 'Any') + '</b></label>' +
      '<label class="toggle"><input type="checkbox" id="instock" data-change="instock"' + (S.inStock ? ' checked' : '') + '><span>In stock only</span></label>' +
      '<label class="sortw">' + ic('filter', 16) + '<span class="sr">Sort by</span><select id="sort" data-change="sort">' +
      [['featured', 'Featured'], ['low', 'Price: Low to High'], ['high', 'Price: High to Low'], ['disc', 'Biggest Discount']].map(o => '<option value="' + o[0] + '"' + (S.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') +
      '</select></label></div></div>';
  }
  function renderGrid() {
    const el = $('#grid'); if (!el) return;
    const list = filtered();
    const res = $('#res');
    const catName = S.cat === 'all' ? 'All products' : AD.catById(S.cat).name;
    if (res) res.innerHTML = '<b>' + esc(catName) + '</b><span>' + list.length + ' item' + (list.length === 1 ? '' : 's') + (S.q.trim() ? ' for “' + esc(S.q.trim()) + '”' : '') + '</span>';
    if (!list.length) {
      const qk = quickHits(S.q);
      el.innerHTML = '<div class="empty">' + ic('search', 36) + (qk.length ? '<h3>Looking for one of these?</h3><p>No products match “' + esc(S.q.trim()) + '”, but these might help.</p>' : '<h3>No products match</h3><p>Try another word. Hindi and Marathi names like “pyaz”, “chawal” or “tup” work too.</p>') +
        (qk.length ? '<div class="ac-quick">' + qk.map(x => '<button type="button" class="btn ghost" data-act="ac-go" data-go="' + x[0] + '">' + ic(x[1], 18) + ' ' + esc(x[2]) + '</button>').join('') + '</div>' : '') + '<button type="button" class="btn" data-act="reset-filters">Clear search & filters</button></div>';
      return;
    }
    if (S.sort === 'featured') {
      const cats = S.cat === 'all' ? AD.CATEGORIES : [AD.catById(S.cat)];
      el.innerHTML = cats.map(c => {
        const ps = list.filter(p => p.cat === c.id); if (!ps.length) return '';
        return '<section class="csec" id="sec-' + c.id + '"><div class="sec-h"><h2>' + esc(c.name) + '</h2>' +
          (S.cat === 'all' ? '<button type="button" class="link" data-act="set-cat" data-cat="' + c.id + '">See all ' + ic('arrowRight', 14) + '</button>' : '') +
          '</div><div class="grid">' + ps.map(card).join('') + '</div></section>';
      }).join('');
    } else el.innerHTML = '<div class="grid">' + list.map(card).join('') + '</div>';
  }
  function updateCartUI() {
    const tt = cartTotals(), n = tt.lines.reduce((a, l) => a + l.qty, 0);
    const cc = $('#cart-count'); if (cc) { cc.textContent = n; cc.hidden = !n; }
    const ct = $('#cart-total'); if (ct) ct.innerHTML = n ? '<small>' + n + ' item' + (n > 1 ? 's' : '') + '</small><b>' + inr(tt.t.total) + '</b>' : 'My Cart';
    const bn = $('#bn-count'); if (bn) { bn.textContent = n; bn.hidden = !n; }
    const lv = liveCount();
    ['#trk-n', '#bn-trk'].forEach(id => { const b = $(id); if (b) { b.textContent = lv; b.hidden = !lv; } });
    const fc = $('#fcart');
    if (fc) {
      fc.hidden = !n || !!S.drawer;
      fc.innerHTML = '<span>' + ic('cart', 18) + ' ' + n + ' item' + (n > 1 ? 's' : '') + ' · <b>' + inr(tt.t.total) + '</b></span><span>View cart ' + ic('arrowRight', 16) + '</span>';
    }
    if (AD.fx) AD.fx.freeDelivery(n, tt.z.freeAbove > 0 && tt.sub >= tt.z.freeAbove);
  }
  function scrollToShop() {
    const el = $('#shop'); if (el) el.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
  }
  function setCat(cat) {
    S.cat = cat; renderPills(); renderGrid(); scrollToShop();
  }

  /* ---------------- drawers (cart / categories) ---------------- */
  function openDrawer(kind) {
    AD.ui.closeAll();
    S.drawer = kind;
    if (kind === 'cart' && S.step === 'done') S.step = 'cart';
    const root = $('#drawer-root');
    root.innerHTML = '<div class="ovl" data-act="close-drawer"></div><aside class="drawer ' + (kind === 'cats' ? 'left' : '') + '" id="drawer" role="dialog" aria-modal="true" aria-label="' + (kind === 'cart' ? 'Your cart' : kind === 'track' ? 'Track your order' : kind === 'account' ? 'My account' : kind === 'help' ? 'Help and complaints' : 'Categories') + '"></aside>';
    renderDrawer();
    /* slide the drawer's contents in once, on open (not on every redraw) */
    $('#drawer').classList.add('intro');
    setTimeout(() => { const d = $('#drawer'); if (d) d.classList.remove('intro'); }, 900);
    document.body.classList.add('lock');
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.ovl,.drawer', root).forEach(e => e.classList.add('show'))));
    setTimeout(() => { const b = $('#drawer .dr-h .icon-btn:last-child'); if (b) b.focus(); }, 60);
    updateCartUI();
  }
  function closeDrawer() {
    if (!S.drawer) return false;
    const root = $('#drawer-root');
    $$('.ovl,.drawer', root).forEach(e => e.classList.remove('show'));
    S.drawer = null;
    clearInterval(S.tkTimer);
    if (S.step === 'done') S.step = 'cart';
    setTimeout(() => { if (!S.drawer) root.innerHTML = ''; }, 260);
    if (!AD.ui.top()) document.body.classList.remove('lock');
    updateCartUI();
    return true;
  }
  const closeBtn = '<button type="button" class="icon-btn" data-act="close-drawer" aria-label="Close">' + ic('x') + '</button>';
  function recentOrders() {
    const mine = myOrders().slice(0, 4);
    if (!mine.length) return '';
    return '<div class="box"><h3>Your recent orders</h3>' + mine.map(o =>
      '<button type="button" class="ro" data-act="trk-open" data-no="' + esc(o.no) + '" aria-label="Track order ' + esc(o.no) + '"><div><b>' + esc(o.no) + '</b>' + testPill(o) + '<small>' + esc(AD.fmtDT(o.date)) + ' · ' + inr(T.payable(o).total) + '</small>' +
      (function () { const L = AD.orderLoc(o); return L.state ? '<small class="ro-loc">' + ic('pin', 12) + ' ' + esc([L.area, L.city, L.state].filter(Boolean).join(', ')) + '</small>' : ''; })() + '</div>' +
      '<span class="ro-r"><span class="pill ' + esc(o.status) + '">' + esc(o.status) + '</span><small class="ro-t">Track ' + ic('arrowRight', 12) + '</small></span></button>').join('') + '</div>';
  }

  /* ---------------- order tracking (customer side) ----------------
     The maths lives in js/track.js, shared with Admin → Online orders. */
  const T = AD.track, { HOUR, DAY, isLive, tOf, sameDay, fTime, fDate, when, ago } = T;
  const trackPlan = T.plan, trkCount = T.count;
  /* the logged-in customer's orders: placed from their account, or placed on this device with their mobile before accounts existed */
  const phone10 = p => String(p || '').replace(/\D/g, '').slice(-10);
  function myOrders() {
    const me = AD.acct.me(); if (!me) return [];
    const saved = AD.db.get('myOrders', []);
    return AD.db.orders().filter(o => o.customer && (o.customer.account === me.mobile || (saved.includes(o.no) && phone10(o.customer.phone) === me.mobile)));
  }
  function trkMeta(o, p) {
    const day = Math.floor((p.now - p.t0) / DAY) + 1;
    return '<span>Ordered <b>' + esc(when(p.t0)) + '</b> · <span id="tk-ago">' + ago(p.t0) + '</span></span>' +
      (!p.r.local && isLive(o) ? '<span>Day <b>' + Math.min(day, p.r.b) + '</b> of ' + p.r.b + '</span>' : '');
  }
  function cardEta(o) {
    const p = trackPlan(o), c = trkCount(o, p);
    if (o.status === 'Delivered') return ic('checkCircle', 16) + ' Delivered ' + c.val;
    if (o.status === 'Cancelled') return ic('x', 16) + (o.cancelledBy === 'customer' ? ' Cancelled by you' : ' Cancelled by the shop') + (o.cancelReason ? ' · ' + esc(o.cancelReason) : '') + (o.refund ? (o.refund.status === 'Done' ? ' · refunded' : ' · refund due') : ' · nothing to pay');
    return ic(p.r.local ? 'clock' : 'truck', 16) + ' ' + esc(c.lbl) + ' ' + esc(c.val);
  }
  function trackList(d) {
    const mine = myOrders(), me = AD.acct.me();
    d.innerHTML = '<div class="dr-h"><h2>My orders</h2>' + closeBtn + '</div><div class="dr-b">' +
      (!me ? '<div class="box empty-c">' + ic('user', 44) + '<h3>Log in to see your orders</h3><p>Your orders and live delivery tracking are kept in your account.</p><button type="button" class="btn" data-act="acct-orders">' + ic('lock', 18) + ' Log in / Create account</button></div>' :
      mine.length ? mine.map(o => {
        const p = trackPlan(o), n = o.lines.reduce((a, l) => a + l.qty, 0);
        return '<button type="button" class="tk-card ' + (p.late ? 'late' : '') + '" data-act="trk-open" data-no="' + esc(o.no) + '">' +
          '<span class="tk-c-h"><b>' + esc(o.no) + '</b>' + testPill(o) + '<span class="pill ' + esc(o.status) + '">' + esc(o.status) + '</span></span>' +
          '<small>Ordered ' + esc(when(p.t0)) + ' · ' + n + ' item' + (n > 1 ? 's' : '') + ' · ' + inr(T.payable(o).total) + '</small>' +
          (o.status === 'Cancelled' ? '' : '<span class="tk-mini"><i data-tk-bar="' + esc(o.no) + '" style="width:' + (p.prog * 100).toFixed(1) + '%"></i></span>') +
          '<span class="tk-c-eta" data-tk-eta="' + esc(o.no) + '">' + cardEta(o) + '</span></button>' +
          (againOk(o) ? '<button type="button" class="btn ghost sm tk-again" data-act="order-again" data-no="' + esc(o.no) + '" aria-label="Order again: the items from ' + esc(o.no) + '">' + ic('cart', 16) + ' Order again</button>' : '');
      }).join('') : '<div class="box empty-c">' + ic('package', 44) + '<h3>No orders yet</h3><p>Orders you place from your account show up here with live delivery tracking.</p><button type="button" class="btn" data-act="close-drawer">Start shopping</button></div>') +
      '<form class="box form tk-find" data-submit="trk-find" novalidate><h3>Track another order</h3><p class="mut sm">Ordered on another phone or browser? Enter the order number from your receipt.</p>' +
      '<label class="f">Order number<input class="in" id="tk-no" placeholder="e.g. ORD-2026-0007" autocomplete="off"></label>' +
      '<label class="f">Mobile number used for the order<span class="ph"><span>+91</span><input class="in" id="tk-ph" inputmode="numeric" maxlength="10" placeholder="10-digit mobile" data-input="digits"></span></label>' +
      '<div class="err" id="tk-err" role="alert"></div><button type="submit" class="btn">' + ic('search', 18) + ' Track order</button></form></div>';
  }
  function trackDetail(d, o) {
    const p = trackPlan(o), c = trkCount(o, p), L = AD.orderLoc(o), dz = o.delivery || {};
    const cls = o.status === 'Cancelled' ? 'cancel' : o.status === 'Delivered' ? 'fin' : p.late ? 'late' : '';
    const pos = (4 + p.prog * 92).toFixed(1);
    const stepTxt = x => {
      if (x.state === 'done') return x.at ? when(x.at) : 'Done';
      if (x.state === 'est') return 'Around ' + when(x.est) + ' · estimate';
      if (x.k === 'delivered' && !p.r.local) return 'Expected ' + fDate(p.t0 + p.r.min) + (p.r.b > p.r.a ? ' – ' + fDate(p.due) : '');
      if (x.state === 'now') return (x.k === 'packed' ? 'In progress · expected by ' : 'Up next · expected around ') + when(x.est);
      return 'Expected by ' + when(x.est);
    };
    d.innerHTML = '<div class="dr-h"><button type="button" class="icon-btn" data-act="trk-list" aria-label="All my orders">' + ic('arrowLeft') + '</button><h2>Track order</h2>' + closeBtn + '</div>' +
      '<div class="dr-b">' +
      '<div class="tk-hero ' + cls + '"><i class="tk-glow" aria-hidden="true"></i>' +
      '<div class="tk-top"><span class="tk-chip">' + ic(dz.zone === 'local' || !dz.zone ? 'zap' : 'truck', 14) + ' ' + esc(dz.label || 'Express') + '</span><b class="tk-no">' + esc(o.no) + '</b>' + testPill(o) + '</div>' +
      '<small class="tk-lbl" id="tk-lbl">' + esc(c.lbl) + '</small><b class="tk-count ' + (c.sm ? 'sm' : '') + '" id="tk-count" aria-live="off">' + esc(c.val) + '</b>' +
      '<p class="tk-head">' + esc(p.head) + '</p>' +
      (o.status === 'Cancelled' ? '' : '<div class="tk-road" aria-hidden="true"><span>' + ic('store', 18) + '</span><div class="tk-line"><i id="tk-fill" style="width:' + (p.prog * 100).toFixed(1) + '%"></i>' +
        '<span class="tk-truck" id="tk-truck" style="left:' + pos + '%">' + ic(p.st === 'Delivered' ? 'checkCircle' : 'truck', 20) + '</span></div><span>' + ic('home', 18) + '</span></div>') +
      '<div class="tk-meta" id="tk-meta">' + trkMeta(o, p) + '</div></div>' +
      (o.status === 'Cancelled' ? '<div class="box tk-late tk-cancelled" role="status">' + ic('x', 20) + '<div><b>Order cancelled</b><small>' +
        (o.cancelledBy === 'customer' ? 'You cancelled this order' : 'The shop cancelled this order') + (T.hist(o, 'Cancelled') ? ' on ' + esc(when(T.hist(o, 'Cancelled'))) : '') + (o.cancelReason ? ' (reason: ' + esc(o.cancelReason.charAt(0).toLowerCase() + o.cancelReason.slice(1)) + ')' : '') +
        '. ' + (o.refund ? (o.refund.status === 'Done' ? 'We have refunded ' + inr(o.refund.amount) + ' to you.' : 'You paid online: the shop will refund ' + inr(o.refund.amount) + ' to you.') : 'You haven’t been charged anything.') + '</small></div></div>' : '') +
      (T.lateFree(o) ? '<div class="box tk-free" role="status">' + ic('tag', 20) + '<div><b>' + (T.allFree(o) ? 'This order is free' : inr(T.waived(o)) + ' off this order') + '</b><small>Sorry, we took longer than ' + esc((o.promise || {}).freeAfterMins || T.lateMins()) + ' minutes' + (T.allFree(o) ? '. ' : ', so the first ' + inr(T.lateCap(o)) + ' is on us. ') +
        (o.refund && o.refund.status === 'Done' ? 'We have refunded ' + inr(o.refund.amount) + ' to you.' : o.refund ? 'We will refund ' + inr(o.refund.amount) + ' to you.' : T.allFree(o) ? 'You don’t pay anything: please don’t give the rider any money.' : 'Please pay the rider only ' + inr(T.payable(o).total) + '.') + '</small></div></div>'
        : p.late ? '<div class="box tk-late" role="status">' + ic('alert', 20) + '<div><b>Running late</b><small>It was expected by ' + esc(when(p.due)) + ' and the shop hasn’t marked it delivered yet. Call the shop on ' + esc(cfg().phone) + ' if you need help.</small></div></div>' : '') +
      (o.rider && o.status !== 'Cancelled' ? '<div class="box tk-rider" role="status">' + ic('truck', 20) + '<div><b>' + (o.status === 'Delivered' ? 'Delivered by ' : 'Your delivery boy: ') + esc(o.rider.name) + '</b>' +
        (o.status === 'Delivered' ? '' : '<small>He is bringing your order. <a href="tel:+91' + esc(o.rider.phone) + '">Call ' + esc(o.rider.name.split(' ')[0]) + ' on ' + esc(o.rider.phone) + '</a></small>') + '</div></div>' : '') +
      AD.map.box(o) + payBox(o) +
      (o.status === 'Cancelled' ? '' : '<div class="box"><h3>Delivery progress</h3><ol class="tk-steps">' + p.list.map(x =>
        '<li class="k-' + x.state + '"><span class="tk-dot">' + ic(x.state === 'done' ? 'check' : x.icon, 16) + '</span><span><b>' + esc(x.label) + '</b><small>' + esc(stepTxt(x)) + '</small></span></li>').join('') + '</ol>' +
        '<p class="mut sm">The shop confirms packing and delivery. Other times are estimates based on when you ordered.</p></div>') +
      '<div class="box"><h3>Items (' + o.lines.reduce((a, l) => a + l.qty, 0) + ')</h3><div class="tk-items">' + o.lines.map(l => {
        const pr = AD.db.getProduct(l.pid) || { name: l.name, cat: '', sku: l.sku, img: '' };
        return '<div class="tk-it">' + AD.img(pr) + '<span><b>' + esc(l.name) + '</b><small>' + esc(l.label) + ' × ' + esc(l.qty) + '</small></span><b>' + inr(l.price * l.qty) + '</b></div>';
      }).join('') + (o.cancelled || []).map(l => '<div class="tk-it tk-gone">' + AD.img(AD.db.getProduct(l.pid) || { name: l.name, cat: '', sku: l.sku, img: '' }) + '<span><b>' + esc(l.name) + '</b><small>' + esc(l.label) + ' × ' + esc(l.qty) + '</small><small class="tk-why">Cancelled ' + (l.by === 'customer' ? 'as you asked' : 'by the shop') + ': ' + esc(l.why) + (l.refund > 0 ? '. ' + (o.refund && o.refund.status === 'Done' ? 'Refunded ' : 'The shop will refund ') + inr(l.refund) : '') + '</small></span><s>' + inr(l.price * l.qty) + '</s></div>').join('') + '</div>' + (function () {
        const pay = T.payable(o);
        const was = o.lateFree ? +o.lateFree.was || 0 : +o.t.total || 0;
        return pay.total !== o.t.total || o.lateFree ? '<div class="r"><span>Order value</span><span><s>' + inr(was) + '</s></span></div>' +
          (T.allFree(o) ? '' : '<div class="r"><span>Late delivery: free up to ' + inr(T.lateCap(o)) + '</span><span class="green">−' + inr(T.waived(o)) + '</span></div>') +
          '<div class="r grand"><span>You pay</span><span>' + inr(pay.total) + (pay.total <= 0 ? ' <b class="green">FREE</b>' : '') + '</span></div>'
          : '<div class="r grand"><span>Total</span><span>' + inr(o.t.total) + '</span></div>';
      })() + '</div>' +
      (canCancel(o) ? '<button type="button" class="ac-row tk-cancel" data-act="cust-cancel" data-no="' + esc(o.no) + '"><span class="ac-ri red">' + ic('x', 20) + '</span><span><b>Cancel this order</b><small>' + (AD.upi.paidOnline(o) ? 'You paid online: the shop refunds ' + stillBack(o) + ' to you' : 'Free: you haven’t paid anything, so there is nothing to pay or refund') + '</small></span>' + ic('arrowRight', 18) + '</button>'
        : isLive(o) ? '<p class="mut sm tk-nocancel">' + ic('phone', 14) + ' ' + (o.invoiceNo ? 'This order is already billed' : 'This order is already on its way') + '. To cancel it, call the shop on ' + esc(cfg().phone) + '.</p>' : '') +
      (againOk(o) ? '<button type="button" class="ac-row tk-again-row" data-act="order-again" data-no="' + esc(o.no) + '"><span class="ac-ri">' + ic('cart', 20) + '</span><span><b>Order these items again</b><small>Adds them to your cart at today’s prices. You can change it before checkout.</small></span>' + ic('arrowRight', 18) + '</button>' : '') +
      (o.status === 'Cancelled' ? '' : '<button type="button" class="ac-row" data-act="help-new" data-no="' + esc(o.no) + '"><span class="ac-ri amb">' + ic('alert', 20) + '</span><span><b>Problem with this order?</b><small>Report damaged, expired, wrong or missing items</small></span>' + ic('arrowRight', 18) + '</button>') +
      '<div class="box tk-addr">' + ic('pin', 18) + '<div><b>Delivering to ' + esc(o.customer.name) + '</b><small>' + esc(o.customer.address) + '</small><small>' + esc(o.customer.phone) + ' · ' + esc(AD.invoice.modeName(o.payment.mode) + AD.invoice.whenPaid(o)) + '</small></div></div>' +
      '</div><div class="dr-f row2"><button type="button" class="btn ghost" data-act="print-order" data-no="' + esc(o.no) + '">' + ic('printer', 18) + ' Receipt</button>' +
      '<a class="btn" href="tel:' + esc(String(cfg().phone).replace(/[^\d+]/g, '')) + '">' + ic('phone', 18) + ' Call shop</a></div>';
    S.tkKey = trkKey(o, p);
    AD.map.draw(o);
  }
  function renderTrack(d) {
    const o = S.trackNo && AD.db.getOrder(S.trackNo);
    if (o) trackDetail(d, o); else { S.trackNo = null; trackList(d); }
    clearInterval(S.tkTimer);
    S.tkTimer = setInterval(trkTick, 1000);
  }
  /* the tracking page redraws when this changes: the stage, or who is delivering it */
  const trkKey = (o, p) => p.key + '|' + (o.rider ? o.rider.name + ' ' + o.rider.phone : '');
  /* every second: move the countdown and the truck; redraw only when the stage changes */
  function trkTick() {
    if (S.drawer !== 'track') { clearInterval(S.tkTimer); return; }
    if (!S.trackNo) {
      $$('[data-tk-eta]').forEach(el => { const o = AD.db.getOrder(el.dataset.tkEta); if (o) el.innerHTML = cardEta(o); });
      $$('[data-tk-bar]').forEach(el => { const o = AD.db.getOrder(el.dataset.tkBar); if (o) el.style.width = (trackPlan(o).prog * 100).toFixed(1) + '%'; });
      return;
    }
    const o = AD.db.getOrder(S.trackNo); if (!o) return;
    const p = trackPlan(o);
    if (trkKey(o, p) !== S.tkKey) { renderDrawer(); return; }
    const c = trkCount(o, p), cn = $('#tk-count'), f = $('#tk-fill'), t = $('#tk-truck'), a = $('#tk-ago');
    if (cn) { cn.textContent = c.val; cn.classList.toggle('sm', !!c.sm); }
    if (f) f.style.width = (p.prog * 100).toFixed(1) + '%';
    if (t) t.style.left = (4 + p.prog * 92).toFixed(1) + '%';
    if (a) a.textContent = ago(p.t0);
    AD.map.tick(o);
  }
  function openTrack(no) {
    if (!no) { const live = myOrders().find(isLive); no = live ? live.no : null; }
    S.trackNo = no;
    if (S.drawer === 'track') renderDrawer(); else openDrawer('track');
  }
  function findOrder() {
    const raw = $('#tk-no').value.trim().toUpperCase(), ph = $('#tk-ph').value.replace(/\D/g, ''), err = $('#tk-err');
    if (!raw) { err.textContent = 'Enter your order number.'; $('#tk-no').focus(); return; }
    if (!/^[6-9]\d{9}$/.test(ph)) { err.textContent = 'Enter the 10-digit mobile number used for the order.'; $('#tk-ph').focus(); return; }
    const o = AD.db.getOrder(raw) || AD.db.orders().find(x => x.no && (x.no.endsWith('-' + raw.replace(/^0+/, '').padStart(4, '0'))));
    if (!o || String(o.customer && o.customer.phone).replace(/\D/g, '').slice(-10) !== ph) { err.textContent = 'We couldn’t find an order with that number and mobile. Check your receipt and try again.'; return; }
    AD.db.set('myOrders', [o.no].concat(AD.db.get('myOrders', []).filter(n => n !== o.no)).slice(0, 10));
    openTrack(o.no);
  }
  function liveCount() { return myOrders().filter(isLive).length; }

  /* "Order again": put a past order's items back in the cart, on top of what is already there. Each line keeps its pack
     size (matched by its label, since the shop can reorder or edit pack sizes) and is capped by today's stock.
     Today's prices apply. Items that can't be added are listed in the message, with the reason. */
  const againOk = o => !!o && !isLive(o) && Array.isArray(o.lines) && o.lines.length > 0;
  function orderAgain(no) {
    const o = AD.db.getOrder(no); if (!againOk(o)) return;
    const c = getCart(), z = zone(), skipped = [], touched = [];
    let added = 0;
    o.lines.forEach(l => {
      const p = AD.db.getProduct(l.pid);
      if (!p) { skipped.push(l.name + ' (no longer sold)'); return; }
      const vi = AD.variants(p).findIndex(v => v.l === l.label);
      if (vi < 0) { skipped.push(p.name + ' ' + l.label + ' (pack no longer sold)'); return; }
      if (AD.isExpired(p)) { skipped.push(p.name + ' (expired stock)'); return; }
      if (blocked(p, z)) { skipped.push(p.name + ' (delivered only within ' + cfg().city + ')'); return; }
      const m = +AD.vOf(p, vi).m || 1;
      const used = c.filter(x => x.pid === p.id).reduce((a, x) => a + x.qty * AD.vOf(p, x.vi).m, 0);
      const n = Math.max(0, Math.min(+l.qty || 0, Math.floor((p.stock - used + 1e-9) / m)));
      if (!n) { skipped.push(p.name + ' (out of stock)'); return; }
      let x = c.find(y => y.pid === p.id && y.vi === vi);
      if (!x) { x = { pid: p.id, vi, qty: 0 }; c.push(x); }
      x.qty += n; added += n; touched.push(p.id);
      if (n < l.qty) skipped.push(p.name + ' (only ' + n + ' of ' + l.qty + ' in stock)');
    });
    if (!added) { AD.ui.toast('None of the items from ' + o.no + ' can be added right now: ' + skipped.join(', '), 'warn'); return; }
    saveCart(c);
    touched.forEach(refreshCard);
    S.trackNo = null; S.step = 'cart';
    if (S.drawer === 'cart') renderDrawer(); else openDrawer('cart');
    AD.ui.toast(added + ' item' + (added > 1 ? 's' : '') + ' from ' + o.no + ' added to your cart' +
      (skipped.length ? '. Not added: ' + skipped.join(', ') : '. Prices are today’s.'), skipped.length ? 'warn' : undefined);
  }
  /* a customer can cancel their own order, free of charge (they pay only on delivery), until it leaves the shop:
     not once it is shipped / out for delivery, delivered, or already turned into a GST bill */
  const canCancel = o => !!o && (o.status === 'Pending' || o.status === 'Packed') && !o.invoiceNo &&
    !T.hist(o, 'Shipped') && !T.hist(o, 'Out for delivery') && !!AD.acct.me();
  /* what they still get back: paid online, less what was already refunded */
  const stillBack = o => inr(o.payment.amount - T.refundsOf(o).reduce((a, r) => a + (r.status === 'Done' ? +r.amount || 0 : 0), 0));
  let cancelBusy = false;
  async function custCancel(no) {
    const o = AD.db.getOrder(no);
    if (!canCancel(o) || cancelBusy) { if (o && !canCancel(o)) AD.ui.toast('This order can’t be cancelled any more. Please call the shop on ' + cfg().phone, 'warn'); return; }
    const back = AD.upi.paidOnline(o) ? stillBack(o) : '';
    if (!(await AD.ui.confirm('Cancel order ' + o.no + ' (' + inr(T.payable(o).total) + ')? ' + (AD.upi.paidOnline(o) ? 'You paid online; the shop will refund ' + back + ' to you.' : 'You won’t be charged anything.'), { title: 'Cancel order?', ok: 'Yes, cancel it', danger: true }))) return;
    cancelBusy = true;
    try {
      if (AD.cloud.on) await AD.cloud.cancelOrder(o);
      else {
        AD.db.adjustStock(o.lines, 1);
        const patch = { status: 'Cancelled', cancelledBy: 'customer', history: (o.history || []).concat({ s: 'Cancelled', at: Date.now(), by: 'customer' }) };
        if (AD.upi.paidOnline(o)) Object.assign(patch, T.owe(o, o.payment.amount - T.refundSum(o)));   /* paid online: owed back, less what was refunded before */
        AD.db.updateOrder(o.no, patch);
      }
      AD.ui.toast('Order ' + o.no + ' cancelled. ' + (back ? 'The shop will refund ' + back + ' to you.' : 'You won’t be charged anything.'));
      renderDrawer(); renderGrid(); updateCartUI();
    } catch (e) { AD.ui.toast(e.message || 'Could not cancel the order. Please call the shop.', 'err'); }
    finally { cancelBusy = false; }
  }

  /* orders made in demo mode (or sample data) carry a TEST label wherever the customer sees them */
  const testPill = o => o && o.demo ? ' <span class="pill demo" title="Test order from demo mode: not a real purchase">TEST</span>' : '';
  /* ---------------- online UPI payment (js/upi.js) ---------------- */
  const payNote = () => S.pay === 'UPI-Online'
    ? (AD.upi.demo() ? '<b>TEST shop (demo mode):</b> the UPI account shown after ordering is a placeholder. Do not pay real money. '
      : 'After you place the order you pay ' + esc(AD.upi.payTo().upiName) + ' directly from your UPI app. No card or bank details are entered on this site.')
    : 'Payment is collected when your order arrives. No card or UPI details are taken online.';
  /* the "pay now" box: shown after ordering and on the tracker until the shop confirms the money */
  function payBox(o) {
    if (!AD.upi.isOnline(o) || o.status === 'Cancelled') return '';
    const P = o.payment, amt = T.payable(o).total, s = cfg();
    if (P.status === 'Paid') return '<div class="box upi-ok" role="status">' + ic('checkCircle', 20) + '<div><b>Paid ' + inr(P.amount) + ' by UPI</b><small>The shop confirmed your payment' + (P.utr ? ' (ref ' + esc(P.utr) + ')' : '') + '. Don’t pay the rider anything.</small></div></div>';
    if (P.status === 'Submitted') return '<div class="box upi-wait" role="status">' + ic('clock', 20) + '<div><b>Payment sent · ' + inr(P.amount) + '</b><small>UPI ref ' + esc(P.utr) + '. The shop will confirm it shortly. Don’t pay the rider again.</small></div></div>';
    if (!(amt > 0) || o.status === 'Delivered') return '';                       /* free (late) order, or settled at the door */
    const dm = !!o.demo, to = AD.upi.payTo(dm);   /* a TEST order always shows the placeholder account, a real one the shop's own */
    if (!AD.upi.on(dm)) return '<div class="box upi-wait" role="status">' + ic('alert', 20) + '<div><b>Online payment is not available right now</b><small>Pay ' + inr(amt) + ' to the rider by UPI or cash when your order arrives.</small></div></div>';
    const link = AD.upi.link(amt, 'Order ' + o.no, dm);
    return '<div class="box upi-pay" id="upi-pay"><h3>' + ic('qr', 20) + ' Pay ' + inr(amt) + ' by UPI</h3>' +
      (P.status === 'NotReceived' ? '<p class="upi-bad">' + ic('alert', 16) + ' The shop didn’t receive a payment with reference ' + esc(P.utr || '') + '. Please check your UPI app and try again, or pay the rider when your order arrives.</p>' : '') +
      '<a class="btn block big upi-go" href="' + esc(link) + '">' + ic('phone', 20) + ' Pay with a UPI app</a>' +
      '<p class="mut sm upi-or">On a computer? Scan with GPay, PhonePe, Paytm or any UPI app:</p>' +
      (dm ? '<p class="demo-pay"><b>TEST order: do not pay real money</b><span>This is a demo. The account below is a placeholder that cannot receive payments.</span></p>' : '') +
      '<div class="upi-qr">' + AD.upi.qrSvg(link, 200) + '<span><b>' + esc(to.upiName) + '</b><small>' + esc(to.upiId) + '</small><small>Amount ' + inr(amt) + ' · Order ' + esc(o.no) + '</small></span></div>' +
      '<form class="upi-ref" data-submit="upi-utr" data-no="' + esc(o.no) + '" novalidate><label class="f">After paying, enter the 12-digit UPI reference (UTR) from your UPI app' +
      '<input class="in" id="upi-utr" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="e.g. 412345678901" data-input="digits"></label>' +
      '<div class="err" id="upi-err" role="alert"></div><button type="submit" class="btn block">' + ic('check', 18) + ' I have paid</button></form>' +
      '<p class="mut sm">Didn’t pay online? That’s fine: pay the rider by UPI or cash when the order arrives.</p></div>';
  }
  let utrBusy = false;
  async function upiUtr(form) {
    const o = AD.db.getOrder(form.dataset.no), inp = $('#upi-utr'), err = $('#upi-err');
    if (!o || !inp || utrBusy) return;
    const utr = inp.value.replace(/\D/g, '');
    const bad = !AD.upi.UTR.test(utr) ? 'The UPI reference is the 12-digit number shown in your UPI app after paying (also called UTR or transaction ID).'
      : AD.db.orders().some(x => x.no !== o.no && (x.payment || {}).utr === utr) ? 'That UPI reference is already used for another order. Please check it.' : '';
    inp.setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (bad) { err.textContent = bad; inp.focus(); return; }
    utrBusy = true; err.textContent = '';
    try {
      if (AD.cloud.on) await AD.cloud.upiSubmit(o, utr);
      else AD.db.updateOrder(o.no, { payment: Object.assign({}, o.payment, { status: 'Submitted', utr, at: Date.now() }) });
      AD.ui.toast('Thanks! We’ve sent your UPI reference to the shop. They will confirm your payment shortly.');
      renderDrawer();
    } catch (e) { err.textContent = e.message || 'Could not send it. Please try again.'; }
    finally { utrBusy = false; }
  }

  /* ---------------- customer accounts: log in / register to buy ---------------- */
  const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  function acctBtns() {
    const me = AD.acct.me();
    if (!me) return '<button type="button" class="btn ghost hide-m acct-btn" data-act="acct" aria-label="Log in or sign up">' + ic('user', 18) + '<span class="bt">Login / Sign up</span></button>' +
      '<button type="button" class="icon-btn show-m" data-act="acct" aria-label="Log in or create an account">' + ic('user') + '</button>';
    const first = me.name.split(' ')[0];
    return '<button type="button" class="acct-btn me hide-m" data-act="acct" aria-label="My account: ' + esc(me.name) + '"><span class="av">' + esc(initials(me.name)) + '</span><span class="acct-t"><small>Hello,</small><b>' + esc(first) + '</b></span></button>' +
      '<button type="button" class="icon-btn show-m av-btn" data-act="acct" aria-label="My account: ' + esc(me.name) + '"><span class="av">' + esc(initials(me.name)) + '</span></button>';
  }
  function refreshAcctUI() {
    const w = $('#acct-w'); if (w) w.innerHTML = acctBtns();
    const f = $('.foot [data-act="acct"]'); if (f) f.textContent = AD.acct.me() ? 'My account' : 'Log in / Create account';
    updateCartUI();
  }
  const pwField = (id, label, ac) => '<label class="f">' + label + '<span class="pw"><input class="in" id="' + id + '" type="password" autocomplete="' + ac + '" required>' +
    '<button type="button" class="pw-t" data-act="pw-eye" aria-label="Show password">' + ic('eye', 18) + '</button></span></label>';
  function authModal(mode, why) {
    const s = cfg();
    const m = AD.ui.modal({
      title: 'Welcome to ' + s.shopName,
      body: '<div class="auth">' +
        '<div class="auth-tabs" role="tablist"><button type="button" role="tab" data-act="auth-tab" data-m="login">Log in</button><button type="button" role="tab" data-act="auth-tab" data-m="register">Create account</button><i class="auth-ink" aria-hidden="true"></i></div>' +
        (why ? '<p class="auth-why">' + ic('lock', 16) + ' ' + esc(why) + '</p>' : '') +
        '<form class="auth-f" id="auth-login" data-submit="cust-login" novalidate>' +
        '<label class="f">Mobile number or email<input class="in" id="al-id" autocomplete="username" placeholder="10-digit mobile or you@example.com" required></label>' +
        pwField('al-pw', 'Password', 'current-password') +
        '<div class="err" id="al-err" role="alert"></div>' +
        '<button type="submit" class="btn block big">' + ic('lock', 18) + ' Log in</button>' +
        '<p class="mut sm auth-alt">New to ' + esc(s.shopName) + '? <button type="button" class="link" data-act="auth-tab" data-m="register">Create a free account</button></p>' +
        '<p class="mut sm">Forgot your password? Call the shop on ' + esc(s.phone) + ' and we’ll help you.</p></form>' +
        '<form class="auth-f" id="auth-reg" data-submit="cust-register" novalidate>' +
        '<label class="f">Full name<input class="in" id="ar-name" autocomplete="name" required></label>' +
        '<label class="f">Mobile number<span class="ph"><span>+91</span><input class="in" id="ar-mob" inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="10-digit mobile" data-input="digits" required></span></label>' +
        '<label class="f">Email <small>(optional)</small><input class="in" id="ar-email" type="email" autocomplete="email" placeholder="you@example.com"></label>' +
        '<div class="co-sc">' + pwField('ar-pw', 'Password', 'new-password') + pwField('ar-pw2', 'Repeat password', 'new-password') + '</div>' +
        '<small class="mut">At least 6 characters. Use letters and numbers for a stronger password.</small>' +
        '<div class="err" id="ar-err" role="alert"></div>' +
        '<button type="submit" class="btn block big">' + ic('user', 18) + ' Create account</button>' +
        '<p class="mut sm auth-alt">Already have an account? <button type="button" class="link" data-act="auth-tab" data-m="login">Log in</button></p></form></div>'
    });
    m.el.querySelector('.modal').classList.add('auth-m', 'glass-card');
    /* glass look (js/glass.js, css/styles.css) */
    m.el.classList.add('auth-w', 'glass-ui', 'glass-bg');
    authTab(mode || 'login', m.el);
    return m;
  }
  function authTab(mode, root) {
    root = root || document;
    const tabs = root.querySelectorAll('.auth-tabs [data-m]');
    tabs.forEach(b => { const on = b.dataset.m === mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    const ink = root.querySelector('.auth-ink'); if (ink) ink.style.transform = mode === 'register' ? 'translateX(100%)' : 'none';
    root.querySelector('#auth-login').hidden = mode !== 'login';
    root.querySelector('#auth-reg').hidden = mode !== 'register';
    setTimeout(() => { const f = root.querySelector(mode === 'login' ? '#al-id' : '#ar-name'); if (f) f.focus(); }, 40);
  }
  function authBusy(form, busy) { const b = form.querySelector('button[type=submit]'); if (b) { b.disabled = busy; b.classList.toggle('busy', busy); } }
  async function custLogin(form) {
    const id = $('#al-id').value.trim(), pw = $('#al-pw').value, err = $('#al-err');
    err.textContent = '';
    if (!id || !pw) { err.textContent = 'Enter your mobile number or email, and your password.'; form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); return; }
    authBusy(form, true);
    try { afterAuth(await AD.acct.login(id, pw), false); }
    catch (e) { err.textContent = e.message; form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); }
    finally { authBusy(form, false); }
  }
  async function custRegister(form) {
    const err = $('#ar-err');
    err.textContent = '';
    if ($('#ar-pw').value !== $('#ar-pw2').value) { err.textContent = 'The two passwords don’t match.'; $('#ar-pw2').focus(); return; }
    authBusy(form, true);
    try { afterAuth(await AD.acct.register({ name: $('#ar-name').value, mobile: $('#ar-mob').value, email: $('#ar-email').value, password: $('#ar-pw').value }), true); }
    catch (e) { err.textContent = e.message; form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); }
    finally { authBusy(form, false); }
  }
  function afterAuth(me, isNew) {

    AD.ui.closeAll();
    AD.ui.toast(isNew ? 'Welcome to ' + cfg().shopName + ', ' + me.name.split(' ')[0] + '! Your account is ready.' : 'Welcome back, ' + me.name.split(' ')[0] + '!');
    refreshAcctUI();
    const next = S.afterAuth; S.afterAuth = null;
    if (next === 'checkout') { S.step = 'checkout'; openDrawer('cart'); setTimeout(() => { const f = $('#co-pin'); if (f && !f.value) f.focus(); }, 60); }
    else if (next === 'orders') { S.trackNo = null; openDrawer('track'); }
    else if (next === 'help' || next === 'help-new') openHelp(next === 'help-new' ? 'new' : 'list');
    else if (S.drawer) renderDrawer();
  }
  function needLogin(next, why) { S.afterAuth = next; authModal('login', why); }

  /* My account drawer */
  function accountDrawer(d) {
    const me = AD.acct.me();
    if (!me) { closeDrawer(); return; }
    const mine = myOrders(), live = mine.filter(isLive).length, spent = mine.filter(o => o.status !== 'Cancelled').reduce((a, o) => a + ((o.t && T.payable(o).total) || 0), 0);
    const a = me.addr;
    d.innerHTML = '<div class="dr-h"><h2>My account</h2>' + closeBtn + '</div><div class="dr-b">' +
      '<div class="ac-hero"><span class="av big">' + esc(initials(me.name)) + '</span><div><b>' + esc(me.name) + '</b><small>+91 ' + esc(me.mobile) + '</small>' + (me.email ? '<small>' + esc(me.email) + '</small>' : '') +
      '<small class="ac-since">Member since ' + esc(new Date(me.created).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })) + '</small></div></div>' +
      '<div class="ac-stats"><div><b>' + mine.length + '</b><small>Orders</small></div><div><b>' + live + '</b><small>On the way</small></div><div><b>' + inr(spent) + '</b><small>Spent</small></div></div>' +
      '<button type="button" class="ac-row" data-act="open-track-list"><span class="ac-ri">' + ic('package', 20) + '</span><span><b>My orders</b><small>Track deliveries and see receipts</small></span>' + ic('arrowRight', 18) + '</button>' +
      '<button type="button" class="ac-row" data-act="help"><span class="ac-ri">' + ic('help', 20) + '</span><span><b>Help & complaints</b><small>Damaged, expired, wrong or missing items</small></span>' + ic('arrowRight', 18) + '</button>' +
      '<button type="button" class="ac-row" data-act="pwa-install" data-pwa-offer' + (AD.pwa && AD.pwa.canOffer() ? '' : ' hidden') + '><span class="ac-ri">' + ic('download', 20) + '</span><span><b>Install the app</b><small>Order in a tap from your home screen</small></span>' + ic('arrowRight', 18) + '</button>' +
      '<div class="box"><h3>' + ic('pin', 18) + ' Saved delivery address</h3>' + (a && a.address ? '<p class="ac-addr">' + esc([a.address, a.area, a.city, a.state].filter(Boolean).join(', ')) + ' – ' + esc(a.pin || '') + '</p><small class="mut">Filled in for you at checkout. It updates each time you order.</small>'
        : '<p class="mut sm">Your address is saved automatically when you place your first order.</p>') + '</div>' +
      '<form class="box form" data-submit="acct-save" novalidate><h3>Profile</h3>' +
      '<label class="f">Full name<input class="in" id="ap-name" autocomplete="name" value="' + esc(me.name) + '"></label>' +
      '<label class="f">Mobile number <small>(your login, can’t be changed)</small><input class="in" value="+91 ' + esc(me.mobile) + '" disabled></label>' +
      '<label class="f">Email <small>(optional, can also be used to log in)</small><input class="in" id="ap-email" type="email" autocomplete="email" value="' + esc(me.email) + '"></label>' +
      '<div class="err" id="ap-err" role="alert"></div><button type="submit" class="btn">' + ic('check', 18) + ' Save profile</button></form>' +
      '<form class="box form" data-submit="acct-pw" novalidate><h3>Change password</h3>' + pwField('pp-cur', 'Current password', 'current-password') +
      '<div class="co-sc">' + pwField('pp-new', 'New password', 'new-password') + pwField('pp-new2', 'Repeat new password', 'new-password') + '</div>' +
      '<div class="err" id="pp-err" role="alert"></div><button type="submit" class="btn ghost">' + ic('lock', 18) + ' Change password</button></form>' +
      '</div><div class="dr-f"><button type="button" class="btn ghost block danger-t" data-act="cust-logout">' + ic('logout', 18) + ' Log out</button></div>';
  }
  /* ---------------- help & complaints (customer side) ----------------
     A complaint is always about one of the customer's own orders. Admin → Complaints shows it to the shop. */
  const CMP_TYPES = [            /* [label, hint, needs the affected items] */
    ['Damaged item', 'Broken, leaking or crushed pack', true],
    ['Expired or near expiry', 'Past its date, or about to expire', true],
    ['Wrong item sent', 'Not what I ordered', true],
    ['Item missing', 'Paid for but not in the bag', true],
    ['Poor quality / not fresh', 'Stale, rotten or spoiled', true],
    ['Order not received', 'It hasn’t reached me', false],
    ['Late delivery', 'Came much later than promised', false],
    ['Billing problem', 'Charged wrongly or too much', false],
    ['Something else', 'Any other problem', false]
  ];
  const CMP_WANT = [['Refund', 'wallet'], ['Replacement', 'refresh'], ['Just letting you know', 'chat']];
  const CMP_ST = { Open: 'Received', 'In progress': 'Being looked into', Resolved: 'Resolved' };
  /* complaint types where the shop can send a delivery boy to replace and collect (same list in admin.js) */
  const PICKUP_TYPES = ['Damaged item', 'Expired or near expiry', 'Wrong item sent', 'Poor quality / not fresh', 'Billing problem'];
  function pickupBox(c) {
    const p = c.pickup; if (!p || p.status === 'Cancelled') return '';
    const bill = !(p.items || []).length, boy = p.boy || {}, tel = String(boy.phone || '').replace(/[^\d+]/g, '');
    const what = bill ? 'a corrected bill' : 'fresh ' + (p.items || []).map(i => i.name + ' × ' + i.qty).join(', ');
    const take = bill ? 'the old bill' : 'the ' + (c.type === 'Wrong item sent' ? 'wrong' : c.type === 'Billing problem' ? 'old' : 'bad') + ' item' + (p.items.length > 1 ? 's' : '');
    const head = p.status === 'Done' ? 'Replaced and picked up' : p.status === 'Out' ? 'Delivery boy is on the way' : 'Delivery boy assigned';
    const txt = p.status === 'Done' ? esc(boy.name || 'Our delivery boy') + ' brought ' + esc(what) + ' and collected ' + esc(take) + ' on ' + esc(AD.fmtDT(p.doneAt)) + '.'
      : '<b>' + esc(boy.name || '') + '</b> will ' + (p.status === 'Out' ? 'reach you soon' : 'come ' + esc(p.when || 'soon')) + ' with ' + esc(what) + ' and collect ' + esc(take) + '. Please keep ' + (bill ? 'the bill' : 'the item' + (p.items.length > 1 ? 's' : '')) + ' ready.';
    return '<div class="cp-pk pk-' + esc(p.status) + '">' + ic(p.status === 'Done' ? 'checkCircle' : 'truck', 18) + '<div><b>' + head + '</b><p>' + txt + '</p>' +
      (p.note && p.status !== 'Done' ? '<small class="mut">' + esc(p.note) + '</small>' : '') +
      (tel && p.status !== 'Done' ? '<a class="btn ghost sm" href="tel:' + esc(tel) + '">' + ic('phone', 14) + ' Call ' + esc(boy.name || 'delivery boy') + '</a>' : '') + '</div></div>';
  }
  function telOf() { return String(cfg().phone || '').replace(/[^\d+]/g, ''); }
  function waOf() { let d = String(cfg().phone || '').replace(/\D/g, ''); if (d.length === 10) d = '91' + d; return d.length >= 11 && d.length <= 13 ? 'https://wa.me/' + d : ''; }
  function myComplaints() {
    const me = AD.acct.me(); if (!me) return [];
    return AD.db.complaints().filter(c => c.customer && (c.customer.account === me.mobile || phone10(c.customer.phone) === me.mobile));
  }
  const cmpOrders = () => myOrders().filter(o => o.status !== 'Cancelled');
  function contactBox(s) {
    const wa = waOf();
    return '<div class="box hp-contact"><h3>' + ic('phone', 18) + ' Talk to the shop</h3><p class="mut sm"><b>' + esc(s.phone) + '</b> · open ' + esc(s.hours) + '. For something urgent, calling is quickest.</p>' +
      '<div class="' + (wa ? 'row2' : '') + '"><a class="btn ghost block" href="tel:' + esc(telOf()) + '">' + ic('phone', 18) + ' Call shop</a>' +
      (wa ? '<a class="btn ghost block" href="' + esc(wa) + '" target="_blank" rel="noopener">' + ic('chat', 18) + ' WhatsApp</a>' : '') + '</div></div>';
  }
  function cmpCard(c) {
    const st = c.status || 'Open', items = c.items || [];
    return '<article class="cp-card st-' + esc(st.replace(/\s+/g, '')) + '"><div class="cp-h"><b>' + esc(c.no) + '</b><span class="pill cp-' + esc(st.replace(/\s+/g, '')) + '">' + esc(CMP_ST[st] || st) + '</span></div>' +
      '<small class="mut">' + esc(c.type) + ' · order ' + esc(c.orderNo) + ' · ' + esc(AD.fmtDT(c.date)) + '</small>' +
      (items.length ? '<small class="cp-its">' + ic('package', 12) + ' ' + esc(items.map(i => i.name).join(', ')) + '</small>' : '') +
      '<p class="cp-msg">' + esc(c.msg) + '</p>' +
      (c.want ? '<small class="mut">You asked for: <b>' + esc(c.want) + '</b></small>' : '') +
      pickupBox(c) +
      (c.reply ? '<div class="cp-reply">' + ic('store', 16) + '<div><b>Reply from ' + esc(cfg().shopName) + '</b><p>' + esc(c.reply) + '</p></div></div>'
        : st === 'Resolved' ? '' : '<small class="mut cp-wait">' + ic('clock', 12) + ' The shop will reply here, or call you on ' + esc((c.customer || {}).phone || '') + '.</small>') +
      '</article>';
  }
  function helpList(d) {
    const me = AD.acct.me(), s = cfg(), mine = myComplaints(), ords = cmpOrders();
    d.innerHTML = '<div class="dr-h"><h2>Help & complaints</h2>' + closeBtn + '</div><div class="dr-b">' +
      (S.helpDone ? '<div class="box cp-done" role="status">' + ic('checkCircle', 26) + '<div><b>Complaint ' + esc(S.helpDone) + ' sent</b><small>Thank you for telling us. The shop will look into it and reply here.</small></div></div>' : '') +
      (!me ? '<div class="box empty-c">' + ic('user', 44) + '<h3>Log in to raise a complaint</h3><p>Complaints are linked to your orders, so the shop can see exactly what you received.</p><button type="button" class="btn" data-act="help-login">' + ic('lock', 18) + ' Log in / Create account</button></div>'
        : '<div class="box hp-new"><h3>' + ic('alert', 18) + ' Problem with an order?</h3><p class="mut sm">Damaged or expired items, or something wrong or missing: tell us what happened.</p>' +
          (ords.length ? '<button type="button" class="btn block big" data-act="help-new">' + ic('plus', 18) + ' Raise a complaint</button>'
            : '<p class="sm">You haven’t placed an order from this account yet. A complaint is raised about an order, so call the shop for anything else.</p>') + '</div>' +
          (mine.length ? '<h3 class="cp-lt">My complaints</h3>' + mine.map(cmpCard).join('') : '')) +
      contactBox(s) + '</div>';
  }
  function cmpItems(o) {
    return o.lines.map((l, i) => {
      const pr = AD.db.getProduct(l.pid) || { name: l.name, cat: '', sku: l.sku, img: '' };
      return '<label class="cp-it"><input type="checkbox" name="cp-it" value="' + i + '"' + (o.lines.length === 1 ? ' checked' : '') + '>' + AD.img(pr) +
        '<span><b>' + esc(l.name) + '</b><small>' + esc(l.label) + ' × ' + esc(l.qty) + '</small></span></label>';
    }).join('');
  }
  function helpForm(d) {
    const ords = cmpOrders();
    if (!AD.acct.me() || !ords.length) { S.help = 'list'; helpList(d); return; }
    const o = ords.find(x => x.no === S.helpOrder) || ords[0]; S.helpOrder = o.no;
    S.cpPhoto = '';
    d.innerHTML = '<div class="dr-h"><button type="button" class="icon-btn" data-act="help" aria-label="Back to help">' + ic('arrowLeft') + '</button><h2>Raise a complaint</h2>' + closeBtn + '</div>' +
      '<form class="dr-b form" id="cp-form" data-submit="help-send" novalidate>' +
      '<label class="f">Which order?<select class="in" id="cp-order" data-change="cp-order">' + ords.map(x =>
        '<option value="' + esc(x.no) + '"' + (x.no === o.no ? ' selected' : '') + '>' + esc(x.no + ' · ' + AD.fmtDate(x.date) + ' · ' + inr(x.t.total) + ' · ' + x.status) + '</option>').join('') + '</select></label>' +
      '<fieldset class="box cp-fs" id="cp-type-fs"><legend>What went wrong?</legend><div class="cp-types">' + CMP_TYPES.map((t, i) =>
        '<label class="cp-type"><input type="radio" name="cp-type" value="' + i + '" data-change="cp-type"><span><b>' + esc(t[0]) + '</b><small>' + esc(t[1]) + '</small></span></label>').join('') + '</div></fieldset>' +
      '<p class="cp-pk-note" id="cp-pk-note" hidden>' + ic('truck', 16) + '<span>Please keep the item and the bill. The shop can send a delivery boy to bring a replacement and collect it.</span></p>' +
      '<fieldset class="box cp-fs" id="cp-items-fs"><legend>Which items? <small id="cp-items-h">Tick every item with the problem</small></legend><div class="cp-items" id="cp-items">' + cmpItems(o) + '</div></fieldset>' +
      '<fieldset class="box cp-fs"><legend>What would you like? <small>(optional)</small></legend><div class="cp-want">' + CMP_WANT.map(w =>
        '<label><input type="radio" name="cp-want" value="' + esc(w[0]) + '">' + ic(w[1], 16) + ' ' + esc(w[0]) + '</label>').join('') + '</div></fieldset>' +
      '<label class="f">Tell us what happened<textarea class="in" id="cp-msg" maxlength="2000" rows="4" placeholder="e.g. The milk packet was leaking, and the paneer had expired on 10 Dec."></textarea></label>' +
      '<div class="cp-photo"><img id="cp-prev" alt="Your photo" hidden><div class="cp-ph-a"><label class="btn ghost file">' + ic('image', 18) + ' <span id="cp-ph-t">Add a photo</span>' +
      '<input type="file" accept="image/*" data-change="cp-photo" aria-label="Add a photo of the problem"></label>' +
      '<button type="button" class="link danger-t" id="cp-ph-x" data-act="cp-photo-x" hidden>Remove photo</button></div>' +
      '<small class="mut">Optional. A photo of the damage or the expiry date helps the shop sort it out faster.</small></div>' +
      '<div class="err" id="cp-err" role="alert"></div></form>' +
      '<div class="dr-f"><button type="submit" form="cp-form" class="btn block big" id="cp-go">' + ic('chat', 18) + ' Send complaint</button></div>';
  }
  function openHelp(step, no) {
    S.help = step || 'list'; S.helpDone = null;
    if (no) S.helpOrder = no;
    if (S.help === 'new' && !AD.acct.me()) { needLogin('help-new', 'Log in to raise a complaint about your order.'); return; }
    if (S.drawer === 'help') renderDrawer(); else openDrawer('help');
  }
  let cpBusy = false;
  async function sendComplaint() {
    if (cpBusy) return;
    const me = AD.acct.me();
    if (!me) { needLogin('help-new', 'Please log in again to send your complaint.'); return; }
    const err = $('#cp-err'), o = AD.db.getOrder($('#cp-order').value);
    const ti = $('input[name="cp-type"]:checked'), wi = $('input[name="cp-want"]:checked'), t = ti ? CMP_TYPES[+ti.value] : null;
    const items = $$('input[name="cp-it"]:checked').map(x => o && o.lines[+x.value]).filter(Boolean).map(l => ({ pid: l.pid, name: l.name, label: l.label, qty: l.qty, vi: l.vi }));
    const msg = $('#cp-msg').value.trim();
    const errs = [];
    if (!o) errs.push('choose the order');
    if (!t) errs.push('choose what went wrong');
    if (t && t[2] && !items.length) errs.push('tick the items that had the problem');
    if (msg.length < 10) errs.push('tell us what happened in a few words');
    $('#cp-msg').setAttribute('aria-invalid', msg.length < 10 ? 'true' : 'false');
    if (errs.length) { err.textContent = 'Please ' + errs.join(', ') + '.'; (!t ? $('#cp-type-fs') : t[2] && !items.length ? $('#cp-items-fs') : $('#cp-msg')).scrollIntoView({ block: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' }); return; }
    const c = { orderNo: o.no, type: t[0], want: wi ? wi.value : '', items, msg, photo: S.cpPhoto || '' };
    const go = $('#cp-go'), was = go.innerHTML;
    cpBusy = true; go.disabled = true; go.textContent = 'Sending…'; err.textContent = '';
    try {
      let saved;
      if (AD.cloud.on) saved = await AD.cloud.raiseComplaint(c, o);
      else {
        saved = Object.assign(c, {
          no: AD.db.nextNo('CMP'), id: AD.uid(), date: new Date().toISOString(),
          customer: { name: o.customer.name, phone: o.customer.phone, account: me.mobile },
          status: 'Open', reply: '', history: [{ s: 'Open', at: Date.now() }]
        });
        AD.db.addComplaint(saved);
      }
      S.cpPhoto = ''; S.help = 'list'; S.helpDone = saved.no;
      renderDrawer();
      AD.ui.toast('Complaint ' + saved.no + ' sent to the shop');
    } catch (e) {
      go.disabled = false; go.innerHTML = was; err.textContent = e.message || 'Could not send the complaint. Please try again.';
    } finally { cpBusy = false; }
  }

  function billBox(tt, s) {
    const t = tt.t;
    const r = (a, b, cls) => '<div class="r ' + (cls || '') + '"><span>' + a + '</span><span>' + b + '</span></div>';
    return '<div class="box bill-d"><h3>Bill details</h3>' +
      r('Items total (MRP)', '<s>' + inr(t.mrpTotal) + '</s>') +
      (t.mrpTotal > t.gross ? r('Product discount', '−' + inr(t.mrpTotal - t.gross, 0), 'green') : '') +
      r('Subtotal', inr(t.subtotal, 2)) +
      '<div class="gstb">' + r('Taxable value', inr(t.taxable, 2)) +
      (t.inter ? r('IGST (included, inter-state)', inr(t.igst, 2)) : r('CGST (included)', inr(t.cgst, 2)) + r('SGST (included)', inr(t.sgst, 2))) + '</div>' +
      r('Delivery charge', tt.fee ? inr(tt.fee) : '<s>' + inr(tt.z.fee) + '</s> <b class="green">FREE</b>') +
      (t.roundOff ? r('Round off', inr(t.roundOff, 2)) : '') +
      r('Grand total', inr(t.total), 'grand') + '</div>';
  }
  function renderDrawer() {
    const d = $('#drawer'); if (!d) return;
    const s = cfg();
    if (S.drawer === 'track') { renderTrack(d); return; }
    if (S.drawer === 'account') { accountDrawer(d); return; }
    if (S.drawer === 'help') { if (S.help === 'new') helpForm(d); else helpList(d); return; }
    if (S.step === 'checkout' && !AD.acct.me()) S.step = 'cart';      /* logged out (e.g. in another tab): back to the cart */
    if (S.drawer === 'cats') {
      const ps = AD.db.products();
      d.innerHTML = '<div class="dr-h"><h2>Shop by category</h2>' + closeBtn + '</div><div class="dr-b">' +
        [{ id: 'all', name: 'All products', icon: 'grid', color: '#15803D', tint: '#dcfce7' }].concat(AD.CATEGORIES).map(c =>
          '<button type="button" class="cat-row ' + (S.cat === c.id ? 'on' : '') + '" data-act="set-cat" data-cat="' + c.id + '" style="--c:' + c.color + ';--t:' + c.tint + '"><span class="ci">' + ic(c.icon, 20) + '</span><b>' + esc(c.name) + '</b><small>' + (c.id === 'all' ? ps.length : ps.filter(p => p.cat === c.id).length) + '</small></button>').join('') +
        '</div>';
      return;
    }
    const tt = cartTotals(), t = tt.t;
    if (S.step === 'done') {
      const o = AD.db.getOrder(S.lastOrder);
      if (!o) { S.step = 'cart'; return renderDrawer(); }
      d.innerHTML = '<div class="dr-h"><h2>Order placed</h2>' + closeBtn + '</div><div class="dr-b">' +
        '<div class="box done">' + AD.TICK + '<h3>Thank you, ' + esc(o.customer.name.split(' ')[0]) + '!</h3>' +
        '<p>Order <b>' + esc(o.no) + '</b>' + testPill(o) + ' is confirmed and should reach you ' + esc((o.delivery && o.delivery.etaLong) || 'in about ' + s.etaMins + ' minutes') + '.</p></div>' +
        '<div class="box rcpt"><h3>Receipt</h3>' + o.t.rows.map(r => '<div class="r"><span>' + esc(r.name) + ' <small>' + esc(r.label) + ' × ' + esc(r.qty) + '</small></span><span>' + inr(r.gross) + '</span></div>').join('') +
        '<div class="r"><span>Taxable value</span><span>' + inr(o.t.taxable, 2) + '</span></div>' +
        '<div class="r"><span>' + (o.t.inter ? 'IGST' : 'CGST + SGST') + ' (included)</span><span>' + inr(o.t.tax, 2) + '</span></div>' +
        '<div class="r"><span>Delivery</span><span>' + (o.t.extra ? inr(o.t.extra) : 'FREE') + '</span></div>' +
        '<div class="r grand"><span>Total to pay</span><span>' + inr(o.t.total) + '</span></div>' +
        '<div class="r"><span>Payment</span><span>' + esc(AD.invoice.modeName(o.payment.mode) + AD.invoice.whenPaid(o)) + '</span></div>' +
        '<p class="mut sm">Deliver to: ' + esc(o.customer.address) + ' · ' + esc(o.customer.phone) + '</p></div>' +
        payBox(o) +
        '<button type="button" class="btn block big tk-go" data-act="trk-open" data-no="' + esc(o.no) + '">' + ic('truck', 20) + ' Track your order live</button>' +
        '<div class="row2"><button type="button" class="btn ghost" data-act="print-order">' + ic('printer', 18) + ' Print receipt</button><button type="button" class="btn ghost" data-act="close-drawer">Continue shopping</button></div>' +
        '</div>';
      return;
    }
    if (S.step === 'checkout' && tt.lines.length) {
      /* the account's own name, mobile and saved address (never another customer's details left on this device) */
      const me = AD.acct.me(), sav = AD.db.get('customer', {});
      const cu = Object.assign({}, me && me.addr ? me.addr : (me && sav.phone === me.mobile ? sav : {}), me ? { name: me.name, phone: me.mobile } : {});
      const pin0 = AD.db.get('custPin', '') || cu.pin || '', same = cu.pin === pin0;
      /* the city/area picked in the delivery popup wins, then the last order's, then the pincode's best guess */
      const sv = AD.db.get('custCity', null), svOk = !!(sv && sv.pin === pin0 && sv.city);
      const lk0 = AD.pinLookup(pin0) || {}, st0 = (same && cu.state) || lk0.state || '';
      const city0 = (svOk && sv.city) || (same && cu.city) || lk0.city || '';
      const area0 = (svOk && sv.area) || (same && cu.city === city0 && cu.area) || (city0 === lk0.city ? lk0.area : AD.pinArea(pin0, city0)) || '';
      const areaTyped = !!city0 && (AD.isOtherArea(city0, area0) || !(AD.AREAS[city0] || []).length);
      const upiOn = AD.upi.on(); if (S.pay === 'UPI-Online' && !upiOn) S.pay = 'UPI';
      const pays = (upiOn ? [['UPI-Online', 'qr', 'Pay now by UPI', 'GPay, PhonePe, Paytm or any UPI app']] : []).concat([['UPI', 'phone', 'UPI at the door', 'Scan & pay when it arrives'], ['COD', 'cash', 'Cash on Delivery', 'Pay the rider in cash'], ['Card', 'card', 'Card', 'Debit / credit card on delivery']]);
      d.innerHTML = '<div class="dr-h"><button type="button" class="icon-btn" data-act="to-cart" aria-label="Back to cart">' + ic('arrowLeft') + '</button><h2>Checkout</h2>' + closeBtn + '</div>' +
        '<form class="dr-b" id="co-form" data-submit="place-order" novalidate>' +
        (me ? '<div class="box co-who"><span class="av">' + esc(initials(me.name)) + '</span><span><small>Ordering as</small><b>' + esc(me.name) + ' · +91 ' + esc(me.mobile) + '</b></span><button type="button" class="link" data-act="cust-logout">Not you?</button></div>' : '') +
        '<div class="box form"><h3>Delivery details</h3>' +
        '<label class="f">Full name<input class="in" id="co-name" autocomplete="name" value="' + esc(cu.name || '') + '" required></label>' +
        '<label class="f">Mobile number<span class="ph"><span>+91</span><input class="in" id="co-phone" inputmode="numeric" autocomplete="tel-national" maxlength="10" placeholder="10-digit mobile" value="' + esc(cu.phone || '') + '" data-input="digits" required></span></label>' +
        '<label class="f">Email <small>(optional: we email your bill here)</small><input class="in" id="co-email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" value="' + esc((AD.acct.me() || {}).email || '') + '"></label>' +
        '<label class="f">Pincode<input class="in" id="co-pin" inputmode="numeric" autocomplete="postal-code" maxlength="6" placeholder="6-digit pincode, anywhere in India" value="' + esc(pin0) + '" data-input="co-pin" required></label>' +
        '<div class="pin-res" id="co-zone" role="status">' + zoneNote(tt) + '</div>' +
        '<div class="co-sc"><label class="f">State / UT<select class="in" id="co-state" autocomplete="address-level1" data-change="co-state" required>' + stateOpts(st0) + '</select></label>' +
        '<label class="f">City<select class="in" id="co-city" data-change="co-city" required>' + cityOpts(st0, city0) + '</select></label></div>' +
        '<label class="f" id="co-city-ow"' + (otherCity(st0, city0) ? '' : ' hidden') + '>Your city / town<input class="in" id="co-city-o" autocomplete="address-level2" placeholder="Type your city or town" value="' + esc(otherCity(st0, city0) ? city0 : '') + '"></label>' +
        '<label class="f">Area / locality<select class="in" id="co-area" data-change="co-area" required>' + AD.areaOptions(city0, area0) + '</select></label>' +
        '<label class="f" id="co-area-ow"' + (areaTyped ? '' : ' hidden') + '>Your area / locality<input class="in" id="co-area-o" data-input="co-area-o" autocomplete="address-level3" placeholder="e.g. Shastri Nagar, near bus stand" value="' + esc(areaTyped && AD.isOtherArea(city0, area0) ? area0 : '') + '"></label>' +
        '<label class="f">Delivery address<textarea class="in" id="co-addr" rows="3" autocomplete="street-address" placeholder="House / flat no., building, street, landmark" required>' + esc(cu.address || '') + '</textarea></label></div>' +
        '<fieldset class="box"><legend>Payment mode</legend><div class="pays">' + pays.map(p =>
          '<label class="pay ' + (S.pay === p[0] ? 'on' : '') + '"><input type="radio" name="pay" value="' + p[0] + '" data-change="pay"' + (S.pay === p[0] ? ' checked' : '') + '>' + ic(p[1], 22) + '<span><b>' + p[2] + '</b><small>' + p[3] + '</small></span></label>').join('') +
        '</div><p class="mut sm" id="pay-note">' + payNote() + '</p></fieldset>' +
        '<div class="box" id="co-sum">' + coSum(tt) + '</div>' +
        '<div class="err" id="co-err" role="alert"></div></form>' +
        '<div class="dr-f"><button type="submit" form="co-form" class="btn block big" id="co-go">Place order · ' + inr(t.total) + '</button></div>';
      coZone();   /* the area filled in from the last order counts too */
      return;
    }
    S.step = 'cart';
    if (!tt.lines.length) {
      d.innerHTML = '<div class="dr-h"><h2>My cart</h2>' + closeBtn + '</div><div class="dr-b"><div class="box empty-c">' + AD.BASKET + '' +
        '<h3>Your cart is empty</h3><p>Add fresh vegetables, atta, dals and more. ' + esc(etaHead(tt.z)) + ' to ' + esc(where(tt.z)) + '.</p><button type="button" class="btn" data-act="close-drawer">Start shopping</button></div>' + recentOrders() + '</div>';
      return;
    }
    const z = tt.z, left = Math.max(0, z.freeAbove - tt.sub), pct = z.freeAbove > 0 ? Math.min(100, tt.sub / z.freeAbove * 100) : 100;
    d.innerHTML = '<div class="dr-h"><h2>My cart</h2>' + closeBtn + '</div><div class="dr-b">' +
      '<div class="box eta-b">' + ic(z.zone === 'local' ? 'clock' : 'truck', 22) + '<div><b>' + esc(etaHead(z)) + '</b><small>To ' + esc(where(z)) + ' ' + esc(z.pin) + ' · ' + tt.lines.reduce((a, l) => a + l.qty, 0) + ' items</small>' + promiseTxt(z) + '</div>' +
      '<button type="button" class="btn ghost sm" data-act="loc">Change</button></div>' +
      heldBox(tt) +
      '<div class="box fd"><div>' + (left > 0 ? 'Add <b>' + inr(left) + '</b> more for <b>free delivery</b>' : ic('check', 16) + ' <b>Yay! You get free delivery</b>') + '</div>' +
      '<div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="box items sw">' + tt.lines.map(l =>
        '<div class="ci-row" data-id="' + l.pid + '" data-vi="' + l.vi + '">' + AD.img(l._p) + '<div class="ci-t"><button type="button" class="ci-name" data-act="pd-open" data-id="' + l.pid + '" aria-label="Details of ' + esc(l.name) + '">' + esc(l.name) + '</button><small>' + esc(l.label) + (AD.isExpired(l._p) ? ' · <b class="red">Expired: please remove</b>' : '') + '</small>' +
        '<span><b>' + inr(l.price * l.qty) + '</b>' + (l.mrp > l.price ? ' <s>' + inr(l.mrp * l.qty) + '</s>' : '') + '</span></div>' +
        '<div class="step"><button type="button" data-act="dec" data-id="' + l.pid + '" data-vi="' + l.vi + '" aria-label="Remove one ' + esc(l.name) + '">' + ic('minus', 16) + '</button><span>' + l.qty + '</span>' +
        '<button type="button" data-act="inc" data-id="' + l.pid + '" data-vi="' + l.vi + '" aria-label="Add one ' + esc(l.name) + '">' + ic('plus', 16) + '</button></div></div>').join('') + '<small class="mut sw-hint">Swipe an item left to remove it</small></div>' +
      billBox(tt, s) + '<p class="mut sm">Prices include GST. Fresh produce is GST-free.</p>' + recentOrders() + '</div>' +
      '<div class="dr-f">' + (t.savings > 0 ? '<div class="saved">' + ic('tag', 16) + '<span>You save <b data-save="' + t.savings + '">' + inr(t.savings) + '</b> on this order</span></div>' : '') +
      '<button type="button" class="btn block big split" data-act="to-checkout"' + (tt.held.length ? ' disabled' : '') + '><span><b>' + inr(t.total) + '</b><small>TOTAL</small></span><span>Proceed to checkout ' + ic('arrowRight', 18) + '</span></button></div>';
    if (AD.fx) AD.fx.cartDrawn(d, pct);
  }
  function heldBox(tt) {
    if (!tt.held.length) return '';
    return '<div class="box held" role="alert">' + ic('alert', 20) + '<div><b>' + tt.held.length + ' vegetable item' + (tt.held.length > 1 ? 's' : '') + ' can’t be sent to ' + esc(tt.z.state) + ', India</b>' +
      '<small>Fresh vegetables are delivered only within ' + esc(cfg().city) + ': ' + esc(tt.held.map(l => l.name).join(', ')) + '.</small>' +
      '<button type="button" class="btn sm" data-act="drop-held">Remove ' + (tt.held.length > 1 ? 'them' : 'it') + ' and continue</button></div></div>';
  }
  /* the shop's promise for its own city: late = free (js/track.js) */
  function promiseTxt(z) {
    const n = T.lateMinsFor(z);
    const cap = T.lateMax();
    return (z.startAt ? '<small class="promise">' + ic('clock', 12) + ' We’re closed now. Your ' + esc(z.mins) + ' minutes start when we open at ' + esc(AD.clockText(z.startAt)) + '.</small>' : '') + (n ? '<small class="green promise">' + ic('tag', 12) + ' Not with you ' + (z.startAt ? 'within ' + n + ' minutes of opening' : 'in ' + n + ' minutes') + '? ' + (cap ? 'Your order is free, up to ' + inr(cap) + '.' : 'The whole order is free.') + '</small>' : '');
  }
  function zoneNote(tt) {
    const z = tt.z;
    return '<span class="zn ' + z.zone + '">' + ic('pin', 14) + ' <span><b>' + esc(where(z)) + '</b><br>' + (z.zone === 'local' ? 'Express delivery' : esc(z.label)) +
      ' · arrives ' + esc(z.etaLong) + ' · ' + (tt.fee ? inr(tt.fee) + ' delivery' : 'free delivery') + promiseTxt(z) + '</span></span>';
  }
  function coSum(tt) {
    const t = tt.t;
    return '<div class="r"><span>' + tt.lines.length + ' products · ' + tt.lines.reduce((a, l) => a + l.qty, 0) + ' items</span><span>' + inr(t.subtotal) + '</span></div>' +
      '<div class="r"><span>Delivery to ' + esc(where(tt.z)) + '</span><span>' + (tt.fee ? inr(tt.fee) : 'FREE') + '</span></div>' +
      '<div class="r"><span>GST included</span><span>' + (t.inter ? 'IGST ' : 'CGST + SGST ') + inr(t.tax, 2) + '</span></div>' +
      '<div class="r grand"><span>To pay</span><span>' + inr(t.total) + '</span></div>';
  }
  /* ---- state + city pickers ---- */
  const otherCity = AD.isOtherCity, stateOpts = AD.stateOptions, cityOpts = AD.cityOptions;
  function setCityUI(st, city, area) {
    const cs = $('#co-city'); if (!cs) return;
    cs.innerHTML = cityOpts(st, city);
    const oth = otherCity(st, city), w = $('#co-city-ow');
    w.hidden = !oth; $('#co-city-o').value = oth ? city : '';
    setAreaUI(city, area || '');
  }
  /* area / locality: a list for the larger cities, a text box for everywhere else */
  function setAreaUI(city, area) {
    const as = $('#co-area'); if (!as) return;
    as.innerHTML = AD.areaOptions(city, area);
    const typed = as.value === '__other';
    $('#co-area-ow').hidden = !typed; $('#co-area-o').value = typed && AD.isOtherArea(city, area) ? area : '';
  }
  const coCity = () => { const v = $('#co-city').value; return v === '__other' ? $('#co-city-o').value.trim() : v; };
  const coArea = () => { const v = $('#co-area').value; return v === '__other' ? $('#co-area-o').value.trim() : v; };
  /* the area chosen at checkout can change the zone (a far village inside a city pincode), so it is saved as it is picked */
  function coSync() {
    const pin = $('#co-pin').value, city = coCity(), area = coArea(), c = AD.db.get('custCity', null);
    if (pin.length !== 6 || !city || AD.db.get('custPin', '') !== pin || (c && c.pin === pin && c.city === city && c.area === area)) return;
    const was = zone().zone; AD.db.set('custCity', { pin, city, area });
    if (zone().zone !== was) zoneChanged();
  }
  function zoneChanged() { const b = $('.loc'); if (b) b.innerHTML = locInner(); renderGrid(); updateCartUI(); }
  /* delivery note under the pincode: zone, fresh-item hold, and a warning if the chosen state does not match the pincode */
  function coZone() {
    const out = $('#co-zone'); if (!out) return;
    coSync();
    const v = $('#co-pin').value, pst = AD.pinState(v), st = $('#co-state').value;
    if (v.length < 6) { out.className = 'pin-res'; out.innerHTML = ''; return; }
    if (!pst) { out.className = 'pin-res bad'; out.textContent = v + ' is not a valid Indian pincode.'; return; }
    const tt = cartTotals();
    out.className = 'pin-res'; out.innerHTML = zoneNote(tt) +
      (st && st !== pst ? '<span class="zn bad">' + ic('alert', 14) + ' Pincode ' + esc(v) + ' is in ' + esc(pst) + ', not ' + esc(st) + '. Please check the pincode or the state.</span>' : '') +
      (tt.held.length ? '<span class="zn bad">' + ic('alert', 14) + ' ' + esc(tt.held.map(l => l.name).join(', ')) + ' can only be delivered in ' + esc(cfg().city) + '. Go back to the cart to remove ' + (tt.held.length > 1 ? 'them' : 'it') + '.</span>' : '');
    $('#co-sum').innerHTML = coSum(tt);
    $('#co-go').textContent = 'Place order · ' + inr(tt.t.total);
  }
  /* checkout pincode typed: fill state + city, re-price delivery and GST without redrawing the form */
  function coPin(el) {
    const v = el.value.replace(/\D/g, ''); if (v !== el.value) el.value = v;
    const pst = v.length === 6 ? AD.pinState(v) : '';
    if (pst) {
      setPin(v);
      const ss = $('#co-state'), lk = AD.pinLookup(v), guess = lk.city, cur = coCity();
      /* a pincode listed under a known town decides the city; the 3-digit prefix is only a guess for unlisted ones */
      const exact = AD.PIN_CITY[v];
      const curFits = !!AD.pinArea(v, cur) || (!exact && (AD.CITIES[pst] || []).some(c => c.name === cur && v.startsWith(c.pre)));
      if (ss.value !== pst) { ss.value = pst; setCityUI(pst, guess, lk.area); }
      else if (!cur || (!curFits && guess && !otherCity(pst, cur))) setCityUI(pst, guess, lk.area);
      else {
        /* same city: move the area to the one with this pincode, unless the customer typed or picked a matching one */
        const city = coCity(), byPin = AD.pinArea(v, city), curA = coArea();
        const curAFits = (AD.AREAS[city] || []).some(a => a.name === curA && a.pin === v);
        if (byPin && !curAFits) setAreaUI(city, byPin);
      }
    }
    coZone();
  }
  function setPin(v) {
    if (AD.db.get('custPin', '') === v) return;
    AD.db.set('custPin', v);
    zoneChanged();
  }

  function placeOrder() {
    if (!AD.acct.me()) { needLogin('checkout', 'Please log in again to place your order.'); return; }
    const name = AD.personName($('#co-name').value), phone = $('#co-phone').value.replace(/\D/g, ''), address = $('#co-addr').value.trim();
    const pin = $('#co-pin').value.replace(/\D/g, '');
    const email = ($('#co-email') ? $('#co-email').value : '').trim().toLowerCase(), emailBad = !!email && !AD.invoice.EMAIL_RE.test(email);
    const state = $('#co-state').value, city = coCity(), area = coArea();
    const pinOk = /^\d{6}$/.test(pin), z = pinOk ? AD.deliveryZone(pin, cfg(), area) : null;
    const errs = [];
    const flag = (id, bad) => $(id).setAttribute('aria-invalid', bad ? 'true' : 'false');
    flag('#co-name', !name); flag('#co-phone', !/^[6-9]\d{9}$/.test(phone)); flag('#co-pin', !z);
    flag('#co-state', !state || (z && state !== z.state)); flag('#co-city', !city); flag('#co-city-o', $('#co-city').value === '__other' && !city); flag('#co-addr', address.length < 8);
    if (!name) errs.push('enter your full name (' + AD.NAME_HELP + ')');
    if (!/^[6-9]\d{9}$/.test(phone)) errs.push('enter a valid 10-digit mobile number');
    if (emailBad) errs.push('check your email address, or leave it empty');
    if ($('#co-email')) flag('#co-email', emailBad);
    if (!pinOk) errs.push('enter your 6-digit pincode');
    else if (!z) errs.push('check your pincode: ' + pin + ' is not a valid Indian pincode');
    if (!state) errs.push('select your state');
    else if (z && state !== z.state) errs.push('check the state: pincode ' + pin + ' is in ' + z.state + ', not ' + state);
    if (!city) errs.push('select your city');
    else if (!area) errs.push('select or type your area / locality');
    flag('#co-area', !!city && !area && $('#co-area').value !== '__other'); flag('#co-area-o', !!city && !area && $('#co-area').value === '__other');
    if (address.length < 8) errs.push('enter your complete delivery address');
    const err = $('#co-err');
    if (errs.length) { err.textContent = 'Please ' + errs.join(', ') + '.'; const f = $('[aria-invalid="true"]'); if (f) f.focus(); return; }
    setPin(pin); coSync();
    const tt = cartTotals(); if (!tt.lines.length) return;
    if (tt.held.length) { err.textContent = tt.held.map(l => l.name).join(', ') + ' can be delivered only within ' + cfg().city + '. Go back to the cart to remove ' + (tt.held.length > 1 ? 'them' : 'it') + '.'; return; }
    const old = tt.lines.filter(l => AD.isExpired(l._p));
    if (old.length) { err.textContent = old.map(l => l.name).join(', ') + (old.length > 1 ? ' have' : ' has') + ' expired and can’t be sold. Go back to the cart to remove ' + (old.length > 1 ? 'them' : 'it') + '.'; return; }
    const short = AD.db.stockShortfall(tt.plain);
    if (short.length) { err.textContent = 'Stock just changed: ' + short.map(x => x.name + ' (' + num(x.have) + ' ' + x.unit + ' left)').join(', ') + '. Please update your cart.'; return; }
    const order = {
      id: AD.uid(), no: AD.cloud.on ? null : AD.db.nextNo('ORD'), date: new Date().toISOString(), kind: 'order', source: 'Online',
      customer: { name, phone, email, address: address + ', ' + area + ', ' + city + ', ' + z.state + ', India – ' + pin, pincode: pin, area, city, state: z.state, street: address, account: AD.acct.me().mobile }, lines: tt.plain, t: tt.t,
      payment: S.pay === 'UPI-Online' && AD.upi.on() ? { mode: 'UPI-Online', status: 'Awaiting', amount: tt.t.total } : { mode: S.pay === 'UPI-Online' ? 'UPI' : S.pay },
      delivery: { zone: z.zone, label: z.zone === 'local' ? 'Express · ' + cfg().city : z.label, eta: z.eta, etaLong: z.etaLong, ...(z.startAt ? { startAt: z.startAt } : {}) },
      promise: T.promiseFor(z),   /* late city order = free, up to the limit (js/track.js) */
      status: 'Pending', history: [{ s: 'Pending', at: Date.now() }], invoiceNo: null
    };
    if (AD.cloud.on) {
      const go = $('#co-go'), was = go.textContent;
      go.disabled = true; go.textContent = 'Placing your order…'; err.textContent = '';
      AD.cloud.placeOrder(order).then(saved => orderDone(saved, { name, phone, address, pin, area, city, state: z.state }),
        e => { go.disabled = false; go.textContent = was; err.textContent = e.message; });
      return;
    }
    AD.db.adjustStock(tt.plain, -1);
    AD.db.addOrder(order);
    orderDone(order, { name, phone, address, pin, area, city, state: z.state });
  }
  function orderDone(order, cu) {
    const { name, phone, address, pin, area, city } = cu, z = { state: cu.state };
    AD.db.set('myOrders', [order.no].concat(AD.db.get('myOrders', [])).slice(0, 10));
    AD.db.set('customer', { name, phone, address, pin, area, city, state: z.state });
    if (AD.acct.me()) AD.acct.update({ addr: { pin, state: z.state, city, area, address } });   /* remember the address in the account */
    AD.db.set('custCity', { pin, city, area });
    AD.db.set('custPin', pin);
    AD.db.set('cart', []);
    S.step = 'done'; S.lastOrder = order.no;
    renderDrawer(); updateCartUI(); renderGrid(); refreshLive();
    AD.ui.toast('Order ' + order.no + ' placed successfully');
    /* live mode: the bill goes to the customer's email and mobile by itself (netlify/functions/send-bill.mjs) */
    if (AD.cloud.on) AD.invoice.autoSend('orders', order).then(r => { const s = AD.invoice.sendSummary(r, true); if (s && !s.warn) AD.ui.toast(s.msg); });
  }

  function locModal() {
    const s = cfg(), saved = AD.db.get('custPin', '');
    const m = AD.ui.modal({
      title: 'Delivery location',
      body: '<p>We deliver to every pincode in India from our store in ' + esc(s.city) + '.</p>' +
        '<table class="zt"><tr><th>Where</th><th>Arrives</th><th>Delivery</th></tr>' +
        '<tr><td>' + esc(s.city) + '</td><td>' + esc(s.etaMins) + ' mins</td><td>' + inr(s.deliveryFee) + ', free above ' + inr(s.freeAbove) + '</td></tr>' +
        '<tr><td>Rest of ' + esc(s.state) + '</td><td>' + esc(s.stateEta) + '</td><td>' + inr(s.stateFee) + ', free above ' + inr(s.stateFreeAbove) + '</td></tr>' +
        '<tr><td>Rest of India</td><td>' + esc(s.indiaEta) + '</td><td>' + inr(s.indiaFee) + ', free above ' + inr(s.indiaFreeAbove) + '</td></tr></table>' +
        (s.perishLocal ? '<p class="mut sm">Fresh vegetables are delivered only within ' + esc(s.city) + ' so they arrive fresh. Fruits, dairy and everything else ship all over India.</p>' : '') +
        '<label class="f">Your pincode<input id="pin-in" class="in" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="6" value="' + esc(saved) + '" placeholder="6-digit pincode, e.g. 560001" data-input="digits" autofocus></label>' +
        '<div id="pin-place" class="pin-place" aria-live="polite"></div>' +
        '<div class="co-sc" id="pin-sc" hidden><label class="f">State / UT<select id="pin-st" class="in" disabled title="Set from your pincode"></select></label>' +
        '<label class="f">City<select id="pin-city" class="in"></select></label></div>' +
        '<label class="f" id="pin-cow" hidden>Your city / town<input id="pin-co" class="in" placeholder="Type your city or town"></label>' +
        '<label class="f" id="pin-aw" hidden>Area / locality<select id="pin-area" class="in"></select></label>' +
        '<label class="f" id="pin-aow" hidden>Your area / locality<input id="pin-ao" class="in" placeholder="Type your area or locality"></label>' +
        '<div id="pin-res" class="pin-res" role="status"></div>' +
        '<details class="states" id="pin-states"><summary>' + ic('pin', 14) + ' We deliver to all ' + AD.STATES.length + ' states and ' + AD.UTS.length + ' union territories of India</summary>' +
        '<h4>States</h4><ul>' + AD.STATES.map(n => '<li data-st="' + esc(n) + '">' + esc(n) + '</li>').join('') + '</ul>' +
        '<h4>Union territories</h4><ul>' + AD.UTS.map(n => '<li data-st="' + esc(n) + '">' + esc(n) + '</li>').join('') + '</ul></details>',
      foot: '<button type="button" class="btn ghost" data-close>Close</button><button type="button" class="btn" id="pin-chk">Check delivery</button>'
    });
    /* as soon as 6 digits are in, name the state + India and light it up in the list */
    const detect = () => {
      const v = m.el.querySelector('#pin-in').value.replace(/\D/g, ''), pl = m.el.querySelector('#pin-place');
      const st = v.length === 6 ? AD.pinState(v) : '';
      pl.innerHTML = st ? ic('pin', 14) + ' <b>' + esc(st) + ', India</b> <small>' + (AD.isUT(st) ? 'Union territory' : 'State') + '</small>' : '';
      m.el.querySelectorAll('#pin-states li').forEach(li => li.classList.toggle('on', li.dataset.st === st));
      if (st) m.el.querySelector('#pin-states').open = true;
      /* state + city dropdowns: state follows the pincode, city is pre-picked and can be changed */
      const q = sel => m.el.querySelector(sel);
      const sc = q('#pin-sc'), cs = q('#pin-city'), lk = st ? AD.pinLookup(v) : null;
      sc.hidden = !st; q('#pin-aw').hidden = !st;
      if (st && sc.dataset.pin !== v) {
        sc.dataset.pin = v;
        q('#pin-st').innerHTML = AD.stateOptions(st);
        cs.innerHTML = AD.cityOptions(st, lk.city);
        const oth = AD.isOtherCity(st, lk.city); q('#pin-cow').hidden = !oth; q('#pin-co').value = oth ? lk.city : '';
        areaUI(oth ? '__typed' : lk.city, lk.area);
      }
      if (!st) { q('#pin-cow').hidden = true; q('#pin-aow').hidden = true; }
    };
    /* area / locality dropdown under the city: a list for the larger cities, a text box elsewhere */
    const areaUI = (city, area) => {
      const as = m.el.querySelector('#pin-area');
      as.innerHTML = AD.areaOptions(city, area);
      const typed = as.value === '__other';
      m.el.querySelector('#pin-aow').hidden = !typed; m.el.querySelector('#pin-ao').value = typed && AD.isOtherArea(city, area) ? area : '';
    };
    const curCity = () => { const cs = m.el.querySelector('#pin-city'); return cs.value === '__other' ? m.el.querySelector('#pin-co').value.trim() : cs.value; };
    const curArea = () => { const as = m.el.querySelector('#pin-area'); return as.value === '__other' ? m.el.querySelector('#pin-ao').value.trim() : as.value; };
    const remember = () => {
      const v = m.el.querySelector('#pin-in').value.replace(/\D/g, ''), c = curCity();
      if (!AD.pinState(v) || !c) return;
      AD.db.set('custCity', { pin: v, city: c, area: curArea() });
      if (AD.db.get('custPin', '') === v) zoneChanged();
      const out = m.el.querySelector('#pin-res'); if (out.textContent) check();
    };
    m.el.querySelector('#pin-city').addEventListener('change', () => {
      const cs = m.el.querySelector('#pin-city'), o = cs.value === '__other', v = m.el.querySelector('#pin-in').value;
      m.el.querySelector('#pin-cow').hidden = !o;
      areaUI(o ? '__typed' : cs.value, o ? '' : AD.pinArea(v, cs.value));
      remember();
      if (o) m.el.querySelector('#pin-co').focus();
    });
    m.el.querySelector('#pin-co').addEventListener('input', remember);
    m.el.querySelector('#pin-area').addEventListener('change', () => {
      const o = m.el.querySelector('#pin-area').value === '__other';
      m.el.querySelector('#pin-aow').hidden = !o;
      remember();
      if (o) m.el.querySelector('#pin-ao').focus();
    });
    m.el.querySelector('#pin-ao').addEventListener('input', remember);
    m.el.querySelector('#pin-in').addEventListener('input', detect);
    detect();
    const check = () => {
      detect();
      const v = m.el.querySelector('#pin-in').value.trim(), out = m.el.querySelector('#pin-res');
      if (!/^\d{6}$/.test(v)) { out.className = 'pin-res bad'; out.textContent = 'Enter a 6-digit pincode.'; return; }
      const z = AD.deliveryZone(v, s);
      if (!z) { out.className = 'pin-res bad'; out.textContent = v + ' is not a valid Indian pincode. Please check it.'; return; }
      const chosen = curCity(), area = curArea();
      if (chosen) AD.db.set('custCity', { pin: v, city: chosen, area });
      setPin(v); zoneChanged();
      const zz = AD.deliveryZone(v, s);
      out.className = 'pin-res good';
      out.textContent = 'Yes, we deliver to ' + v + ', ' + (area ? area + ', ' : '') + where(zz) + ', ' + z.etaLong + '. Delivery ' + inr(z.fee) + (z.freeAbove ? ', free on orders above ' + inr(z.freeAbove) : '') + '.' +
        (z.perishOk ? '' : ' Fresh vegetables are not available at this pincode.');
      if (S.drawer && S.step === 'cart') renderDrawer();
    };
    m.el.querySelector('#pin-chk').addEventListener('click', check);
    m.el.querySelector('#pin-in').addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
  }

  /* live refresh when prices / stock change (same tab or another tab) */
  function refreshLive() {
    const r = $('#rates'); if (r) r.innerHTML = rates();
    const o = $('#offers'); if (o) o.outerHTML = offers();
    const t = $('#ctiles'); if (t) t.outerHTML = catTiles();
    renderPills();
  }
  function refresh() {
    if (!$('#grid')) return;
    renderGrid(); refreshLive(); refreshAcctUI();
    /* don't redraw a form the customer is filling in (checkout, or a complaint) */
    if (S.drawer && S.step !== 'checkout' && !(S.drawer === 'help' && S.help === 'new')) renderDrawer();
  }

  /* ---------------- actions ---------------- */
  Object.assign(AD.actions, {
    'go-home': (el, e) => { if (e) e.preventDefault(); closeDrawer(); if (location.hash && location.hash !== '#home') { location.hash = '#home'; return; } window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }); },
    'loc': locModal,
    'open-cart': () => openDrawer('cart'),
    'open-cats': () => openDrawer('cats'),
    'close-drawer': () => closeDrawer(),
    'focus-search': () => { closeDrawer(); window.scrollTo({ top: 0 }); const q = $('#q'); if (q) q.focus(); },
    'scroll-shop': scrollToShop,
    'to-top': () => window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }),
    'set-cat': el => { closeDrawer(); setCat(el.dataset.cat); },
    'add': el => changeQty(el.dataset.id, +el.dataset.vi, 1),
    'inc': el => changeQty(el.dataset.id, +el.dataset.vi, 1),
    'dec': el => changeQty(el.dataset.id, +el.dataset.vi, -1),
    'drop-line': el => dropLine(el.dataset.id, +el.dataset.vi),
    'ac-pick': el => reveal(el.dataset.id),
    'ac-go': el => quickGo(el.dataset.go),
    'ac-add': el => { changeQty(el.dataset.id, +el.dataset.vi, 1); },
    'reset-filters': () => { S.q = ''; S.cat = 'all'; S.inStock = false; S.maxPrice = 0; S.sort = 'featured'; const q = $('#q'); if (q) q.value = ''; renderPills(); renderTools(); renderGrid(); },
    'to-checkout': () => {
      if (!AD.acct.me()) { needLogin('checkout', 'Log in or create a free account to place your order. Your cart is saved.'); return; }
      S.step = 'checkout'; renderDrawer(); setTimeout(() => { const f = $('#co-name'); if (f && !f.value) f.focus(); }, 30); },
    'to-cart': () => { S.step = 'cart'; renderDrawer(); },
    'print-order': el => { const o = AD.db.getOrder((el && el.dataset.no) || S.lastOrder); if (o) AD.invoice.print(Object.assign({}, o, { t: T.payable(o) }), 'thermal'); },
    'open-track': () => openTrack(null),
    'open-track-list': () => { S.trackNo = null; if (S.drawer === 'track') renderDrawer(); else openDrawer('track'); },
    /* customer accounts */
    'acct': () => { if (AD.acct.me()) openDrawer('account'); else authModal('login'); },
    'acct-orders': () => needLogin('orders', 'Log in to see your orders and track deliveries.'),
    'auth-tab': el => authTab(el.dataset.m, el.closest('.modal-w')),
    'cust-login': form => { custLogin(form); },
    'cust-register': form => { custRegister(form); },
    'pw-eye': el => { const i = el.parentNode.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; el.setAttribute('aria-label', i.type === 'password' ? 'Show password' : 'Hide password'); },
    'cust-logout': async () => {
      if (!(await AD.ui.confirm('Log out of your account on this device?', { ok: 'Log out' }))) return;
      AD.acct.logout();
      if (S.step === 'checkout') S.step = 'cart';
      closeDrawer(); refreshAcctUI();
      AD.ui.toast('You have been logged out');
    },
    'acct-save': () => {
      try { AD.acct.update({ name: $('#ap-name').value, email: $('#ap-email').value }); AD.ui.toast('Profile saved'); refreshAcctUI(); renderDrawer(); }
      catch (e) { $('#ap-err').textContent = e.message; }
    },
    'acct-pw': async () => {
      const err = $('#pp-err'); err.textContent = '';
      if ($('#pp-new').value !== $('#pp-new2').value) { err.textContent = 'The two new passwords don’t match.'; return; }
      try { await AD.acct.changePassword($('#pp-cur').value, $('#pp-new').value); AD.ui.toast('Password changed'); renderDrawer(); }
      catch (e) { err.textContent = e.message; }
    },
    /* help & complaints */
    'help': () => openHelp('list'),
    'help-new': el => openHelp('new', el && el.dataset.no),
    'help-login': () => needLogin('help', 'Log in to raise a complaint or see the shop’s replies.'),
    'help-send': () => { sendComplaint(); },
    'cp-order': el => {
      const o = AD.db.getOrder(el.value); if (!o) return;
      S.helpOrder = o.no; $('#cp-items').innerHTML = cmpItems(o);
    },
    'cp-type': el => {
      const t = CMP_TYPES[+el.value]; if (!t) return;
      $('#cp-items-h').textContent = t[2] ? 'Tick every item with the problem' : 'Optional';
      const nt = $('#cp-pk-note');
      if (nt) {
        nt.hidden = !PICKUP_TYPES.includes(t[0]);
        nt.querySelector('span').textContent = t[0] === 'Billing problem' ? 'Please keep your bill. The shop can send a delivery boy with a corrected bill and collect the old one.'
          : 'Please keep the item' + (t[0] === 'Wrong item sent' ? ' you received' : '') + ' and the bill. The shop can send a delivery boy to bring a replacement and collect it.';
      }
      $$('.cp-type').forEach(l => l.classList.toggle('on', l.querySelector('input').checked));
    },
    'cp-photo': el => {
      const f = el.files[0]; if (!f) return;
      if (!/^image\//.test(f.type)) { AD.ui.toast('Please choose a photo (JPG or PNG)', 'warn'); el.value = ''; return; }
      AD.resizeImage(f, 720).then(data => {
        S.cpPhoto = data;
        const im = $('#cp-prev'); if (!im) return;
        im.src = data; im.hidden = false; $('#cp-ph-x').hidden = false; $('#cp-ph-t').textContent = 'Change photo';
      }, () => AD.ui.toast('Could not read that photo. Try another one.', 'err'));
      el.value = '';
    },
    'cp-photo-x': () => { S.cpPhoto = ''; const im = $('#cp-prev'); im.hidden = true; im.removeAttribute('src'); $('#cp-ph-x').hidden = true; $('#cp-ph-t').textContent = 'Add a photo'; },
    'trk-open': el => openTrack(el.dataset.no),
    'order-again': el => orderAgain(el.dataset.no),
    'cust-cancel': el => { custCancel(el.dataset.no); },
    'upi-utr': form => { upiUtr(form); },
    'trk-list': () => { S.trackNo = null; renderDrawer(); },
    'trk-find': findOrder,
    'place-order': placeOrder,
    /* inputs */
    'q-input': el => { S.q = el.value; renderAC(); gridSoon(); },
    'price': el => { const mx = +el.max; S.maxPrice = +el.value >= mx ? 0 : +el.value; $('#price-v').textContent = S.maxPrice ? inr(S.maxPrice) : 'Any'; gridSoon(); },
    'digits': el => { const v = el.value.replace(/\D/g, ''); if (v !== el.value) el.value = v; },
    'co-pin': coPin,
    'co-state': el => { setCityUI(el.value, ''); coZone(); },
    'co-city': el => {
      const o = el.value === '__other', w = $('#co-city-ow'); w.hidden = !o;
      const pin = $('#co-pin').value;
      setAreaUI(o ? '' : el.value, o ? '' : AD.pinArea(pin, el.value));
      if (o) { setAreaUI('__typed', ''); $('#co-city-o').focus(); }
      coZone();
    },
    'co-area': el => { const o = el.value === '__other'; $('#co-area-ow').hidden = !o; coZone(); if (o) $('#co-area-o').focus(); },
    'co-area-o': () => coZone(),
    'drop-held': () => {
      const z = zone();
      saveCart(getCart().filter(c => { const p = AD.db.getProduct(c.pid); return p && !blocked(p, z); }));
      renderDrawer(); renderGrid();
      AD.ui.toast('Vegetables removed. The rest can be delivered to ' + where(z));
    },
    'instock': el => { S.inStock = el.checked; renderGrid(); },
    'sort': el => { S.sort = el.value; renderGrid(); },
    'variant': el => { S.sel[el.dataset.id] = +el.value; refreshCard(el.dataset.id); const s = document.querySelector((S.pd ? '#pd' : '#pc-' + el.dataset.id) + ' .vsel'); if (s) s.focus(); },
    'pd-open': el => openDetail(el.dataset.id, el),
    'pay': el => { S.pay = el.value; $$('.pay').forEach(l => l.classList.toggle('on', l.querySelector('input').checked)); const n = $('#pay-note'); if (n) n.innerHTML = payNote(); }
  });

  document.addEventListener('click', e => { if (!e.target.closest('.search')) closeAC(); });
  document.addEventListener('focusin', e => { if (e.target && e.target.id === 'q' && e.target.value.trim()) renderAC(); });

  AD.store = {
    render, refresh, searchKey,
    escape() { const ac = $('#ac'); if (ac && !ac.hidden) { closeAC(); return true; } return closeDrawer(); }
  };
})();
