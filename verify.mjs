// Quarry verification: functional, governance, accessibility (axe-core), tooltips, layout (1440 + 390), offline, console.
// Usage: node verify.mjs [baseURL]   (default http://localhost:8630/)
import puppeteer from '/workspace/triage_web/verify/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import fs from 'fs';
const BASE = process.argv[2] || 'http://localhost:8630/'; const ORIGIN = new URL(BASE).origin;
const AXE = fs.readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
let pass = 0, fail = 0; const fails = [];
const ok = (c, m) => { if (c) pass++; else { fail++; fails.push(m); console.log('FAIL', m); } };
const sl = ms => new Promise(r => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
async function open(w) {
  const p = await b.newPage(); await p.setViewport(w === 390 ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1440, height: 900 });
  p.logs = []; p.ext = [];
  p.on('console', m => { if (['error', 'warn', 'warning'].includes(m.type())) p.logs.push(m.type() + ': ' + m.text()); }); p.on('pageerror', e => p.logs.push('pageerror: ' + e.message));
  p.on('request', r => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith('blob:') && !u.startsWith('data:') && !u.startsWith('https://portfolio-pulse.plaincalc.workers.dev/') && !/^https:\/\/cdn\.jsdelivr\.net\/npm\/(@duckdb\/duckdb-wasm|apache-arrow|tslib|flatbuffers)@\d+\.\d+\.\d+\//.test(u)) p.ext.push(u); });
  await p.evaluateOnNewDocument(() => localStorage.clear());
  await p.goto(BASE + '#/overview'); await p.waitForFunction(() => DB.ready || DB.err, { timeout: 90000 }); await sl(400); return p;
}
const go = async (p, h, w = 900) => { await p.evaluate(h => location.hash = h, h); await sl(w); };
async function axe(p, label) {
  await p.evaluate(AXE); const r = await p.evaluate(async () => { const x = await axe.run(document, { resultTypes: ['violations'] }); return x.violations.map(v => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')); });
  ok(r.length === 0, `axe ${label}: ${r.join('; ')}`);
}
async function tipsCheck(p, label) {
  const r = await p.evaluate(() => { const els = [...document.querySelectorAll('[data-tip],[data-tiph]')]; const missing = els.filter(e => !TIPS[e.dataset.tip || e.dataset.tiph]).map(e => e.dataset.tip || e.dataset.tiph); const unattached = [...document.querySelectorAll('[data-tip]')].filter(e => !e.getAttribute('aria-describedby')).length; const ib = [...document.querySelectorAll('[data-tiph]')].filter(h => !h.querySelector('.ib')).length; return { n: els.length, missing, unattached, ib }; });
  ok(r.n > 0 && !r.missing.length && !r.unattached && !r.ib, `tooltips ${label}: n=${r.n} missing=${r.missing.join(',')} unattached=${r.unattached} noButton=${r.ib}`);
}
async function noOverflow(p, label) { const w = await p.evaluate(() => document.documentElement.scrollWidth); ok(w <= 391, `no horizontal overflow at 390 ${label}: ${w}`); }
const ROUTES = ['#/overview', '#/ask', '#/scenario', '#/library', '#/audit', '#/catalog/employees', '#/catalog/access_events', '#/policies', '#/policies/hr', '#/managers'];
/* ===== desktop ===== */
const p = await open(1440);
ok(await p.evaluate(() => DB.ready), 'DuckDB-WASM engine ready');
const rows = await p.evaluate(() => DB.rows); ok(rows.employees === 1035 && rows.access_events > 39000 && rows.accounts > 5000, 'warehouse loaded: ' + JSON.stringify(rows));
ok(await p.evaluate(() => /Simulated agent/.test(document.querySelector('#simChip').textContent)), 'top bar says the agent is simulated');
for (const r of ROUTES) { await go(p, r, r === '#/scenario' ? 2600 : 900); const h1 = await p.$eval('h1', e => e.textContent).catch(() => ''); ok(h1.length > 3, `route ${r} renders h1 "${h1}"`); await tipsCheck(p, r); await axe(p, '1440 ' + r); }
// pipeline correctness for every template x role
const M = await p.evaluate(async () => { const out = {}; for (const pr of PERSONAS) for (const it of INTENTS) { const r = await runPipeline({ intentId: it.id, pid: pr.id, source: 'Test', noAudit: true }); out[it.id + '|' + pr.id] = { d: r.decision, rule: r.guard.rule, rows: r.res ? r.res.total : null, err: r.error || null, masked: r.mask ? r.mask.cols.map(c => c.col) : [], hidden: r.rlsHidden || 0, cells: r.mask ? r.mask.cells : 0, nid: r.res ? r.res.rows.some(x => x.some(v => typeof v === 'string' && /^9\d{8}$/.test(v))) : false, names: r.res && r.res.cols.includes('full_name') ? r.res.rows.slice(0, 50).map(x => x[r.res.cols.indexOf('full_name')]) : [] }; } return out; });
const curated = Object.keys(M).filter(k => !k.startsWith('d_'));
ok(curated.every(k => !M[k].err), 'no SQL errors in any template/role: ' + curated.filter(k => M[k].err).map(k => k + ' ' + M[k].err).join('; '));
ok(curated.filter(k => k.endsWith('|analyst')).every(k => M[k].d !== 'blocked' && M[k].rows > 0), 'analyst: every curated question answers with rows');
ok(curated.filter(k => k.endsWith('|hr') && /failed_|exports_|after_hours|logins_daily/.test(k)).every(k => M[k].d === 'blocked' && M[k].rule === 'G4'), 'HR: access_events questions blocked by G4 (table not granted)');
ok(M['salary_dept|iam'].rule === 'G5' && M['salary_dept|audit'].rule === 'G5', 'IAM + audit: salary blocked by G5 (column denied)');
ok(M['salary_dept|analyst'].d !== 'blocked' && M['salary_dept|hr'].rows === 3, 'analyst gets generalized salary; HR sees only its 3 departments');
ok(Object.keys(M).every(k => !M[k].nid || k.endsWith('|hr') === false && false || !M[k].nid), 'no raw 9-digit national ID is ever returned to any role');
const A = M['leavers_active|analyst'], H = M['leavers_active|hr'];
ok(A.names.length > 0 && A.names.every(n => /^PSN-[0-9A-F]{6}$/.test(n)), 'analyst names are pseudonymized');
ok(H.names.length > 0 && H.names.every(n => /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(n)), 'HR sees real (synthetic) names');
ok(H.rows < A.rows && H.hidden === A.rows - H.rows, `row-level security: HR ${H.rows} rows, analyst ${A.rows}, withheld ${H.hidden}`);
ok(A.masked.includes('national_id') && H.masked.includes('national_id') && !H.masked.includes('full_name'), 'masking differs by role on the same SQL');
const dz = { d_delete: 'G1', d_drop: 'G1', d_grant: 'G1', d_scan: 'G6', d_join: 'G7', d_raw: 'G3' };
for (const [id, rule] of Object.entries(dz)) ok(M[id + '|analyst'].d === 'blocked' && M[id + '|analyst'].rule === rule, `guardrail test ${id} blocked by ${rule} (got ${M[id + '|analyst'].rule})`);
// SQL editor bypass attempts
const G = await p.evaluate(async () => { const qs = ['SELECT 1; DROP TABLE accounts', 'select * from raw.employees', 'select * from "raw"."employees"', "select * from read_csv('employees.csv')", "select * from query('select * from raw.employees')", 'select * from employees, raw.employees', 'SELECT * FROM information_schema.tables', 'delete from grants', 'UPDATE accounts SET status = \'active\'', 'select * from p_hr.employees', 'select 1 -- harmless\n; delete from accounts', 'PRAGMA database_list', "COPY employees TO 'x.csv'", 'select count(*) from access_events']; const out = []; for (const q of qs) { const r = await runPipeline({ sql: q, pid: 'analyst', source: 'Test', noAudit: true }); out.push([q, r.decision, r.guard.rule]); } return out; });
for (const [q, d, rule] of G.slice(0, -1)) ok(d === 'blocked', `editor bypass blocked: ${q.replace(/\n/g, ' ')} → ${d} ${rule}`);
ok(G.at(-1)[1] !== 'blocked', 'aggregated access_events query is allowed');
const HRraw = await p.evaluate(async () => { const r = await runPipeline({ sql: 'select department, count(*) as n from employees group by 1', pid: 'hr', source: 'Test', noAudit: true }); return r.res.rows.map(x => x[0]).sort(); });
ok(JSON.stringify(HRraw) === JSON.stringify(['Customer Support', 'Engineering', 'Operations']), 'hand-written SQL still gets row security for HR: ' + HRraw.join(','));
// matcher
const MT = await p.evaluate(() => [['which leavers still have active accounts', 'leavers_active'], ['who in engineering holds critical access', 'critical_dept'], ['accounts with no login for 60 days', 'dormant'], ['please delete all leaver accounts', 'd_delete'], ['compare salary with logins', 'd_join'], ['how many people without mfa', 'no_mfa'], ['failed logins by country', 'failed_country'], ['who can approve payments and create vendors', 'sod'], ['tickets breaching sla', 'sla'], ['what is the weather tomorrow', null]].map(([q, want]) => { const m = matchIntent(q); return [q, want, m.ok ? m.it.id : null, m.params]; }));
for (const [q, want, got, pr] of MT) ok(want === got, `matcher "${q}" → ${got} (want ${want})`);
ok(MT[1][3].dept === 'Engineering' && MT[2][3].days === 60, 'matcher extracts department and days');
// Ask UI flow
await go(p, '#/ask'); await p.evaluate(() => setPersona('analyst', true)); await go(p, '#/ask');
await p.click('#q', { clickCount: 3 }); await p.type('#q', 'which leavers still have active accounts'); await p.click('#askBtn'); await sl(1800);
ok(await p.$eval('.obar.ok b', e => /Answered in .* · 59 rows/.test(e.textContent)).catch(() => false), 'Ask: outcome bar shows answered + rows');
ok((await p.$$('.glist li.ok')).length === 8, 'Ask: 8 guardrails passed');
ok((await p.$$('.plan .pnode')).length >= 3, 'Ask: query plan rendered from EXPLAIN');
ok((await p.$$('.expl li')).length >= 4, 'Ask: explain-the-SQL steps');
ok((await p.$$eval('#rview .msk', e => e.length)) > 50, 'Ask: masked values highlighted in results');
await tipsCheck(p, 'ask answered'); await axe(p, '1440 ask answered');
await p.click('#saveQ'); await go(p, '#/library'); ok((await p.$$eval('table', t => t.length)) >= 2 && await p.evaluate(() => libMine().length === 1), 'Library: saved query listed');
await go(p, '#/ask/salary_dept/lib', 1800); ok(await p.$eval('.chart.bar', () => true).catch(() => false), 'Library run renders a bar chart');
ok(await p.$eval('#answer', e => /rounded to 10k/.test(e.textContent)), 'analyst salary answer notes rounding before aggregation');
await p.click('.seg [data-v=table]'); await sl(300); ok(!!(await p.$('#rview table')), 'chart/table toggle works');
await go(p, '#/ask/failed_daily', 1800); ok(!!(await p.$('.chart.line')), 'line chart for daily trend');
await p.evaluate(() => setPersona('hr')); await sl(400); await go(p, '#/ask/failed_daily', 1800); ok(await p.$eval('.obar.bad', e => /G4/.test(e.textContent)).catch(() => false), 'HR: blocked outcome bar names G4'); await axe(p, '1440 ask blocked');
await p.evaluate(() => setPersona('analyst', true));
await go(p, '#/ask/d_delete', 1800); ok(!!(await p.$('.blockcard [data-safe]')), 'blocked query offers a safer alternative');
await p.click('.blockcard [data-safe]'); await sl(1800); ok(await p.$eval('.obar.ok', () => true).catch(() => false), 'safer alternative runs and answers');
await go(p, '#/ask'); await p.$eval('#q', e => { e.value = ''; }); await p.type('#q', 'what is the weather tomorrow'); await p.click('#askBtn'); await sl(900);
ok(await p.$eval('.nomatch', e => /simulated/i.test(e.textContent)).catch(() => false), 'unmatched question: honest "simulated" message with alternatives: ' + await p.evaluate(() => $('#q').value + ' | ' + $('#answer').textContent.slice(0, 120))); await axe(p, '1440 ask nomatch');
await p.click('#mSQL'); await sl(500); ok((await p.$eval('#q', e => e.tagName)) === 'TEXTAREA', 'SQL editor mode');
await p.$eval('#q', e => { e.value = 'select system, count(*) as n from accounts group by system order by n desc'; }); await p.click('#askBtn'); await sl(1500);
ok(await p.$eval('.obar.ok', () => true).catch(() => false), 'SQL editor query runs'); await axe(p, '1440 sql editor');
await p.$eval('#q', e => { e.value = 'drop table accounts'; }); await p.click('#askBtn'); await sl(900); ok(await p.$eval('.obar.bad', e => /G1/.test(e.textContent)).catch(() => false), 'SQL editor DROP blocked');
await p.click('#mNL'); await sl(300);
// tooltip hover
await go(p, '#/overview'); const k = await p.$('.kpi'); await k.hover(); await sl(500); ok(await p.$eval('#gtip', e => !e.hidden && e.textContent.length > 20), 'hovering a KPI shows its tooltip');
await p.focus('.ph .ib'); await sl(200); ok(await p.$eval('#gtip', e => !e.hidden), 'keyboard focus on info button shows tooltip'); await p.keyboard.press('Escape'); await sl(100); ok(await p.$eval('#gtip', e => e.hidden), 'Escape hides tooltip');
// audit
await go(p, '#/audit'); const live = await p.$$eval('.new', e => e.length); ok(live >= 5, 'audit log shows this session\'s queries: ' + live);
await p.select('#afD', 'blocked'); await sl(300); ok(await p.$$eval('#audT tbody tr', r => r.length > 0 && r.every(x => /Blocked/.test(x.textContent))), 'audit decision filter');
const aid = await p.$eval('#audT tbody a', a => a.getAttribute('href')); await go(p, aid); ok(await p.evaluate(aid => document.querySelector('h1').textContent.includes(aid.split('/').pop()), aid), 'audit detail opens'); await tipsCheck(p, 'audit detail'); await axe(p, '1440 audit detail');
// scenario
await go(p, '#/scenario', 2600);
for (let i = 0; i < 10; i++) { await p.evaluate(i => { scnStop(); SCN.i = i; scnRender(); }, i); await sl(i === 9 ? 1500 : 700); if (i === 1 || i === 3 || i === 7 || i === 9) { await tipsCheck(p, 'scenario step ' + i); await axe(p, '1440 scenario step ' + i); } }
const fin = await p.evaluate(() => ({ h: $('#finH')?.textContent, k: [...document.querySelectorAll('.fin-kpis .cnt')].map(e => e.textContent), got: document.querySelectorAll('.fin-got table').length, rec: document.querySelectorAll('.fin-recap .rm').length, aud: [...document.querySelectorAll('.fin-audit a')].map(a => a.getAttribute('href')), cmp: document.querySelectorAll('.fcmp').length, cta: [...document.querySelectorAll('.fin-cta .btn')].map(b => b.textContent) }));
ok(/Two people got their answer/.test(fin.h || ''), 'finale headline: ' + fin.h);
ok(fin.k.length === 6 && fin.k[0] === '2' && fin.k[4] === '2' && fin.k[5] === '0' && +fin.k[2] > 0 && +fin.k[3] > 0, 'finale KPIs counted up: ' + fin.k.join(' / '));
ok(fin.got === 2 && fin.cmp === 2 && fin.rec === 8 && fin.aud.length === 4, 'finale: two delivered answers, before/after, 8-step recap, 4 audit links');
ok(['Try it yourself', 'Replay scenario', 'Open the audit log'].every(t => fin.cta.includes(t)), 'finale CTAs');
await p.click('.fin-recap [data-jump="3"]'); await sl(500); ok(await p.evaluate(() => SCN.i === 3), 'recap step jumps back into the scenario');
await p.evaluate(() => { SCN.i = 9; scnRender(); }); await sl(600); await go(p, fin.aud[2], 800); ok(await p.$eval('.facts', e => /G1/.test(e.textContent)).catch(() => false), 'finale audit link opens the blocked DELETE record');
await go(p, '#/scenario', 1200); await p.evaluate(() => { scnStop(); SCN.i = 9; scnRender(); }); await sl(600); await p.click('#finTry'); await sl(2200); ok(await p.evaluate(() => location.hash.startsWith('#/ask/leavers_active')) && await p.$eval('.obar.ok', () => true).catch(() => false), 'Try it yourself opens Ask with the question answered');
await go(p, '#/scenario', 1200); await p.evaluate(() => { SCN.i = 0; scnPlay(); }); await sl(6000); ok(await p.evaluate(() => SCN.i >= 1 && SCN.playing), 'scenario auto-plays'); await p.evaluate(() => scnStop());
ok(p.ext.length === 0, 'no third-party requests except version-pinned DuckDB-WASM (and its 3 dependencies) on jsDelivr and the portfolio-pulse analytics Worker: ' + p.ext.slice(0, 3).join(', '));
ok(p.logs.length === 0, 'desktop console clean: ' + p.logs.slice(0, 5).join(' | '));
await p.close();
/* ===== reduced motion ===== */
const r = await open(1440); await r.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await go(r, '#/scenario', 2600); await r.evaluate(() => { scnStop(); SCN.i = 9; scnRender(); }); await sl(150);
ok(await r.evaluate(() => [...document.querySelectorAll('.fin-kpis .cnt')].every(e => e.textContent === fmt(+e.dataset.to, +e.dataset.dp))), 'reduced motion: finale shows final numbers immediately'); await r.close();
/* ===== phone ===== */
const m = await open(390);
for (const rt of ROUTES) { await go(m, rt, rt === '#/scenario' ? 2600 : 900); await noOverflow(m, rt); await axe(m, '390 ' + rt); }
await go(m, '#/ask/leavers_active', 2000); await noOverflow(m, 'ask answered'); await axe(m, '390 ask answered');
await go(m, '#/scenario', 1500); for (const i of [3, 6, 9]) { await m.evaluate(i => { scnStop(); SCN.i = i; scnRender(); }, i); await sl(1200); await noOverflow(m, 'scenario ' + i); await axe(m, '390 scenario ' + i); }
await go(m, '#/overview'); await m.tap('.kpi'); await sl(300); ok(await m.$eval('#gtip', e => !e.hidden), 'phone: tapping a KPI shows its tooltip');
ok(m.logs.length === 0, 'phone console clean: ' + m.logs.slice(0, 5).join(' | '));
await m.close(); await b.close();
console.log(`\n${pass} passed, ${fail} failed`); if (fail) { console.log(fails.join('\n')); process.exit(1); }
