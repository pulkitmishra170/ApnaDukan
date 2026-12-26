/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — online UPI payment to the shop's own UPI ID (Admin → Shop settings → Online UPI payment).
   No payment company in between: the customer pays from GPay / PhonePe / Paytm / any UPI app, then types the
   12-digit UPI reference (UTR). Staff check it arrived in the shop's UPI app and click "Payment received".
   Payment states on an order: payment = { mode: 'UPI-Online', status, amount, utr, at }
     Awaiting     → order placed, not paid yet          Submitted → customer says paid, gave the UTR
     Paid         → shop confirmed the money arrived     NotReceived → shop couldn't find it (customer can retry or pay at the door)
   Also a small QR code maker (byte mode, error correction M), so the QR works offline with no library. */
(function () {
  'use strict';
  const AD = window.AD;

  /* ---------------- QR code (ISO/IEC 18004), after Project Nayuki's reference design ---------------- */
  const ECC_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];   // EC codewords per block
  const BLK_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];               // EC blocks
  const rawModules = v => {
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) { const na = Math.floor(v / 7) + 2; r -= (25 * na - 10) * na - 55; if (v >= 7) r -= 36; }
    return r;
  };
  const dataCodewords = v => Math.floor(rawModules(v) / 8) - ECC_M[v] * BLK_M[v];
  function gfMul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
    return z;
  }
  function rsDivisor(deg) {
    const r = new Array(deg).fill(0); r[deg - 1] = 1;
    let root = 1;
    for (let i = 0; i < deg; i++) {
      for (let j = 0; j < r.length; j++) { r[j] = gfMul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
      root = gfMul(root, 0x02);
    }
    return r;
  }
  function rsRemainder(data, div) {
    const r = div.map(() => 0);
    data.forEach(b => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gfMul(c, f); }); });
    return r;
  }

  function qr(text) {
    const bytes = Array.from(new TextEncoder().encode(String(text)));
    let ver = 0;
    for (let v = 1; v < ECC_M.length; v++) { const cc = v <= 9 ? 8 : 16; if (4 + cc + bytes.length * 8 <= dataCodewords(v) * 8) { ver = v; break; } }
    if (!ver) throw new Error('Text too long for a QR code');
    /* data bits: byte mode, length, bytes, terminator, padding */
    const bits = [], put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, ver <= 9 ? 8 : 16); bytes.forEach(b => put(b, 8));
    const cap = dataCodewords(ver) * 8;
    put(0, Math.min(4, cap - bits.length));
    put(0, (8 - bits.length % 8) % 8);
    for (let pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
    /* error correction blocks, interleaved */
    const nb = BLK_M[ver], el = ECC_M[ver], raw = Math.floor(rawModules(ver) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb);
    const div = rsDivisor(el), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const dat = data.slice(k, k + shortLen - el + (i < nShort ? 0 : 1)); k += dat.length;
      const ecc = rsRemainder(dat, div);
      if (i < nShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    const cw = [];
    for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - el || j >= nShort) cw.push(b[i]); });

    /* the grid */
    const size = ver * 4 + 17;
    const mod = [], fn = [];
    for (let y = 0; y < size; y++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    const setF = (x, y, d) => { mod[y][x] = d; fn[y][x] = true; };
    for (let i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([cx, cy]) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) setF(x, y, d !== 2 && d !== 4);
      }
    });
    const al = [];
    if (ver > 1) {
      const na = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
      al.push(6);
      for (let pos = size - 7; al.length < na; pos -= step) al.splice(1, 0, pos);
    }
    al.forEach((ax, i) => al.forEach((ay, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setF(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
    const drawFormat = mask => {
      const d = (0 << 3) | mask;                         // error correction level M = 0b00
      let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412, bit = i => ((b >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) setF(8, i, bit(i));
      setF(8, 7, bit(6)); setF(8, 8, bit(7)); setF(7, 8, bit(8));
      for (let i = 9; i < 15; i++) setF(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) setF(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) setF(8, size - 15 + i, bit(i));
      setF(8, size - 8, true);
    };
    drawFormat(0);
    if (ver >= 7) {
      let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
      const b = (ver << 12) | r;
      for (let i = 0; i < 18; i++) { const d = ((b >>> i) & 1) === 1, a = size - 11 + i % 3, c = Math.floor(i / 3); setF(a, c, d); setF(c, a, d); }
    }
    /* codewords in the zigzag */
    let bi = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!fn[y][x] && bi < cw.length * 8) { mod[y][x] = ((cw[bi >>> 3] >>> (7 - (bi & 7))) & 1) === 1; bi++; }
      }
    }
    /* try the 8 masks, keep the one easiest to scan */
    const inv = (m, x, y) => [(x + y) % 2, y % 2, x % 3, (x + y) % 3, (Math.floor(x / 3) + Math.floor(y / 2)) % 2, x * y % 2 + x * y % 3, (x * y % 2 + x * y % 3) % 2, ((x + y) % 2 + x * y % 3) % 2][m] === 0;
    const mask = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && inv(m, x, y)) mod[y][x] = !mod[y][x]; };
    const penalty = () => {
      let p = 0, dark = 0;
      const line = get => {
        let run = 1;
        for (let i = 1; i <= size; i++) {
          if (i < size && get(i) === get(i - 1)) run++;
          else { if (run >= 5) p += 3 + run - 5; run = 1; }
        }
        for (let i = 0; i + 11 <= size; i++) {
          const s = Array.from({ length: 11 }, (_, k) => get(i + k) ? 1 : 0).join('');
          if (s === '10111010000' || s === '00001011101') p += 40;
        }
      };
      for (let y = 0; y < size; y++) line(x => mod[y][x]);
      for (let x = 0; x < size; x++) line(y => mod[y][x]);
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3; }
      mod.forEach(r => r.forEach(c => { if (c) dark++; }));
      const total = size * size;
      p += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
      return p;
    };
    let best = 0, bestP = Infinity;
    for (let m = 0; m < 8; m++) { mask(m); drawFormat(m); const p = penalty(); if (p < bestP) { bestP = p; best = m; } mask(m); }
    mask(best); drawFormat(best);
    return mod;
  }
  /* an SVG picture of the QR code, with the 4-module quiet zone around it */
  function qrSvg(text, px) {
    const m = qr(text), n = m.length + 8;
    let d = '';
    m.forEach((row, y) => row.forEach((on, x) => { if (on) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; }));
    return '<svg class="qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" width="' + (px || 220) + '" height="' + (px || 220) + '" shape-rendering="crispEdges" role="img" aria-label="UPI QR code">' +
      '<rect width="' + n + '" height="' + n + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }

  /* ---------------- UPI ---------------- */
  const VPA = /^[a-zA-Z0-9.\-_]{2,255}@[a-zA-Z][a-zA-Z0-9.\-]{1,63}$/;
  const UTR = /^\d{12}$/;
  const cfg = () => AD.db.settings();
  /* who the customer pays: the shop's own UPI ID, or in demo mode the placeholder TEST details (never the real ones) */
  const demo = () => !!cfg().demoMode;
  /* d: true/false for a given order (o.demo), or leave it out for the shop's current mode */
  const payTo = d => { const s = cfg(); return (d == null ? demo() : !!d) ? { upiId: AD.DEMO_PAY.upiId, upiName: AD.DEMO_PAY.upiName, test: true } : { upiId: String(s.upiId || '').trim(), upiName: String(s.upiName || s.shopName || 'Shop').trim(), test: false }; };
  /* Real online payment is offered only while the shop is connected to its database (js/config.js): without it an order stays on
     the customer's own phone, so they could pay for an order the shop never sees. Demo mode only shows the placeholder account. */
  const on = d => { const p = payTo(d); return VPA.test(p.upiId) && (p.test || !!(AD.cloud && AD.cloud.on)); };
  /* upi://pay link: opens the customer's UPI app with the shop, amount and order number filled in */
  function link(amount, note, d) {
    const p = payTo(d), q = [['pa', p.upiId], ['pn', p.upiName], ['am', (+amount || 0).toFixed(2)], ['cu', 'INR'], ['tn', String(note || '').slice(0, 60)]];
    return 'upi://pay?' + q.map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  }
  const isOnline = o => !!(o && o.payment && o.payment.mode === 'UPI-Online');
  const paidOnline = o => isOnline(o) && (o.payment.status === 'Paid' || o.payment.status === 'Submitted');
  const STATUS = { Awaiting: 'Not paid yet', Submitted: 'Paid · waiting for the shop to confirm', Paid: 'Paid online', NotReceived: 'Payment not received' };

  AD.upi = { qr, qrSvg, link, on, payTo, demo, VPA, UTR, isOnline, paidOnline, STATUS };
})();
