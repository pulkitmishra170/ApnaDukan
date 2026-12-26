/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — GST invoice / receipt rendering (Thermal 80 mm and A4) and printing */
(function () {
  'use strict';
  const AD = window.AD;
  const { esc, money, fmtDT, inr } = AD;
  const ic = AD.icon;

  const modeName = m => ({ COD: 'Cash on Delivery', UPI: 'UPI', 'UPI-Online': 'Online UPI', Card: 'Card', Cash: 'Cash' }[m] || m || '—');
  /* 'on delivery' after the payment mode, except for orders paid online */
  const whenPaid = doc => doc.kind === 'order' && (doc.payment || {}).mode !== 'COD' && (doc.payment || {}).mode !== 'UPI-Online' ? ' on delivery' : '';

  /* ---------- rubber stamps: PAID green, REFUNDED blue, CANCELLED red (on each product), not paid: none ----------
     PAID: counter bills; online orders once the shop confirmed the UPI payment, or once delivered and paid at the door.
     REFUNDED: once the shop pressed "Mark refunded". Nothing is stamped while money is still to come or only claimed.
     A bill made from an online order follows that order, so an old bill shows the right stamp when it is opened again. */
  const orderOf = doc => doc.kind === 'order' ? doc : doc.orderNo ? AD.db.getOrder(doc.orderNo) : null;
  const isCancelled = doc => (orderOf(doc) || {}).status === 'Cancelled';
  function stampOf(doc) {
    const o = orderOf(doc);
    if (!o) return doc.kind === 'order' || doc.orderNo ? null : { word: 'PAID', at: doc.date };
    const P = o.payment || {}, R = o.refund;
    /* money back for single cancelled products is stamped on those products; the bill itself stays PAID */
    const back = AD.track.refundSum(o), onItems = o.status === 'Cancelled' ? 0 : (o.cancelled || []).reduce((a, l) => a + (+l.refund || 0), 0);
    if (R && R.status === 'Done' && back - onItems > 0.005) return { word: 'REFUNDED', at: R.doneAt || R.at, amount: back };
    if (P.mode === 'UPI-Online' && P.status === 'Paid') return { word: 'PAID', at: P.paidAt || o.date };
    if (o.status === 'Delivered' && !(P.mode === 'UPI-Online' && P.status === 'Submitted') && doc.t.total > 0) return { word: 'PAID', at: AD.track.hist(o, 'Delivered') || o.date };
    return null;
  }
  let stampId = 0;
  function stamp(doc) {
    const x = stampOf(doc); if (!x) return '';
    const id = 'stp' + (++stampId), shop = String(AD.db.settings().shopName || '').toUpperCase().slice(0, 30), back = x.word === 'REFUNDED', date = AD.fmtDate(x.at);
    return '<svg class="stamp ' + (back ? 'refunded' : 'paid') + '" viewBox="0 0 120 120" role="img" aria-label="' + (back ? 'Refunded ' + esc(inr(x.amount)) : 'Paid') + ' on ' + esc(date) + '"><g transform="rotate(-14 60 60)">' +
      '<circle cx="60" cy="60" r="57" class="ln" stroke-width="3"/><circle cx="60" cy="60" r="52" class="ln" stroke-width="1"/>' +
      '<path id="' + id + '" d="M21 60a39 39 0 0 1 78 0" fill="none"/>' +
      '<text font-size="11"' + (shop.length > 15 ? ' textLength="118" lengthAdjust="spacingAndGlyphs"' : ' letter-spacing="1"') + '><textPath href="#' + id + '" startOffset="50%">' + esc(shop) + '</textPath></text>' +
      (back ? '<path class="ln" d="M52 37l6 6 11-12" stroke-width="4"/>' : '') +
      '<path class="ln" d="M9 47h102M9 74h102" stroke-width="2"/>' +
      (back ? '<text x="60" y="66.5" font-size="17">REFUNDED</text><text x="60" y="87" font-size="11">' + esc(inr(x.amount)) + '</text>'
        : '<text x="60" y="70" font-size="27" letter-spacing="3">PAID</text>') +
      '<text x="60" y="' + (back ? 99 : 90) + '" font-size="9.5">' + esc(date) + '</text></g></svg>';
  }
  /* products cancelled one by one: listed after the others, not counted in any total */
  const dropped = doc => (orderOf(doc) || {}).cancelled || [];
  const dropMark = (doc, l) => ' <span class="stamp-x">CANCELLED</span>' + (l.refund > 0 && ((orderOf(doc) || {}).refund || {}).status === 'Done' ? ' <span class="stamp-x refunded">REFUNDED ' + esc(inr(l.refund)) + '</span>' : '');
  const cancelMark = doc => isCancelled(doc) ? ' <span class="stamp-x">CANCELLED</span>' : '';

  function thermal(doc) {
    const s = AD.db.settings(), t = doc.t, isOrder = doc.kind === 'order';
    const kv = (a, b, cls) => '<div class="kv ' + (cls || '') + '"><span>' + a + '</span><span>' + b + '</span></div>';
    const c = doc.customer || {};
    return '<div class="inv thermal' + (doc.demo ? ' test' : '') + '">' +
      '<div class="tc"><div class="tn">' + esc(s.shopName) + '</div><div>' + esc(s.tagline) + '</div>' +
      '<div>' + esc(s.address) + ', ' + esc(s.city) + ' ' + esc(s.pincode) + '</div><div>Ph: ' + esc(s.phone) + '</div>' +
      (isOrder ? '' : '<div>GSTIN: ' + esc(s.gstin) + '</div>') + '</div>' +
      (doc.demo ? '<div class="tt test">*** TEST · DEMO · NOT A REAL SALE ***</div>' : '') +
      '<div class="tt">' + (isOrder ? 'ORDER RECEIPT' : 'TAX INVOICE') + '</div>' +
      kv(isOrder ? 'Order No' : 'Bill No', '<b>' + esc(doc.no) + '</b>') +
      kv('Date', esc(fmtDT(doc.date))) +
      (doc.orderNo ? kv('Online order', esc(doc.orderNo)) : '') +
      (c.name ? kv('Customer', esc(c.name)) : '') +
      (c.phone ? kv('Phone', esc(c.phone)) : '') +
      (c.address ? '<div class="addr">' + esc(c.address) + '</div>' : '') +
      '<div class="hr"></div>' +
      '<div class="trow th"><span>Item</span><span>Qty</span><span>Rate</span><span>Amt</span></div>' +
      '<div class="hr"></div>' +
      t.rows.map(r =>
        '<div class="ti"><div>' + esc(r.name) + ' <small>(' + esc(r.label) + ') GST ' + (+r.gst || 0) + '%</small>' + cancelMark(doc) + '</div>' +
        '<div class="trow"><span></span><span>' + AD.num(r.qty, 3) + '</span><span>' + money(r.price) + '</span><span>' + money(r.gross) + '</span></div>' +
        (r.lineDisc > 0 ? '<div class="trow"><span>  Discount</span><span></span><span></span><span>-' + money(r.lineDisc) + '</span></div>' : '') +
        '</div>').join('') +
      dropped(doc).map(l => '<div class="ti"><div>' + esc(l.name) + ' <small>(' + esc(l.label) + ')</small>' + dropMark(doc, l) + '</div>' +
        '<div class="trow"><span></span><span>' + AD.num(l.qty, 3) + '</span><span>' + money(l.price) + '</span><span><s>' + money(l.price * l.qty) + '</s></span></div></div>').join('') +
      '<div class="hr"></div>' +
      kv('Items: ' + (+t.count || 0) + ' &nbsp; Qty: ' + AD.num(t.qty, 3), '') +
      kv('Gross amount', money(t.gross)) +
      (t.itemDisc > 0 ? kv('Item discount', '-' + money(t.itemDisc)) : '') +
      (t.billDisc > 0 ? kv('Bill discount', '-' + money(t.billDisc)) : '') +
      (t.extra > 0 ? kv('Delivery charges', money(t.extra)) : '') +
      (t.roundOff ? kv('Round off', (t.roundOff > 0 ? '+' : '') + money(t.roundOff)) : '') +
      '<div class="hr"></div>' +
      kv('NET AMOUNT', '₹ ' + money(t.total), 'big') +
      '<div class="hr"></div>' +
      (t.inter
        ? '<div class="gst"><div class="trow th g"><span>GST%</span><span>Taxable</span><span>IGST</span><span></span></div>' +
          t.slabs.map(x => '<div class="trow g"><span>' + (+x.rate || 0) + '%</span><span>' + money(x.taxable) + '</span><span>' + money(x.igst) + '</span><span></span></div>').join('') +
          '<div class="trow g tot"><span>Total</span><span>' + money(t.taxable) + '</span><span>' + money(t.igst) + '</span><span></span></div></div>'
        : '<div class="gst"><div class="trow th g"><span>GST%</span><span>Taxable</span><span>CGST</span><span>SGST</span></div>' +
          t.slabs.map(x => '<div class="trow g"><span>' + (+x.rate || 0) + '%</span><span>' + money(x.taxable) + '</span><span>' + money(x.cgst) + '</span><span>' + money(x.sgst) + '</span></div>').join('') +
          '<div class="trow g tot"><span>Total</span><span>' + money(t.taxable) + '</span><span>' + money(t.cgst) + '</span><span>' + money(t.sgst) + '</span></div></div>') +
      (t.inter && c.state ? kv('Place of supply', esc(c.state)) : '') +
      '<div class="hr"></div>' +
      kv('Payment', esc(modeName(doc.payment && doc.payment.mode))) +
      (doc.payment && doc.payment.mode === 'Cash' && doc.payment.tendered ? kv('Cash received', money(doc.payment.tendered)) + kv('Balance returned', money(doc.payment.change || 0)) : '') +
      (doc.payment && doc.payment.ref ? kv('Ref', esc(doc.payment.ref)) : '') +
      (t.savings > 0 ? '<div class="save">You saved ₹' + money(t.savings) + ' on MRP</div>' : '') +
      (stampOf(doc) ? '<div class="tc">' + stamp(doc) + '</div>' : '') +
      '<div class="tc foot">' + esc(s.footerNote) + '</div>' +
      '</div>';
  }

  function a4(doc) {
    const s = AD.db.settings(), t = doc.t, isOrder = doc.kind === 'order', c = doc.customer || {}, X = !!t.inter;
    const rows = t.rows.map((r, i) =>
      '<tr><td>' + (i + 1) + '</td><td><b>' + esc(r.name) + '</b>' + cancelMark(doc) + '<br><small>' + esc(r.sku || '') + ' · ' + esc(r.label) + '</small></td>' +
      '<td class="n">' + (+r.gst || 0) + '%</td><td class="n">' + AD.num(r.qty, 3) + '</td><td class="n">' + money(r.price) + '</td>' +
      '<td class="n">' + money(r.lineDisc + r.billShare) + '</td><td class="n">' + money(r.taxable) + '</td>' +
      (X ? '<td class="n" colspan="2">' + money(r.tax) + '</td>' : '<td class="n">' + money(r.tax / 2) + '</td><td class="n">' + money(r.tax / 2) + '</td>') +
      '<td class="n"><b>' + money(r.net) + '</b></td></tr>').join('') +
      dropped(doc).map(l => '<tr><td>–</td><td><b>' + esc(l.name) + '</b>' + dropMark(doc, l) + '<br><small>' + esc(l.sku || '') + ' · ' + esc(l.label) + '</small></td><td class="n">' + (+l.gst || 0) + '%</td><td class="n">' + AD.num(l.qty, 3) + '</td><td class="n">' + money(l.price) + '</td>' +
        '<td class="n" colspan="4"></td><td class="n"><s>' + money(l.price * l.qty) + '</s></td></tr>').join('');
    const pos = (X && c.state) || (doc.source === 'Online' && c.state) || s.state;   // counter sales are supplied at the shop
    const tr = (a, b, cls) => '<tr class="' + (cls || '') + '"><td>' + a + '</td><td class="n">' + b + '</td></tr>';
    return '<div class="inv a4' + (doc.demo ? ' test' : '') + '">' +
      '<div class="a4-h"><div><div class="a4-shop">' + esc(s.shopName) + '</div><div class="mut">' + esc(s.tagline) + '</div>' +
      '<div>' + esc(s.address) + ', ' + esc(s.city) + ' – ' + esc(s.pincode) + ', ' + esc(s.state) + '</div><div>Phone: ' + esc(s.phone) + '</div>' +
      '<div><b>GSTIN:</b> ' + esc(s.gstin) + '</div></div>' +
      '<div class="a4-meta"><div class="a4-title">' + (isOrder ? 'Order Receipt' : 'Tax Invoice') + '</div>' + (doc.demo ? '<div class="a4-test">TEST · demo mode, not a real sale</div>' : '') + '<table>' +
      '<tr><td>' + (isOrder ? 'Order No' : 'Invoice No') + '</td><td><b>' + esc(doc.no) + '</b></td></tr>' +
      '<tr><td>Date</td><td>' + esc(fmtDT(doc.date)) + '</td></tr>' +
      (doc.orderNo ? '<tr><td>Online order</td><td>' + esc(doc.orderNo) + '</td></tr>' : '') +
      '<tr><td>Channel</td><td>' + esc(doc.source === 'Online' ? 'Online store' : 'Counter (POS)') + '</td></tr>' +
      '<tr><td>Payment</td><td>' + esc(modeName(doc.payment && doc.payment.mode)) + '</td></tr></table></div></div>' +
      '<div class="a4-bill"><div><div class="lbl">Bill to</div><b>' + esc(c.name || 'Walk-in Customer') + '</b>' +
      (c.phone ? '<div>Phone: ' + esc(c.phone) + '</div>' : '') + (c.email ? '<div>Email: ' + esc(c.email) + '</div>' : '') + (c.address ? '<div>' + esc(c.address) + '</div>' : '') + '</div>' +
      '<div><div class="lbl">Place of supply</div><div>' + esc(pos) + (X ? ' (inter-state: IGST)' : ' (intra-state: CGST + SGST)') + '</div></div></div>' +
      '<table class="a4-items"><thead><tr><th>#</th><th>Item</th><th class="n">GST</th><th class="n">Qty</th><th class="n">Rate</th><th class="n">Disc.</th><th class="n">Taxable</th>' +
      (X ? '<th class="n" colspan="2">IGST</th>' : '<th class="n">CGST</th><th class="n">SGST</th>') + '<th class="n">Amount</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="a4-foot"><div><div class="lbl">Amount in words</div><div><b>' + esc(AD.rupeesInWords(t.total)) + '</b></div>' +
      '<div class="lbl" style="margin-top:12px">GST summary</div><table class="a4-gst"><thead><tr><th>Slab</th><th class="n">Taxable</th>' +
      (X ? '<th class="n" colspan="2">IGST</th>' : '<th class="n">CGST</th><th class="n">SGST</th>') + '<th class="n">Total tax</th></tr></thead><tbody>' +
      t.slabs.map(x => X
        ? '<tr><td>GST ' + (+x.rate || 0) + '% (IGST ' + (+x.rate || 0) + '%)</td><td class="n">' + money(x.taxable) + '</td><td class="n" colspan="2">' + money(x.tax) + '</td><td class="n">' + money(x.tax) + '</td></tr>'
        : '<tr><td>GST ' + (+x.rate || 0) + '% (CGST ' + (+x.rate || 0) / 2 + '% + SGST ' + (+x.rate || 0) / 2 + '%)</td><td class="n">' + money(x.taxable) + '</td><td class="n">' + money(x.cgst) + '</td><td class="n">' + money(x.sgst) + '</td><td class="n">' + money(x.tax) + '</td></tr>').join('') +
      '</tbody></table></div>' +
      '<table class="a4-tot">' +
      tr('Gross amount (MRP ₹' + money(t.mrpTotal) + ')', money(t.gross)) +
      (t.itemDisc > 0 ? tr('Item discounts', '-' + money(t.itemDisc)) : '') +
      (t.billDisc > 0 ? tr('Bill discount', '-' + money(t.billDisc)) : '') +
      tr('Taxable value', money(t.taxable)) + (X ? tr('IGST', money(t.tax)) : tr('CGST', money(t.cgst)) + tr('SGST', money(t.sgst))) +
      (t.extra > 0 ? tr('Delivery charges', money(t.extra)) : '') +
      (t.roundOff ? tr('Round off', (t.roundOff > 0 ? '+' : '') + money(t.roundOff)) : '') +
      tr('Grand total', '₹ ' + money(t.total), 'g') +
      (doc.payment && doc.payment.mode === 'Cash' && doc.payment.tendered ? tr('Cash received', money(doc.payment.tendered)) + tr('Balance returned', money(doc.payment.change || 0)) : '') +
      '</table></div>' +
      (t.savings > 0 ? '<div class="a4-save">Customer saved ₹' + money(t.savings) + ' against MRP on this bill.</div>' : '') +
      '<div class="a4-sign"><div class="mut">' + esc(s.footerNote) + '</div>' + stamp(doc) + '<div class="sig">For ' + esc(s.shopName) + '<div class="sigline">Authorised signatory</div></div></div>' +
      '<div class="a4-cg">This is a computer-generated ' + (isOrder ? 'receipt' : 'invoice') + '. Prices are inclusive of GST.</div>' +
      '</div>';
  }

  /* ---------- sending the bill: plain text for email and SMS ----------
     There is no server, so the bill opens ready-written in the email / SMS app of this phone or computer and staff press Send. */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const m0 = n => '₹' + money(n).replace(/\.00$/, '');
  function text(doc) {
    const s = AD.db.settings(), t = doc.t, c = doc.customer || {}, isOrder = doc.kind === 'order';
    const L = [s.shopName + (s.tagline ? ' – ' + s.tagline : ''), s.address + ', ' + s.city + ' ' + s.pincode, 'Phone: ' + s.phone + (!isOrder && s.gstin ? ' · GSTIN: ' + s.gstin : ''), '',
      (isOrder ? 'ORDER RECEIPT ' : 'TAX INVOICE ') + doc.no, 'Date: ' + fmtDT(doc.date)];
    if (doc.demo) L.unshift('*** TEST BILL: demo mode, not a real sale. No money is owed. ***', '');
    if (doc.orderNo) L.push('Online order: ' + doc.orderNo);
    if (c.name) L.push('Customer: ' + c.name + (c.phone ? ' (' + c.phone + ')' : ''));
    if (c.address) L.push('Address: ' + c.address);
    L.push('', 'ITEMS');
    t.rows.forEach((r, i) => L.push((i + 1) + '. ' + r.name + ' (' + r.label + ') × ' + AD.num(r.qty, 3) + ' @ ' + m0(r.price) + ' = ' + m0(r.gross) + (r.lineDisc > 0 ? ' (−' + m0(r.lineDisc) + ' discount)' : '') + (isCancelled(doc) ? ' [CANCELLED]' : '')));
    dropped(doc).forEach(l => L.push('- ' + l.name + ' (' + l.label + ') × ' + AD.num(l.qty, 3) + ' [CANCELLED, not charged]'));
    L.push('', 'Items: ' + t.count + ' · Gross: ' + m0(t.gross));
    if (t.itemDisc + t.billDisc > 0) L.push('Discount: −' + m0(t.itemDisc + t.billDisc));
    if (t.extra > 0) L.push('Delivery: ' + m0(t.extra));
    L.push('Taxable value: ₹' + money(t.taxable), t.inter ? 'IGST: ₹' + money(t.igst) : 'CGST: ₹' + money(t.cgst) + ' · SGST: ₹' + money(t.sgst));
    if (t.roundOff) L.push('Round off: ' + (t.roundOff > 0 ? '+' : '') + money(t.roundOff));
    L.push('TOTAL: ₹' + money(t.total) + ' (' + AD.rupeesInWords(t.total) + ')', 'Payment: ' + modeName(doc.payment && doc.payment.mode) + whenPaid(doc));
    const st = stampOf(doc);
    if (st) L.push('Status: ' + st.word + (st.amount ? ' ' + m0(st.amount) : '') + ' on ' + AD.fmtDate(st.at));
    if (t.savings > 0) L.push('You saved ' + m0(t.savings) + ' on MRP.');
    L.push('', s.footerNote || 'Thank you for shopping with us!', 'Prices include GST. This is a computer-generated ' + (isOrder ? 'receipt' : 'invoice') + '.');
    return L.join('\n');
  }
  function smsText(doc) {
    const s = AD.db.settings(), t = doc.t, isOrder = doc.kind === 'order', MAX = 8;
    const items = t.rows.slice(0, MAX).map(r => r.name + ' ' + r.label + ' x' + AD.num(r.qty, 3) + ' ' + m0(r.gross));
    if (t.rows.length > MAX) items.push('+' + (t.rows.length - MAX) + ' more item' + (t.rows.length - MAX > 1 ? 's' : ''));
    return s.shopName + ' ' + (isOrder ? 'order ' : 'bill ') + doc.no + ' · ' + fmtDT(doc.date) + '\n' + items.join('\n') +
      (t.extra > 0 ? '\nDelivery ' + m0(t.extra) : '') + '\nTOTAL ₹' + money(t.total) + ' (incl. GST ₹' + money(t.tax) + ') · ' + modeName(doc.payment && doc.payment.mode) +
      (t.savings > 0 ? '\nYou saved ' + m0(t.savings) : '') + '\nThank you! ' + s.phone;
  }
  const subject = doc => AD.db.settings().shopName + ' ' + (doc.kind === 'order' ? 'order receipt ' : 'bill ') + doc.no + ' · ₹' + money(doc.t.total);
  const mailUrl = (doc, to) => 'mailto:' + encodeURIComponent(to || '').replace(/%40/g, '@') + '?subject=' + encodeURIComponent(subject(doc)) + '&body=' + encodeURIComponent(text(doc));
  const smsUrl = (doc, phone) => 'sms:' + (phone ? '+91' + phone : '') + '?body=' + encodeURIComponent(smsText(doc));
  /* remember the customer's email / mobile on the bill, and when it was sent */
  function record(doc, via, to) {
    const c = Object.assign({}, doc.customer || {});
    if (via === 'email') c.email = to; else if (!c.phone) c.phone = to;
    const sent = (doc.sent || []).concat({ via, to, at: Date.now() }).slice(-20);
    doc.customer = c; doc.sent = sent;
    if (doc.kind === 'order') { if (AD.db.getOrder(doc.no)) AD.db.updateOrder(doc.no, { customer: c, sent }); }
    else if (AD.db.updateInvoice && AD.db.getInvoice(doc.no)) AD.db.updateInvoice(doc.no, { customer: c, sent });
  }
  const sentNote = doc => (doc.sent || []).length ? 'Last sent by ' + (doc.sent[doc.sent.length - 1].via === 'email' ? 'email to ' : 'SMS to ') + doc.sent[doc.sent.length - 1].to + ', ' + AD.fmtDT(doc.sent[doc.sent.length - 1].at) : '';
  /* check the address / number, open the email or SMS app, and remember it. Returns an error message, or '' */
  function send(doc, via, to, o) {
    to = String(to || '').trim();
    if (via === 'email') { if (!EMAIL_RE.test(to)) return 'Enter the customer’s email address, like name@gmail.com'; }
    else { to = to.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''); if (!/^[6-9]\d{9}$/.test(to)) return 'Enter the customer’s 10-digit mobile number'; }
    if (!(o && o.noRecord)) record(doc, via, to);
    INV.launch(via === 'email' ? mailUrl(doc, to) : smsUrl(doc, to));
    return '';
  }
  function sendBox(doc) {
    const c = doc.customer || {};
    return '<div class="iv-send"><b>' + ic('send', 16) + ' Send the bill to the customer</b>' +
      '<div class="iv-sr"><input class="in" id="iv-email" type="email" inputmode="email" autocomplete="off" placeholder="Customer’s email" value="' + esc(c.email || '') + '" aria-label="Customer’s email">' +
      '<button type="button" class="btn ghost" id="iv-mail">' + ic('mail', 18) + ' Email bill</button></div>' +
      '<div class="iv-sr"><span class="ph"><span>+91</span><input class="in" id="iv-phone" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="10-digit mobile" value="' + esc(c.phone || '') + '" aria-label="Customer’s mobile"></span>' +
      '<button type="button" class="btn ghost" id="iv-sms">' + ic('chat', 18) + ' SMS bill</button></div>' +
      '<small class="mut" id="iv-sent" role="status">' + esc(sentNote(doc) || 'Opens your email or SMS app with the bill written in. Check it and press Send.') + '</small>' +
      '<div class="err" id="iv-serr" role="alert"></div></div>';
  }

  /* automatic sending (live mode only): the Netlify function emails + SMSes the bill from the database copy */
  async function autoSend(coll, doc, o) {
    o = o || {};
    if (!AD.cloud.on || !AD.cloud.sendBill) return { error: 'offline_mode' };
    if (AD.db.settings().autoSend === false && !o.force) return { error: 'switched_off' };
    const r = await AD.cloud.sendBill(coll, doc.no, doc.key, o.force);
    ['email', 'sms'].forEach(ch => {
      const x = r && r[ch];
      if (x && x.status === 'sent') {
        doc.sent = (doc.sent || []).concat({ via: ch, to: x.to, at: Date.now(), auto: true });
        doc.autoSent = Object.assign({}, doc.autoSent, { [ch]: Date.now() });
      }
    });
    return r;
  }
  /* one line for a toast: '' when there is nothing worth saying */
  function sendSummary(r, forCustomer) {
    if (!r || r.error) return r && r.error === 'not_deployed' && !forCustomer ? { msg: 'Bills could not be sent automatically: the send-bill function is not deployed on Netlify yet.', warn: true } : null;
    const ok = [], bad = [];
    [['email', 'emailed to '], ['sms', 'sent by SMS to ']].forEach(([ch, verb]) => {
      const x = r[ch] || {};
      if (x.status === 'sent') ok.push(verb + x.to);
      else if (x.status === 'failed') bad.push((ch === 'email' ? 'Email' : 'SMS') + ' failed: ' + (x.error || 'unknown error'));
      else if (x.status === 'no_address' && ch === 'email' && !forCustomer) bad.push('no email for this customer');
    });
    if (!ok.length && !bad.length) return null;
    return { msg: (ok.length ? (forCustomer ? 'Your bill was ' : 'Bill ') + ok.join(' and ') + '. ' : '') + (forCustomer ? '' : bad.join('. ')), warn: !ok.length };
  }
  async function ping() {
    try {
      const r = await fetch('/.netlify/functions/send-bill', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"ping":true}' });
      return /json/.test(r.headers.get('content-type') || '') ? await r.json() : null;
    } catch (e) { return null; }
  }

  const INV = {
    text, smsText, mailUrl, smsUrl, send, sendBox, sentNote, EMAIL_RE, autoSend, sendSummary, ping,
    /* opens mailto: / sms: links (tests replace this) */
    launch(url) { const a = document.createElement('a'); a.href = url; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); },
    render(doc, fmt) { return fmt === 'a4' ? a4(doc) : thermal(doc); },
    print(doc, fmt) {
      const root = document.getElementById('print-root');
      root.innerHTML = INV.render(doc, fmt);
      document.getElementById('page-style').textContent = fmt === 'a4' ? '@page{size:A4;margin:12mm}' : '@page{margin:2mm}';
      const done = () => { root.innerHTML = ''; window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      setTimeout(() => window.print(), 60);
    },
    open(doc, o) {
      o = o || {};
      let f = o.fmt || AD.db.settings().printFmt || 'thermal';
      const isOrder = doc.kind === 'order';
      const m = AD.ui.modal({
        title: (isOrder ? 'Order receipt ' : 'GST invoice ') + doc.no,
        wide: true,
        body: '<div class="inv-bar"><div class="seg" id="iv-seg" role="group" aria-label="Paper size">' +
          '<button type="button" data-f="thermal">Thermal 80 mm</button><button type="button" data-f="a4">A4 invoice</button></div>' +
          '<span class="mut sm">In the print dialog, choose your 80 mm receipt printer or an A4 printer. “Save as PDF” also works.</span></div>' +
          sendBox(doc) +
          '<div class="inv-prev" id="iv-prev"></div>',
        foot: '<span class="grow mut sm">' + inr(doc.t.total) + ' · ' + esc(modeName(doc.payment && doc.payment.mode)) + '</span>' +
          '<button type="button" class="btn ghost" data-close>Close</button>' +
          '<button type="button" class="btn" id="iv-print">' + ic('printer', 18) + ' Print</button>'
      });
      const paint = () => {
        m.el.querySelector('#iv-prev').innerHTML = INV.render(doc, f);
        m.el.querySelectorAll('#iv-seg button').forEach(b => b.classList.toggle('on', b.dataset.f === f));
      };
      m.el.querySelector('#iv-seg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { f = b.dataset.f; paint(); } });
      m.el.querySelector('#iv-print').addEventListener('click', () => INV.print(doc, f));
      const go = via => {
        const inp = m.el.querySelector(via === 'email' ? '#iv-email' : '#iv-phone'), e = send(doc, via, inp.value);
        m.el.querySelector('#iv-serr').textContent = e;
        inp.setAttribute('aria-invalid', e ? 'true' : 'false');
        if (e) { inp.focus(); return; }
        m.el.querySelector('#iv-sent').textContent = sentNote(doc);
        AD.ui.toast(via === 'email' ? 'Email ready in your mail app. Press Send.' : 'SMS ready in your messages app. Press Send.');
      };
      m.el.querySelector('#iv-mail').addEventListener('click', () => go('email'));
      m.el.querySelector('#iv-sms').addEventListener('click', () => go('sms'));
      paint();
      if (o.autoPrint) setTimeout(() => INV.print(doc, f), 450);
      return m;
    },
    modeName, whenPaid, stampOf
  };
  AD.invoice = INV;
})();
