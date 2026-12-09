/* Activity renderers: match, order, classify, scenario, hands_on. Phone-friendly (selects + up/down buttons, no drag). */
(function () {
  'use strict';
  const SP = window.SP, esc = SP.esc;
  const A = (SP.acts = {});
  const LET = 'ABCDEFGH';

  A.TYPE_LABEL = { match: 'Match', order: 'Put in order', classify: 'Classify', scenario: 'Scenario (PBQ-style)', hands_on: 'Hands-on' };

  /** Fresh answer state; shuffles happen here so every attempt looks different. */
  A.init = function (a) {
    switch (a.type) {
      case 'match': {
        const rights = Array.from(new Set(a.pairs.map((p) => p.right)));
        return { opts: SP.shuffle(rights), rows: SP.shuffle(SP.range(a.pairs.length)), sel: {} };
      }
      case 'order': {
        let seq = SP.shuffle(SP.range(a.items.length));
        for (let k = 0; k < 10 && seq.every((v, i) => v === i); k++) seq = SP.shuffle(seq);
        return { seq };
      }
      case 'classify':
        return { rows: SP.shuffle(SP.range(a.items.length)), sel: {} };
      case 'scenario':
        return { perms: a.steps.map((s) => SP.shuffle(SP.range(s.options.length))), picked: a.steps.map(() => []) };
      case 'hands_on':
        return { did: false, show: false };
    }
    return {};
  };

  A.grade = function (a, ans) {
    const parts = [];
    if (a.type === 'match') a.pairs.forEach((p, i) => parts.push(ans.sel[i] === p.right));
    else if (a.type === 'order') ans.seq.forEach((v, i) => parts.push(v === i));
    else if (a.type === 'classify') a.items.forEach((it, i) => parts.push(ans.sel[i] === it.bucket));
    else if (a.type === 'scenario') a.steps.forEach((s, i) => parts.push(SP.E.isCorrect(s, ans.picked[i])));
    else if (a.type === 'hands_on') parts.push(!!ans.did);
    return { got: parts.filter(Boolean).length, total: parts.length, parts };
  };

  A.answeredCount = function (a, ans) {
    if (a.type === 'match' || a.type === 'classify') return Object.keys(ans.sel).length;
    if (a.type === 'scenario') return ans.picked.filter((p) => p.length).length;
    return 1;
  };
  A.isAnswered = function (a, ans) {
    if (a.type === 'match') return Object.keys(ans.sel).length >= a.pairs.length;
    if (a.type === 'classify') return Object.keys(ans.sel).length >= a.items.length;
    if (a.type === 'scenario') return ans.picked.every((p) => p.length);
    return true;
  };

  function mark(ok) {
    return ok ? '<span class="mark ok" aria-label="correct">✓</span>' : '<span class="mark bad" aria-label="incorrect">✗</span>';
  }
  function textBlock(t) {
    return esc(t).replace(/\n/g, '<br>');
  }

  /** opts: {reveal:bool, prefix:string} */
  A.render = function (a, ans, opts) {
    opts = opts || {};
    const rv = !!opts.reveal, px = opts.prefix || a.id;
    const g = rv ? A.grade(a, ans) : null;
    let h = '';
    if (a.instructions) h += `<div class="act-instr">${textBlock(a.instructions)}</div>`;
    if (a.type === 'match') {
      h += '<div class="match-list">';
      for (const i of ans.rows) {
        const p = a.pairs[i], v = ans.sel[i] || '';
        h += `<div class="match-row${rv ? (g.parts[i] ? ' is-ok' : ' is-bad') : ''}">
          <label for="${px}-m${i}" class="match-left">${esc(p.left)}</label>
          <select id="${px}-m${i}" data-k="${i}" ${rv ? 'disabled' : ''}>
            <option value="">Choose…</option>
            ${ans.opts.map((o) => `<option value="${esc(o)}"${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}
          </select>
          ${rv ? mark(g.parts[i]) + (g.parts[i] ? '' : `<div class="fix">Answer: <strong>${esc(p.right)}</strong></div>`) : ''}
        </div>`;
      }
      h += '</div>';
    } else if (a.type === 'order') {
      h += `<ol class="order-list">`;
      ans.seq.forEach((v, pos) => {
        h += `<li class="order-row${rv ? (g.parts[pos] ? ' is-ok' : ' is-bad') : ''}">
          <span class="order-text">${esc(a.items[v])}</span>
          ${rv ? mark(g.parts[pos]) + (g.parts[pos] ? '' : `<span class="fix">Should be #${v + 1}</span>`) : `
          <span class="order-btns">
            <button type="button" class="btn icon" data-mv="up" data-pos="${pos}" ${pos === 0 ? 'disabled' : ''} aria-label="Move ${esc(a.items[v])} up">▲</button>
            <button type="button" class="btn icon" data-mv="down" data-pos="${pos}" ${pos === ans.seq.length - 1 ? 'disabled' : ''} aria-label="Move ${esc(a.items[v])} down">▼</button>
          </span>`}
        </li>`;
      });
      h += '</ol>';
      if (rv && g.got !== g.total) h += `<div class="fix-block"><strong>Correct order:</strong><ol>${a.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>`;
    } else if (a.type === 'classify') {
      h += '<div class="match-list">';
      for (const i of ans.rows) {
        const it = a.items[i], v = ans.sel[i] || '';
        h += `<div class="match-row${rv ? (g.parts[i] ? ' is-ok' : ' is-bad') : ''}">
          <label for="${px}-c${i}" class="match-left">${esc(it.text)}</label>
          <select id="${px}-c${i}" data-k="${i}" ${rv ? 'disabled' : ''}>
            <option value="">Bucket…</option>
            ${a.buckets.map((b) => `<option value="${esc(b)}"${b === v ? ' selected' : ''}>${esc(b)}</option>`).join('')}
          </select>
          ${rv ? mark(g.parts[i]) + (g.parts[i] ? '' : `<div class="fix">Answer: <strong>${esc(it.bucket)}</strong></div>`) : ''}
        </div>`;
      }
      h += '</div>';
    } else if (a.type === 'scenario') {
      if (a.exhibit) h += `<figure class="exhibit"><figcaption>Exhibit</figcaption><pre tabindex="0">${esc(a.exhibit)}</pre></figure>`;
      a.steps.forEach((s, k) => {
        const multi = s.answer.length > 1, picked = ans.picked[k] || [];
        h += `<fieldset class="step${rv ? (g.parts[k] ? ' is-ok' : ' is-bad') : ''}"><legend>Step ${k + 1}${rv ? ' ' + mark(g.parts[k]) : ''}</legend>
          <p class="stem">${esc(s.q)}</p>${multi ? '<p class="hint">Select all that apply.</p>' : ''}
          <div class="opts">`;
        ans.perms[k].forEach((oi, pos) => {
          const on = picked.includes(oi), corr = s.answer.includes(oi);
          let cls = 'opt';
          if (rv) cls += corr ? ' opt-correct' : on ? ' opt-wrong' : '';
          h += `<label class="${cls}"><input type="${multi ? 'checkbox' : 'radio'}" name="${px}-s${k}" data-step="${k}" value="${oi}"${on ? ' checked' : ''}${rv ? ' disabled' : ''}>
            <span class="opt-letter">${LET[pos]}</span><span class="opt-text">${esc(s.options[oi])}</span></label>`;
        });
        h += '</div>';
        if (rv && s.explain) h += `<p class="explain">${esc(s.explain)}</p>`;
        h += '</fieldset>';
      });
    } else if (a.type === 'hands_on') {
      h += `<label class="check-row"><input type="checkbox" data-did="1"${ans.did ? ' checked' : ''}> I did it</label>
        <button type="button" class="btn" data-show="1" aria-expanded="${ans.show ? 'true' : 'false'}">${ans.show ? 'Hide' : 'Show'} expected result</button>
        ${ans.show ? `<div class="reveal">${textBlock(a.explain)}</div>` : ''}`;
    }
    if (rv && a.type !== 'hands_on') {
      h += `<div class="act-result"><strong>${g.got} / ${g.total} correct.</strong>${a.explain ? ' ' + textBlock(a.explain) : ''}</div>`;
    }
    return h;
  };

  /** Attach handlers to root; onChange(ans) is called after each change (caller persists + re-renders). */
  A.bind = function (root, a, ans, onChange) {
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches('select[data-k]')) {
        const k = t.getAttribute('data-k');
        if (t.value) ans.sel[k] = t.value; else delete ans.sel[k];
        onChange(ans, false);
      } else if (t.matches('input[data-step]')) {
        const k = +t.getAttribute('data-step'), v = +t.value;
        if (t.type === 'radio') ans.picked[k] = [v];
        else {
          const cur = new Set(ans.picked[k]);
          if (t.checked) cur.add(v); else cur.delete(v);
          ans.picked[k] = Array.from(cur);
        }
        onChange(ans, false);
      } else if (t.matches('input[data-did]')) {
        ans.did = t.checked; onChange(ans, false);
      }
    });
    root.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-mv')) {
        const pos = +b.getAttribute('data-pos'), to = b.getAttribute('data-mv') === 'up' ? pos - 1 : pos + 1;
        if (to < 0 || to >= ans.seq.length) return;
        const t = ans.seq[pos]; ans.seq[pos] = ans.seq[to]; ans.seq[to] = t;
        onChange(ans, true, `[data-mv="${b.getAttribute('data-mv')}"][data-pos="${to}"]`);
      } else if (b.hasAttribute('data-show')) {
        ans.show = !ans.show; onChange(ans, true, '[data-show]');
      }
    });
  };
})();
