/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan: sends a bill to the customer automatically, by email (Brevo) and SMS (Fast2SMS).
   The website calls it right after an order is placed or a bill is saved. It works only in live (Supabase) mode.

   Set these in Netlify → Site configuration → Environment variables (never put them in the website's files):
     SUPABASE_URL, SUPABASE_ANON_KEY   the same two values as js/config.js
     BREVO_API_KEY                     email: Brevo → SMTP & API → API keys
     BILL_FROM_EMAIL                   email: the sender address, verified in Brevo → Senders
     FAST2SMS_API_KEY                  SMS: Fast2SMS → Dev API
     FAST2SMS_ROUTE  (optional)        'q' (Quick SMS, the default) or 'dlt'
     FAST2SMS_SENDER_ID, FAST2SMS_TEMPLATE_ID  (only for the 'dlt' route: your approved sender and template)
                                       The DLT template gets two values: the bill number and the total, e.g.
                                       "Thank you for shopping at ApnaDukan. Your bill {#var#} for Rs.{#var#} is ready."
   A channel whose keys are missing is simply skipped.

   Safety: the bill and the customer's email / mobile are read from the database here, never taken from the
   request. A shopper can trigger only their own order (its private key), and only twice; counter bills need an
   admin login. See bill_send() in supabase-setup.sql. */

const env = k => {
  try { if (globalThis.Netlify && globalThis.Netlify.env) { const v = globalThis.Netlify.env.get(k); if (v) return v; } } catch (e) { /* not on Netlify */ }
  return (globalThis.process && globalThis.process.env && globalThis.process.env[k]) || '';
};
const json = (body, status) => new Response(JSON.stringify(body), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const money = n => (+n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m0 = n => money(n).replace(/\.00$/, '');
const num = n => (+n || 0).toLocaleString('en-IN', { maximumFractionDigits: 3 });
const modeName = m => ({ COD: 'Cash on Delivery', UPI: 'UPI', 'UPI-Online': 'Online UPI', Card: 'Card', Cash: 'Cash' }[m] || m || '-');
const whenPaid = doc => doc.kind === 'order' && !['COD', 'UPI-Online'].includes((doc.payment || {}).mode) ? ' on delivery' : '';
const when = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }); };
const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function billText(doc, s) {
  const t = doc.t || {}, c = doc.customer || {}, isOrder = doc.kind === 'order', rows = t.rows || [];
  const L = [s.shopName + (s.tagline ? ' – ' + s.tagline : ''), [s.address, s.city, s.pincode].filter(Boolean).join(', '),
    'Phone: ' + (s.phone || '') + (!isOrder && s.gstin ? ' · GSTIN: ' + s.gstin : ''), '',
    (isOrder ? 'ORDER RECEIPT ' : 'TAX INVOICE ') + doc.no, 'Date: ' + when(doc.date)];
  if (doc.orderNo) L.push('Online order: ' + doc.orderNo);
  if (c.name) L.push('Customer: ' + c.name + (c.phone ? ' (' + c.phone + ')' : ''));
  if (c.address) L.push('Address: ' + c.address);
  L.push('', 'ITEMS');
  rows.forEach((r, i) => L.push((i + 1) + '. ' + r.name + ' (' + r.label + ') × ' + num(r.qty) + ' @ ₹' + m0(r.price) + ' = ₹' + m0(r.gross) + (r.lineDisc > 0 ? ' (−₹' + m0(r.lineDisc) + ' discount)' : '')));
  L.push('', 'Items: ' + (t.count || rows.length) + ' · Gross: ₹' + m0(t.gross));
  if ((t.itemDisc || 0) + (t.billDisc || 0) > 0) L.push('Discount: −₹' + m0((t.itemDisc || 0) + (t.billDisc || 0)));
  if (t.extra > 0) L.push('Delivery: ₹' + m0(t.extra));
  L.push('Taxable value: ₹' + money(t.taxable), t.inter ? 'IGST: ₹' + money(t.igst) : 'CGST: ₹' + money(t.cgst) + ' · SGST: ₹' + money(t.sgst));
  if (t.roundOff) L.push('Round off: ' + (t.roundOff > 0 ? '+' : '') + money(t.roundOff));
  L.push('TOTAL: ₹' + money(t.total), 'Payment: ' + modeName(doc.payment && doc.payment.mode) + whenPaid(doc));
  if (t.savings > 0) L.push('You saved ₹' + m0(t.savings) + ' on MRP.');
  L.push('', s.footerNote || 'Thank you for shopping with us!', 'Prices include GST. This is a computer-generated ' + (isOrder ? 'receipt' : 'invoice') + '.');
  return L.join('\n');
}
/* short and plain (no ₹ sign), so it fits in one or two SMS */
export function smsText(doc, s) {
  const t = doc.t || {}, rows = t.rows || [], isOrder = doc.kind === 'order';
  const first = rows.slice(0, 3).map(r => r.name + ' x' + num(r.qty)).join(', ') + (rows.length > 3 ? ' +' + (rows.length - 3) + ' more' : '');
  const msg = (s.shopName || 'Shop') + ': ' + (isOrder ? 'Order ' : 'Bill ') + doc.no + ' Rs.' + money(t.total) + ' (incl GST) for ' + rows.length + ' item' + (rows.length === 1 ? '' : 's') +
    ': ' + first + '. ' + modeName(doc.payment && doc.payment.mode) + whenPaid(doc) + '. ' +
    (doc.customer && doc.customer.email ? 'Full bill sent to your email. ' : '') + 'Thank you! ' + (s.phone || '');
  return msg.replace(/[^\x20-\x7E\n]/g, '').slice(0, 300);
}

