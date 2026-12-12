/* ---------- Ask: question -> governed SQL -> answer ---------- */
const ASK = { text: '', mode: 'nl', sql: '', rec: null, view: 'chart' };
const SAFER = { d_delete: ['leavers_active', 'List the leavers with active accounts for an access review instead. Removal then runs through the offboarding workflow, with approval and evidence.'], d_drop: ['logins_daily', 'Read the event trend instead. Tables are changed only through reviewed migrations.'], d_grant: ['expiring', 'Ask for access through the access request process. Here you can check which time-bound grants end soon.'], d_scan: ['after_hours', 'Ask a focused question instead, such as admin changes outside working hours (100 rows max).'], d_join: ['salary_dept', 'Compensation can be analysed on its own, by department, without linking it to anyone\u2019s activity.'], d_raw: ['contacts', 'Read the governed view instead. It returns what your role is allowed to see.'] };
function personaStrip(pid) {
  const p = PERS[pid], rules = Object.entries(CLS[pid] || {}), den = (DENY_TABLE[pid] || []);
  return `<div class="pstrip" data-tip="Your access right now">${personaChip(pid)}<div class="psd"><b>${esc(p.role)}</b> · ${esc(p.team)}<span class="psb">${esc(p.blurb)}</span></div>
    <div class="psr"><span class="tagk" data-tip="Row scope">Rows</span><span class="chip ${RLS_TEXT[pid] ? 'rls' : ''}">${esc(RLS_TEXT[pid] ? p.scope : 'All departments')}</span>
    <span class="tagk" data-tip="Column rules">Columns</span>${rules.length ? rules.map(([k, r]) => `<span class="chip ${r.kind === 'denied' ? 'den' : 'msk'}">${esc(k.split('.')[1])}: ${esc(r.kind)}</span>`).join('') : '<span class="chip">All visible</span>'}${den.map(t => `<span class="chip den">${t}: not granted</span>`).join('')}</div></div>`;
}
function suggestHTML() {
  const groups = {}; for (const it of INTENTS) (groups[it.cat] = groups[it.cat] || []).push(it);
  return `<div class="sugg" data-tip="Question library"><div class="sg-h">Try a question <span class="muted">· ${INTENTS.filter(i => !i.danger).length} curated questions + ${INTENTS.filter(i => i.danger).length} guardrail tests, or type your own</span></div>
  <div class="sg-g">${Object.entries(groups).map(([c, its]) => `<div class="sgc${c === 'danger' ? ' dz' : ''}"><div class="sgt">${esc(CATS[c])}</div>${its.map(it => `<button type="button" class="sq" data-q="${it.id}">${esc(it.q)}</button>`).join('')}</div>`).join('')}</div></div>`;
}
ROUTES.ask = async (main, rest) => {
  const pre = rest[0] ? decodeURIComponent(rest[0]) : null; if (pre && INTENT[pre]) { ASK.text = INTENT[pre].q; ASK.mode = 'nl'; }
  main.innerHTML = pageHead('Ask the warehouse', `Plain-English questions become governed SQL that runs in this browser on DuckDB. Snapshot ${SNAP_LABEL}.`, `<a class="btn" href="#/scenario">${svgIcon('play')}Watch the guided scenario</a>`, 'Ask the warehouse') +
    personaStrip(S.pid) +
    `<section class="askbox" aria-label="Ask a question">
      <div class="modes"><div class="mseg" role="group" aria-label="Input mode"><button type="button" id="mNL" aria-pressed="${ASK.mode === 'nl'}" data-mode="nl" data-tip="Question mode">Question</button><button type="button" id="mSQL" aria-pressed="${ASK.mode === 'sql'}" data-mode="sql" data-tip="SQL editor mode">SQL editor</button></div><span class="simnote" data-tip="How the agent works">Simulated agent: a deterministic matcher maps your words to ${INTENTS.length} reviewed query templates. No AI model is called.</span></div>
      <form id="askForm" class="af">
        <label class="sr" for="q">${ASK.mode === 'nl' ? 'Your question' : 'SQL query'}</label>
        ${ASK.mode === 'nl' ? `<input id="q" class="qin" autocomplete="off" placeholder="e.g. Which leavers still have active accounts?" value="${esc(ASK.text)}">` : `<textarea id="q" class="qsql" spellcheck="false" rows="8">${esc(ASK.sql || (ASK.rec && ASK.rec.sql) || 'SELECT department, count(*) AS active_employees\nFROM employees\nWHERE status = \'active\'\nGROUP BY department\nORDER BY active_employees DESC')}</textarea>`}
        <button class="btn pri" type="submit" id="askBtn"${DB.ready ? '' : ' disabled'}>${ASK.mode === 'nl' ? 'Ask' : 'Run SQL'}</button>
      </form>
    </section>
    <div id="answer" aria-live="polite"></div>${suggestHTML()}`;
  $$('.modes [data-mode]').forEach(b => b.onclick = () => { ASK.mode = b.dataset.mode; if (ASK.mode === 'sql' && ASK.rec) ASK.sql = ASK.rec.sql; route(); });
  $('#askForm').onsubmit = e => { e.preventDefault(); const v = $('#q').value; if (ASK.mode === 'nl') { ASK.text = v; askRun({ text: v, source: 'Question' }); } else { ASK.sql = v; askRun({ sql: v, source: 'SQL editor' }); } };
  $$('.sq').forEach(b => b.onclick = () => { const it = INTENT[b.dataset.q]; ASK.mode = 'nl'; ASK.text = it.q; if ($('#q').tagName !== 'INPUT') { route().then(() => askRun({ text: it.q, source: 'Question' })); return; } $('#q').value = it.q; askRun({ text: it.q, source: 'Question' }); });
  if (pre && INTENT[pre] && DB.ready) askRun({ text: ASK.text, source: rest[1] === 'lib' ? 'Library' : 'Question', scroll: false }); else if (ASK.rec && ASK.rec.pid === S.pid) renderAnswer(ASK.rec);
};
async function askRun(opts) {
  if (!DB.ready) return; const ans = $('#answer'); ans.innerHTML = `<div class="working"><span class="spin" aria-hidden="true"></span>Matching, checking policy and planning…</div>`;
  ASK.view = 'chart'; const rec = await runPipeline({ ...opts, pid: S.pid }); ASK.rec = rec; if (rec.sql) ASK.sql = rec.sql; renderAnswer(rec); tipify($('#answer'));
  if (opts.scroll !== false) $('.askbox')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function guardList(g) { return `<ul class="glist">${g.checks.map(c => `<li class="${c.pass ? 'ok' : 'no'}"><span class="gi" aria-hidden="true">${c.pass ? '✓' : '✕'}</span><span class="gid">${c.id}</span><span class="gt"><b>${esc(RULE[c.id] ? RULE[c.id].name : c.id)}</b><span>${esc(c.detail)}</span></span><span class="sr">${c.pass ? 'passed' : 'failed'}</span></li>`).join('')}</ul>`; }
function planHTML(plan, raw) {
  if (!plan.length) return '<p class="muted">The query was not planned, because a guardrail stopped it first.</p>';
  const nodes = plan.filter(b => !(b.op === 'PROJECTION' && b.lines.some(x => /__internal/.test(x)))).map(b => {
    let det = ''; if (/SCAN/.test(b.op)) det = b.lines.find(x => /^[a-z_]+$/.test(x)) || ''; else if (/JOIN/.test(b.op)) { const ci = b.lines.findIndex(x => /^Conditions:/.test(x)); det = ci >= 0 ? (b.lines[ci + 1] || '') : ''; } else if (/GROUP|AGGREGATE/.test(b.op)) det = 'aggregate'; else if (/ORDER|TOP_N/.test(b.op)) det = b.lines[0] || ''; else if (b.op === 'FILTER') det = b.lines[0] || '';
    const filt = /SCAN/.test(b.op) && b.lines.some(x => /^Filters:/.test(x)) ? 'filter pushed down' : '';
    return `<li class="pnode${/SCAN/.test(b.op) ? ' scan' : /JOIN/.test(b.op) ? ' join' : ''}" style="--lv:${b.level};--cl:${b.col}"><b>${esc(b.op.replace(/_/g, ' '))}</b>${det ? `<span class="pd">${esc(det.length > 44 ? det.slice(0, 43) + '…' : det)}</span>` : ''}${filt ? `<span class="pf">${filt}</span>` : ''}${b.rows != null ? `<i>~${fmt(b.rows)} rows</i>` : ''}</li>`; });
  return `<ol class="plan" aria-label="Query plan, top operator first">${nodes.join('')}</ol>${raw ? `<details class="rawplan"><summary>Raw EXPLAIN output</summary><pre class="json" tabindex="0" aria-label="Raw EXPLAIN output">${esc(raw)}</pre></details>` : ''}`;
}
function costHTML(est) { if (!est) return ''; return `<div class="cost">${kpi('Est. rows read', fmt(est.rowsRead), { tip: 'Est. rows read' })}${kpi('Est. data read', fmtBytes(est.bytes), { tip: 'Est. data read' })}${kpi('Est. cost', est.credits.toFixed(2), { unit: ' credits', sub: `${est.cls} · budget 5`, tip: 'Est. cost' })}</div>`; }
function outcomeBar(rec) {
  const p = PERS[rec.pid];
  if (rec.decision === 'blocked') return `<div class="obar bad" data-tip="Outcome bar"><div class="ob-i" aria-hidden="true">✕</div><div class="ob-t"><b>Blocked by ${esc(rec.guard.rule)} · ${esc(RULE[rec.guard.rule] ? RULE[rec.guard.rule].name : 'SQL check')}.</b> Nothing ran and no data was read. ${esc(rec.guard.reason)}.</div>${rec.audit ? `<a class="aud" href="#/audit/${rec.audit.id}">Audit ${rec.audit.id}</a>` : ''}</div>`;
  if (rec.decision === 'error') return `<div class="obar bad"><div class="ob-i" aria-hidden="true">!</div><div class="ob-t"><b>The query failed.</b> ${esc(rec.error)}</div>${rec.audit ? `<a class="aud" href="#/audit/${rec.audit.id}">Audit ${rec.audit.id}</a>` : ''}</div>`;
  const mc = rec.mask ? rec.mask.cols.length : 0;
  return `<div class="obar ok" data-tip="Outcome bar"><div class="ob-i" aria-hidden="true">✓</div><div class="ob-t"><b>Answered in ${fmtMs(rec.ms)} · ${plural(rec.res.total, 'row')}.</b> ${mc ? `${plural(mc, 'column')} masked for ${esc(p.role)} (${fmt(rec.mask.cells)} values)` : 'No masking needed'}${rec.rlsApplied ? ` · row filter hid ${plural(rec.rlsHidden, 'row')} outside your scope` : ''}.</div><div class="ob-a">${rec.audit ? `<a class="aud" href="#/audit/${rec.audit.id}">Audit ${rec.audit.id}</a>` : ''}<button type="button" class="btn sm" id="saveQ">Save query</button></div></div>`;
}
function renderAnswer(rec) {
  const ans = $('#answer'); if (!ans) return;
  if (rec.matched === false) { ans.innerHTML = `<div class="nomatch"><h2>I couldn’t match that to a reviewed query</h2><p>This agent is simulated: it only answers questions it can map to one of ${INTENTS.length} reviewed templates, so it never guesses SQL. The closest ones are:</p><div class="alts">${rec.alts.map(it => `<button type="button" class="sq" data-q="${it.id}">${esc(it.q)}</button>`).join('')}</div><p class="muted">Or switch to the SQL editor and write the query yourself. The same guardrails apply.</p></div>`; $$('#answer .sq').forEach(b => b.onclick = () => { const it = INTENT[b.dataset.q]; ASK.text = it.q; $('#q').value = it.q; askRun({ text: it.q, source: 'Question' }); }); return; }
  const it = rec.it, m = rec.m, steps = explainSQL(rec.sql);
  const und = it ? `<div class="und"><div class="u1"><span class="tagk">Matched template</span><b>${esc(it.q)}</b></div><div class="u2"><span class="conf" data-tip="Match confidence"><span class="cb"><i style="width:${Math.round(m.conf * 100)}%"></i></span>${Math.round(m.conf * 100)}%</span>${m.hits.length ? `<span class="muted">matched on</span> ${m.hits.slice(0, 5).map(h => `<code>${esc(h)}</code>`).join(' ')}` : ''}${Object.keys(m.params || {}).filter(k => (it.params || []).includes(k)).map(k => `<span class="chip">${k} = ${esc(m.params[k])}</span>`).join('')}</div><p class="why">${esc(it.why)}</p></div>` : `<div class="und"><div class="u1"><span class="tagk">Source</span><b>SQL written in the editor</b></div><p class="why">Hand-written SQL gets the same policy checks, masking and audit as a generated query.</p></div>`;
  const blocked = rec.decision === 'blocked'; const saf = blocked && it && SAFER[it.id];
  const resHTML = rec.res ? (() => { const ch = chartFor(it, rec.res); const view = ch ? ASK.view : 'table'; return panel('Results', `${rec.mask && rec.mask.cols.length ? `<div class="mlegend" data-tip="Masked columns">${rec.mask.cols.map(c => `<span class="chip msk">${esc(c.col)} · ${esc(c.kind)}</span>`).join('')}<span class="muted">Masked in the governed view before the data reached this page.</span></div>` : ''}${rec.mask && rec.mask.inputs && rec.mask.inputs.length ? `<div class="mlegend">${rec.mask.inputs.map(c => `<span class="chip msk">${esc(c.col)} · ${esc(c.kind)}</span>`).join('')}<span class="muted">Used in the calculation after masking, so the totals are approximate for this role.</span></div>` : ''}${ch ? `<div class="seg" role="group" aria-label="Result view"><button type="button" data-v="chart" aria-pressed="${view === 'chart'}">Chart</button><button type="button" data-v="table" aria-pressed="${view === 'table'}">Table</button></div>` : ''}<div id="rview">${view === 'chart' ? `<div class="chartwrap">${ch}</div>` : resultTable(rec.res)}</div>`, { tip: 'Results', id: 'resPanel', sub: `${plural(rec.res.total, 'row')} · ${fmtMs(rec.T.exec || 0)} in DuckDB`, act: `<button type="button" class="btn sm" id="csvBtn">Download CSV</button>` }); })() : '';
  ans.innerHTML = outcomeBar(rec) +
    (blocked ? `<div class="blockcard"><div class="bc-h"><span class="pill bad">Blocked</span><h2>${esc(RULE[rec.guard.rule] ? RULE[rec.guard.rule].name : 'SQL check')} stopped this query</h2></div><p>${esc(RULE[rec.guard.rule] ? RULE[rec.guard.rule].desc : rec.guard.reason)}</p>${saf ? `<div class="safer"><b>Safer way to get there</b><span>${esc(saf[1])}</span><button type="button" class="btn sm pri" data-safe="${saf[0]}">Ask: ${esc(INTENT[saf[0]].q)}</button></div>` : ''}</div>` : '') +
    `<div class="grid2">
      <div class="col">${panel('Understood as', und, { tip: 'Understood as' })}
        ${panel('Generated SQL', `<pre class="sql" tabindex="0" aria-label="SQL query"><code>${hl(rec.sql)}</code></pre><div class="sqlact"><button type="button" class="btn sm" id="editSQL">Edit in SQL editor</button><button type="button" class="btn sm" id="copySQL">Copy</button><span class="muted">Runs on the <code>${PERS[rec.pid].schema}</code> governed views</span></div>`, { tip: 'Generated SQL' })}
        ${panel('Explain this SQL', `<ol class="expl">${steps.map(s => `<li><span class="ek">${esc(s.k)}</span><span>${esc(s.t)}</span></li>`).join('')}</ol>`, { tip: 'Explain this SQL' })}</div>
      <div class="col">${panel('Policy check', guardList(rec.guard), { tip: 'Policy check', sub: rec.guard.pass ? `${rec.guard.checks.length} of ${rec.guard.checks.length} passed` : 'Stopped before running' })}
        ${panel('Plan & cost preview', costHTML(rec.est) + planHTML(rec.plan, rec.planText), { tip: 'Plan & cost preview', sub: rec.est ? 'From DuckDB EXPLAIN' : '' })}</div>
    </div>` + resHTML;
  $$('#answer .seg [data-v]').forEach(b => b.onclick = () => { ASK.view = b.dataset.v; renderAnswer(rec); tipify($('#answer')); });
  $('#editSQL')?.addEventListener('click', () => { ASK.mode = 'sql'; ASK.sql = rec.sql; route(); });
  $('#copySQL')?.addEventListener('click', e => { navigator.clipboard?.writeText(rec.sql).catch(() => { }); e.target.textContent = 'Copied'; });
  $('#saveQ')?.addEventListener('click', e => { libSave(rec); e.target.textContent = 'Saved to library'; e.target.disabled = true; });
  $('#csvBtn')?.addEventListener('click', () => { const r = rec.res; const csv = [r.cols.join(','), ...r.rows.map(x => x.map(v => v == null ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v).join(','))].join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = (it ? it.id : 'query') + '_' + rec.pid + '.csv'; a.click(); });
  $$('#answer [data-safe]').forEach(b => b.onclick = () => { const it2 = INTENT[b.dataset.safe]; ASK.mode = 'nl'; ASK.text = it2.q; $('#q').value = it2.q; askRun({ text: it2.q, source: 'Question' }); });
}
