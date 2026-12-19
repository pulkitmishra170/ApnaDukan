/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — customer accounts: register, log in, log out, profile, password.
   Customers must be logged in to place an order.
   Passwords are never stored: only a salted PBKDF2-SHA-256 hash (150,000 rounds).
   Accounts are kept in this browser's storage (key "customers"). In live Supabase mode they are still
   kept per device; moving them online needs Supabase Auth for customers (see README). */
(function () {
  'use strict';
  const AD = window.AD;
  const KEEP = 30 * 24 * 3600e3;                 /* stay logged in for 30 days */
  const ROUNDS = 150000;
  const norm = s => String(s || '').trim().toLowerCase();
  const digits = s => String(s || '').replace(/\D/g, '');
  const mobileOf = s => digits(s).slice(-10);
  const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const MOBILE = /^[6-9]\d{9}$/;

  function salt() { const a = new Uint8Array(16); crypto.getRandomValues(a); return hex(a); }
  async function hashPw(pw, s) {
    if (!(window.crypto && crypto.subtle)) throw new Error('This browser can’t protect passwords here. Please open the shop in Chrome or Edge.');
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(s), iterations: ROUNDS, hash: 'SHA-256' }, key, 256);
    return hex(bits);
  }

  const list = () => AD.db.get('customers', []);
  const save = l => AD.db.set('customers', l);
  function find(id) {
    const e = norm(id), m = mobileOf(id);
    if (e.indexOf('@') > 0) return list().find(c => c.email === e) || null;
    return m.length === 10 ? list().find(c => c.mobile === m) || null : null;
  }
  function current() {
    const s = AD.db.get('custSession', null);
    if (!s || s.exp < Date.now()) return null;
    return list().find(c => c.mobile === s.mobile) || null;
  }
  const startSession = c => AD.db.set('custSession', { mobile: c.mobile, exp: Date.now() + KEEP });
  /* the safe copy handed to the screens: never the hash or salt */
  const pub = c => c && { name: c.name, mobile: c.mobile, email: c.email || '', created: c.created, addr: c.addr || null };

  function checkPassword(pw) {
    if (String(pw || '').length < 6) return 'Use a password of at least 6 characters.';
    if (/^\d+$/.test(pw) && pw.length < 8) return 'A password of only numbers needs at least 8 digits.';
    return '';
  }

  async function register(f) {
    const name = AD.personName(f.name), mobile = mobileOf(f.mobile), email = norm(f.email);
    if (!name) throw new Error('Enter your full name (letters only, no numbers or symbols).');
    if (!MOBILE.test(mobile)) throw new Error('Enter a valid 10-digit mobile number.');
    if (email && !EMAIL.test(email)) throw new Error('Enter a valid email address, or leave it empty.');
    const pe = checkPassword(f.password); if (pe) throw new Error(pe);
    if (list().some(c => c.mobile === mobile)) throw new Error('An account with this mobile number already exists. Log in instead.');
    if (email && list().some(c => c.email === email)) throw new Error('An account with this email already exists. Log in instead.');
    const s = salt();
    const c = { id: AD.uid(), name, mobile, email, salt: s, hash: await hashPw(f.password, s), created: Date.now() };
    /* bring along the address saved by an earlier order on this device, if it was the same mobile */
    const old = AD.db.get('customer', {});
    if (old && old.phone === mobile && old.address) c.addr = { pin: old.pin, state: old.state, city: old.city, area: old.area, address: old.address };
    save(list().concat(c));
    startSession(c);
    return pub(c);
  }
  async function login(id, pw) {
    const c = find(id);
    /* same message either way, so the form doesn't reveal which accounts exist */
    const h = c ? await hashPw(pw, c.salt) : await hashPw(pw, 'x');
    if (!c || h !== c.hash) throw new Error('Mobile number / email or password is incorrect.');
    startSession(c);
    return pub(c);
  }
  function logout() { AD.db.del('custSession'); }
  function update(patch) {
    const me = current(); if (!me) return null;
    const l = list(), c = l.find(x => x.mobile === me.mobile);
    if (patch.name != null) { const n = AD.personName(patch.name); if (!n) throw new Error('Enter your full name (letters only, no numbers or symbols).'); c.name = n; }
    if (patch.email != null) {
      const e = norm(patch.email);
      if (e && !EMAIL.test(e)) throw new Error('Enter a valid email address, or leave it empty.');
      if (e && l.some(x => x !== c && x.email === e)) throw new Error('Another account already uses this email.');
      c.email = e;
    }
    if (patch.addr) c.addr = patch.addr;
    save(l);
    return pub(c);
  }
  async function changePassword(oldPw, newPw) {
    const me = current(); if (!me) throw new Error('Please log in again.');
    if ((await hashPw(oldPw, me.salt)) !== me.hash) throw new Error('Your current password is incorrect.');
    const pe = checkPassword(newPw); if (pe) throw new Error(pe);
    const l = list(), c = l.find(x => x.mobile === me.mobile), s = salt();
    c.salt = s; c.hash = await hashPw(newPw, s);
    save(l);
  }

  AD.acct = { me: () => pub(current()), register, login, logout, update, changePassword, MOBILE, hash: hashPw };
})();
