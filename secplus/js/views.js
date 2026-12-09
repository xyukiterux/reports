/* Page views: home/plan, day, skim, block, activity, review deck, flashcards, terms, mock, study, progress, more. */
(function () {
  'use strict';
  const SP = window.SP, E = SP.E, esc = SP.esc, V = (SP.views = SP.views || {});
  const WD = { weekday: 'short', month: 'short', day: 'numeric' };
  const check = (on) => `<span class="ck${on ? ' on' : ''}" aria-hidden="true">${on ? '✓' : ''}</span><span class="sr-only">${on ? 'done' : 'not done'}</span>`;
  const todayKey = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

  function comingSoon(el, n) {
    SP.setTitle(`Day ${n}: coming soon`);
    el.innerHTML = `<p class="crumbs"><a href="#/">Plan</a> › Day ${n}</p><h1>Day ${n}: coming soon</h1>
      <div class="card soon"><p><strong>${esc(SP.DAY_THEMES[n] || '')}</strong></p>
      <p>This day's material is still being written. Everything else keeps working; come back after the next update.</p>
      <p><a class="btn" href="#/">Back to the plan</a></p></div>`;
  }

  // ---------- next step ----------
  function nextStep() {
    for (let n = 1; n <= 7; n++) {
      const p = E.dayProgress(n);
      if (!p.present || p.done) continue;
      if (!p.skim) return { label: `Day ${n}: read the skim sheet`, href: `#/day/${n}/skim` };
      if (!p.pretest) return { label: `Day ${n}: take the pretest`, href: `#/start/pretest/${n}` };
      const b = p.blocks.find((x) => !x.mastered);
      if (b) return { label: `Day ${n}: ${b.title}`, href: `#/day/${n}/block/${encodeURIComponent(b.id)}` };
      if (p.acts < p.nacts) return { label: `Day ${n}: activities`, href: `#/day/${n}?s=acts` };
      return { label: `Day ${n}: day exam`, href: `#/day/${n}` };
    }
    return { label: 'Mock exams + weak-area drill', href: '#/mock' };
  }

  // ---------- home ----------
  V.home = async function ({ el }) {
    SP.setTitle('');
    const s = SP.state, m = SP.manifest();
    const daysLeft = Math.ceil((SP.EXAM_DATE.getTime() - todayKey()) / SP.DAY_MS);
    const runs = Object.values(s.runs).sort((a, b) => b.startedAt - a.startedAt);
    const nx = nextStep();
    const due = E.reviewDue().length;
    const tk = todayKey();
    let cal = '';
    for (let n = 1; n <= 7; n++) {
      const p = E.dayProgress(n);
      const date = SP.dayDate(n);
      const isToday = date.getTime() === tk;
      const mm = m.days[n];
      cal += `<li class="daycard${isToday ? ' today' : ''}${p.done ? ' done' : ''}${p.present ? '' : ' missing'}">
        <a href="#/day/${n}" class="daylink">
          <span class="dc-date">${date.toLocaleDateString(undefined, WD)}${isToday ? ' · <strong>today</strong>' : ''}</span>
          <span class="dc-title">Day ${n}${p.done ? ' ✓' : ''}</span>
          <span class="dc-theme">${esc(p.present ? mm.title : SP.DAY_THEMES[n])}</span>
          <span class="dc-obj muted">Obj ${SP.DAY_OBJS[n]}</span>
          ${p.present ? `<span class="dc-prog">
            <span title="Skim">${check(p.skim)} Skim</span>
            <span>${check(p.pretest)} Pretest</span>
            <span>${check(p.mastered === p.nblocks)} Blocks ${p.mastered}/${p.nblocks}</span>
            <span>${check(p.acts === p.nacts && p.nacts > 0)} Activities ${p.acts}/${p.nacts}</span>
            <span>${check(p.examPassed)} Exam ${p.examBest ? p.examBest + '%' : '-'}</span></span>` : '<span class="dc-soon">Coming soon</span>'}
        </a></li>`;
    }
    const mockDays = [17, 18, 19, 20].map((d) => new Date(2026, 11, d));
    cal += `<li class="daycard mock${mockDays.some((d) => d.getTime() === tk) ? ' today' : ''}"><a href="#/mock" class="daylink">
      <span class="dc-date">${mockDays[0].toLocaleDateString(undefined, WD)} - ${mockDays[3].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
      <span class="dc-title">Mock exams</span><span class="dc-theme">One full 90-question mock per day + weak-area drill + review deck</span>
      <span class="dc-prog"><span>${s.attempts.filter((a) => a.kind === 'mock').length} mock(s) taken</span></span></a></li>
      <li class="daycard exam${SP.EXAM_DATE.getTime() === tk ? ' today' : ''}"><div class="daylink">
      <span class="dc-date">${SP.EXAM_DATE.toLocaleDateString(undefined, WD)}</span><span class="dc-title">Exam day</span>
      <span class="dc-theme">CompTIA Security+ SY0-701. Sleep well the night before.</span></div></li>`;
    const rd = E.readiness(s);
    let wsum = 0, wtot = 0;
    const bars = [1, 2, 3, 4, 5].map((d) => {
      const r = rd[d], p = r.t ? Math.round((r.c / r.t) * 100) : null;
      if (p != null) { wsum += p * SP.DOMAINS[d].w; wtot += SP.DOMAINS[d].w; }
      return `<li><span class="rd-name">${d}.0 ${esc(SP.DOMAINS[d].name)} <small class="muted">${SP.DOMAINS[d].w}%</small></span>
        ${SP.pctBar(p || 0, 83)}<span class="rd-val">${p == null ? 'no data' : p + '%'} <small class="muted">${r.t ? '(' + Math.round(r.t) + ' answers)' : ''}</small></span></li>`;
    }).join('');
    const overall = wtot ? Math.round(wsum / wtot) : null;
    el.innerHTML = `
      <section class="hero"><h1>Security+ in 7 Days</h1>
        <p class="sub">${daysLeft > 0 ? `<strong>${daysLeft} day${daysLeft === 1 ? '' : 's'}</strong> to the exam (Mon Dec 21, 2026).` : daysLeft === 0 ? '<strong>Exam day.</strong> You have done the work. Read the exam strategy once, then go.' : 'The exam date has passed.'}
        One chunk a day: skim, pretest, study blocks, activities, day exam.</p>
        <div class="row cta">
          ${runs.length ? `<a class="btn primary" href="#/quiz/${esc(runs[0].id)}">Resume: ${esc(runs[0].title)}</a>` : ''}
          <a class="btn ${runs.length ? '' : 'primary'}" href="${nx.href}" id="next-step">Next: ${esc(nx.label)}</a>
          ${s.last && s.last.hash ? `<a class="btn" href="${esc(s.last.hash)}" id="continue">Continue where you left off: ${esc(s.last.title || s.last.hash)}</a>` : ''}
          ${due ? `<a class="btn" href="#/review">Review deck: ${due} due</a>` : ''}
        </div>
      </section>
      <aside class="notice" role="note">${SP.content.bookNote}</aside>
      ${m.days && Object.keys(m.days).length ? '' : '<div class="notice warn">No data files were found. Run <code>python3 build_data.py</code> in the site folder.</div>'}
      <h2>The plan</h2><ol class="calendar">${cal}</ol>
      <h2>Readiness</h2>
      <section class="card readiness"><p class="muted">Per domain, from your most recent quizzes and exams (up to 40 answers per domain). Aim for 83%+ (the marker) before Dec 21.</p>
        <ul class="rd">${bars}</ul>
        <p>${overall == null ? 'Take a pretest or quiz to see your readiness.' : `Weighted overall: <strong>${overall}%</strong> ${overall >= 83 ? '(on track)' : '(keep going)'}`}</p></section>`;
  };

  // ---------- day ----------
  V.day = async function (ctx) {
    const { path, el, alive, query } = ctx;
    if (query.s === 'acts') SP.scrollTarget = '#acts';
    const n = Number(path[1]);
    if (!(n >= 1 && n <= 7)) return V.notfound(ctx);
    if (path[2] === 'skim') return skim(ctx, n);
    if (path[2] === 'block') return block(ctx, n, path[3]);
    const d = await SP.getDay(n);
    if (!alive()) return;
    if (!d) return comingSoon(el, n);
    SP.setTitle(`Day ${n}`);
    const p = E.dayProgress(n), ds = SP.state.days[n] || { acts: {} };
    const date = SP.dayDate(n).toLocaleDateString(undefined, WD);
    const runs = Object.values(SP.state.runs).filter((r) => r.day === n);
    const step = (num, done, title, body) => `<li class="step${done ? ' done' : ''}"><div class="step-num" aria-hidden="true">${done ? '✓' : num}</div>
      <div class="step-body"><h2>${num}. ${title} <span class="sr-only">${done ? '(done)' : '(not done)'}</span></h2>${body}</div></li>`;
    const blocks = d.blocks.map((b, i) => {
      const bp = (ds.blocks || {})[b.id] || {};
      return `<li class="blockrow${bp.mastered ? ' done' : ''}">${check(bp.mastered)}
        <a href="#/day/${n}/block/${encodeURIComponent(b.id)}">Block ${i + 1}: ${esc(b.title)}</a>
        <span class="muted">${b.videos.length} video${b.videos.length === 1 ? '' : 's'} · ${bp.best != null ? 'best ' + bp.best + '%' : 'quiz not taken'}${bp.mastered ? ' · mastered' : ''}</span></li>`;
    }).join('');
    const acts = d.activities.map((a) => {
      const st = (ds.acts || {})[a.id] || {};
      return `<li class="blockrow${st.done ? ' done' : ''}">${check(st.done)} <a href="#/act/${n}/${encodeURIComponent(a.id)}">${esc(a.title)}</a>
        <span class="muted">${esc(SP.acts.TYPE_LABEL[a.type] || a.type)}${st.best != null && a.type !== 'hands_on' ? ' · best ' + st.best + '%' : ''}</span></li>`;
    }).join('');
    el.innerHTML = `<p class="crumbs"><a href="#/">Plan</a> › Day ${n}</p>
      <h1>Day ${n}: ${esc(d.title)}</h1>
      <p class="muted">${date} · Objectives ${d.objectives.map((o) => esc(o.id)).join(', ')}</p>
      ${p.done ? '<div class="notice ok">✓ Day complete: day exam passed and every block mastered.</div>' : ''}
      ${runs.map((r) => `<div class="notice"><a href="#/quiz/${esc(r.id)}">Resume in-progress: ${esc(r.title)}</a></div>`).join('')}
      <details class="card"><summary>Objectives + time plan</summary><ul>${d.objectives.map((o) => `<li><strong>${esc(o.id)}</strong> ${esc(o.name)}</li>`).join('')}</ul>
        <p>${esc(d.time_plan)}</p></details>
      <ol class="steps">
        ${step(1, p.skim, 'Skim', `<p>One page of the facts most likely to be tested. Read it fast, then mark it read.</p><p><a class="btn" href="#/day/${n}/skim">Open skim sheet</a> <a class="btn subtle" href="#/print/${n}/skim">Print</a></p>`)}
        ${step(2, p.pretest, 'Pretest: test first', `<p>10 questions before you study. Do not look anything up: guessing wrong now makes the right answer stick later.</p>
          <p><a class="btn${p.pretest ? '' : ' primary'}" href="#/start/pretest/${n}" id="start-pretest">${p.pretest ? 'Take another pretest' : 'Start pretest (10Q)'}</a>${p.pretest ? ` <span class="muted">best ${p.pretestPct}%</span>` : ''}</p>`)}
        ${step(3, p.mastered === p.nblocks, `Blocks <span class="muted">${p.mastered}/${p.nblocks} mastered</span>`, `<p>Each block: Messer videos → notes, terms, traps → block quiz (10Q, 80% = mastered).</p><ul class="blocklist">${blocks}</ul>`)}
        ${step(4, p.nacts > 0 && p.acts === p.nacts, `<span id="acts">Activities</span> <span class="muted">${p.acts}/${p.nacts}</span>`, `<p>PBQ practice: matching, ordering, classifying, scenarios, hands-on.</p><ul class="blocklist">${acts}</ul>`)}
        ${step(5, p.examPassed, 'Day exam', `<p>30 questions across all blocks · 45-minute timer · pass at 80%. Retakes draw new questions.</p>
          <p><a class="btn${p.mastered === p.nblocks && !p.examPassed ? ' primary' : ''}" href="#/start/exam/${n}" id="start-exam">${p.examBest ? 'Retake day exam (new questions)' : 'Start day exam'}</a>${p.examBest ? ` <span class="muted">best ${p.examBest}%${p.examPassed ? ' · passed' : ''}</span>` : ''}</p>`)}
        ${step(6, p.cardsSeen >= p.nterms && p.nterms > 0, `Flashcards <span class="muted">${Math.min(p.cardsSeen, p.nterms)}/${p.nterms} studied</span>`, `<p>Every term of the day, with spaced repetition.</p><p><a class="btn" href="#/cards/${n}">Study Day ${n} flashcards</a></p>`)}
      </ol>
      <p class="row"><a class="btn subtle" href="#/print">Print center</a>${n > 1 ? ` <a class="btn subtle" href="#/day/${n - 1}">← Day ${n - 1}</a>` : ''}${n < 7 ? ` <a class="btn subtle" href="#/day/${n + 1}">Day ${n + 1} →</a>` : ''}</p>`;
  };

  async function skim({ el, alive }, n) {
    const d = await SP.getDay(n);
    if (!alive()) return;
    if (!d) return comingSoon(el, n);
    SP.setTitle(`Day ${n} skim`);
    const done = !!(SP.state.days[n] || {}).skim;
    el.innerHTML = `<p class="crumbs"><a href="#/">Plan</a> › <a href="#/day/${n}">Day ${n}</a> › Skim</p>
      <h1>Day ${n} skim: ${esc(d.title)}</h1>
      <div class="skim">${d.skim.map((s) => `<section><h2>${esc(s.h)}</h2><ul>${s.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></section>`).join('')}</div>
      <p class="row"><button type="button" class="btn primary" id="mark-skim" ${done ? 'disabled' : ''}>${done ? '✓ Marked as read' : 'Mark as read'}</button>
      <a class="btn" href="#/start/pretest/${n}">Next: pretest</a> <a class="btn subtle" href="#/print/${n}/skim">Print</a></p>`;
    el.querySelector('#mark-skim').addEventListener('click', (e) => {
      SP.update((s) => { SP.dayState(s, n).skim = true; });
      e.target.textContent = '✓ Marked as read'; e.target.disabled = true; SP.toast('Skim marked as read.');
    });
  }

  async function block({ el, alive }, n, bid) {
    const d = await SP.getDay(n);
    if (!alive()) return;
    if (!d) return comingSoon(el, n);
    const i = d.blocks.findIndex((b) => b.id === bid);
    if (i < 0) { el.innerHTML = `<h1>Block not found</h1><p><a href="#/day/${n}">Back to Day ${n}</a></p>`; return; }
    const b = d.blocks[i], bp = ((SP.state.days[n] || {}).blocks || {})[b.id] || {};
    SP.setTitle(`Day ${n} · ${b.title}`);
    const prev = d.blocks[i - 1], next = d.blocks[i + 1];
    el.innerHTML = `<p class="crumbs"><a href="#/">Plan</a> › <a href="#/day/${n}">Day ${n}</a> › Block ${i + 1}</p>
      <h1>${esc(b.title)}</h1>
      <p class="muted">Objectives ${b.objectives.map(esc).join(', ')} · ${bp.mastered ? '✓ mastered' : bp.best != null ? 'best quiz ' + bp.best + '%' : 'quiz not taken yet'}</p>
      <section class="card"><h2>1 · Watch (Professor Messer)</h2>
        <ul class="videos">${b.videos.map((v) => `<li><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${esc(v.title)}<span class="sr-only"> (opens in a new tab)</span> ↗</a>${v.obj ? ` <span class="muted">${esc(v.obj)}</span>` : ''}</li>`).join('')}</ul></section>
      <section class="notes"><h2>2 · Notes</h2><div class="prose">${b.notes_html}</div></section>
      <section><h2>3 · Terms (${b.terms.length})</h2><dl class="terms">${b.terms.map((t) => `<div><dt>${esc(t.term)}</dt><dd>${esc(t.def)}${t.obj ? ` <span class="muted">(${esc(t.obj)})</span>` : ''}</dd></div>`).join('')}</dl></section>
      <section><h2>4 · Exam traps</h2><ul class="traps">${b.traps.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>
      <section class="card cta-card"><h2>5 · Block quiz</h2><p>10 questions from this block (${b.questions.length} in the pool), unseen ones first. Instant feedback. 80% = mastered.</p>
        <p class="row"><a class="btn primary" id="start-block" href="#/start/block/${n}/${encodeURIComponent(b.id)}">${bp.tries ? 'Retake block quiz (new questions)' : 'Start block quiz'}</a></p></section>
      <p class="row">${prev ? `<a class="btn subtle" href="#/day/${n}/block/${encodeURIComponent(prev.id)}">← ${esc(prev.title)}</a>` : ''}
        ${next ? `<a class="btn subtle" href="#/day/${n}/block/${encodeURIComponent(next.id)}">${esc(next.title)} →</a>` : `<a class="btn subtle" href="#/day/${n}">Back to Day ${n}</a>`}</p>`;
  }

  // ---------- activity ----------
  V.act = async function ({ path, el, alive }) {
    const n = Number(path[1]);
    const d = await SP.getDay(n);
    if (!alive()) return;
    if (!d) return comingSoon(el, n);
    const a = d.activities.find((x) => x.id === path[2]);
    if (!a) { el.innerHTML = `<h1>Activity not found</h1><p><a href="#/day/${n}">Back to Day ${n}</a></p>`; return; }
    SP.setTitle(a.title);
    let ans = SP.acts.init(a), reveal = false;
    const idx = d.activities.indexOf(a), next = d.activities[idx + 1];
    el.innerHTML = `<p class="crumbs"><a href="#/">Plan</a> › <a href="#/day/${n}">Day ${n}</a> › Activity</p>
      <h1>${esc(a.title)}</h1><p class="muted">${esc(SP.acts.TYPE_LABEL[a.type] || a.type)}</p>
      <div class="act card" id="act-root"></div>
      <p class="row" id="act-ctl"></p>
      <p class="row"><a class="btn subtle" href="#/day/${n}">Back to Day ${n}</a>${next ? ` <a class="btn subtle" href="#/act/${n}/${encodeURIComponent(next.id)}">Next activity →</a>` : ''}</p>`;
    const root = el.querySelector('#act-root'), ctl = el.querySelector('#act-ctl');
    function record(pct) {
      SP.update((s) => {
        const st = (SP.dayState(s, n).acts[a.id] = SP.dayState(s, n).acts[a.id] || {});
        st.done = true; st.best = Math.max(st.best || 0, pct); st.at = Date.now();
      });
    }
    function draw(focusSel) {
      root.innerHTML = SP.acts.render(a, ans, { reveal, prefix: 'a' });
      ctl.innerHTML = a.type === 'hands_on' ? '' : reveal
        ? '<button type="button" class="btn primary" data-c="again">Try again (reshuffled)</button>'
        : `<button type="button" class="btn primary" data-c="check">Check answers</button>${SP.acts.isAnswered(a, ans) ? '' : ' <span class="muted">Answer every part first, or check anyway.</span>'}`;
      if (focusSel) { const f = el.querySelector(focusSel); if (f) f.focus(); }
    }
    SP.acts.bind(root, a, ans, (x, rerender, sel) => {
      if (a.type === 'hands_on') { if (ans.did) record(100); rerender ? draw('#act-root ' + sel) : null; return; }
      if (rerender) draw('#act-root ' + sel);
      else if (!reveal) ctl.querySelector('.muted') && SP.acts.isAnswered(a, ans) && (ctl.querySelector('.muted').textContent = '');
    });
    ctl.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.c === 'check') {
        reveal = true; const g = SP.acts.grade(a, ans); record(Math.round((g.got / g.total) * 100)); draw('[data-c="again"]');
        root.querySelector('.act-result') && root.querySelector('.act-result').scrollIntoView({ block: 'nearest' });
      } else if (b.dataset.c === 'again') { ans = SP.acts.init(a); reveal = false; draw('[data-c="check"]'); }
    });
    draw();
  };

  // ---------- review deck ----------
  V.review = async function ({ el }) {
    SP.setTitle('Review deck');
    const r = SP.state.review, ids = E.reviewIds(), due = E.reviewDue();
    const boxes = { 1: 0, 2: 0, 3: 0 };
    for (const id of ids) boxes[r[id].box] = (boxes[r[id].box] || 0) + 1;
    const nextDue = ids.filter((id) => !due.includes(id)).map((id) => r[id].due).sort((a, b) => a - b)[0];
    el.innerHTML = `<h1>Review deck</h1>
      <p>Every question you miss lands here (box 1). Answer it right when it is due and it moves up: box 1 → 1 day, box 2 → 3 days, box 3 → 7 days,
      then it leaves the deck. A wrong answer sends it back to box 1.</p>
      <div class="stats">
        <div class="stat"><span class="num" id="due-count">${due.length}</span><span>due now</span></div>
        <div class="stat"><span class="num">${ids.length}</span><span>in deck</span></div>
        <div class="stat"><span class="num">${SP.state.reviewDone || 0}</span><span>graduated</span></div>
      </div>
      <p class="muted">Box 1: ${boxes[1]} · Box 2: ${boxes[2]} · Box 3: ${boxes[3]}${nextDue ? ` · next due ${SP.fmtDate(nextDue)}` : ''}</p>
      <p class="row">${due.length ? `<a class="btn primary" href="#/start/review" id="start-review">Review ${Math.min(25, due.length)} due question${due.length === 1 ? '' : 's'}</a>` : '<span class="notice ok">Nothing due right now.</span>'}
      ${ids.length ? '<a class="btn" href="#/start/review-early">Practice the whole deck early</a>' : ''}</p>`;
  };

  // ---------- flashcards ----------
  V.cards = async function ({ path, el, alive }) {
    const scope = path[1] || 'all';
    const days = scope === 'all' ? await SP.getAllDays() : [await SP.getDay(Number(scope))].filter(Boolean);
    if (!alive()) return;
    SP.setTitle(scope === 'all' ? 'Flashcards: all days' : `Flashcards: Day ${scope}`);
    const chips = `<nav class="chips" aria-label="Choose a day"><a href="#/cards/all"${scope === 'all' ? ' aria-current="page"' : ''}>All days</a>${
      [1, 2, 3, 4, 5, 6, 7].filter(SP.dayPresent).map((n) => `<a href="#/cards/${n}"${String(n) === scope ? ' aria-current="page"' : ''}>Day ${n}</a>`).join('')}</nav>`;
    const cards = [];
    for (const d of days) for (const b of d.blocks) for (const t of b.terms) cards.push({ key: E.cardKey(d.day, t.term), t, day: d.day });
    if (!cards.length) { el.innerHTML = `<h1>Flashcards</h1>${chips}<div class="card soon"><p>No terms here yet (coming soon).</p></div>`; return; }
    const now = Date.now(), st = SP.state.cards;
    const dueC = cards.filter((c) => st[c.key] && st[c.key].due <= now), newC = cards.filter((c) => !st[c.key]);
    let mode = 'due', queue = [], i = 0, flipped = false, knew = 0, didnt = 0;
    function build() {
      queue = mode === 'all' ? SP.shuffle(cards.slice()) : SP.shuffle(dueC.slice()).concat(SP.shuffle(newC.slice()));
      i = 0; flipped = false;
    }
    build();
    el.innerHTML = `<h1>Flashcards</h1>${chips}
      <p class="muted">${cards.length} terms · ${dueC.length} due · ${newC.length} new. "Knew it" moves a card up a box (1 → 3 → 7 days); "Didn't" sends it back to box 1.</p>
      <div class="row"><label class="inline"><input type="checkbox" id="all-mode"> Study every card (ignore schedule)</label> <a class="btn subtle" href="#/terms">Search terms</a></div>
      <div id="fc"></div>`;
    const fc = el.querySelector('#fc');
    function draw(focusSel) {
      if (i >= queue.length) {
        fc.innerHTML = `<div class="card done-card"><h2>Session done</h2><p>Knew it: ${knew} · Didn't: ${didnt}.</p>
          ${mode === 'due' ? '<p>Nothing else is due. Tick "Study every card" to keep going.</p>' : ''}<button type="button" class="btn" data-f="restart">Start again</button></div>`;
        if (focusSel) { const f = fc.querySelector('[data-f="restart"]'); if (f) f.focus(); }
        return;
      }
      const c = queue[i], box = st[c.key] ? SP.state.cards[c.key].box : 0;
      fc.innerHTML = `<p class="muted">Card ${i + 1} of ${queue.length} · Day ${c.day}${box ? ' · box ' + box : ' · new'}</p>
        <button type="button" class="flashcard${flipped ? ' flipped' : ''}" data-f="flip" aria-label="${flipped ? 'Definition shown. ' : 'Term: '}${esc(c.t.term)}. ${flipped ? esc(c.t.def) : 'Press to show the definition.'}">
          <span class="fc-term">${esc(c.t.term)}</span>${flipped ? `<span class="fc-def">${esc(c.t.def)}</span>` : '<span class="fc-hint">Tap or press Space to flip</span>'}</button>
        <div class="row fc-actions">${flipped ? `<button type="button" class="btn good" data-f="knew">✓ Knew it</button><button type="button" class="btn bad" data-f="didnt">✗ Didn't</button>`
          : '<button type="button" class="btn primary" data-f="flip">Show definition</button>'}</div>
        <p class="kbd-hint muted">Keys: Space flip · → knew it · ← didn't</p>`;
      if (focusSel) { const f = fc.querySelector(focusSel); if (f) f.focus(); }
    }
    function act(what) {
      if (what === 'flip') { flipped = !flipped; draw(flipped ? '[data-f="knew"]' : '.flashcard'); }
      else if ((what === 'knew' || what === 'didnt') && flipped && i < queue.length) {
        E.cardAnswer(queue[i].key, what === 'knew'); what === 'knew' ? knew++ : didnt++;
        i++; flipped = false; draw('.flashcard');
      } else if (what === 'restart') { build(); draw('.flashcard'); }
    }
    fc.addEventListener('click', (e) => { const b = e.target.closest('button[data-f]'); if (b) act(b.dataset.f); });
    el.querySelector('#all-mode').addEventListener('change', (e) => { mode = e.target.checked ? 'all' : 'due'; build(); draw(); });
    function onKey(e) {
      const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.tagName === 'A')) return;
      if (e.key === ' ' && !(t && t.tagName === 'BUTTON' && !t.classList.contains('flashcard'))) { e.preventDefault(); act('flip'); }
      else if (e.key === 'ArrowRight') act('knew');
      else if (e.key === 'ArrowLeft') act('didnt');
    }
    document.addEventListener('keydown', onKey);
    SP.onLeave(() => document.removeEventListener('keydown', onKey));
    draw();
  };

  // ---------- term search ----------
  V.terms = async function ({ query, el, alive }) {
    const days = await SP.getAllDays();
    if (!alive()) return;
    SP.setTitle('Term search');
    const all = [];
    for (const d of days) for (const b of d.blocks) for (const t of b.terms) all.push({ ...t, day: d.day, block: b.id });
    all.sort((a, b) => a.term.localeCompare(b.term));
    el.innerHTML = `<h1>Term search</h1><p class="muted">${all.length} terms across ${days.length} day(s).</p>
      <label for="tq" class="lbl">Search terms and definitions</label>
      <input id="tq" type="search" class="input" autocomplete="off" value="${esc(query.q || '')}" placeholder="e.g. SAML, salting, 443">
      <p id="tcount" class="muted" aria-live="polite"></p><dl class="terms" id="tlist"></dl>`;
    const inp = el.querySelector('#tq'), list = el.querySelector('#tlist'), cnt = el.querySelector('#tcount');
    const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
    function draw() {
      const q = norm(inp.value.trim());
      const hits = q ? all.filter((t) => norm(t.term).includes(q) || norm(t.def).includes(q)) : all;
      hits.sort((a, b) => (q ? (norm(b.term).includes(q) - norm(a.term).includes(q)) : 0) || a.term.localeCompare(b.term));
      cnt.textContent = `${hits.length} match${hits.length === 1 ? '' : 'es'}`;
      list.innerHTML = hits.slice(0, 300).map((t) => `<div><dt>${esc(t.term)}</dt><dd>${esc(t.def)} <a class="muted" href="#/day/${t.day}/block/${encodeURIComponent(t.block)}">Day ${t.day}${t.obj ? ' · ' + esc(t.obj) : ''}</a></dd></div>`).join('')
        + (hits.length > 300 ? '<p class="muted">Showing the first 300. Type more to narrow it down.</p>' : '');
    }
    inp.addEventListener('input', () => { history.replaceState(null, '', '#/terms' + (inp.value ? '?q=' + encodeURIComponent(inp.value) : '')); draw(); });
    draw();
  };

  // ---------- mock ----------
  V.mock = async function ({ el }) {
    SP.setTitle('Mock exams');
    const m = SP.manifest();
    const mocks = SP.state.attempts.filter((a) => a.kind === 'mock').slice().reverse();
    const weak = E.weakObjectives(SP.state, 3).slice(0, 8);
    const ndays = [1, 2, 3, 4, 5, 6, 7].filter(SP.dayPresent).length;
    el.innerHTML = `<h1>Mock exams (Dec 17-20)</h1>
      <section class="card"><p>Like the real SY0-701: <strong>90 items in 90 minutes</strong>. 3-4 performance-based questions come first, then multiple choice
        weighted by domain (12 / 22 / 18 / 28 / 20%), drawn mostly from the separate final bank plus some day questions, unseen first.</p>
        <p>You get a <strong>scaled score estimate</strong> (100-900, pass line 750) plus a domain breakdown and your weak objectives.
        The estimate is only a rough guide: CompTIA does not publish its scaling.</p>
        <p class="muted">Banks: final ${m.final && m.final.present ? `${m.final.nq} questions + ${m.final.npbq} PBQs` : 'coming soon'} · day pools: ${ndays} of 7 days.</p>
        <p class="row"><a class="btn primary" href="#/start/mock" id="start-mock">Start a mock exam</a> <a class="btn" href="#/start/drill">Weak-area drill (20Q)</a> <a class="btn" href="#/review">Review deck</a></p></section>
      <h2>Your mock exams</h2>
      ${mocks.length ? `<table class="tbl"><thead><tr><th scope="col">Date</th><th scope="col">Raw</th><th scope="col">Scaled (est.)</th><th scope="col">Result</th></tr></thead><tbody>${mocks.map((a) =>
        `<tr><td><a href="#/results/${esc(a.id)}">${SP.fmtDate(a.at)}</a></td><td>${Number(a.pct)}%</td><td>${Number(a.scaled)}</td><td>${a.passed ? '✓ ≥ 750' : '✗ < 750'}</td></tr>`).join('')}</tbody></table>` : '<p>None yet.</p>'}
      <h2>Weakest objectives so far</h2>
      ${weak.length ? `<ul class="weak">${weak.map((w) => `<li><strong>${esc(w.obj)}</strong>: ${w.pct}% <span class="muted">(${w.n} answers)</span></li>`).join('')}</ul>` : '<p>Not enough answers yet.</p>'}
      ${m.strategy ? '<p><a href="#/study?s=strategy">Read the exam-day strategy</a></p>' : ''}`;
  };

  // ---------- study ----------
  V.study = async function ({ el, alive, query }) {
    const st = await SP.getStrategy();
    if (!alive()) return;
    SP.setTitle('How to study');
    el.innerHTML = `<h1>How to study</h1><div class="prose wide">${SP.content.studyHtml}</div>
      <h2 id="strategy">Exam-day strategy</h2>
      ${st ? `<div class="prose">${st.html}</div>` : '<div class="card soon"><p>The exam-day playbook is coming soon (written by the final-exam lane).</p></div>'}`;
    if (query.s === 'strategy') SP.scrollTarget = '#strategy';
  };

  // ---------- progress / sync ----------
  function toB64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function fromB64(b64) {
    const bin = atob(b64.replace(/\s+/g, ''));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  }
  SP.exportCode = () => 'SP701:' + toB64(JSON.stringify(SP.state));
  /** Parse an export code or raw JSON. Returns {state} or {error}. */
  SP.parseImport = function (text) {
    text = String(text || '').trim();
    if (!text) return { error: 'Paste a code or choose a file first.' };
    if (text.length > 20e6) return { error: 'That is larger than 20 MB, which is not a progress export.' };
    let obj;
    try {
      obj = JSON.parse(text.startsWith('SP701:') ? fromB64(text.slice(6)) : text);
    } catch (e) { return { error: 'That is not a valid export code or JSON file.' }; }
    const s = SP.normalizeState(obj);
    return s ? { state: s } : { error: 'That file is not a Security+ in 7 Days progress export (version 1).' };
  };
  const summary = (s) => `${s.attempts.length} quiz/exam result(s), ${Object.keys(s.seen).length} questions seen, ${E.reviewIds(s).length} in review deck, ${Object.keys(s.cards).length} flashcards studied${s.updated ? ', last change ' + SP.fmtDate(s.updated) : ''}`;

  V.progress = async function ({ el }) {
    SP.setTitle('Progress & sync');
    const m = SP.manifest();
    const atts = SP.state.attempts.slice().reverse().slice(0, 60);
    el.innerHTML = `<h1>Progress &amp; sync</h1>
      <p>Your progress lives in this browser only (localStorage). To move it between phone and laptop, export here and import on the other device.</p>
      <p class="muted">This browser: ${esc(summary(SP.state))}.</p>
      <section class="card"><h2>Export</h2>
        <div class="row"><button type="button" class="btn primary" id="copy-code">Copy progress code</button>
        <button type="button" class="btn" id="dl-json">Download JSON file</button></div>
        <label for="code-out" class="lbl">Progress code</label><textarea id="code-out" class="input mono" rows="3" readonly></textarea></section>
      <section class="card"><h2>Import</h2><p>Paste a code (or JSON) or choose a file. Importing <strong>replaces</strong> the progress in this browser.</p>
        <label for="code-in" class="lbl">Code or JSON</label><textarea id="code-in" class="input mono" rows="3"></textarea>
        <div class="row"><label class="btn" for="file-in">Choose file…</label><input id="file-in" type="file" accept=".json,application/json,text/plain" class="visually-hidden-file">
        <button type="button" class="btn primary" id="check-import">Check import</button></div>
        <div id="import-confirm" aria-live="polite"></div></section>
      <section class="card"><h2>Theme</h2><div class="row" role="group" aria-label="Theme">${['system', 'light', 'dark'].map((t) =>
        `<button type="button" class="btn${SP.state.theme === t ? ' on' : ''}" data-theme-set="${t}" aria-pressed="${SP.state.theme === t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></section>
      <section class="card danger-zone"><h2>Reset</h2><p>Erase all progress in this browser. Export first if you might want it back.</p>
        <button type="button" class="btn bad" id="reset-1">Reset all progress…</button><div id="reset-confirm"></div></section>
      <h2>History</h2>
      ${atts.length ? `<table class="tbl"><thead><tr><th scope="col">When</th><th scope="col">What</th><th scope="col">Score</th></tr></thead><tbody>${atts.map((a) =>
        `<tr><td>${SP.fmtDate(a.at)}</td><td>${a.items ? `<a href="#/results/${esc(a.id)}">${esc(a.title)}</a>` : esc(a.title)}</td><td>${a.kind === 'mock' ? a.scaled + ' (est.)' : a.pct + '%'}</td></tr>`).join('')}</tbody></table>` : '<p>No results yet.</p>'}
      <h2>Content status</h2>
      <p class="muted">Data built ${esc(m.built || 'never')}. ${m.missing && m.missing.length ? 'Not published yet: ' + m.missing.map(esc).join('; ') + '.' : 'All content files present.'}
      ${m.warnings && m.warnings.length ? ` ${m.warnings.length} item(s) were skipped by the data check.` : ''}</p>`;
    const out = el.querySelector('#code-out'), inp = el.querySelector('#code-in'), cf = el.querySelector('#import-confirm');
    el.querySelector('#copy-code').addEventListener('click', async () => {
      out.value = SP.exportCode();
      try { await navigator.clipboard.writeText(out.value); SP.toast('Progress code copied.'); }
      catch (e) { out.focus(); out.select(); SP.toast('Select the code and copy it (Ctrl/Cmd+C).'); }
    });
    el.querySelector('#dl-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(SP.state, null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `secplus-progress-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    });
    el.querySelector('#file-in').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (f.size > 20e6) { cf.innerHTML = '<p class="bad-text">That file is larger than 20 MB.</p>'; return; }
      const r = new FileReader(); r.onload = () => { inp.value = r.result; checkImport(); }; r.readAsText(f);
    });
    let pending = null;
    function checkImport() {
      const res = SP.parseImport(inp.value);
      if (res.error) { pending = null; cf.innerHTML = `<p class="bad-text" role="alert">${esc(res.error)}</p>`; return; }
      pending = res.state;
      cf.innerHTML = `<div class="confirm"><p>Import found: ${esc(summary(pending))}.</p><p>This replaces: ${esc(summary(SP.state))}.</p>
        <div class="row"><button type="button" class="btn primary" id="do-import">Replace my progress</button><button type="button" class="btn" id="cancel-import">Cancel</button></div></div>`;
      cf.querySelector('#do-import').focus();
    }
    el.querySelector('#check-import').addEventListener('click', checkImport);
    cf.addEventListener('click', (e) => {
      if (e.target.id === 'do-import' && pending) { SP.replaceState(pending); SP.applyTheme(); SP.toast('Progress imported.'); SP.route(); }
      if (e.target.id === 'cancel-import') { pending = null; cf.innerHTML = ''; }
    });
    el.querySelectorAll('[data-theme-set]').forEach((b) => b.addEventListener('click', () => {
      SP.update((s) => { s.theme = b.dataset.themeSet; }); SP.applyTheme(); SP.route();
    }));
    const rc = el.querySelector('#reset-confirm');
    el.querySelector('#reset-1').addEventListener('click', () => {
      rc.innerHTML = `<div class="confirm"><p><strong>This deletes everything:</strong> ${esc(summary(SP.state))}.</p>
        <label for="reset-word" class="lbl">Type RESET to confirm</label><input id="reset-word" class="input" autocomplete="off">
        <div class="row"><button type="button" class="btn bad" id="reset-2" disabled>Erase all progress</button><button type="button" class="btn" id="reset-cancel">Cancel</button></div></div>`;
      const w = rc.querySelector('#reset-word'), go = rc.querySelector('#reset-2');
      w.focus();
      w.addEventListener('input', () => { go.disabled = w.value.trim() !== 'RESET'; });
      go.addEventListener('click', () => {
        if (w.value.trim() !== 'RESET') return;
        const theme = SP.state.theme;
        const fresh = SP.blankState(); fresh.theme = theme;
        SP.replaceState(fresh); SP.toast('All progress erased.'); SP.route();
      });
      rc.querySelector('#reset-cancel').addEventListener('click', () => { rc.innerHTML = ''; });
    });
  };

  // ---------- more (phone menu) ----------
  V.more = async function ({ el }) {
    SP.setTitle('Menu');
    el.innerHTML = `<h1>Menu</h1><ul class="menu-list">
      ${[1, 2, 3, 4, 5, 6, 7].map((n) => `<li><a href="#/day/${n}">Day ${n} · ${SP.dayDate(n).toLocaleDateString(undefined, WD)}${SP.dayPresent(n) ? '' : ' (coming soon)'}</a></li>`).join('')}
      <li><a href="#/mock">Mock exams</a></li><li><a href="#/review">Review deck</a></li><li><a href="#/cards/all">Flashcards</a></li>
      <li><a href="#/terms">Term search</a></li><li><a href="#/print">Print center</a></li><li><a href="#/study">How to study</a></li>
      <li><a href="#/progress">Progress &amp; sync</a></li></ul>`;
  };

  V.notfound = async function ({ el }) {
    SP.setTitle('Not found');
    el.innerHTML = '<h1>Page not found</h1><p><a href="#/">Back to the plan</a></p>';
  };
})();
