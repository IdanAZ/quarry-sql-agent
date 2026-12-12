/* ---------- DuckDB-WASM engine (runs in this browser) ---------- */
const DUCK_VER = '1.29.0';
const DB = { db: null, conn: null, ready: false, rows: {}, err: null, loadMs: 0, pid: null };
async function dbInit(onStep) {
  const t0 = performance.now(); const step = (s) => onStep && onStep(s);
  step('Loading the SQL engine');
  const duckdb = await import(`https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@${DUCK_VER}/+esm`);
  const bundle = await duckdb.selectBundle(duckdb.getJsDelivrBundles());
  const wurl = URL.createObjectURL(new Blob([`importScripts("${bundle.mainWorker}");`], { type: 'text/javascript' }));
  const worker = new Worker(wurl); const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker); URL.revokeObjectURL(wurl);
  const conn = await db.connect(); DB.db = db; DB.conn = conn;
  step('Loading the warehouse');
  await conn.query('CREATE SCHEMA raw');
  await Promise.all(TABLES.map(async t => { const txt = await fetch('data/' + t + '.csv').then(r => r.text()); await db.registerFileText(t + '.csv', txt); }));
  for (const t of TABLES) await conn.query(`CREATE TABLE raw.${t} AS SELECT * FROM read_csv('${t}.csv', header = true${t === 'employees' ? ", types = {'national_id': 'VARCHAR'}" : ''})`);
  step('Applying row and column policies');
  for (const p of PERSONAS) for (const st of viewSQL(p.id).split(';\n')) if (st.trim()) await conn.query(st.replace(/;$/, ''));
  const c = await conn.query(TABLES.map(t => `SELECT '${t}' AS t, count(*) AS n FROM raw.${t}`).join(' UNION ALL ')); for (const r of c.toArray()) DB.rows[r.t] = Number(r.n);
  DB.ready = true; DB.loadMs = performance.now() - t0; step('Ready');
}
async function dbUse(pid) { if (DB.pid === pid) return; await DB.conn.query(`SET search_path = '${PERS[pid].schema}'`); DB.pid = pid; }
function decToNum(v, scale) { if (v == null) return null; if (typeof v === 'number') return v; if (typeof v === 'bigint') return Number(v) / Math.pow(10, scale); if (v.length) { let b = 0n; for (let i = v.length - 1; i >= 0; i--) b = (b << 32n) + BigInt(v[i]); const bits = BigInt(v.length * 32); if (b >> (bits - 1n)) b -= 1n << bits; return Number(b) / Math.pow(10, scale); } return Number(v); }
function arrowRows(tbl) {
  const fields = tbl.schema.fields.map(f => ({ name: f.name, t: String(f.type), scale: f.type.scale || 0 }));
  const kinds = fields.map(f => /^Timestamp/i.test(f.t) ? 'ts' : /^Date/i.test(f.t) ? 'date' : /^Decimal/i.test(f.t) ? 'dec' : /Int|Float|Double/i.test(f.t) ? 'num' : /Bool/i.test(f.t) ? 'bool' : 'str');
  const unit = fields.map(f => /MICRO/i.test(f.t) ? 1e3 : /NANO/i.test(f.t) ? 1e6 : /SECOND>/i.test(f.t) && !/MILLI/i.test(f.t) ? 1e-3 : 1);
  const cols = fields.map(f => f.name), rows = [];
  const vecs = cols.map((_, i) => tbl.getChildAt(i));
  for (let r = 0; r < Math.min(tbl.numRows, 2000); r++) rows.push(vecs.map((v, i) => { let x = v.get(r); if (x == null) return null; const k = kinds[i];
    if (k === 'ts') { const ms = typeof x === 'bigint' ? Number(x) / unit[i] : x instanceof Date ? +x : Number(x); return new Date(ms).toISOString().slice(0, 19).replace('T', ' '); }
    if (k === 'date') { const ms = typeof x === 'bigint' ? Number(x) : x instanceof Date ? +x : Number(x); return new Date(ms).toISOString().slice(0, 10); }
    if (k === 'dec') return decToNum(x, fields[i].scale); if (typeof x === 'bigint') return Number(x); if (k === 'bool') return !!x; return x; }));
  return { cols, kinds: kinds.map(k => k === 'dec' ? 'num' : k), rows, total: tbl.numRows };
}
function parsePlan(text) {
  const L = text.split('\n'), boxes = []; let level = 0;
  for (let i = 0; i < L.length; i++) { const line = L[i]; if (!line.includes('┌')) continue; let found = false;
    for (let j = line.indexOf('┌'); j >= 0; j = line.indexOf('┌', j + 1)) { const end = line.indexOf('┐', j); if (end < 0) continue; found = true; const inner = [];
      for (let k = i + 1; k < L.length; k++) { const ch = L[k][j]; if (ch === '└') break; inner.push((L[k].slice(j + 1, end) || '').trim()); }
      const sep = inner.findIndex(x => /^─+$/.test(x)); const op = inner.slice(0, sep < 0 ? 1 : sep).join(' ').trim(); const det = sep < 0 ? [] : inner.slice(sep + 1);
      const rows = (det.join(' ').match(/~(\d+)\s+Rows?/i) || [])[1]; const lines = det.filter(x => x && !/^~\d+\s+Rows?$/i.test(x));
      boxes.push({ level, col: Math.round(j / 29), op, lines, rows: rows ? +rows : null }); }
    if (found) level++; }
  return boxes;
}
function estimate(plan) {
  let rowsRead = 0, bytes = 0; const scans = [];
  for (const b of plan) if (/SCAN/.test(b.op)) { const tbl = (b.lines.find(x => /^[a-z_]+$/.test(x)) || '').trim(); const n = b.rows != null ? b.rows : (DB.rows[tbl] || 0); const raw = DB.rows[tbl] || n; let np = 1; const pi = b.lines.findIndex(x => /^Projections:/.test(x)); if (pi >= 0) { np = b.lines[pi].replace('Projections:', '').trim() ? 1 : 0; for (let k = pi + 1; k < b.lines.length && b.lines[k] && !/:/.test(b.lines[k]); k++) np++; np = Math.max(1, np); }
    rowsRead += raw; bytes += raw * np * 14; scans.push({ tbl, rows: raw, est: n, cols: np }); }
  const credits = Math.round(rowsRead / 100000 * 1000) / 1000; const out = plan.length ? plan[0].rows : null;
  return { rowsRead, bytes, credits, scans, outRows: out, cls: credits < .5 ? 'Low' : credits < 2 ? 'Medium' : 'High' };
}
const MASK_RE = /^PSN-[0-9A-F]{6}$|•/;
function maskInfo(res, pid, tabs) {
  const out = []; let cells = 0; if (!res) return { cols: out, cells };
  res.cols.forEach((c, i) => { let n = 0; for (const r of res.rows) if (typeof r[i] === 'string' && MASK_RE.test(r[i])) n++;
    const rule = tabs.includes('employees') ? colRule(pid, 'employees', c) : null;
    if (n || (rule && rule.kind !== 'denied')) { const k = rule ? rule.kind : (res.rows.find(r => typeof r[i] === 'string' && /^PSN-/.test(r[i])) ? 'pseudonymized' : 'masked'); const cnt = n || res.rows.filter(r => r[i] != null).length; out.push({ col: c, kind: k, n: cnt }); cells += cnt; } });
  const inputs = []; if (tabs.includes('employees')) for (const [k, r] of Object.entries(CLS[pid] || {})) { const c = k.split('.')[1]; if (r.kind !== 'denied' && !res.cols.includes(c) && new RegExp('\\b' + c + '\\b').test(res.sql || '')) inputs.push({ col: c, kind: r.kind }); }
  return { cols: out, cells, inputs };
}
const AUDIT = { live: LS.get('audit', []), seq: LS.get('auditSeq', 4100) };
function auditAdd(rec) { const a = { id: 'Q-' + (++AUDIT.seq), ts: clockNow(), pid: rec.pid, source: rec.source, question: rec.question || '', intent: rec.intent || '', sql: rec.sql, decision: rec.decision, rule: rec.rule || '', reason: rec.reason || '', rows: rec.rows ?? null, masked: rec.masked || [], maskedCells: rec.maskedCells || 0, rlsHidden: rec.rlsHidden || 0, credits: rec.credits || 0, ms: Math.round(rec.ms || 0), conf: rec.conf ?? null, live: true };
  AUDIT.live.unshift(a); AUDIT.live = AUDIT.live.slice(0, 200); LS.set('audit', AUDIT.live); LS.set('auditSeq', AUDIT.seq); return a; }