async function rpc(auth, args) {
  const r = await fetch(env('SUPABASE_URL').replace(/\/$/, '') + '/rest/v1/rpc/bill_send', {
    method: 'POST', headers: { apikey: env('SUPABASE_ANON_KEY'), Authorization: auth, 'Content-Type': 'application/json' }, body: JSON.stringify(args)
  });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && (j.message || j.error)) || 'database error ' + r.status);
  return j;
}

async function sendEmail(to, name, subject, text, s) {
  const html = '<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#111;max-width:640px">' +
    '<pre style="font-family:inherit;white-space:pre-wrap;margin:0">' + escH(text) + '</pre></div>';
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST', headers: { 'api-key': env('BREVO_API_KEY'), 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: { name: s.shopName || 'Shop', email: env('BILL_FROM_EMAIL') }, to: [{ email: to, name: name || undefined }], subject, textContent: text, htmlContent: html })
  });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || 'Brevo error ' + r.status); }
}
async function sendSms(phone, text, vars) {
  const route = env('FAST2SMS_ROUTE') || 'q';
  const body = route === 'dlt'
    ? { route: 'dlt', sender_id: env('FAST2SMS_SENDER_ID'), message: env('FAST2SMS_TEMPLATE_ID'), variables_values: vars.map(v => String(v).replace(/\|/g, ' ')).join('|'), numbers: phone, flash: '0' }
    : { route: 'q', message: text, language: 'english', flash: 0, numbers: phone };
  const r = await fetch('https://www.fast2sms.com/dev/bulkV2', { method: 'POST', headers: { authorization: env('FAST2SMS_API_KEY'), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.return === false) throw new Error((Array.isArray(j.message) ? j.message.join(' ') : j.message) || 'Fast2SMS error ' + r.status);
}

export default async function handler(req) {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  let b; try { b = await req.json(); } catch (e) { return json({ error: 'bad request' }, 400); }
  if (!env('SUPABASE_URL') || !env('SUPABASE_ANON_KEY')) return json(b && b.ping ? { ping: true, db: false } : { email: { status: 'off' }, sms: { status: 'off' }, error: 'not set up' });
  const ready = { email: !!(env('BREVO_API_KEY') && env('BILL_FROM_EMAIL')), sms: !!env('FAST2SMS_API_KEY') };
  if (b && b.ping) return json({ ping: true, db: true, email: ready.email, sms: ready.sms });   // Admin → Settings → Check setup
  const coll = b && b.coll, no = String((b && b.no) || '').slice(0, 40), key = String((b && b.key) || '').slice(0, 100);
  if (!['orders', 'invoices'].includes(coll) || !/^[A-Z]{3}-\d{4}-\d{3,6}$/.test(no)) return json({ error: 'bad request' }, 400);
  const h = req.headers.get('authorization') || '';
  const auth = /^Bearer [\w.-]{20,}$/.test(h) ? h : 'Bearer ' + env('SUPABASE_ANON_KEY');
  const out = {};
  for (const ch of ['email', 'sms']) {
    if (!ready[ch]) { out[ch] = { status: 'off' }; continue; }
    let claim;
    try { claim = await rpc(auth, { p_action: 'claim', p_coll: coll, p_no: no, p_key: key, p_channel: ch, p_force: !!b.force }); }
    catch (e) { out[ch] = { status: 'failed', error: e.message }; continue; }
    if (claim.error === 'not_found') return json({ retry: true, error: 'not_found' }, 202);
    if (claim.error) { out[ch] = { status: claim.error }; continue; }
    const doc = claim.doc, s = claim.settings || {}, c = doc.customer || {};
    const release = () => rpc(auth, { p_action: 'release', p_coll: coll, p_no: no, p_key: key, p_channel: ch }).catch(() => {});
    if (s.autoSend === false) { await release(); out[ch] = { status: 'off' }; continue; }
    const to = ch === 'email' ? String(c.email || '').trim() : String(c.phone || '').replace(/\D/g, '').slice(-10);
    if (ch === 'email' ? !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to) : !/^[6-9]\d{9}$/.test(to)) { await release(); out[ch] = { status: 'no_address' }; continue; }
    try {
      if (ch === 'email') await sendEmail(to, c.name, (s.shopName || 'Shop') + ' ' + (doc.kind === 'order' ? 'order receipt ' : 'bill ') + doc.no + ' · ₹' + money((doc.t || {}).total), billText(doc, s), s);
      else await sendSms(to, smsText(doc, s), [doc.no, money((doc.t || {}).total)]);
      await rpc(auth, { p_action: 'done', p_coll: coll, p_no: no, p_key: key, p_channel: ch, p_to: to }).catch(() => {});
      out[ch] = { status: 'sent', to };
    } catch (e) { await release(); out[ch] = { status: 'failed', error: e.message }; }
  }
  return json(out);
}
