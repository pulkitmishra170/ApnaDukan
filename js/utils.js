/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — shared helpers: formatting, pricing, GST maths, UI primitives */
(function () {
  'use strict';
  const AD = window.AD;
  AD.actions = AD.actions || {};

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const r2 = n => Math.round(((+n || 0) + Number.EPSILON) * 100) / 100;
  const r3 = n => Math.round(((+n || 0) + Number.EPSILON) * 1000) / 1000;
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);
  const inr = (n, d) => {
    d = d || 0; const v = +n || 0;
    return (v < 0 ? '−' : '') + '₹' + Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  const num = (n, d) => (+n || 0).toLocaleString('en-IN', { maximumFractionDigits: d == null ? 2 : d });
  const money = n => (+n || 0).toFixed(2);
  const pad = (n, l) => String(n).padStart(l || 2, '0');
  const dayKey = d => { d = d ? new Date(d) : new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const fmtDate = d => { d = new Date(d); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); };
  const fmtTime = d => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  const fmtDT = d => fmtDate(d) + ', ' + fmtTime(d);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const debounce = (fn, ms) => { let t; return function () { const a = arguments; clearTimeout(t); t = setTimeout(() => fn.apply(null, a), ms); }; };
  const brand = name => { const m = String(name || '').match(/^(.+?)([A-Z].*)$/); return m ? esc(m[1]) + '<span>' + esc(m[2]) + '</span>' : esc(name); };

  /* ---------- product pricing (price & MRP are per base unit) ---------- */
  const variants = p => (p.variants && p.variants.length) ? p.variants : [{ l: '1 ' + p.unit, m: 1 }];
  const vOf = (p, vi) => { const v = variants(p); return v[Math.min(Math.max(0, vi | 0), v.length - 1)]; };
  const vPrice = (p, vi) => { const v = vOf(p, vi); return Math.max(0, Math.round(p.price * v.m * (1 - (+v.d || 0) / 100))); };
  const vMrp = (p, vi) => { const v = vOf(p, vi); return Math.max(Math.round(p.mrp * v.m), vPrice(p, vi)); };
  const offPct = (mrp, price) => mrp > price ? Math.round((mrp - price) / mrp * 100) : 0;
  const defVi = p => { const i = variants(p).findIndex(x => +x.m === 1); return i < 0 ? 0 : i; };

  /* product details the shop enters in Admin → Products (p.info): brand, dates of the batch on sale, maker, and so on.
     Dates are 'YYYY-MM-DD' strings and count in the shop's local day: a product is still sellable on its expiry date. */
  const INFO_FIELDS = ['brand', 'about', 'mfg', 'exp', 'shelf', 'origin', 'maker', 'fssai', 'ingredients', 'storage', 'food'];
  /* ₹ cheaper than it was, in the last 24 hours (js/db.js notes the earlier price) */
  const priceDrop = p => p.was && p.was.price > p.price && Date.now() - p.was.at < 864e5 ? p.was.price - p.price : 0;
  const BASKET = '<svg class="basket" viewBox="0 0 120 110" aria-hidden="true"><g class="bk"><path d="M34 50C34 8 86 8 86 50" fill="none" stroke="#b45309" stroke-width="5"/><circle class="v1" cx="46" cy="48" r="12" fill="#ef4444"/><path class="v2" d="M62 50 70 20l10 30z" fill="#f97316"/><circle class="v3" cx="88" cy="50" r="9" fill="#22c55e"/><path d="M16 50h88l-10 46a8 8 0 0 1-8 6H34a8 8 0 0 1-8-6z" fill="#f59e0b"/><path d="M14 46h92v10H14zM24 72h72M28 88h64M44 58l4 42M76 58l-4 42M60 58v42" fill="#d97706" stroke="#d97706" stroke-width="3"/></g></svg>';
  const TICK = '<svg class="ok-tick" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><path pathLength="1" d="M29 52l14 14 29-31"/></svg>';
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dayNo = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : null; };
  /* days from today to the product's expiry: 0 = expires today, negative = expired; null when no expiry date is set */
  function expiry(p) {
    const e = dayNo(p && p.info && p.info.exp); if (e == null) return null;
    const days = e - dayNo(ymd(new Date()));
    return { days, expired: days < 0, soon: days >= 0 && days <= 7 };
  }
  const isExpired = p => { const x = expiry(p); return !!(x && x.expired); };
  const fmtYmd = s => { const n = dayNo(s); return n == null ? '' : new Date(n * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); };

  /* ---------- bill maths: prices are GST-inclusive (Indian retail MRP convention) ----------
     lines: [{price, mrp, qty, gst, disc:{type:'%'|'₹', val}}], bd: bill discount, extra: delivery charge */
  function computeBill(lines, bd, extra, inter) {
    extra = +extra || 0; inter = !!inter;   // inter-state supply: IGST instead of CGST + SGST
    const rows = lines.map(l => {
      const qty = +l.qty || 0, price = +l.price || 0, gross = r2(price * qty);
      const dv = +(l.disc && l.disc.val) || 0;
      let ld = 0;
      if (dv > 0) ld = l.disc.type === '%' ? gross * Math.min(dv, 100) / 100 : Math.min(dv, gross);
      ld = r2(ld);
      return Object.assign({}, l, { qty, price, gross, lineDisc: ld, afterLine: r2(gross - ld), mrpTotal: r2((+l.mrp || price) * qty) });
    });
    const sub = r2(rows.reduce((s, r) => s + r.afterLine, 0));
    const bv = +(bd && bd.val) || 0;
    let billDisc = 0;
    if (bv > 0) billDisc = bd.type === '%' ? sub * Math.min(bv, 100) / 100 : Math.min(bv, sub);
    billDisc = r2(billDisc);
    const slabs = {};
    rows.forEach(r => {
      r.billShare = sub > 0 ? billDisc * r.afterLine / sub : 0;
      r.net = r.afterLine - r.billShare;
      const g = +r.gst || 0;
      r.taxable = r.net / (1 + g / 100);
      r.tax = r.net - r.taxable;
      const s = slabs[g] || (slabs[g] = { rate: g, taxable: 0, tax: 0 });
      s.taxable += r.taxable; s.tax += r.tax;
      r.billShare = r2(r.billShare); r.net = r2(r.net); r.taxable = r2(r.taxable); r.tax = r2(r.tax);
    });
    const slabList = Object.values(slabs).sort((a, b) => a.rate - b.rate)
      .map(s => ({ rate: s.rate, taxable: r2(s.taxable), cgst: inter ? 0 : r2(s.tax / 2), sgst: inter ? 0 : r2(s.tax / 2), igst: inter ? r2(s.tax) : 0, tax: r2(s.tax) }));
    const sum = (arr, k) => r2(arr.reduce((s, x) => s + x[k], 0));
    const exact = r2(sub - billDisc + extra);
    const total = Math.round(exact);
    const mrpTotal = sum(rows, 'mrpTotal');
    return {
      rows, count: rows.length, qty: r3(rows.reduce((s, r) => s + r.qty, 0)),
      mrpTotal, gross: sum(rows, 'gross'), itemDisc: sum(rows, 'lineDisc'), subtotal: sub, billDisc, extra,
      taxable: sum(slabList, 'taxable'), cgst: sum(slabList, 'cgst'), sgst: sum(slabList, 'sgst'), igst: sum(slabList, 'igst'), inter, tax: sum(slabList, 'tax'),
      slabs: slabList, exact, roundOff: r2(total - exact), total, savings: r2(Math.max(0, mrpTotal - (sub - billDisc)))
    };
  }

  /* ---------- amount in words (Indian numbering) ---------- */
  const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = x => x < 20 ? ONES[x] : TENS[Math.floor(x / 10)] + (x % 10 ? ' ' + ONES[x % 10] : '');
  const three = x => (x >= 100 ? ONES[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : '');
  function words(n) {
    n = Math.floor(n);
    if (n === 0) return 'Zero';
    let s = '';
    const cr = Math.floor(n / 1e7); n %= 1e7;
    const lk = Math.floor(n / 1e5); n %= 1e5;
    const th = Math.floor(n / 1000); n %= 1000;
    if (cr) s += words(cr) + ' Crore ';
    if (lk) s += two(lk) + ' Lakh ';
    if (th) s += two(th) + ' Thousand ';
    if (n) s += three(n);
    return s.trim();
  }
  const rupeesInWords = amt => {
    const r = Math.floor(Math.abs(amt)), p = Math.round((Math.abs(amt) - r) * 100);
    return 'Rupees ' + words(r) + (p ? ' and ' + words(p) + ' Paise' : '') + ' Only';
  };

  /* ---------- files ---------- */
  function downloadFile(text, name, type) {
    const blob = new Blob([text], { type: type || 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  function csv(rows, name) {
    const cell = c => {
      if (typeof c === 'number') return String(c);
      let s = String(c == null ? '' : c);
      if (/^[=+\-@]/.test(s)) s = "'" + s;               // guard against spreadsheet formula injection
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    downloadFile('﻿' + rows.map(r => r.map(cell).join(',')).join('\r\n'), name, 'text/csv;charset=utf-8');
  }
  function resizeImage(file, max) {
    max = max || 480;
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = rej;
      fr.onload = () => {
        const im = new Image();
        im.onerror = rej;
        im.onload = () => {
          const sc = Math.min(1, max / Math.max(im.width, im.height));
          const c = document.createElement('canvas');
          c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
          g.drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.8));
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  /* ---------- product images with designed SVG fallback (never a broken image) ---------- */
  const failed = new Set();
  function fallbackImg(name, cat, sku) {
    const art = sku && AD.productArt ? AD.productArt(sku, cat) : '';
    if (art) return art;
    const c = (AD.catById && AD.catById(cat)) || { color: '#15803D', tint: '#dcfce7', icon: 'store' };
    let label = String(name || '').replace(/\s*\(.*?\)\s*/g, ' ').trim();
    if (label.length > 20) label = label.slice(0, 19) + '…';
    const xml = s => String(s).replace(/[&<>"']/g, ch => ESC[ch]);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="' + c.tint + '"/>' +
      '<circle cx="100" cy="86" r="50" fill="#fff" opacity=".75"/><circle cx="100" cy="86" r="50" fill="none" stroke="' + c.color + '" stroke-opacity=".15" stroke-width="6"/>' +
      '<g transform="translate(70 56) scale(2.5)" fill="none" stroke="' + c.color + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + (AD.ICONS[c.icon] || '') + '</g>' +
      '<text x="100" y="168" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="15" font-weight="700" fill="' + c.color + '">' + xml(label) + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function img(p, cls) {
    const src = (p.img && !failed.has(p.img)) ? p.img : fallbackImg(p.name, p.cat, p.sku);
    return '<img class="' + (cls || '') + '" src="' + esc(src) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" data-fbn="' + esc(p.name) + '" data-fbc="' + esc(p.cat) + '" data-fbs="' + esc(p.sku || '') + '">';
  }
  document.addEventListener('error', e => {
    const t = e.target;
    if (!t || t.tagName !== 'IMG') return;
    if (t.hasAttribute('data-hero')) { t.remove(); return; }
    if (t.dataset.fbn != null && !String(t.src).startsWith('data:image/svg')) {
      failed.add(t.getAttribute('src'));
      t.src = fallbackImg(t.dataset.fbn, t.dataset.fbc, t.dataset.fbs);
    }
  }, true);

  /* ---------- UI: toast, modal, confirm ---------- */
  const modals = [];
  const ui = {
    toast(msg, type) {
      type = type || 'ok';
      const root = $('#toast-root'); if (!root) return;
      const el = document.createElement('div');
      el.className = 'toast ' + type;
      el.setAttribute('role', type === 'err' ? 'alert' : 'status');
      el.innerHTML = AD.icon(type === 'ok' ? 'checkCircle' : 'alert', 18) + '<span></span>';
      el.querySelector('span').textContent = msg;
      root.appendChild(el);
      while (root.children.length > 3) root.firstChild.remove();
      setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 250); }, type === 'ok' ? 2600 : 4200);
    },
    /* something was removed: a few seconds to take it back */
    undo(msg, back) {
      const root = $('#toast-root'); if (!root) return;
      root.querySelectorAll('.undo').forEach(x => x.remove());
      const el = document.createElement('div');
      el.className = 'toast undo'; el.setAttribute('role', 'status');
      el.innerHTML = '<span></span><button type="button">Undo</button>';
      el.querySelector('span').textContent = msg;
      el.querySelector('button').addEventListener('click', () => { el.remove(); back(); });
      root.appendChild(el);
      setTimeout(() => el.remove(), 5000);
    },
    modal(o) {
      o = o || {};
      const id = uid();
      const w = document.createElement('div');
      w.className = 'modal-w';
      w.innerHTML = '<div class="modal ' + (o.wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="mh-' + id + '">' +
        '<div class="m-h"><h2 id="mh-' + id + '"></h2><button type="button" class="icon-btn" data-close aria-label="Close">' + AD.icon('x') + '</button></div>' +
        '<div class="m-b">' + (o.body || '') + '</div>' + (o.foot ? '<div class="m-f">' + o.foot + '</div>' : '') + '</div>';
      w.querySelector('h2').textContent = o.title || '';
      const prev = document.activeElement;
      const m = {
        el: w,
        close() {
          if (!w.isConnected) return;
          w.remove();
          const i = modals.indexOf(m); if (i >= 0) modals.splice(i, 1);
          if (!modals.length && !document.querySelector('.drawer')) document.body.classList.remove('lock');
          if (o.onClose) o.onClose();
          if (prev && prev.isConnected && prev.focus) prev.focus();
        }
      };
      w.addEventListener('mousedown', e => { m.downOnBackdrop = e.target === w; });
      w.addEventListener('click', e => {
        if ((e.target === w && m.downOnBackdrop) || e.target.closest('[data-close]')) m.close();
      });
      $('#modal-root').appendChild(w);
      modals.push(m);
      document.body.classList.add('lock');
      setTimeout(() => {
        const f = w.querySelector('[autofocus]') || w.querySelector('.m-f .btn:last-child') || w.querySelector('.m-b input, .m-b select, .m-b textarea');
        if (f) f.focus();
      }, 30);
      return m;
    },
    top() { return modals[modals.length - 1]; },
    closeAll() { modals.slice().forEach(m => m.close()); },
    confirm(msg, o) {
      o = o || {};
      return new Promise(res => {
        let done = false;
        const m = ui.modal({
          title: o.title || 'Please confirm',
          body: '<p class="cmsg"></p>',
          foot: '<button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn ' + (o.danger ? 'danger' : '') + '" data-ok>' + esc(o.ok || 'Confirm') + '</button>',
          onClose: () => { if (!done) res(false); }
        });
        m.el.querySelector('.cmsg').textContent = msg;
        m.el.querySelector('[data-ok]').addEventListener('click', () => { done = true; res(true); m.close(); });
      });
    }
  };

  /* a person's name (customer, delivery boy): letters in any script (Hindi, Marathi…), spaces, . ' and -, 2–60 characters,
     at least 2 letters, no digits or symbols. Returns the tidied name, or '' when it doesn't look like a name.
     The Unicode letter classes are built at run time: browsers without them (old Firefox, old Edge) would otherwise fail to
     load this whole file. Those browsers use a fallback: no digits, no ASCII symbols, at least 2 non-space characters. */
  const NAME_RE = (() => { try { return { ok: new RegExp("^[\\p{L}\\p{M}][\\p{L}\\p{M} .'-]*$", 'u'), letter: new RegExp('\\p{L}', 'gu') }; } catch (e) { return null; } })();
  function personName(s) {
    let n = String(s == null ? '' : s);
    if (n.normalize) n = n.normalize('NFC');
    n = n.trim().replace(/\s+/g, ' ');
    if (n.length < 2 || n.length > 60) return '';
    if (NAME_RE) {
      if (!NAME_RE.ok.test(n)) return '';
      return (n.match(NAME_RE.letter) || []).length >= 2 ? n : '';
    }
    if (/[0-9!"#$%&()*+,\/:;<=>?@[\\\]^_`{|}~]/.test(n) || /^[ .'-]/.test(n)) return '';
    return n.replace(/[ .'-]/g, '').length >= 2 ? n : '';
  }
  const NAME_HELP = 'a real name: letters only, no numbers or symbols';

  Object.assign(AD, {
    $, $$, r2, r3, esc, inr, num, money, pad, dayKey, fmtDate, fmtTime, fmtDT, uid, debounce, brand,
    variants, vOf, vPrice, vMrp, offPct, defVi, INFO_FIELDS, ymd, priceDrop, BASKET, TICK, expiry, isExpired, fmtYmd, computeBill, rupeesInWords, personName, NAME_HELP,
    downloadFile, csv, resizeImage, fallbackImg, img, failedImgs: failed, ui
  });
})();
