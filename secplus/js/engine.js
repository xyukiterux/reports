/* Quiz engine: unseen-first draws, option shuffles, runs, grading, Leitner review deck, mock exam assembly. */
(function () {
  'use strict';
  const SP = window.SP;
  const E = (SP.E = {});

  E.PASS = 80;               // block quiz, day exam
  E.MOCK_PASS_SCALED = 750;
  E.BOX_DAYS = { 1: 1, 2: 3, 3: 7 };

  // ---------- drawing ----------
  /** Split a pool into [unseen (shuffled), seen (oldest first; ties shuffled)]. */
  E.splitSeen = function (pool, seen) {
    const un = [], old = [];
    for (const q of pool) (q.id in seen ? old : un).push(q);
    SP.shuffle(un); SP.shuffle(old);
    old.sort((a, b) => seen[a.id] - seen[b.id]);
    return [un, old];
  };
  /**
   * Draw n items from several groups (e.g. blocks), balanced across groups, unseen first everywhere:
   * phase 1 round-robins the groups' unseen items; phase 2 takes the oldest-seen items across all groups.
   */
  E.drawBalanced = function (groups, n, seen) {
    const parts = groups.map((g) => E.splitSeen(g, seen));
    const out = [];
    const order = SP.shuffle(SP.range(parts.length));
    let progress = true;
    while (out.length < n && progress) {
      progress = false;
      for (const gi of order) {
        if (out.length >= n) break;
        const un = parts[gi][0];
        if (un.length) { out.push(un.shift()); progress = true; }
      }
    }
    if (out.length < n) {
      const rest = [];
      for (const p of parts) rest.push(...p[1]);
      SP.shuffle(rest);
      rest.sort((a, b) => seen[a.id] - seen[b.id]);
      out.push(...rest.slice(0, n - out.length));
    }
    return SP.shuffle(out);
  };
  E.draw = (pool, n, seen) => E.drawBalanced([pool], n, seen);

  // ---------- runs ----------
  function qItem(q) { return { t: 'q', id: q.id, perm: SP.shuffle(SP.range(q.options.length)), picked: [], flag: false, checked: false }; }
  /**
   * Create a run and persist it. spec: {kind, mode:'exam'|'practice', title, day, block, questions:[q], pbqs:[act], durationSec, passPct}
   * Every drawn question is marked "seen" now (seen = shown in a quiz), so the next draw prefers others.
   */
  E.createRun = function (spec) {
    const id = SP.uid();
    const items = [];
    for (const a of spec.pbqs || []) items.push({ t: 'p', id: a.id, ans: SP.acts.init(a), flag: false });
    for (const q of spec.questions) items.push(qItem(q));
    const run = {
      id, kind: spec.kind, mode: spec.mode, title: spec.title, day: spec.day || 0, block: spec.block || null,
      items, cur: 0, startedAt: Date.now(), passPct: spec.passPct || null,
      endsAt: spec.durationSec ? Date.now() + spec.durationSec * 1000 : null, durationSec: spec.durationSec || null, saved: Date.now(),
      note: spec.note || '', earlyReview: !!spec.earlyReview,
    };
    SP.update((s) => {
      for (const it of items) {
        if (it.t === 'q') s.seen[it.id] = ++s.seenSeq;
        else s.seenP[it.id] = ++s.seenSeq;
      }
      // keep at most 6 open runs; drop the oldest
      const open = Object.values(s.runs).sort((a, b) => a.startedAt - b.startedAt);
      while (open.length >= 6) delete s.runs[open.shift().id];
      s.runs[id] = run;
    });
    return run;
  };
  E.saveRun = function (run) { run.saved = Date.now(); SP.update((s) => { if (s.runs[run.id]) s.runs[run.id] = run; }); };
  E.getRun = (id) => SP.state.runs[id] || null;

  E.isCorrect = function (q, picked) {
    if (!picked || picked.length !== q.answer.length) return false;
    const a = new Set(q.answer);
    return picked.every((p) => a.has(p));
  };

  /** Grade a run, store an attempt, update progress + review deck. Returns the attempt. */
  E.submitRun = function (run) {
    const byObj = {}, byDomain = {};
    let got = 0, total = 0;
    const items = [];
    const missed = [], right = [];
    for (const it of run.items) {
      if (it.t === 'q') {
        const rec = SP.Q[it.id]; if (!rec) continue;
        const q = rec.q;
        const ok = E.isCorrect(q, it.picked);
        got += ok ? 1 : 0; total += 1;
        tally(byObj, q.obj, ok ? 1 : 0, 1); tally(byDomain, SP.domainOf(q.obj), ok ? 1 : 0, 1);
        (ok ? right : missed).push(it.id);
        items.push({ t: 'q', id: it.id, perm: it.perm, picked: it.picked, ok, flag: it.flag });
      } else {
        const rec = SP.ACT[it.id]; if (!rec) continue;
        const g = SP.acts.grade(rec.a, it.ans);
        const frac = g.total ? g.got / g.total : 0;
        got += frac; total += 1;
        const obj = rec.a.obj || '';
        if (obj) { tally(byObj, obj, frac, 1); tally(byDomain, SP.domainOf(obj), frac, 1); }
        items.push({ t: 'p', id: it.id, ans: it.ans, frac, ok: frac === 1 });
      }
    }
    const pct = total ? Math.round((got / total) * 1000) / 10 : 0;
    const att = {
      id: SP.uid(), runId: run.id, kind: run.kind, mode: run.mode, title: run.title, day: run.day, block: run.block,
      at: Date.now(), got: Math.round(got * 10) / 10, total, pct, byObj, byDomain, items,
      passPct: run.passPct, passed: run.passPct ? pct >= run.passPct : null,
      secs: Math.round((Date.now() - run.startedAt) / 1000), earlyReview: run.earlyReview,
    };
    if (run.kind === 'mock') { att.scaled = E.scaled(got / Math.max(1, total)); att.passed = att.scaled >= E.MOCK_PASS_SCALED; }
    SP.update((s) => {
      delete s.runs[run.id];
      s.attempts.push(att);
      // keep full details for the latest 80 attempts, summaries for the rest
      if (s.attempts.length > 80) for (const a of s.attempts.slice(0, s.attempts.length - 80)) delete a.items;
      if (s.attempts.length > 400) s.attempts.splice(0, s.attempts.length - 400);
      const d = run.day ? SP.dayState(s, run.day) : null;
      if (run.kind === 'pretest' && d) { d.pretest = Math.max(d.pretest || 0, pct); d.pretestTaken = true; }
      if (run.kind === 'block' && d) {
        const b = (d.blocks[run.block] = d.blocks[run.block] || {});
        b.best = Math.max(b.best || 0, pct); b.tries = (b.tries || 0) + 1;
        if (pct >= E.PASS) b.mastered = true;
      }
      if (run.kind === 'exam' && d) {
        d.examBest = Math.max(d.examBest || 0, pct); d.examTries = (d.examTries || 0) + 1;
        if (pct >= E.PASS) d.examPassed = true;
      }
      const now = Date.now();
      for (const id of missed) s.review[id] = { box: 1, due: now + E.BOX_DAYS[1] * SP.DAY_MS, added: (s.review[id] && s.review[id].added) || now, t: now };
      if (run.kind === 'review') {
        for (const id of right) {
          const r = s.review[id]; if (!r || r.gone) continue;
          if (run.earlyReview) continue; // practicing early: a right answer does not promote
          // graduated entries stay as a tombstone so a merge with an older copy cannot bring them back
          if (r.box >= 3) { s.review[id] = { gone: true, t: now }; s.reviewDone = (s.reviewDone || 0) + 1; }
          else { r.box += 1; r.due = now + E.BOX_DAYS[r.box] * SP.DAY_MS; r.t = now; }
        }
      }
    });
    return att;
  };
  function tally(map, k, c, t) { const e = (map[k] = map[k] || [0, 0]); e[0] += c; e[1] += t; }

  // ---------- Leitner (review deck + flashcards) ----------
  /** Question ids currently in the review deck (tombstones of graduated ones excluded). */
  E.reviewIds = function (s) { s = s || SP.state; return Object.keys(s.review).filter((id) => !s.review[id].gone); };
  E.reviewDue = function (s) {
    s = s || SP.state; const now = Date.now();
    return E.reviewIds(s).filter((id) => s.review[id].due <= now);
  };
  /** Flashcards: knew -> up one box (max 3); didn't -> box 1. Due = now + box interval. */
  E.cardAnswer = function (key, knew) {
    SP.update((s) => {
      const c = s.cards[key] || { box: 0 };
      c.box = knew ? Math.min(3, Math.max(1, c.box) + 1) : 1;
      c.due = Date.now() + E.BOX_DAYS[c.box] * SP.DAY_MS; c.t = Date.now();
      c.n = (c.n || 0) + 1;
      s.cards[key] = c;
    });
  };
  E.cardKey = (day, term) => 'd' + day + ':' + term.toLowerCase();

  // ---------- scaled estimate ----------
  /** Piecewise linear: 0% -> 100, 83.33% -> 750, 100% -> 900. An ESTIMATE only (CompTIA does not publish scaling). */
  E.scaled = function (frac) {
    frac = Math.max(0, Math.min(1, frac));
    const k = 5 / 6;
    const v = frac <= k ? 100 + (frac / k) * 650 : 750 + ((frac - k) / (1 - k)) * 150;
    return Math.round(v);
  };

  // ---------- mock exam ----------
  /** Split total into integer counts proportional to weights (largest remainder). */
  E.apportion = function (total, weights) {
    const keys = Object.keys(weights), sum = keys.reduce((a, k) => a + weights[k], 0);
    const raw = keys.map((k) => ({ k, v: (total * weights[k]) / sum }));
    const out = {}; let used = 0;
    for (const r of raw) { out[r.k] = Math.floor(r.v); used += out[r.k]; }
    raw.sort((a, b) => (b.v % 1) - (a.v % 1));
    for (let i = 0; used < total; i++, used++) out[raw[i % raw.length].k] += 1;
    return out;
  };
  /**
   * Build a mock: 3-4 PBQs first (unseen first) + MCQs by domain weight, ~80% from final bank, ~20% from day pools.
   * When a source runs short the other one fills in; if both run short the exam is shorter and says so.
   */
  E.buildMock = function (final, days, seen, seenP) {
    const pbqPool = final ? final.pbqs.slice() : [];
    const nP = Math.min(pbqPool.length, 3 + SP.randInt(2));
    const pbqs = E.draw(pbqPool, nP, seenP);
    const nQ = 90 - pbqs.length;
    const want = E.apportion(nQ, { 1: 12, 2: 22, 3: 18, 4: 28, 5: 20 });
    const fin = {}, dayq = {};
    for (let d = 1; d <= 5; d++) { fin[d] = []; dayq[d] = []; }
    if (final) for (const q of final.questions) { const d = SP.domainOf(q.obj); if (d) fin[d].push(q); }
    for (const day of days) for (const b of day.blocks) for (const q of b.questions) { const d = SP.domainOf(q.obj); if (d) dayq[d].push(q); }
    const qs = []; let short = 0;
    for (let d = 1; d <= 5; d++) {
      const n = want[d];
      const fromDay = Math.min(dayq[d].length, Math.round(n * 0.2));
      let a = E.draw(fin[d], n - fromDay, seen);
      let b = E.draw(dayq[d], n - a.length, seen);
      if (a.length + b.length < n) a = a.concat(E.draw(fin[d].filter((q) => !a.includes(q)), n - a.length - b.length, seen));
      short += n - a.length - b.length;
      qs.push(...a, ...b);
    }
    return { pbqs, questions: SP.shuffle(qs), short };
  };

  // ---------- readiness ----------
  /** Per-domain accuracy from the most recent exam-type answers (day exams, mocks, pretests), newest first, up to 40 per domain. */
  E.readiness = function (s) {
    s = s || SP.state;
    const out = {};
    for (let d = 1; d <= 5; d++) out[d] = { c: 0, t: 0 };
    const atts = s.attempts.filter((a) => ['exam', 'mock', 'pretest', 'block', 'drill', 'paper'].includes(a.kind)).slice().reverse();
    for (const a of atts) {
      for (const k of Object.keys(a.byDomain || {})) {
        const o = out[k]; if (!o || o.t >= 40) continue;
        o.c += a.byDomain[k][0]; o.t += a.byDomain[k][1];
      }
    }
    return out;
  };
  /** Objectives sorted weakest first across all attempts (needs >= 3 answers). */
  E.weakObjectives = function (s, minN) {
    s = s || SP.state; minN = minN || 3;
    const agg = {};
    for (const a of s.attempts) for (const k of Object.keys(a.byObj || {})) {
      const e = (agg[k] = agg[k] || [0, 0]); e[0] += a.byObj[k][0]; e[1] += a.byObj[k][1];
    }
    return Object.keys(agg).filter((k) => agg[k][1] >= minN)
      .map((k) => ({ obj: k, pct: Math.round((agg[k][0] / agg[k][1]) * 100), n: agg[k][1] }))
      .sort((a, b) => a.pct - b.pct);
  };

  // ---------- day progress ----------
  E.dayProgress = function (n, s) {
    s = s || SP.state;
    const m = SP.manifest().days[n];
    const d = s.days[n] || { blocks: {}, acts: {} };
    if (!m || !m.present) return { present: false };
    const blocks = m.blocks.map((b) => ({ id: b.id, title: b.title, ...(d.blocks && d.blocks[b.id]) }));
    const mastered = blocks.filter((b) => b.mastered).length;
    const acts = m.activities.filter((id) => d.acts && d.acts[id] && d.acts[id].done).length;
    let cardsSeen = 0;
    const prefix = 'd' + n + ':';
    for (const k in s.cards) if (k.startsWith(prefix)) cardsSeen++;
    return {
      present: true, skim: !!d.skim, pretest: !!d.pretestTaken, pretestPct: d.pretest, blocks, mastered,
      nblocks: blocks.length, acts, nacts: m.activities.length, examBest: d.examBest || 0, examPassed: !!d.examPassed,
      cardsSeen, nterms: m.nterms, done: !!d.examPassed && mastered === blocks.length,
    };
  };
})();
