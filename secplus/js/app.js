/* Router + shell: hash routes, theme, nav badge, cleanup between views. Views live in views*.js. */
(function () {
  'use strict';
  const SP = window.SP, esc = SP.esc;
  SP.views = SP.views || {};
  let cleanups = [];
  let token = 0;

  /** Register something to undo when leaving the current view (timers, key handlers). */
  SP.onLeave = (fn) => cleanups.push(fn);
  SP.viewEl = () => document.getElementById('view');

  // ---------- theme ----------
  SP.applyTheme = function () {
    const t = SP.state.theme;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
    const b = document.getElementById('theme-toggle');
    if (b) {
      const label = { system: 'Theme: system', light: 'Theme: light', dark: 'Theme: dark' }[t];
      b.setAttribute('aria-label', label + ' (change)');
      b.title = label;
      b.querySelector('.theme-name').textContent = t[0].toUpperCase() + t.slice(1);
    }
  };
  SP.cycleTheme = function () {
    SP.update((s) => { s.theme = { system: 'light', light: 'dark', dark: 'system' }[s.theme] || 'system'; });
    SP.applyTheme();
  };

  // ---------- nav ----------
  SP.refreshBadges = function () {
    const n = SP.E.reviewDue().length;
    document.querySelectorAll('[data-badge="review"]').forEach((el) => {
      el.textContent = n > 99 ? '99+' : String(n);
      el.hidden = n === 0;
      el.setAttribute('aria-label', n + ' due');
    });
  };
  function markActiveNav(path) {
    const top = '#/' + (path[0] || '');
    document.querySelectorAll('.sidenav a, .bottomnav a').forEach((a) => {
      const href = a.getAttribute('href');
      const on = href === '#/' ? path.length === 0 : (href === top || location.hash.startsWith(href + '/') || location.hash === href);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /** Toast for short status messages (never a blocking dialog). */
  SP.toast = function (msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(SP._toastT);
    SP._toastT = setTimeout(() => t.classList.remove('show'), 3500);
  };

  // ---------- router ----------
  function parse() {
    let h = location.hash || '#/';
    if (!h.startsWith('#/')) h = '#/';
    const [p, qs] = h.slice(2).split('?');
    const path = p.split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch (e) { return x; } });
    const query = {};
    (qs || '').split('&').filter(Boolean).forEach((kv) => {
      const [k, v] = kv.split('=');
      try { query[decodeURIComponent(k)] = decodeURIComponent((v || '').replace(/\+/g, ' ')); } catch (e) { /* ignore */ }
    });
    return { path, query };
  }

  const REMEMBER = ['day', 'quiz', 'act', 'cards', 'review', 'mock', 'print', 'grade'];
  SP.route = async function () {
    for (const fn of cleanups.splice(0)) { try { fn(); } catch (e) { /* ignore */ } }
    document.body.classList.remove('print-route');
    const my = ++token;
    const { path, query } = parse();
    const name = path[0] || 'home';
    const view = SP.views[name] || SP.views.notfound;
    const host = SP.viewEl();
    host.setAttribute('aria-busy', 'true');
    // fresh container per route: listeners bound by the previous view die with its node
    const el = document.createElement('div');
    el.className = 'view-root';
    host.replaceChildren(el);
    try {
      await view({ path, query, el, alive: () => my === token });
    } catch (e) {
      if (my !== token) return;
      console.warn(e);
      el.innerHTML = `<h1 tabindex="-1">Something went wrong</h1><p>${esc(e && e.message)}</p><p><a href="#/">Back to the plan</a></p>`;
    }
    if (my !== token) return;
    host.removeAttribute('aria-busy');
    markActiveNav(path);
    SP.refreshBadges();
    if (SP.saveError) SP.toast(SP.saveError);
    if (REMEMBER.includes(name) && !(name === 'print' && path.length === 1)) {
      const here = location.hash;
      SP.update((s) => { s.last = { hash: here, title: document.title.replace(/ · Security\+ in 7 Days$/, ''), at: Date.now() }; });
    }
    const h1 = el.querySelector('h1');
    if (h1 && SP._navigated) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    if (SP.scrollTarget) { const t = el.querySelector(SP.scrollTarget); SP.scrollTarget = null; if (t) t.scrollIntoView(); }
    else if (SP._navigated) window.scrollTo(0, 0);
    SP._navigated = true;
  };
  SP.setTitle = (t) => { document.title = t ? `${t} · Security+ in 7 Days` : 'Security+ in 7 Days'; };
  SP.go = (hash) => { if (location.hash === hash) SP.route(); else location.hash = hash; };
  SP.replace = (hash) => { history.replaceState(null, '', hash); SP.route(); };

  SP.onExternalChange = () => { SP.applyTheme(); SP.refreshBadges(); };

  window.addEventListener('hashchange', SP.route);
  document.addEventListener('DOMContentLoaded', () => {
    SP.applyTheme();
    document.getElementById('theme-toggle').addEventListener('click', SP.cycleTheme);
    document.getElementById('skip').addEventListener('click', () => document.getElementById('main').focus());
    SP.route();
  });
})();
