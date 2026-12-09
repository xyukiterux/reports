/* Print center + printable documents + grading a paper booklet in the app. */
(function () {
  'use strict';
  const SP = window.SP, E = SP.E, esc = SP.esc, V = (SP.views = SP.views || {});
  const LET = 'ABCDEFGH';

  /** Acronym from a term: "Name (ACR)", "ACR (Name)" or a bare all-caps term. Returns null otherwise. */
  /** True when the acronym's letters appear in order in the name and both start with the same letter. */
  function expands(acr, name) {
    const a = acr.replace(/[^A-Za-z]/g, '').toLowerCase(), n = name.toLowerCase().replace(/[^a-z]/g, '');
    if (!a || !n || a[0] !== n[0]) return false;
    let j = 0;
    for (const ch of n) { if (ch === a[j]) j++; if (j === a.length) return true; }
    return false;
  }
  SP.acronymOf = function (term, def) {
    let m = term.match(/^(.+?)\s*\(([A-Za-z0-9][A-Za-z0-9/&.\-]{1,11})\)(.*)$/);
    if (m && /[A-Z].*[A-Z]/.test(m[2]) && expands(m[2], m[1])) return { acr: m[2], meaning: (m[1] + m[3]).trim() };
    m = term.match(/^([A-Z][A-Za-z0-9/&.\-]{1,11})\s*\((.+)\)\s*$/);
    if (m && /[A-Z].*[A-Z]/.test(m[1]) && expands(m[1], m[2])) return { acr: m[1], meaning: m[2] };
    if (/^[A-Z][A-Za-z0-9/&\-]{1,9}$/.test(term) && (term.match(/[A-Z]/g) || []).length >= 2 && term === term.replace(/[a-z]{3,}/g, '')) return { acr: term, meaning: def };
    return null;
  };

  function toolbar(extra, back) {
    return `<div class="print-toolbar no-print" role="toolbar" aria-label="Print tools">
      <a class="btn subtle" href="${back || '#/print'}">← Print center</a>
      <button type="button" class="btn primary" data-p="print">Print</button>${extra || ''}
      <span class="muted">Tip: in the print dialog choose "Save as PDF" to keep a copy.</span></div>`;
  }
  function bindPrint(el, handlers) {
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-p]'); if (!b) return;
      if (b.dataset.p === 'print') window.print();
      else if (handlers && handlers[b.dataset.p]) handlers[b.dataset.p]();
    });
  }

  V.print = async function (ctx) {
    const { path, el } = ctx;
    if (path[1] === 'ports') return ports(ctx);
    if (path[1] === 'acronyms') return acronyms(ctx);
    if (path[1]) return printDay(ctx, Number(path[1]), path[2] || 'skim');
    SP.setTitle('Print center');
    const days = [1, 2, 3, 4, 5, 6, 7];
    el.innerHTML = `<h1>Print center</h1>
      <p>Everything prints black on white, without the menus. Paper method: print the skim sheet and a quiz booklet, write your answers, then
      <a href="#/grade">grade the booklet in the app</a> so your misses go into the review deck.</p>
      <table class="tbl print-table"><thead><tr><th scope="col">Day</th><th scope="col">Skim sheet</th><th scope="col">Notes + terms + traps</th><th scope="col">Quiz booklet (30Q)</th></tr></thead><tbody>
      ${days.map((n) => SP.dayPresent(n)
        ? `<tr><th scope="row">Day ${n}</th><td><a class="btn" href="#/print/${n}/skim">Skim</a></td><td><a class="btn" href="#/print/${n}/notes">Notes</a></td><td><a class="btn" href="#/print/${n}/booklet">Booklet</a></td></tr>`
        : `<tr><th scope="row">Day ${n}</th><td colspan="3" class="muted">Coming soon</td></tr>`).join('')}
      </tbody></table>
      <h2>Reference sheets</h2>
      <p class="row"><a class="btn" href="#/print/ports">Ports &amp; protocols table</a> <a class="btn" href="#/print/acronyms">Acronym list</a> <a class="btn" href="#/grade">Grade a paper booklet</a></p>`;
  };

  async function printDay({ el, alive }, n, what) {
    const d = await SP.getDay(n);
    if (!alive()) return;
    if (!d) { SP.setTitle(`Day ${n}: coming soon`); el.innerHTML = `<h1>Day ${n}: coming soon</h1><p><a href="#/print">Print center</a></p>`; return; }
    document.body.classList.add('print-route');
    if (what === 'skim') {
      SP.setTitle(`Print: Day ${n} skim`);
      el.innerHTML = `${toolbar()}<article class="print-doc skim-sheet"><header class="doc-head"><h1>Day ${n} skim: ${esc(d.title)}</h1>
        <p>Security+ SY0-701 · Objectives ${d.objectives.map((o) => esc(o.id)).join(', ')} · ${SP.dayDate(n).toDateString()}</p></header>
        <div class="skim-cols">${d.skim.map((s) => `<section class="keep"><h2>${esc(s.h)}</h2><ul>${s.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></section>`).join('')}</div></article>`;
      bindPrint(el);
    } else if (what === 'notes') {
      SP.setTitle(`Print: Day ${n} notes`);
      el.innerHTML = `${toolbar()}<article class="print-doc"><header class="doc-head"><h1>Day ${n} notes: ${esc(d.title)}</h1></header>
        ${d.blocks.map((b, i) => `<section class="print-section${i ? ' page-break' : ''}"><h2>Block ${i + 1}: ${esc(b.title)}</h2>
          <p class="small">Objectives ${b.objectives.map(esc).join(', ')} · Videos: ${b.videos.map((v) => esc(v.title)).join(' · ')}</p>
          <div class="prose">${b.notes_html}</div>
          <h3>Terms</h3><table class="terms-table"><thead><tr><th scope="col">Term</th><th scope="col">Definition</th></tr></thead><tbody>
          ${b.terms.map((t) => `<tr><td><strong>${esc(t.term)}</strong></td><td>${esc(t.def)}</td></tr>`).join('')}</tbody></table>
          <h3>Exam traps</h3><ul>${b.traps.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>`).join('')}</article>`;
      bindPrint(el);
    } else if (what === 'booklet') {
      SP.setTitle(`Print: Day ${n} quiz booklet`);
      const draw = () => {
        const pool = d.blocks.map((b) => b.questions);
        const qs = E.drawBalanced(pool, 30, {});
        const bk = { id: SP.uid().slice(0, 6).toUpperCase(), day: n, at: Date.now(), items: qs.map((q) => ({ id: q.id, perm: SP.shuffle(SP.range(q.options.length)) })) };
        SP.update((s) => { s.booklets.unshift(bk); s.booklets = s.booklets.slice(0, 12); });
        return bk;
      };
      const show = (bk) => {
        const items = bk.items.map((it) => ({ it, q: SP.Q[it.id] && SP.Q[it.id].q })).filter((x) => x.q);
        el.innerHTML = `${toolbar('<button type="button" class="btn" data-p="redraw">New random draw</button>')}
        <article class="print-doc booklet"><header class="doc-head"><h1>Day ${n} quiz booklet</h1>
          <p>${esc(d.title)} · ${items.length} questions · Booklet code <strong>${bk.id}</strong> · Name: ____________ · Score: ____ / ${items.length}</p>
          <p class="small">Circle one letter (two for "Choose TWO"). Do not look at the last page until you finish. Grade it in the app: Print center → Grade a paper booklet → ${bk.id}.</p></header>
          <ol class="bq">${items.map(({ it, q }) => `<li class="keep"><p class="stem">${esc(q.stem)}</p><ol class="bq-opts" type="A">${it.perm.map((oi, pos) => `<li><span class="opt-letter">${LET[pos]}</span> ${esc(q.options[oi])}</li>`).join('')}</ol></li>`).join('')}</ol>
          <section class="page-break answer-key"><h2>Answer key · booklet ${bk.id}</h2>
          <ol class="key">${items.map(({ it, q }) => `<li class="keep"><strong>${q.answer.map((oi) => LET[it.perm.indexOf(oi)]).sort().join(', ')}</strong> · <span class="small">(${esc(q.obj)})</span> ${esc(shortExplain(q.explain))}</li>`).join('')}</ol></section>
        </article>`;
      };
      show(draw());
      bindPrint(el, { redraw: () => { show(draw()); SP.toast('New booklet drawn.'); } });
    } else {
      el.innerHTML = '<h1>Unknown print view</h1><p><a href="#/print">Print center</a></p>';
    }
  }
  function shortExplain(t) {
    const m = String(t).match(/^(.{40,220}?[.!?])(\s|$)/);
    return m ? m[1] : String(t).slice(0, 220);
  }

  function ports({ el }) {
    SP.setTitle('Print: ports & protocols');
    document.body.classList.add('print-route');
    el.innerHTML = `${toolbar()}<article class="print-doc"><header class="doc-head"><h1>Ports &amp; protocols (SY0-701)</h1>
      <p class="small">Default ports. The exam expects you to know which protocols are insecure and what replaces them.</p></header>
      <table class="ports"><thead><tr><th scope="col">Port</th><th scope="col">Proto</th><th scope="col">Service</th><th scope="col">Remember</th></tr></thead><tbody>
      ${SP.content.PORTS.map((r) => `<tr><td class="mono"><strong>${esc(r[0])}</strong></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join('')}</tbody></table>
      <h2>Insecure → secure</h2><table class="ports"><thead><tr><th scope="col">Insecure</th><th scope="col">Secure replacement</th></tr></thead><tbody>
      ${SP.content.SECURE_PAIRS.map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table></article>`;
    bindPrint(el);
  }

  async function acronyms({ el, alive }) {
    const days = await SP.getAllDays();
    if (!alive()) return;
    SP.setTitle('Print: acronym list');
    document.body.classList.add('print-route');
    const map = new Map();
    for (const d of days) for (const b of d.blocks) for (const t of b.terms) {
      const a = SP.acronymOf(t.term, t.def);
      if (a && !map.has(a.acr.toUpperCase())) map.set(a.acr.toUpperCase(), { ...a, day: d.day });
    }
    const list = Array.from(map.values()).sort((x, y) => x.acr.localeCompare(y.acr, undefined, { sensitivity: 'base' }));
    el.innerHTML = `${toolbar()}<article class="print-doc"><header class="doc-head"><h1>Acronym list</h1>
      <p class="small">${list.length} acronyms built from the terms of ${days.length} day(s)${days.length < 7 ? ' (more appear as days are published)' : ''}.</p></header>
      ${list.length ? `<table class="acr"><thead><tr><th scope="col">Acronym</th><th scope="col">Meaning</th><th scope="col">Day</th></tr></thead><tbody>
      ${list.map((a) => `<tr><td><strong>${esc(a.acr)}</strong></td><td>${esc(a.meaning)}</td><td>${a.day}</td></tr>`).join('')}</tbody></table>` : '<p>No acronyms yet.</p>'}</article>`;
    bindPrint(el);
  }

  // ---------- grade a paper booklet ----------
  V.grade = async function ({ path, el, alive }) {
    const bks = SP.state.booklets || [];
    if (!path[1]) {
      SP.setTitle('Grade a paper booklet');
      el.innerHTML = `<p class="crumbs"><a href="#/print">Print center</a> › Grade</p><h1>Grade a paper booklet</h1>
        <p>Pick the booklet code printed at the top of your booklet, enter your letters, and the app scores it and adds misses to the review deck.</p>
        ${bks.length ? `<ul class="menu-list">${bks.map((b) => `<li><a href="#/grade/${esc(b.id)}">Booklet ${esc(b.id)} · Day ${b.day} · printed ${SP.fmtDate(b.at)}</a></li>`).join('')}</ul>`
          : '<p>No booklets yet. Print one from the <a href="#/print">Print center</a>.</p>'}`;
      return;
    }
    const bk = bks.find((b) => b.id === path[1]);
    if (!bk) { el.innerHTML = '<h1>Booklet not found</h1><p>Booklets are stored on the device that printed them (the 12 most recent).</p><p><a href="#/grade">Back</a></p>'; return; }
    await SP.getDay(bk.day);
    if (!alive()) return;
    SP.setTitle(`Grade booklet ${bk.id}`);
    const items = bk.items.filter((it) => SP.Q[it.id]);
    el.innerHTML = `<p class="crumbs"><a href="#/print">Print center</a> › <a href="#/grade">Grade</a> › ${esc(bk.id)}</p>
      <h1>Grade booklet ${esc(bk.id)} (Day ${bk.day})</h1><p>Enter the letter(s) you circled for each question.</p>
      <form id="gform" class="grade-grid">${items.map((it, i) => {
        const q = SP.Q[it.id].q, multi = q.answer.length > 1;
        return `<fieldset class="grade-row"><legend>${i + 1}${multi ? ' <small>(two)</small>' : ''}</legend>${it.perm.map((oi, pos) =>
          `<label class="lt"><input type="${multi ? 'checkbox' : 'radio'}" name="g${i}" value="${oi}"><span>${LET[pos]}</span></label>`).join('')}</fieldset>`;
      }).join('')}</form>
      <p class="row"><button type="button" class="btn primary" id="grade-go">Score it</button></p>`;
    el.querySelector('#grade-go').addEventListener('click', () => {
      const f = el.querySelector('#gform');
      const run = {
        id: 'paper-' + bk.id + '-' + SP.uid(), kind: 'paper', mode: 'exam', title: `Paper booklet ${bk.id} (Day ${bk.day})`, day: bk.day, block: null,
        startedAt: bk.at, passPct: E.PASS,
        items: items.map((it, i) => ({ t: 'q', id: it.id, perm: it.perm, flag: false,
          picked: Array.from(f.querySelectorAll(`input[name="g${i}"]:checked`)).map((x) => +x.value) })),
      };
      SP.update((s) => { for (const it of run.items) s.seen[it.id] = ++s.seenSeq; });
      const att = E.submitRun(run);
      SP.replace('#/results/' + att.id);
    });
  };
})();
