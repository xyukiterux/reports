/* Security+ in 7 Days: core helpers (random, storage, data loading). Classic script: works from file://. */
(function () {
  'use strict';
  const SP = (window.SP = window.SP || {});

  // ---------- escaping ----------
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  SP.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
  SP.attr = SP.esc;

  // ---------- crypto randomness ----------
  const buf = new Uint32Array(1);
  /** Uniform integer in [0, n) via rejection sampling (no modulo bias). */
  SP.randInt = function (n) {
    if (!(n > 0)) return 0;
    const lim = Math.floor(0x100000000 / n) * n;
    do { crypto.getRandomValues(buf); } while (buf[0] >= lim);
    return buf[0] % n;
  };
  /** Fisher-Yates in place, crypto RNG. */
  SP.shuffle = function (a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = SP.randInt(i + 1);
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  SP.range = (n) => Array.from({ length: n }, (_, i) => i);
  SP.uid = function () {
    const a = new Uint32Array(3); crypto.getRandomValues(a);
    return Array.from(a, (x) => x.toString(36)).join('').slice(0, 14);
  };

  // ---------- time ----------
  SP.DAY_MS = 86400000;
  SP.now = () => Date.now();
  SP.fmtDate = (ts) => new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  SP.fmtClock = function (sec) {
    sec = Math.max(0, Math.floor(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  // ---------- storage ----------
  const KEY = 'secplus701.v1';
  SP.STORE_KEY = KEY;
  SP.blankState = function () {
    return {
      v: 1, seen: {}, seenSeq: 0, seenP: {}, days: {}, attempts: [], review: {}, reviewDone: 0, cards: {},
      runs: {}, booklets: [], last: null, theme: 'system', created: Date.now(), updated: 0, epoch: SP.uid(),
    };
  };
  const OBJ_KEYS = ['seen', 'seenP', 'days', 'review', 'cards', 'runs'];
  /** Accept a parsed object only if it has the expected shape; fill missing parts. Returns null when unusable. */
  // Whitelist + type every attempt field (imported progress is untrusted and attempts are rendered as HTML).
  // PBQ answers from imported progress: keep only numbers, booleans and markup-free short strings, 4 levels deep.
  SP.cleanAns = function (v, depth) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (typeof v === 'boolean') return v;
    if (typeof v === 'string') return /^[^<>"'`&]{0,200}$/.test(v) ? v : '';
    if (!v || typeof v !== 'object' || depth > 4) return null;
    if (Array.isArray(v)) return v.slice(0, 200).map((x) => SP.cleanAns(x, depth + 1));
    const r = {};
    for (const k of Object.keys(v).slice(0, 200)) if (/^\w{1,32}$/.test(k)) r[k] = SP.cleanAns(v[k], depth + 1);
    return r;
  };
  SP.cleanAttempt = function (a) {
    const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
    const str = (x, re) => (typeof x === 'string' && (!re || re.test(x)) ? x : '');
    const ints = (x) => (Array.isArray(x) ? x.filter((n) => Number.isInteger(n) && n >= 0 && n < 20) : []);
    const tally = (o) => {
      const r = {};
      if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o)) {
        if (/^[1-5](\.[0-9])?$/.test(k) && Array.isArray(o[k])) r[k] = [num(o[k][0]), num(o[k][1])];
      }
      return r;
    };
    const ID = /^[\w.-]{0,64}$/;
    const KINDS = ['block', 'drill', 'exam', 'mock', 'paper', 'pretest', 'review'];
    return {
      id: str(a.id, ID), runId: str(a.runId, ID), kind: KINDS.includes(a.kind) ? a.kind : 'review',
      mode: ['exam', 'practice', 'all', 'due'].includes(a.mode) ? a.mode : 'practice',
      title: str(a.title).slice(0, 200), day: Number.isInteger(a.day) && a.day >= 1 && a.day <= 7 ? a.day : null,
      block: str(a.block, ID) || null, at: num(a.at), got: num(a.got), total: num(a.total), pct: num(a.pct),
      scaled: a.scaled == null ? undefined : num(a.scaled), passPct: a.passPct == null ? null : num(a.passPct),
      passed: a.passed == null ? null : !!a.passed, secs: num(a.secs), earlyReview: !!a.earlyReview,
      byObj: tally(a.byObj), byDomain: tally(a.byDomain),
      items: Array.isArray(a.items) ? a.items.filter((x) => x && typeof x === 'object').map((x) => (x.t === 'p'
        ? { t: 'p', id: str(x.id, ID), ans: SP.cleanAns(x.ans, 0), frac: num(x.frac), ok: !!x.ok }
        : { t: 'q', id: str(x.id, ID), perm: ints(x.perm), picked: ints(x.picked), ok: !!x.ok, flag: !!x.flag })) : undefined,
    };
  };
  SP.normalizeState = function (s) {
    if (!s || typeof s !== 'object' || Array.isArray(s) || s.v !== 1) return null;
    const b = SP.blankState();
    for (const k of OBJ_KEYS) if (s[k] != null && (typeof s[k] !== 'object' || Array.isArray(s[k]))) return null;
    for (const k of ['attempts', 'booklets']) if (s[k] != null && !Array.isArray(s[k])) return null;
    const out = Object.assign(b, s);
    out.seenSeq = Number.isFinite(out.seenSeq) ? out.seenSeq : 0;
    out.reviewDone = Number.isFinite(out.reviewDone) ? out.reviewDone : 0;
    if (!['system', 'light', 'dark'].includes(out.theme)) out.theme = 'system';
    if (typeof out.epoch !== 'string') out.epoch = 'legacy';
    // Imported progress is untrusted: keep only safe in-app links and typed attempt fields.
    if (out.last && (typeof out.last !== 'object' || typeof out.last.hash !== 'string' || !/^#\/[\w\/\-?=.&%]*$/.test(out.last.hash))) out.last = null;
    if (out.last) out.last = { hash: out.last.hash, title: typeof out.last.title === 'string' ? out.last.title : '', at: Number(out.last.at) || 0 };
    const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
    out.attempts = (out.attempts || []).filter((a) => a && typeof a === 'object' && !Array.isArray(a)).map(SP.cleanAttempt);
    return out;
  };
  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const s = SP.normalizeState(JSON.parse(raw)); if (s) return s; }
    } catch (e) { /* unreadable: start fresh in memory, never overwrite until a change is made */ }
    return SP.blankState();
  }
  // ---------- merging two copies (another tab wrote from a stale copy) ----------
  function maxMap(x, y) { const o = Object.assign({}, x); for (const k in y) if (!(k in o) || y[k] > o[k]) o[k] = y[k]; return o; }
  function newerMap(x, y) { const o = Object.assign({}, x); for (const k in y) if (!(k in o) || (y[k].t || 0) > (o[k].t || 0)) o[k] = y[k]; return o; }
  function monotone(x, y) { // progress only grows: booleans OR, numbers max, objects recurse
    const o = Object.assign({}, x);
    for (const k in y) {
      const v = y[k], u = o[k];
      if (u === undefined || u === null) o[k] = v;
      else if (typeof v === 'boolean') o[k] = u || v;
      else if (typeof v === 'number' && typeof u === 'number') o[k] = Math.max(u, v);
      else if (v && typeof v === 'object' && typeof u === 'object' && !Array.isArray(v)) o[k] = monotone(u, v);
    }
    return o;
  }
  /** Merge two states of the same epoch so neither side's progress is lost. Deterministic; a = incoming copy. */
  SP.mergeStates = function (a, b) {
    const s = Object.assign({}, (a.updated || 0) >= (b.updated || 0) ? a : b);
    s.seen = maxMap(a.seen, b.seen); s.seenP = maxMap(a.seenP, b.seenP);
    s.seenSeq = Math.max(a.seenSeq || 0, b.seenSeq || 0);
    s.days = monotone(a.days, b.days);
    const atts = new Map();
    for (const x of a.attempts.concat(b.attempts)) if (x && !atts.has(x.id)) atts.set(x.id, x);
    s.attempts = Array.from(atts.values()).sort((p, q) => p.at - q.at);
    const done = new Set(s.attempts.map((x) => x.runId));
    s.runs = {};
    for (const src of [a.runs, b.runs]) for (const id in src) {
      if (done.has(id)) continue;
      if (!s.runs[id] || (src[id].saved || 0) > (s.runs[id].saved || 0)) s.runs[id] = src[id];
    }
    s.review = newerMap(a.review, b.review); s.cards = newerMap(a.cards, b.cards);
    s.reviewDone = Math.max(a.reviewDone || 0, b.reviewDone || 0);
    const bk = new Map();
    for (const x of a.booklets.concat(b.booklets)) if (x && !bk.has(x.id)) bk.set(x.id, x);
    s.booklets = Array.from(bk.values()).sort((p, q) => q.at - p.at).slice(0, 12);
    s.last = a.last && b.last ? (a.last.at >= b.last.at ? a.last : b.last) : (a.last || b.last);
    s.updated = Math.max(a.updated || 0, b.updated || 0);
    return s;
  };

  SP.state = read();
  SP.lastWritten = null; // the copy this tab last wrote (merged back in if another tab overwrites it)
  SP.saveError = null;
  function write(s) {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
      SP.saveError = null;
    } catch (e) {
      SP.saveError = 'Could not save progress (' + (e && e.name) + '). Export your progress, then free some space.';
    }
  }
  /** Read-modify-write against the freshest stored copy; see the storage listener for the cross-tab merge. */
  SP.update = function (fn) {
    const s = read();
    const r = fn(s);
    s.updated = Date.now();
    write(s);
    SP.state = s; SP.lastWritten = s;
    return r;
  };
  /** Replace everything (import / reset). A new epoch tells other tabs to adopt it instead of merging. */
  SP.replaceState = function (s) {
    s.epoch = SP.uid(); s.updated = Date.now();
    localStorage.setItem(KEY, JSON.stringify(s));
    SP.state = read(); SP.lastWritten = SP.state;
  };
  // Another tab wrote. Chromium syncs localStorage between tabs asynchronously, so that tab may have written from a
  // copy that missed our last write: merge ours back in (same epoch only) and write the union if it changed anything.
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return;
    let inc = null;
    try { inc = e.newValue ? SP.normalizeState(JSON.parse(e.newValue)) : null; } catch (err) { inc = null; }
    const mine = SP.lastWritten;
    if (inc && mine && mine.epoch === inc.epoch) {
      const m = SP.mergeStates(inc, mine);
      const ms = JSON.stringify(m);
      if (ms !== e.newValue) write(m);
      SP.state = m; SP.lastWritten = m;
    } else {
      SP.state = read(); SP.lastWritten = null;
    }
    if (SP.onExternalChange) SP.onExternalChange();
  });

  SP.dayState = function (s, n) {
    s.days[n] = s.days[n] || {};
    const d = s.days[n];
    d.blocks = d.blocks || {}; d.acts = d.acts || {};
    return d;
  };

  // ---------- data ----------
  window.SECPLUS_DATA = window.SECPLUS_DATA || {};
  SP.manifest = () => window.SECPLUS_MANIFEST || { days: {}, final: { present: false }, missing: [], warnings: [] };
  const loading = {};
  function loadScript(src) {
    if (loading[src]) return loading[src];
    loading[src] = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src; el.async = true;
      el.onload = () => resolve();
      el.onerror = () => { delete loading[src]; reject(new Error('could not load ' + src)); };
      document.head.appendChild(el);
    });
    return loading[src];
  }
  SP.dayPresent = (n) => !!(SP.manifest().days[n] && SP.manifest().days[n].present);
  /** Resolve the day's data, or null when it is missing ("coming soon"). */
  SP.getDay = async function (n) {
    n = Number(n);
    if (!(n >= 1 && n <= 7) || !SP.dayPresent(n)) return null;
    const key = 'day' + n;
    if (!window.SECPLUS_DATA[key]) {
      try { await loadScript(`data/${key}.js?v=${SP.manifest().days[n].v || ''}`); } catch (e) { return null; }
    }
    const d = window.SECPLUS_DATA[key] || null;
    if (d) SP.indexDay(d);
    return d;
  };
  SP.getFinal = async function () {
    const m = SP.manifest();
    if (!m.final || !m.final.present) return null;
    if (!window.SECPLUS_DATA.final) {
      try { await loadScript(`data/final.js?v=${m.final.v || ''}`); } catch (e) { return null; }
    }
    const f = window.SECPLUS_DATA.final || null;
    if (f && !f._indexed) {
      f._indexed = true;
      for (const q of f.questions) SP.Q[q.id] = { q, day: 0, block: null };
      for (const a of f.pbqs) SP.ACT[a.id] = { a, day: 0 };
    }
    return f;
  };
  SP.getStrategy = async function () {
    if (!SP.manifest().strategy) return null;
    if (!window.SECPLUS_DATA.strategy) {
      try { await loadScript(`data/strategy.js?v=${SP.manifest().strategy_v || ''}`); } catch (e) { return null; }
    }
    return window.SECPLUS_DATA.strategy || null;
  };
  SP.getAllDays = async function () {
    const out = [];
    for (let n = 1; n <= 7; n++) { const d = await SP.getDay(n); if (d) out.push(d); }
    return out;
  };
  /** Global lookups: question id -> {q, day, block}; activity id -> {a, day}. */
  SP.Q = {}; SP.ACT = {};
  SP.indexDay = function (d) {
    if (d._indexed) return;
    d._indexed = true;
    for (const b of d.blocks) for (const q of b.questions) SP.Q[q.id] = { q, day: d.day, block: b.id };
    for (const a of d.activities) SP.ACT[a.id] = { a, day: d.day };
  };

  // ---------- exam facts ----------
  SP.DOMAINS = {
    1: { name: 'General Security Concepts', w: 12 },
    2: { name: 'Threats, Vulnerabilities & Mitigations', w: 22 },
    3: { name: 'Security Architecture', w: 18 },
    4: { name: 'Security Operations', w: 28 },
    5: { name: 'Security Program Management & Oversight', w: 20 },
  };
  SP.domainOf = (obj) => { const d = parseInt(String(obj), 10); return d >= 1 && d <= 5 ? d : 0; };
  // Day 1 = Thu 2026-12-10 ... Day 7 = Wed 2026-12-16; mocks Dec 17-20; exam Mon Dec 21.
  SP.dayDate = (n) => new Date(2026, 11, 9 + n);
  SP.EXAM_DATE = new Date(2026, 11, 21);
  SP.DAY_THEMES = {
    1: 'Controls, CIA/AAA, zero trust, physical, deception, change management, cryptography + PKI',
    2: 'Threat actors, threat vectors + social engineering, vulnerability types',
    3: 'Malware, attacks, indicators, mitigation techniques',
    4: 'Architecture, cloud, secure infrastructure, data protection, resilience',
    5: 'Hardening, wireless/mobile, app security, asset + vulnerability mgmt, monitoring',
    6: 'Enterprise capabilities + ports, IAM, automation, incident response, forensics, logs',
    7: 'Governance, risk math, third party, compliance/privacy, audits + pentests, awareness',
  };
  SP.DAY_OBJS = { 1: '1.1-1.4', 2: '2.1-2.3', 3: '2.4-2.5', 4: '3.1-3.4', 5: '4.1-4.4', 6: '4.5-4.9', 7: '5.1-5.6' };
})();