/* the governed pipeline: match -> policy -> plan -> guardrails -> execute -> mask report -> audit */
async function runPipeline({ text, sql, pid, source, intentId, params, noAudit }) {
  const T = {}, t0 = performance.now(); let m = null, it = null;
  if (sql == null) { const tm = performance.now(); if (intentId) { it = INTENT[intentId]; m = { ok: true, it, conf: .99, hits: [], params: params || it.dflt || {}, alts: [] }; } else { m = matchIntent(text); it = m && m.ok ? m.it : null; } T.match = performance.now() - tm;
    if (!it) { return { pid, text, matched: false, alts: m ? INTENTS.filter(x => !x.danger).map(x => ({ x, s: scoreIntent(text, x).sc })).sort((a, b) => b.s - a.s).slice(0, 3).map(r => r.x) : [], T }; }
    sql = intentSQL(it, m.params); }
  const tabs = sqlTables(sql);
  let g = guard(sql, pid, null), plan = [], est = null, planText = '';
  const tp = performance.now();
  if (g.pass) { try { await dbUse(pid); const e = await DB.conn.query('EXPLAIN ' + sql); const r = e.toArray()[0]; planText = String(r.explain_value || ''); plan = parsePlan(planText); est = estimate(plan); g = guard(sql, pid, est); } catch (err) { g = { checks: g.checks, pass: false, rule: 'SQL', reason: String(err.message || err).split('\n')[0] }; } }
  T.plan = performance.now() - tp;
  const rec = { pid, text: text || '', it, m, sql, tabs, guard: g, plan, planText, est, T, source };
  if (g.pass) { const te = performance.now(); try { const tbl = await DB.conn.query(sql); rec.res = arrowRows(tbl); } catch (err) { rec.error = String(err.message || err).split('\n')[0]; } T.exec = performance.now() - te;
    if (rec.res) { rec.res.sql = sql; const mi = maskInfo(rec.res, pid, tabs); rec.mask = mi; rec.rlsApplied = tabs.some(t => (RLS[pid] || {})[t]);
      if (rec.rlsApplied) { try { await DB.conn.query(`SET search_path = 'raw'`); const c = await DB.conn.query(`SELECT count(*) AS n FROM (${sql})`); rec.rawRows = Number(c.toArray()[0].n); } catch { rec.rawRows = null; } await DB.conn.query(`SET search_path = '${PERS[pid].schema}'`); rec.rlsHidden = rec.rawRows != null ? Math.max(0, rec.rawRows - rec.res.total) : 0; } } }
  rec.ms = performance.now() - t0;
  rec.decision = !g.pass ? 'blocked' : rec.error ? 'error' : (rec.mask && rec.mask.cells) || rec.rlsHidden ? 'masked' : 'allowed';
  if (!noAudit) rec.audit = auditAdd({ pid, source, question: text || (it ? it.q : ''), intent: it ? it.id : '', sql, decision: rec.decision, rule: g.rule, reason: g.reason || rec.error, rows: rec.res ? rec.res.total : null, masked: rec.mask ? rec.mask.cols.map(c => c.col) : [], maskedCells: rec.mask ? rec.mask.cells : 0, rlsHidden: rec.rlsHidden, credits: est ? est.credits : 0, ms: rec.ms, conf: m ? m.conf : null });
  return rec;
}
