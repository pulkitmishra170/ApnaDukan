/* ApnaDukan — GST invoice / receipt rendering (Thermal 80 mm and A4) and printing */
(function () {
  'use strict';
  const AD = window.AD;
  const { esc, money, fmtDT, inr } = AD;
  const ic = AD.icon;

  const modeName = m => ({ COD: 'Cash on Delivery', UPI: 'UPI', Card: 'Card', Cash: 'Cash' }[m] || m || '—');

  function thermal(doc) {
    const s = AD.db.settings(), t = doc.t, isOrder = doc.kind === 'order';
    const kv = (a, b, cls) => '<div class="kv ' + (cls || '') + '"><span>' + a + '</span><span>' + b + '</span></div>';
    const c = doc.customer || {};
    return '<div class="inv thermal">' +
      '<div class="tc"><div class="tn">' + esc(s.shopName) + '</div><div>' + esc(s.tagline) + '</div>' +
      '<div>' + esc(s.address) + ', ' + esc(s.city) + ' ' + esc(s.pincode) + '</div><div>Ph: ' + esc(s.phone) + '</div>' +
      (isOrder ? '' : '<div>GSTIN: ' + esc(s.gstin) + '</div>') + '</div>' +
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
        '<div class="ti"><div>' + esc(r.name) + ' <small>(' + esc(r.label) + ') GST ' + r.gst + '%</small></div>' +
        '<div class="trow"><span></span><span>' + AD.num(r.qty, 3) + '</span><span>' + money(r.price) + '</span><span>' + money(r.gross) + '</span></div>' +
        (r.lineDisc > 0 ? '<div class="trow"><span>  Discount</span><span></span><span></span><span>-' + money(r.lineDisc) + '</span></div>' : '') +
        '</div>').join('') +
      '<div class="hr"></div>' +
      kv('Items: ' + t.count + ' &nbsp; Qty: ' + AD.num(t.qty, 3), '') +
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
          t.slabs.map(x => '<div class="trow g"><span>' + x.rate + '%</span><span>' + money(x.taxable) + '</span><span>' + money(x.igst) + '</span><span></span></div>').join('') +
          '<div class="trow g tot"><span>Total</span><span>' + money(t.taxable) + '</span><span>' + money(t.igst) + '</span><span></span></div></div>'
        : '<div class="gst"><div class="trow th g"><span>GST%</span><span>Taxable</span><span>CGST</span><span>SGST</span></div>' +
          t.slabs.map(x => '<div class="trow g"><span>' + x.rate + '%</span><span>' + money(x.taxable) + '</span><span>' + money(x.cgst) + '</span><span>' + money(x.sgst) + '</span></div>').join('') +
          '<div class="trow g tot"><span>Total</span><span>' + money(t.taxable) + '</span><span>' + money(t.cgst) + '</span><span>' + money(t.sgst) + '</span></div></div>') +
      (t.inter && c.state ? kv('Place of supply', esc(c.state)) : '') +
      '<div class="hr"></div>' +
      kv('Payment', esc(modeName(doc.payment && doc.payment.mode))) +
      (doc.payment && doc.payment.mode === 'Cash' && doc.payment.tendered ? kv('Cash received', money(doc.payment.tendered)) + kv('Balance returned', money(doc.payment.change || 0)) : '') +
      (doc.payment && doc.payment.ref ? kv('Ref', esc(doc.payment.ref)) : '') +
      (t.savings > 0 ? '<div class="save">You saved ₹' + money(t.savings) + ' on MRP</div>' : '') +
      '<div class="tc foot">' + esc(s.footerNote) + '</div>' +
      '</div>';
  }

  function a4(doc) {
    const s = AD.db.settings(), t = doc.t, isOrder = doc.kind === 'order', c = doc.customer || {}, X = !!t.inter;
    const rows = t.rows.map((r, i) =>
      '<tr><td>' + (i + 1) + '</td><td><b>' + esc(r.name) + '</b><br><small>' + esc(r.sku || '') + ' · ' + esc(r.label) + '</small></td>' +
      '<td class="n">' + r.gst + '%</td><td class="n">' + AD.num(r.qty, 3) + '</td><td class="n">' + money(r.price) + '</td>' +
      '<td class="n">' + money(r.lineDisc + r.billShare) + '</td><td class="n">' + money(r.taxable) + '</td>' +
      (X ? '<td class="n" colspan="2">' + money(r.tax) + '</td>' : '<td class="n">' + money(r.tax / 2) + '</td><td class="n">' + money(r.tax / 2) + '</td>') +
      '<td class="n"><b>' + money(r.net) + '</b></td></tr>').join('');
    const pos = (X && c.state) || (doc.source === 'Online' && c.state) || s.state;   // counter sales are supplied at the shop
    const tr = (a, b, cls) => '<tr class="' + (cls || '') + '"><td>' + a + '</td><td class="n">' + b + '</td></tr>';
    return '<div class="inv a4">' +
      '<div class="a4-h"><div><div class="a4-shop">' + esc(s.shopName) + '</div><div class="mut">' + esc(s.tagline) + '</div>' +
      '<div>' + esc(s.address) + ', ' + esc(s.city) + ' – ' + esc(s.pincode) + ', ' + esc(s.state) + '</div><div>Phone: ' + esc(s.phone) + '</div>' +
      '<div><b>GSTIN:</b> ' + esc(s.gstin) + '</div></div>' +
      '<div class="a4-meta"><div class="a4-title">' + (isOrder ? 'Order Receipt' : 'Tax Invoice') + '</div><table>' +
      '<tr><td>' + (isOrder ? 'Order No' : 'Invoice No') + '</td><td><b>' + esc(doc.no) + '</b></td></tr>' +
      '<tr><td>Date</td><td>' + esc(fmtDT(doc.date)) + '</td></tr>' +
      (doc.orderNo ? '<tr><td>Online order</td><td>' + esc(doc.orderNo) + '</td></tr>' : '') +
      '<tr><td>Channel</td><td>' + esc(doc.source === 'Online' ? 'Online store' : 'Counter (POS)') + '</td></tr>' +
      '<tr><td>Payment</td><td>' + esc(modeName(doc.payment && doc.payment.mode)) + '</td></tr></table></div></div>' +
      '<div class="a4-bill"><div><div class="lbl">Bill to</div><b>' + esc(c.name || 'Walk-in Customer') + '</b>' +
      (c.phone ? '<div>Phone: ' + esc(c.phone) + '</div>' : '') + (c.address ? '<div>' + esc(c.address) + '</div>' : '') + '</div>' +
      '<div><div class="lbl">Place of supply</div><div>' + esc(pos) + (X ? ' (inter-state: IGST)' : ' (intra-state: CGST + SGST)') + '</div></div></div>' +
      '<table class="a4-items"><thead><tr><th>#</th><th>Item</th><th class="n">GST</th><th class="n">Qty</th><th class="n">Rate</th><th class="n">Disc.</th><th class="n">Taxable</th>' +
      (X ? '<th class="n" colspan="2">IGST</th>' : '<th class="n">CGST</th><th class="n">SGST</th>') + '<th class="n">Amount</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="a4-foot"><div><div class="lbl">Amount in words</div><div><b>' + esc(AD.rupeesInWords(t.total)) + '</b></div>' +
      '<div class="lbl" style="margin-top:12px">GST summary</div><table class="a4-gst"><thead><tr><th>Slab</th><th class="n">Taxable</th>' +
      (X ? '<th class="n" colspan="2">IGST</th>' : '<th class="n">CGST</th><th class="n">SGST</th>') + '<th class="n">Total tax</th></tr></thead><tbody>' +
      t.slabs.map(x => X
        ? '<tr><td>GST ' + x.rate + '% (IGST ' + x.rate + '%)</td><td class="n">' + money(x.taxable) + '</td><td class="n" colspan="2">' + money(x.tax) + '</td><td class="n">' + money(x.tax) + '</td></tr>'
        : '<tr><td>GST ' + x.rate + '% (CGST ' + x.rate / 2 + '% + SGST ' + x.rate / 2 + '%)</td><td class="n">' + money(x.taxable) + '</td><td class="n">' + money(x.cgst) + '</td><td class="n">' + money(x.sgst) + '</td><td class="n">' + money(x.tax) + '</td></tr>').join('') +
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
      '<div class="a4-sign"><div class="mut">' + esc(s.footerNote) + '</div><div class="sig">For ' + esc(s.shopName) + '<div class="sigline">Authorised signatory</div></div></div>' +
      '<div class="a4-cg">This is a computer-generated ' + (isOrder ? 'receipt' : 'invoice') + '. Prices are inclusive of GST.</div>' +
      '</div>';
  }

  const INV = {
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
      paint();
      if (o.autoPrint) setTimeout(() => INV.print(doc, f), 450);
      return m;
    },
    modeName
  };
  AD.invoice = INV;
})();
