/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — boot, hash router and global event delegation */
(function () {
  'use strict';
  const AD = window.AD;

  /* Two separate pages share this code:
     index.html  → the shop for customers (no admin screens at all)
     admin.html  → the back office, behind the admin login (body data-app="admin") */
  const ADMIN_APP = document.body.dataset.app === 'admin';
  const isAdminHash = h => h === 'login' || h === 'admin' || h.indexOf('admin-') === 0;
  function route() {
    const h = (location.hash || '').slice(1);
    AD.ui.closeAll();
    const dr = document.getElementById('drawer-root'); if (dr) dr.innerHTML = '';
    document.body.classList.remove('lock');
    if (ADMIN_APP) {
      if (h === 'admin' || h.indexOf('admin-') === 0) AD.admin.render(h === 'admin' ? 'dashboard' : h.slice(6));
      else AD.admin.renderLogin();
    } else {
      if (isAdminHash(h)) history.replaceState(null, '', location.pathname + location.search);   /* old admin links on the shop page: just show the shop */
      AD.store.render();
    }
    window.scrollTo(0, 0);
    demoBar();
  }

  const run = (name, el, e) => { const fn = AD.actions[name]; if (fn) fn(el, e); };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    run(el.dataset.act, el, e);
  });
  document.addEventListener('input', e => { const el = e.target.closest('[data-input]'); if (el) run(el.dataset.input, el, e); });
  document.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el) run(el.dataset.change, el, e); });
  document.addEventListener('submit', e => { const f = e.target.closest('form[data-submit]'); if (f) { e.preventDefault(); run(f.dataset.submit, f, e); } });
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (e.key === 'Escape') {
      const m = AD.ui.top();
      if (m) { m.close(); e.preventDefault(); return; }
      if (AD.store.escape()) { e.preventDefault(); return; }
    }
    if (t && t.id === 'q') { AD.store.searchKey(e); return; }
    if (ADMIN_APP && t && t.id === 'pos-q' && e.key === 'Enter') { e.preventDefault(); AD.admin.quickAdd(); return; }
    if (ADMIN_APP && e.key === 'F2' && location.hash === '#admin-pos') { e.preventDefault(); const q = document.getElementById('pos-q'); if (q) { q.focus(); q.select(); } return; }
    const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing && !AD.ui.top() && !ADMIN_APP) {
      const q = document.getElementById('q'); if (q) { e.preventDefault(); q.focus(); }
    }
  });

  /* Another tab (e.g. storefront + admin open side by side) changed data: refresh live. */
  window.addEventListener('storage', e => {
    if (e.key && e.key.indexOf(AD.db.NS) !== 0) return;
    AD.db.invalidate(e.key);
    const h = (location.hash || '').slice(1);
    if (ADMIN_APP) {
      if (h === 'admin' || h.indexOf('admin-') === 0) { if (AD.db.session()) AD.admin.refresh(e.key); else location.hash = '#login'; }
      else if (AD.db.session()) location.hash = '#admin';
      return;
    }
    AD.store.refresh();
  });

  /* label cells of .stack tables so they read as cards on phones */
  new MutationObserver(() => {
    document.querySelectorAll('.stack td:not([data-l])').forEach(c => {
      let i = 0, p = c;
      while ((p = p.previousElementSibling)) i += p.colSpan;
      const head = c.closest('table').rows[0].cells[i];
      c.dataset.l = head ? head.textContent : '';
    });
  }).observe(document.body, { childList: true, subtree: true });

  /* ---- demo mode: a TEST bar on top of every page and a TEST badge that stays on screen ----
     Outside #app so redraws keep it. Checked on every page change, data change and every 3 s (live settings). */
  function demoBar() {
    const on = !!(AD.db.settings() || {}).demoMode;
    let bar = document.getElementById('demo-bar'), tag = document.getElementById('demo-tag');
    document.body.classList.toggle('demo-on', on);
    if (!on) { if (bar) bar.remove(); if (tag) tag.remove(); return; }
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'demo-bar'; bar.setAttribute('role', 'status');
      bar.innerHTML = '<b>TEST</b> Demo mode: sample orders and bills for showing the shop. No real money is taken, and payments go to a placeholder TEST account.';
      document.body.insertBefore(bar, document.body.firstChild);
    }
    if (!tag) { tag = document.createElement('div'); tag.id = 'demo-tag'; tag.setAttribute('aria-hidden', 'true'); tag.textContent = 'TEST MODE'; document.body.appendChild(tag); }
  }
  AD.demoBar = demoBar;
  setInterval(() => { try { demoBar(); } catch (e) { /* not started yet */ } }, 3000);
  window.addEventListener('storage', () => { try { demoBar(); } catch (e) { /* ignore */ } });

  window.addEventListener('hashchange', route);
  function boot() {
    try {
      AD.db.init();
      route();
      demoBar();
    } catch (err) {
      console.error(err);
      document.getElementById('app').innerHTML = '<div style="padding:24px;font:16px system-ui"><h2>ApnaDukan could not start</h2><p>' + AD.esc(err.message) + '</p><p>Try “Reset” below. This clears saved data in this browser.</p><button type="button" id="boot-reset">Reset</button></div>';
      /* listeners, not onclick="…": the Content-Security-Policy in netlify.toml blocks inline scripts */
      document.getElementById('boot-reset').addEventListener('click', () => {
        Object.keys(localStorage).filter(k => k.indexOf('apnadukan.') === 0).forEach(k => localStorage.removeItem(k));
        location.reload();
      });
    }
  }
  if (AD.cloud && AD.cloud.on) {
    AD.cloud.start().then(boot, err => {
      console.error(err);
      document.getElementById('app').innerHTML = '<div style="padding:24px;font:16px system-ui;max-width:560px"><h2>Can’t reach the shop right now</h2><p>Please check your internet connection and try again.</p><p style="color:#64748b;font-size:13px">' + AD.esc(err.message || String(err)) + '</p><button type="button" id="boot-retry" style="padding:10px 18px;border-radius:10px;border:0;background:#15803D;color:#fff;font:inherit">Try again</button></div>';
      document.getElementById('boot-retry').addEventListener('click', () => location.reload());
    });
  } else boot();
})();
