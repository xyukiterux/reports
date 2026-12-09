/* Quiz views: start (creates a run), quiz runner (practice + exam modes), results. */
(function () {
  'use strict';
  const SP = window.SP, E = SP.E, esc = SP.esc, V = (SP.views = SP.views || {});
  const LET = 'ABCDEFGH';

  async function loadEverything() {
    const days = await SP.getAllDays();
    const final = await SP.getFinal();
    return { days, final };
  }
  SP.loadEverything = loadEverything;

  function msg(el, title, body) {
    SP.setTitle(title);
    el.innerHTML = `<h1>${esc(title)}</h1><div class="card">${body}</div>`;
  }

  // ---------- #/start/<kind>/... ----------
  V.start = async function ({ path, el, alive }) {
    const kind = path[1], n = Number(path[2]);
    const seen = SP.state.seen;
    let spec = null;
    if (kind === 'pretest' || kind === 'block' || kind === 'exam') {
      const d = await SP.getDay(n);
      if (!alive()) return;
      if (!d) return msg(el, `Day ${n || '?'} is coming soon`, `<p>This day's questions are not published yet.</p><p><a href="#/">Back to the plan</a></p>`);
      if (kind === 'pretest') {
        const pool = d.blocks.flatMap((b) => b.questions);
        spec = { kind, mode: 'practice', day: n, title: `Day ${n} pretest`, questions: E.drawBalanced(d.blocks.map((b) => b.questions), 10, seen),
          note: 'Test first: answer before you study. Wrong answers are expected and help you learn.' };
        if (!pool.length) spec = null;
      } else if (kind === 'block') {
        const b = d.blocks.find((x) => x.id === path[3]);
        if (!b) return msg(el, 'Block not found', `<p><a href="#/day/${n}">Back to Day ${n}</a></p>`);
        spec = { kind, mode: 'practice', day: n, block: b.id, title: `Block quiz: ${b.title}`, questions: E.draw(b.questions, 10, seen), passPct: E.PASS,
          note: 'Practice mode: you see the answer and explanation after each question. 80% marks the block mastered.' };
      } else {
        spec = { kind, mode: 'exam', day: n, title: `Day ${n} exam`, questions: E.drawBalanced(d.blocks.map((b) => b.questions), 30, seen),
          durationSec: 45 * 60, passPct: E.PASS, note: 'Exam mode: answers are shown after you submit. 45 minutes, pass at 80%.' };
      }
    } else if (kind === 'mock') {
      const { days, final } = await loadEverything();
      if (!alive()) return;
      const m = E.buildMock(final, days, seen, SP.state.seenP);
      if (!m.questions.length) return msg(el, 'Mock exam not ready', '<p>The question banks are not published yet.</p><p><a href="#/mock">Back</a></p>');
      spec = { kind: 'mock', mode: 'exam', title: 'Mock exam', questions: m.questions, pbqs: m.pbqs, durationSec: 90 * 60,
        note: m.short ? `The banks are still filling up: this mock has ${m.questions.length + m.pbqs.length} items instead of 90.` : 'PBQs come first, like the real exam. Tip: flag them and come back after the multiple choice.' };
    } else if (kind === 'review' || kind === 'review-early') {
      await loadEverything();
      if (!alive()) return;
      const early = kind === 'review-early';
      const r = SP.state.review;
      let ids = (early ? E.reviewIds() : E.reviewDue()).filter((id) => SP.Q[id]);
      ids.sort((a, b) => r[a].due - r[b].due);
      ids = ids.slice(0, 25);
      if (!ids.length) return msg(el, 'Nothing to review', '<p>Your review deck has nothing due. Missed questions land here automatically.</p><p><a href="#/review">Back to the review deck</a></p>');
      spec = { kind: 'review', mode: 'practice', title: early ? 'Review deck (early practice)' : 'Review deck', questions: SP.shuffle(ids.map((id) => SP.Q[id].q)),
        earlyReview: early, note: early ? 'Early practice: a wrong answer resets a card to box 1; right answers do not promote it until it is due.' : 'Right answers move a question up a box (1 → 3 → 7 days). Wrong answers send it back to box 1.' };
    } else if (kind === 'drill') {
      await loadEverything();
      if (!alive()) return;
      const weak = E.weakObjectives(SP.state, 3).filter((w) => w.pct < 85).slice(0, 4).map((w) => w.obj);
      const all = Object.values(SP.Q).map((r) => r.q);
      const groups = weak.map((o) => all.filter((q) => q.obj === o)).filter((g) => g.length);
      if (!groups.length) return msg(el, 'Weak-area drill', '<p>No weak objectives yet: take a day exam or a mock exam first (an objective needs at least 3 answers), or everything is above 85%.</p><p><a href="#/mock">Back</a></p>');
      spec = { kind: 'drill', mode: 'practice', title: `Weak-area drill: ${weak.join(', ')}`, questions: E.drawBalanced(groups, 20, SP.state.seen),
        note: 'Practice mode on your weakest objectives (lowest accuracy so far).' };
    }
    if (!spec || !spec.questions.length) return msg(el, 'Nothing to start', '<p>That quiz has no questions yet.</p><p><a href="#/">Back to the plan</a></p>');
    const run = E.createRun(spec);
    SP.replace('#/quiz/' + run.id);
  };

  // ---------- #/quiz/<runId> ----------
  V.quiz = async function ({ path, el, alive }) {
    let run = E.getRun(path[1]);
    if (!run) return msg(el, 'Quiz not found', '<p>This quiz was already submitted or does not exist.</p><p><a href="#/progress">See your history</a> · <a href="#/">Plan</a></p>');
    if (run.day) await SP.getDay(run.day);
    if (run.kind === 'mock' || run.kind === 'review' || run.kind === 'drill') await loadEverything();
    if (!alive()) return;
    SP.setTitle(run.title);
    const exam = run.mode === 'exam';
    let confirming = false;
    let submitted = false;

    const save = () => E.saveRun(run);
    function item() { return run.items[run.cur]; }

    function optsHtml(q, it, reveal) {
      const multi = q.answer.length > 1;
      return it.perm.map((oi, pos) => {
        const on = it.picked.includes(oi);
        let cls = 'opt';
        if (reveal) cls += q.answer.includes(oi) ? ' opt-correct' : on ? ' opt-wrong' : '';
        return `<label class="${cls}"><input type="${multi ? 'checkbox' : 'radio'}" name="q-${esc(it.id)}" value="${oi}" data-pos="${pos}"${on ? ' checked' : ''}${reveal ? ' disabled' : ''}>
          <span class="opt-letter" aria-hidden="true">${LET[pos]}</span><span class="opt-text">${esc(q.options[oi])}</span>${reveal && q.answer.includes(oi) ? '<span class="sr-only"> (correct answer)</span>' : ''}</label>`;
      }).join('');
    }
    function feedbackHtml(q, it) {
      const ok = E.isCorrect(q, it.picked);
      const wrongPicked = it.picked.filter((p) => !q.answer.includes(p));
      const others = it.perm.filter((oi) => !q.answer.includes(oi) && !wrongPicked.includes(oi) && q.why_wrong[oi]);
      const letter = (oi) => LET[it.perm.indexOf(oi)];
      return `<div class="feedback ${ok ? 'is-ok' : 'is-bad'}" role="status">
        <p class="fb-head">${ok ? '✓ Correct' : '✗ Not quite'} <span class="muted">· correct: ${q.answer.map(letter).sort().join(', ')}</span></p>
        <p>${esc(q.explain)}</p>
        ${wrongPicked.map((oi) => q.why_wrong[oi] ? `<p class="why"><strong>Why ${letter(oi)} is wrong:</strong> ${esc(q.why_wrong[oi])}</p>` : '').join('')}
        ${others.length ? `<details><summary>Why the other options are wrong</summary>${others.map((oi) => `<p class="why"><strong>${letter(oi)}:</strong> ${esc(q.why_wrong[oi])}</p>`).join('')}</details>` : ''}
      </div>`;
    }
    function navHtml() {
      return `<nav class="qnav" aria-label="Question navigator"><ol>${run.items.map((it, i) => {
        const rec = it.t === 'q' ? SP.Q[it.id] : SP.ACT[it.id];
        const answered = it.t === 'q' ? it.picked.length > 0 : rec && SP.acts.isAnswered(rec.a, it.ans);
        const st = [answered ? 'answered' : 'unanswered', it.flag ? 'flagged' : ''].filter(Boolean).join(', ');
        return `<li><button type="button" class="qn${answered ? ' done' : ''}${it.flag ? ' flag' : ''}${i === run.cur ? ' cur' : ''}" data-go="${i}"
          aria-label="Question ${i + 1}, ${st}"${i === run.cur ? ' aria-current="true"' : ''}>${i + 1}${it.t === 'p' ? '<small>PBQ</small>' : ''}</button></li>`;
      }).join('')}</ol></nav>`;
    }

    function render(focusSel) {
      const it = item();
      const n = run.items.length;
      const answeredN = run.items.filter((x) => (x.t === 'q' ? x.picked.length : SP.ACT[x.id] && SP.acts.isAnswered(SP.ACT[x.id].a, x.ans))).length;
      let body = '';
      if (it.t === 'q') {
        const rec = SP.Q[it.id];
        if (!rec) { body = '<p>This question is no longer in the bank.</p>'; }
        else {
          const q = rec.q, multi = q.answer.length > 1, reveal = !exam && it.checked;
          body = `<fieldset class="q" data-qid="${esc(q.id)}"><legend class="q-legend"><span class="q-meta">Question ${run.cur + 1} of ${n} · Obj ${esc(q.obj)}${multi ? ' · choose ' + q.answer.length : ''}</span></legend>
            <p class="stem" id="stem">${esc(q.stem)}</p>
            ${multi ? `<p class="hint">Select ${q.answer.length}. All must be right to score.</p>` : ''}
            <div class="opts" aria-describedby="stem">${optsHtml(q, it, reveal)}</div></fieldset>
            ${reveal ? feedbackHtml(q, it) : ''}`;
        }
      } else {
        const rec = SP.ACT[it.id];
        body = rec ? `<section class="pbq"><p class="q-meta">Question ${run.cur + 1} of ${n} · Performance-based (${esc(SP.acts.TYPE_LABEL[rec.a.type])})</p>
          <h2 class="pbq-title">${esc(rec.a.title)}</h2><div class="act" id="pbq-root">${SP.acts.render(rec.a, it.ans, { prefix: 'pbq' + run.cur })}</div></section>` : '<p>This PBQ is no longer in the bank.</p>';
      }
      const last = run.cur === n - 1;
      let controls;
      if (exam) {
        controls = `<div class="qctl">
          <button type="button" class="btn" data-act="prev" ${run.cur === 0 ? 'disabled' : ''}>← Prev</button>
          <button type="button" class="btn${it.flag ? ' on' : ''}" data-act="flag" aria-pressed="${it.flag}">⚑ ${it.flag ? 'Flagged' : 'Flag for review'}</button>
          ${last ? '<button type="button" class="btn primary" data-act="ask-submit">Review &amp; submit</button>' : '<button type="button" class="btn primary" data-act="next">Next →</button>'}
        </div>`;
      } else {
        const can = it.t === 'q' && it.picked.length > 0;
        controls = `<div class="qctl">${it.checked
          ? (last ? '<button type="button" class="btn primary" data-act="finish">See results</button>' : '<button type="button" class="btn primary" data-act="next">Next question →</button>')
          : `<button type="button" class="btn primary" data-act="check" ${can ? '' : 'disabled'}>Check answer</button>`}</div>`;
      }
      const confirmHtml = confirming ? (() => {
        const un = n - answeredN, fl = run.items.filter((x) => x.flag).length;
        return `<div class="confirm" role="alertdialog" aria-labelledby="cf-h"><h2 id="cf-h">Submit this exam?</h2>
          <p>${un ? `<strong>${un} unanswered</strong> (they count as wrong). ` : 'All questions answered. '}${fl ? `${fl} flagged for review.` : ''}</p>
          <div class="row"><button type="button" class="btn primary" data-act="submit">Submit now</button>
          <button type="button" class="btn" data-act="cancel-submit">Keep working</button></div></div>`;
      })() : '';
      el.innerHTML = `<div class="quiz ${exam ? 'mode-exam' : 'mode-practice'}">
        <div class="quiz-head">
          <h1 class="quiz-title">${esc(run.title)}</h1>
          <div class="quiz-stats"><span>${answeredN}/${n} answered</span>${run.endsAt ? `<span class="timer" id="timer" role="timer" aria-live="off">--:--</span>` : ''}</div>
          <div class="bar" aria-hidden="true"><span style="width:${Math.round(((run.cur + 1) / n) * 100)}%"></span></div>
        </div>
        ${run.note && run.cur === 0 && !confirming ? `<p class="note">${esc(run.note)}</p>` : ''}
        ${confirmHtml}
        <div class="quiz-body">${body}</div>
        ${controls}
        ${exam ? navHtml() + `<p class="kbd-hint muted">Keys: 1-6 pick · Enter next · ← → move · F flag</p>` : '<p class="kbd-hint muted">Keys: 1-6 pick · Enter check / next</p>'}
        ${exam && !confirming && !last ? '<p><button type="button" class="btn subtle" data-act="ask-submit">Review &amp; submit exam</button></p>' : ''}
      </div>`;
      tick();
      if (it.t === 'p' && SP.ACT[it.id]) {
        const root = el.querySelector('#pbq-root');
        SP.acts.bind(root, SP.ACT[it.id].a, it.ans, (ans, rerender, sel) => {
          save();
          if (rerender) { render(sel ? '#pbq-root ' + sel : null); }
          else { updateStatsOnly(); }
        });
      }
      if (focusSel) { const f = el.querySelector(focusSel); if (f) f.focus(); }
    }
    function updateStatsOnly() {
      const n = run.items.length;
      const answeredN = run.items.filter((x) => (x.t === 'q' ? x.picked.length : SP.ACT[x.id] && SP.acts.isAnswered(SP.ACT[x.id].a, x.ans))).length;
      const s = el.querySelector('.quiz-stats span'); if (s) s.textContent = `${answeredN}/${n} answered`;
      const nav = el.querySelector('.qnav'); if (nav) nav.outerHTML = navHtml();
    }

    function pick(oi, on) {
      const it = item(); if (it.t !== 'q' || (!exam && it.checked)) return;
      const q = SP.Q[it.id].q;
      if (q.answer.length > 1) {
        const s = new Set(it.picked);
        if (on === undefined) on = !s.has(oi);
        if (on) s.add(oi); else s.delete(oi);
        it.picked = it.perm.filter((x) => s.has(x));
      } else it.picked = [oi];
      save();
    }
    function check() {
      const it = item(); if (exam || it.t !== 'q' || it.checked || !it.picked.length) return;
      it.checked = true; save(); render('.feedback');
      const fb = el.querySelector('.feedback'); if (fb) { fb.setAttribute('tabindex', '-1'); fb.focus(); }
    }
    function goTo(i) {
      if (i < 0 || i >= run.items.length) return;
      run.cur = i; confirming = false; save(); render(); el.querySelector('.quiz-body').scrollIntoView({ block: 'nearest' });
      const first = el.querySelector('.quiz-body input, .quiz-body select'); if (first) first.focus({ preventScroll: true });
    }
    function submit() {
      if (submitted) return;
      submitted = true;
      const att = E.submitRun(run);
      SP.replace('#/results/' + att.id);
    }

    el.addEventListener('change', (e) => {
      const t = e.target;
      if (t.closest('#pbq-root')) return;
      if (t.matches('.opts input')) {
        pick(+t.value, t.checked);
        if (exam) updateStatsOnly();
        else { const c = el.querySelector('[data-act="check"]'); if (c) c.disabled = !item().picked.length; updateStatsOnly(); }
      }
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || b.closest('#pbq-root')) return;
      const a = b.getAttribute('data-act');
      if (b.hasAttribute('data-go')) return goTo(+b.getAttribute('data-go'));
      if (a === 'prev') goTo(run.cur - 1);
      else if (a === 'next') goTo(run.cur + 1);
      else if (a === 'flag') { item().flag = !item().flag; save(); render('[data-act="flag"]'); }
      else if (a === 'check') check();
      else if (a === 'finish') submit();
      else if (a === 'ask-submit') { confirming = true; render('[data-act="submit"]'); }
      else if (a === 'cancel-submit') { confirming = false; render(); }
      else if (a === 'submit') submit();
    });
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t.tagName === 'INPUT' && !['radio', 'checkbox'].includes(t.type)))) return;
      if (t && t.closest && t.closest('#pbq-root')) return;
      const it = item();
      if (/^[1-8]$/.test(e.key) && it.t === 'q') {
        const pos = +e.key - 1; if (pos >= it.perm.length) return;
        e.preventDefault();
        if (!exam && it.checked) return;
        pick(it.perm[pos]);
        render(`.opts input[data-pos="${pos}"]`);
      } else if (e.key === 'Enter') {
        if (t && (t.tagName === 'BUTTON' || t.tagName === 'A' || t.tagName === 'SUMMARY')) return;
        e.preventDefault();
        if (confirming) return;
        if (exam) { if (run.cur < run.items.length - 1) goTo(run.cur + 1); else { confirming = true; render('[data-act="submit"]'); } }
        else if (!it.checked) check();
        else if (run.cur < run.items.length - 1) goTo(run.cur + 1);
        else submit();
      } else if (exam && e.key === 'ArrowRight' && !(t && t.type === 'radio')) { goTo(run.cur + 1); }
      else if (exam && e.key === 'ArrowLeft' && !(t && t.type === 'radio')) { goTo(run.cur - 1); }
      else if (exam && (e.key === 'f' || e.key === 'F')) { it.flag = !it.flag; save(); render(); }
    }
    document.addEventListener('keydown', onKey);
    SP.onLeave(() => document.removeEventListener('keydown', onKey));

    function tick() {
      if (!run.endsAt) return;
      const left = (run.endsAt - Date.now()) / 1000;
      const t = el.querySelector('#timer');
      if (t) {
        t.textContent = '⏱ ' + SP.fmtClock(left);
        t.classList.toggle('low', left < 300);
        t.setAttribute('aria-label', `${Math.ceil(left / 60)} minutes left`);
      }
      if (left <= 0) { SP.toast('Time is up: the exam was submitted.'); submit(); }
    }
    if (run.endsAt) {
      const iv = setInterval(() => { if (!alive()) return clearInterval(iv); tick(); }, 500);
      SP.onLeave(() => clearInterval(iv));
    }
    render();
  };

  // ---------- #/results/<attemptId> ----------
  function retakeHash(a) {
    if (a.kind === 'pretest') return `#/start/pretest/${a.day}`;
    if (a.kind === 'block') return `#/start/block/${a.day}/${encodeURIComponent(a.block)}`;
    if (a.kind === 'exam') return `#/start/exam/${a.day}`;
    if (a.kind === 'mock') return '#/start/mock';
    if (a.kind === 'review') return '#/review';
    if (a.kind === 'drill') return '#/start/drill';
    if (a.kind === 'paper') return '#/print';
    return '#/';
  }
  SP.retakeHash = retakeHash;
  function pctBar(p, target) {
    return `<span class="meter" aria-hidden="true"><span class="fill${p >= (target || 80) ? ' good' : p >= 60 ? ' mid' : ' low'}" style="width:${Math.max(0, Math.min(100, p))}%"></span>${target ? `<span class="target" style="left:${target}%"></span>` : ''}</span>`;
  }
  SP.pctBar = pctBar;

  V.results = async function ({ path, el, alive }) {
    const a = SP.state.attempts.find((x) => x.id === path[1]);
    if (!a) return msg(el, 'Result not found', '<p>That result is not in this browser\'s history.</p><p><a href="#/progress">History</a></p>');
    if (a.day) await SP.getDay(a.day);
    if (['mock', 'review', 'drill', 'paper'].includes(a.kind)) await loadEverything();
    if (!alive()) return;
    SP.setTitle(`Results: ${esc(a.title)}`);
    const objs = Object.keys(a.byObj || {}).sort((x, y) => x.localeCompare(y, undefined, { numeric: true }));
    const objRows = objs.map((o) => {
      const [c, t] = a.byObj[o]; const p = Math.round((c / t) * 100);
      return `<tr><th scope="row">${esc(o)}</th><td>${Math.round(c * 10) / 10} / ${t}</td><td>${p}%</td><td class="barcell">${pctBar(p, 80)}</td></tr>`;
    }).join('');
    let head;
    if (a.kind === 'mock') {
      head = `<div class="score-big ${a.passed ? 'pass' : 'fail'}"><span class="num">${a.scaled}</span><span class="of">/ 900</span></div>
        <p class="estimate"><strong>Estimate only.</strong> Raw ${a.pct}% (${a.got} of ${a.total}) mapped to a 100-900 scale with the pass line (750) at about 83%. CompTIA does not publish its scaling.</p>
        <p class="verdict">${a.passed ? '✓ Above the 750 pass line' : '✗ Below the 750 pass line'}</p>`;
    } else {
      head = `<div class="score-big ${a.passPct ? (a.passed ? 'pass' : 'fail') : ''}"><span class="num">${a.pct}%</span><span class="of">${a.got} of ${a.total} correct</span></div>
        ${a.passPct ? `<p class="verdict">${a.passed ? `✓ Passed (${a.passPct}% needed)${a.kind === 'block' ? ': block mastered' : ''}` : `✗ Not yet: ${a.passPct}% needed. Review the misses below, then retake with new questions.`}</p>` : ''}
        ${a.kind === 'pretest' ? '<p class="verdict">Pretest done. A low score here is normal: now study the blocks, watching for what you missed.</p>' : ''}`;
    }
    let domains = '';
    if (a.kind === 'mock' || a.kind === 'drill') {
      domains = `<h2>By domain</h2><table class="tbl"><thead><tr><th scope="col">Domain</th><th scope="col">Score</th><th scope="col">%</th><th scope="col"><span class="sr-only">Bar</span></th></tr></thead><tbody>${
        [1, 2, 3, 4, 5].filter((d) => a.byDomain[d]).map((d) => {
          const [c, t] = a.byDomain[d]; const p = Math.round((c / t) * 100);
          return `<tr><th scope="row">${d}.0 ${esc(SP.DOMAINS[d].name)} <small class="muted">(${SP.DOMAINS[d].w}%)</small></th><td>${Math.round(c * 10) / 10} / ${t}</td><td>${p}%</td><td class="barcell">${pctBar(p, 83)}</td></tr>`;
        }).join('')}</tbody></table>`;
      const weak = objs.map((o) => ({ o, p: Math.round((a.byObj[o][0] / a.byObj[o][1]) * 100), t: a.byObj[o][1] })).filter((x) => x.p < 75).sort((x, y) => x.p - y.p);
      domains += `<h2>Weak objectives</h2>${weak.length ? `<ul class="weak">${weak.map((w) => `<li><strong>${esc(w.o)}</strong>: ${w.p}% of ${w.t}</li>`).join('')}</ul>
        <p><a class="btn" href="#/start/drill">Start a weak-area drill</a></p>` : '<p>No objective below 75% in this exam.</p>'}`;
    }
    const missed = (a.items || []).filter((x) => !x.ok);
    const missedHtml = missed.map((x, i) => {
      if (x.t === 'p') {
        const rec = SP.ACT[x.id]; if (!rec) return '';
        return `<article class="missed pbq-review"><h3>PBQ: ${esc(rec.a.title)} <small class="muted">(${Math.round(x.frac * 100)}%)</small></h3>
          <div class="act">${SP.acts.render(rec.a, x.ans, { reveal: true, prefix: 'rv' + i })}</div></article>`;
      }
      const rec = SP.Q[x.id]; if (!rec) return '';
      const q = rec.q;
      const letter = (oi) => LET[x.perm.indexOf(oi)];
      const yours = x.picked.length ? x.picked.map((oi) => `${letter(oi)}. ${esc(q.options[oi])}`).join('<br>') : '<em>No answer</em>';
      const right = q.answer.map((oi) => `${letter(oi)}. ${esc(q.options[oi])}`).join('<br>');
      const why = x.picked.filter((oi) => !q.answer.includes(oi) && q.why_wrong[oi]).map((oi) => `<p class="why"><strong>Why ${letter(oi)} is wrong:</strong> ${esc(q.why_wrong[oi])}</p>`).join('');
      return `<article class="missed"><p class="q-meta">Obj ${esc(q.obj)}${x.flag ? ' · ⚑ flagged' : ''}</p><p class="stem">${esc(q.stem)}</p>
        <div class="ans-grid"><div><span class="lbl">Your answer</span><div class="bad-text">${yours}</div></div><div><span class="lbl">Correct</span><div class="good-text">${right}</div></div></div>
        <p class="explain">${esc(q.explain)}</p>${why}</article>`;
    }).join('');
    const back = a.day ? `<a class="btn" href="#/day/${a.day}">Back to Day ${a.day}</a>` : a.kind === 'mock' || a.kind === 'drill' ? '<a class="btn" href="#/mock">Mock exams</a>' : a.kind === 'review' ? '<a class="btn" href="#/review">Review deck</a>' : '<a class="btn" href="#/">Plan</a>';
    el.innerHTML = `<p class="crumbs"><a href="#/">Plan</a>${a.day ? ` › <a href="#/day/${a.day}">Day ${a.day}</a>` : ''} › Results</p>
      <h1>Results: ${esc(a.title)}</h1>
      <section class="card results-head">${head}
        <p class="muted">${SP.fmtDate(a.at)}${a.kind === 'paper' ? ' · graded from paper' : ` · ${Math.floor(a.secs / 60)} min ${a.secs % 60} s`}${missed.length ? ` · ${missed.filter((x) => x.t === 'q').length} missed question(s) added to the review deck` : ''}</p>
        <div class="row">${a.kind !== 'paper' ? `<a class="btn primary" href="${retakeHash(a)}" id="retake">${a.kind === 'review' ? 'Back to review deck' : 'Retake (new questions)'}</a>` : ''}${back}</div>
      </section>
      ${domains}
      ${objRows ? `<h2>By objective</h2><table class="tbl"><thead><tr><th scope="col">Objective</th><th scope="col">Score</th><th scope="col">%</th><th scope="col"><span class="sr-only">Bar</span></th></tr></thead><tbody>${objRows}</tbody></table>` : ''}
      <h2>${missed.length ? `Missed (${missed.length})` : 'Nothing missed'}</h2>
      ${missed.length ? missedHtml : '<p>Every answer was right. 🎯</p>'}`;
  };
})();
