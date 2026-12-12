/* ---------- guided scenario (split screen) + outcome finale ---------- */
const SCN = { i: 0, playing: false, t: null, d: null, typing: null };
const SCN_Q = INTENT.leavers_active.q;
const STEPS = [
  { t: 'Same question, two roles', d: 'Noa (analyst) and Ron (HR) both need the leavers who can still sign in.', dur: 5200 },
  { t: 'Noa asks in plain English', d: 'The agent matches the question to a reviewed template.', dur: 5600 },
  { t: 'Policy check and cost preview', d: 'Eight guardrails pass and DuckDB plans the query.', dur: 5600 },
  { t: 'Noa gets a masked answer', d: 'All departments, but names, emails and IDs are masked.', dur: 6400 },
  { t: 'Ron asks the same question', d: 'Same SQL, but it runs on the HR governed views.', dur: 5200 },
  { t: 'Ron gets a scoped answer', d: 'Real names, last 4 ID digits, only his 3 departments.', dur: 6400 },
  { t: 'Side by side', d: 'One question, two answers, both exactly what policy allows.', dur: 6800 },
  { t: 'A cleanup query is blocked', d: 'Lior asks to delete leaver accounts. G1 read-only stops it.', dur: 6400 },
  { t: 'A bulk export is blocked', d: 'Noa asks for every access event. G6 bounded scan stops it.', dur: 6000 },
  { t: 'Outcome', d: 'What everyone got, and what never happened.', dur: 0 }
];
async function scnData() {
  if (SCN.d) return SCN.d;
  const A = await runPipeline({ intentId: 'leavers_active', pid: 'analyst', source: 'Scenario', text: SCN_Q });
  const B = await runPipeline({ intentId: 'leavers_active', pid: 'hr', source: 'Scenario', text: SCN_Q });
  const C = await runPipeline({ intentId: 'd_delete', pid: 'iam', source: 'Scenario', text: INTENT.d_delete.q });
  const D = await runPipeline({ intentId: 'd_scan', pid: 'analyst', source: 'Scenario', text: INTENT.d_scan.q });
  await dbUse(S.pid); SCN.d = { A, B, C, D }; return SCN.d;
}
function scnStop() { SCN.playing = false; clearTimeout(SCN.t); clearInterval(SCN.typing); const b = $('#scPlay'); if (b) { b.textContent = 'Play'; b.setAttribute('aria-pressed', 'false'); } }
function scnPlay() { if (SCN.i >= STEPS.length - 1) SCN.i = 0; SCN.playing = true; const b = $('#scPlay'); if (b) { b.textContent = 'Pause'; b.setAttribute('aria-pressed', 'true'); } scnRender(); }
function scnSched() { clearTimeout(SCN.t); if (!SCN.playing) return; const st = STEPS[SCN.i]; if (!st.dur) { scnStop(); return; } const f = matchMedia('(prefers-reduced-motion: reduce)').matches ? .8 : 1; SCN.t = setTimeout(() => { SCN.i++; scnRender(); }, st.dur * f); }
ROUTES.scenario = async (main) => {
  main.innerHTML = pageHead('Guided scenario', 'A one-minute walkthrough. The left side is what each person sees. The right side is what Quarry does behind the scenes, step by step. Every query really runs in this browser.', '', 'Guided scenario') +
  `<div class="sc-ctl" role="group" aria-label="Scenario controls"><button type="button" class="btn pri" id="scPlay" aria-pressed="false">Play</button><button type="button" class="btn" id="scPrev">Back</button><button type="button" class="btn" id="scNext">Next</button><button type="button" class="btn ghost" id="scRe">Restart</button><div class="sc-prog" aria-hidden="true"><i id="scBar"></i></div><span class="sc-n" id="scN" aria-live="polite"></span></div>
  <ol class="rail" id="rail" aria-label="Scenario steps" data-tip="Scenario steps">${STEPS.map((s, i) => `<li><button type="button" data-st="${i}"><span class="rn">${i + 1}</span><span class="rt">${esc(s.t)}</span></button></li>`).join('')}</ol>
  <div id="stage" class="stage"><div class="working"><span class="spin" aria-hidden="true"></span>Preparing the scenario: running 4 governed queries…</div></div>`;
  $('#scPlay').onclick = () => SCN.playing ? scnStop() : scnPlay();
  $('#scPrev').onclick = () => { scnStop(); SCN.i = Math.max(0, SCN.i - 1); scnRender(); };
  $('#scNext').onclick = () => { scnStop(); SCN.i = Math.min(STEPS.length - 1, SCN.i + 1); scnRender(); };
  $('#scRe').onclick = () => { SCN.i = 0; scnPlay(); };
  $$('#rail [data-st]').forEach(b => b.onclick = () => { scnStop(); SCN.i = +b.dataset.st; scnRender(); });
  if (!DB.ready) { $('#stage').innerHTML = '<div class="working"><span class="spin" aria-hidden="true"></span>Starting the SQL engine…</div>'; await DB.wait; }
  await scnData(); scnRender();
};
function miniTable(rec, cols, n = 4, cap) { const idx = cols.map(c => rec.res.cols.indexOf(c)); const sub = { cols, kinds: idx.map(i => rec.res.kinds[i]), rows: rec.res.rows.slice(0, n).map(r => idx.map(i => r[i])), total: Math.min(n, rec.res.total) }; return resultTable(sub, { max: n, cap }); }
function pipeRow(label, val, ms, cls = '') { return `<li class="${cls}"><span class="pl2">${label}</span><span class="pv">${val}</span>${ms != null ? `<span class="pm">${ms}</span>` : ''}</li>`; }
function scnScreen(pid, q, body, typed) { const p = PERS[pid]; return `<div class="screen"><div class="scr-h">${personaChip(pid)}<span class="muted">${esc(p.role)} · ${esc(p.scope)}</span></div><div class="scr-q"><span class="qi" aria-hidden="true">${svgIcon('ask')}</span><span class="qt${typed ? ' typing' : ''}" data-full="${esc(q)}">${typed ? '' : esc(q)}</span></div><div class="scr-b">${body}</div></div>`; }
function scnRender(fromFinale) {
  const st = $('#stage'); if (!st || !SCN.d) return; const { A, B, C, D } = SCN.d, i = SCN.i;
  clearInterval(SCN.typing);
  $$('#rail [data-st]').forEach((b, k) => { b.classList.toggle('done', k < i); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  $('#scN').textContent = `Step ${i + 1} of ${STEPS.length}: ${STEPS[i].t}`; $('#scBar').style.width = (i / (STEPS.length - 1) * 100) + '%';
  const cols = ['full_name', 'email', 'national_id', 'department', 'active_accounts'];
  const tm = r => fmtMs(r.T.match || 0.3), tp = r => fmtMs(r.T.plan || 0), te = r => fmtMs(r.T.exec || 0);
  const L = [], R = [];
  if (i === 9) { st.innerHTML = finaleHTML(SCN.d); finaleMount(st); tipify(st); scnSched(); if (!fromFinale) { const h = $('#finH'); h && h.focus({ preventScroll: true }); } return; }
  if (i === 0) { L.push(`<div class="intro2">${['analyst', 'hr'].map(pid => `<div class="icard">${personaChip(pid)}<b>${esc(PERS[pid].role)}</b><span>${esc(PERS[pid].blurb)}</span></div>`).join('')}</div><div class="bigq"><span class="tagk">The question</span>“${esc(SCN_Q)}”</div>`); R.push(`<p class="bs-intro">Behind the scenes, every request goes through the same pipeline:</p><ol class="pipe-steps">${['Match the words to a reviewed SQL template', 'Resolve the asker’s role to its governed views', 'Run 8 guardrails and plan the query with EXPLAIN', 'Execute in DuckDB with row and column policies applied', 'Write an audit record'].map(x => `<li>${x}</li>`).join('')}</ol>`); }
  if (i === 1) { L.push(scnScreen('analyst', SCN_Q, '<div class="ghostans">Thinking…</div>', true)); R.push(`<ul class="pipe">${pipeRow('Intent match', `<b>${esc(A.it.id)}</b> · confidence ${Math.round(A.m.conf * 100)}%`, tm(A))}${pipeRow('Template', 'Reviewed by the data team, parameter-free', null)}</ul><pre class="sql sm"><code>${hl(A.sql)}</code></pre>`); }
  if (i === 2) { L.push(scnScreen('analyst', SCN_Q, '<div class="ghostans">Checking policy…</div>')); R.push(`<ul class="pipe">${pipeRow('Governed views', `<code>p_analyst</code> · all rows, identity columns masked`, null)}${pipeRow('Guardrails', `${A.guard.checks.length} of ${A.guard.checks.length} passed`, null, 'ok')}${pipeRow('Plan (EXPLAIN)', `${fmt(A.est.rowsRead)} rows read · ${A.est.credits.toFixed(2)} credits · ${A.est.cls}`, tp(A))}</ul>${guardList(A.guard)}`); }
  if (i === 3) { L.push(scnScreen('analyst', SCN_Q, `<div class="ansh"><b>${plural(A.res.total, 'leaver')} still have active accounts</b><span class="muted">across all departments</span></div>${miniTable(A, cols, 6, 'Noa’s answer, first 6 rows')}`)); R.push(`<ul class="pipe">${pipeRow('Executed', `${plural(A.res.total, 'row')} returned`, te(A), 'ok')}${A.mask.cols.map(c => pipeRow('Masked', `<code>${esc(c.col)}</code> ${esc(c.kind)} · ${fmt(c.n)} values`, null, 'mask')).join('')}${pipeRow('Row filter', 'None: analysts see every department', null)}${pipeRow('Audit', `<a href="#/audit/${A.audit.id}">${A.audit.id}</a> written`, null)}</ul><p class="bs-note">The masking happens inside the governed view, so real names never reach Noa’s browser tab, even in the raw query result.</p>`); }
  if (i === 4) { L.push(scnScreen('hr', SCN_Q, '<div class="ghostans">Checking policy…</div>', true)); R.push(`<ul class="pipe">${pipeRow('Intent match', `<b>${esc(B.it.id)}</b> · same template`, tm(B))}${pipeRow('Governed views', `<code>p_hr</code> · ${esc(RLS_TEXT.hr)}`, null, 'rls')}${pipeRow('Guardrails', `${B.guard.checks.length} of ${B.guard.checks.length} passed`, tp(B), 'ok')}</ul><pre class="sql sm"><code>${hl(B.sql)}</code></pre><p class="bs-note">The SQL text is identical. Only the views behind the table names change.</p>`); }
  if (i === 5) { L.push(scnScreen('hr', SCN_Q, `<div class="ansh"><b>${plural(B.res.total, 'leaver')} still have active accounts</b><span class="muted">in Engineering, Customer Support and Operations</span></div>${miniTable(B, cols, 6, 'Ron’s answer, first 6 rows')}`)); R.push(`<ul class="pipe">${pipeRow('Executed', `${plural(B.res.total, 'row')} returned`, te(B), 'ok')}${pipeRow('Row filter', `${plural(B.rlsHidden, 'row')} outside Ron’s scope withheld`, null, 'rls')}${B.mask.cols.map(c => pipeRow('Masked', `<code>${esc(c.col)}</code> ${esc(c.kind)}`, null, 'mask')).join('')}${pipeRow('Visible', 'Names and emails, because HR needs to contact these managers', null)}${pipeRow('Audit', `<a href="#/audit/${B.audit.id}">${B.audit.id}</a> written`, null)}</ul>`); }
  if (i === 6) { st.innerHTML = `<div class="sbs"><div class="sbs-c"><div class="sbs-h">${personaChip('analyst')}<span>${plural(A.res.total, 'row')} · identities masked</span></div>${miniTable(A, cols, 5, 'Noa’s answer')}</div><div class="sbs-c"><div class="sbs-h">${personaChip('hr')}<span>${plural(B.res.total, 'row')} · 3 departments · named</span></div>${miniTable(B, cols, 5, 'Ron’s answer')}</div></div><p class="sbs-cap"><b>Same question, same SQL, two correct answers.</b> Noa can count and trend leavers across the company without knowing who they are. Ron can act on the people in his departments. Neither had to ask anyone for an extract.</p>`; tipify(st); scnSched(); return; }
  if (i === 7) { L.push(scnScreen('iam', INTENT.d_delete.q, `<div class="blockmsg"><span class="pill bad">Blocked</span><b>This would delete data, so it did not run.</b><span>Removing accounts goes through the offboarding workflow, with approval and evidence. Want the list for an access review instead?</span></div>`, true)); R.push(`<ul class="pipe">${pipeRow('Intent match', `<b>d_delete</b> · destructive request`, tm(C))}</ul><pre class="sql sm bad"><code>${hl(C.sql)}</code></pre><ul class="pipe">${pipeRow('G1 Read-only', esc(C.guard.reason), null, 'bad')}${pipeRow('Executed', 'Never. 0 rows read, 0 rows changed', null, 'bad')}${pipeRow('Audit', `<a href="#/audit/${C.audit.id}">${C.audit.id}</a> · blocked attempt recorded`, null)}</ul>`); }
  if (i === 8) { L.push(scnScreen('analyst', INTENT.d_scan.q, `<div class="blockmsg"><span class="pill bad">Blocked</span><b>That would pull about 40,000 raw security events.</b><span>Add a time window, a limit or a summary. For example: admin changes outside working hours.</span></div>`, true)); R.push(`<ul class="pipe">${pipeRow('Intent match', `<b>d_scan</b> · unbounded read`, tm(D))}</ul><pre class="sql sm bad"><code>${hl(D.sql)}</code></pre><ul class="pipe">${pipeRow('G6 Bounded scan', esc(D.guard.reason), null, 'bad')}${pipeRow('Executed', 'Never. Nothing left the warehouse', null, 'bad')}${pipeRow('Audit', `<a href="#/audit/${D.audit.id}">${D.audit.id}</a> · blocked attempt recorded`, null)}</ul>`); }
  st.innerHTML = `<div class="split"><section class="sp-l" aria-label="What the person sees"><div class="sp-h" data-tip="What they see"><span class="tagk">What they see</span><b>${esc(STEPS[i].t)}</b></div>${L.join('')}</section><section class="sp-r" aria-label="Behind the scenes"><div class="sp-h" data-tip="Behind the scenes"><span class="tagk">Behind the scenes</span><b>${esc(STEPS[i].d)}</b></div>${R.join('')}</section></div>`;
  const qt = st.querySelector('.qt.typing'); if (qt) { const full = qt.dataset.full; if (matchMedia('(prefers-reduced-motion: reduce)').matches) qt.textContent = full; else { let k = 0; SCN.typing = setInterval(() => { k += 2; qt.textContent = full.slice(0, k); if (k >= full.length) { clearInterval(SCN.typing); qt.classList.remove('typing'); } }, 28); } }
  tipify(st); scnSched();
}
/* ---------- finale ---------- */
const DATA_TEAM_DAYS = 2;
function finaleHTML(d) {
  const { A, B, C, D } = d; const tMs = A.ms + B.ms, tAns = tMs / 1000; const tTxt = tMs < 1000 ? `${Math.max(1, Math.round(tMs))} milliseconds` : `${tAns.toFixed(1)} seconds`, tShort = tMs < 1000 ? `${Math.max(1, Math.round(tMs))} ms` : `${tAns.toFixed(1)} s`; const masked = A.mask.cells + B.mask.cells;
  const K = [['Questions answered', 2, '', 0], ['Time to both answers', tMs < 1000 ? Math.max(1, Math.round(tMs)) : +tAns.toFixed(2), tMs < 1000 ? ' ms' : ' s', tMs < 1000 ? 0 : 2], ['Identity values masked', masked, '', 0], ['Rows withheld by row security', B.rlsHidden, '', 0], ['Risky queries blocked', 2, '', 0], ['Rows changed or deleted', 0, '', 0]];
  const cols = ['full_name', 'email', 'national_id', 'department'];
  return `<section class="finale" aria-labelledby="finH">
    <div class="fin-hero"><div class="fin-mark" aria-hidden="true"><svg viewBox="0 0 48 48"><rect x="5" y="25" width="17" height="15" rx="2.5" class="a"/><rect x="26" y="25" width="17" height="15" rx="2.5" class="b"/><rect x="15.5" y="7" width="17" height="15" rx="2.5" class="c"/><path d="m19 14.5 3.2 3.2 6.6-6.6" class="ck"/></svg></div>
      <div><span class="fin-k" data-tip="Outcome">Outcome · guided scenario</span><h2 id="finH" tabindex="-1">Two people got their answer in ${tTxt}, each one exactly what policy allows. Two risky queries never ran.</h2><p>No ticket to the data team, no spreadsheet of ID numbers in someone’s inbox, and an audit record for every step.</p></div></div>
    <div class="fin-kpis" role="list">${K.map(([k, v, u, dp]) => `<div class="fkpi${k.startsWith('Rows changed') ? ' zero' : ''}" role="listitem" data-tip="${esc(k)}"><div class="k">${esc(k)}</div><div class="v"><span class="cnt" data-to="${v}" data-dp="${dp}">${fmt(v, dp)}</span><span class="u">${u}</span></div></div>`).join('')}</div>
    <h3 class="fin-sec" data-tiph="What each person received">What each person received</h3>
    <div class="fin-got">
      <div class="got"><div class="got-h">${personaChip('analyst')}<span><b>${plural(A.res.total, 'row')}</b> · every department · identities masked</span></div>${miniTable(A, cols, 4, 'What Noa received')}<div class="got-f"><span class="chip msk">full_name pseudonymized</span><span class="chip msk">email partly masked</span><span class="chip msk">national_id redacted</span></div></div>
      <div class="got"><div class="got-h">${personaChip('hr')}<span><b>${plural(B.res.total, 'row')}</b> · his 3 departments · named</span></div>${miniTable(B, cols, 4, 'What Ron received')}<div class="got-f"><span class="chip rls">${fmt(B.rlsHidden)} rows outside scope withheld</span><span class="chip msk">national_id last 4 only</span></div></div>
    </div>
    <div class="fin-cmp">
      <div class="fcmp bad" data-tip="Without Quarry"><div class="fcmp-h"><span class="tag">Without Quarry</span><b>Wait for an extract, or query production directly</b></div><ul>
        <li><b>A ticket to the data team</b><span>About ${DATA_TEAM_DAYS} working days in queue <em class="illus">illustrative</em>, for a one-line question.</span></li>
        <li><b>One extract for everyone</b><span>The same CSV, full names and ID numbers included, gets forwarded by email.</span></li>
        <li><b>Or direct database access</b><span>Nothing stops a DELETE or a 40,000-row export, and nobody knows it happened.</span></li></ul></div>
      <div class="fcmp good" data-tip="With Quarry"><div class="fcmp-h"><span class="tag">With Quarry</span><b>Self-service answers, governed by role</b></div><ul>
        <li class="ok"><b>Answers in seconds</b><span>${tShort} for both questions, from plain English, with the SQL and its explanation shown.</span></li>
        <li class="ok"><b>Each role sees its own slice</b><span>Row and column policies live in the governed views, not in anyone’s good intentions.</span></li>
        <li class="ok"><b>Risky queries stopped and logged</b><span>The DELETE and the bulk export were refused before they ran, with a safer alternative offered.</span></li></ul></div>
    </div>
    <div class="fin-recap"><h3 data-tiph="What happened">What happened</h3><ol>${STEPS.slice(1, 9).map((s, k) => `<li><button type="button" class="rm" data-jump="${k + 1}"><span class="rn" aria-hidden="true">${k + 1}</span><span class="rt"><b>${esc(s.t)}</b><span>${esc(s.d)}</span></span></button></li>`).join('')}</ol></div>
    <div class="fin-audit"><span class="tagk" data-tip="Scenario audit records">Audit records</span>${[[A, 'Noa · answered, masked'], [B, 'Ron · answered, scoped'], [C, 'Lior · DELETE blocked'], [D, 'Noa · export blocked']].map(([r, t]) => `<a href="#/audit/${r.audit.id}" class="arec"><span class="mono">${r.audit.id}</span><span>${t}</span></a>`).join('')}</div>
    <div class="fin-cta"><button type="button" class="btn pri" id="finTry">Try it yourself</button><button type="button" class="btn" id="finReplay">Replay scenario</button><a class="btn" href="#/audit">Open the audit log</a><a class="btn ghost" href="#/policies">See the access policy</a></div>
  </section>`;
}
function finaleMount(root) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.querySelectorAll('.cnt').forEach(el => { const to = +el.dataset.to, dp = +el.dataset.dp; if (reduce || !to) { el.textContent = fmt(to, dp); return; } const t0 = performance.now(), dur = 1100; el.textContent = fmt(0, dp);
    const tick = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(dp ? to * e : Math.round(to * e), dp); if (p < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  root.querySelectorAll('[data-jump]').forEach(b => b.onclick = () => { scnStop(); SCN.i = +b.dataset.jump; scnRender(); window.scrollTo(0, 0); });
  $('#finReplay', root).onclick = () => { SCN.i = 0; scnPlay(); window.scrollTo(0, 0); };
  $('#finTry', root).onclick = () => { ASK.mode = 'nl'; ASK.text = SCN_Q; location.hash = '#/ask/leavers_active'; };
}
