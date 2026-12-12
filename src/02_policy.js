/* ---------- personas, row/column-level security, governed views ---------- */
const TABLES = ['employees', 'accounts', 'entitlements', 'grants', 'access_events', 'tickets'];
const HR_SCOPE = ['Engineering', 'Customer Support', 'Operations'];
const PERSONAS = [
  { id: 'analyst', name: 'Noa Peretz', role: 'Data Analyst', team: 'Data & Analytics', schema: 'p_analyst', initials: 'NP', scope: 'All departments', scopeShort: 'All rows',
    blurb: 'Builds reports on access and workforce trends. Sees every department, but never the identity of a person.' },
  { id: 'hr', name: 'Ron Shapira', role: 'HR Business Partner', team: 'People team', schema: 'p_hr', initials: 'RS', scope: HR_SCOPE.join(', '), scopeShort: '3 departments',
    blurb: 'Supports the managers of Engineering, Customer Support and Operations. Sees names and contact details for those departments only.' },
  { id: 'iam', name: 'Lior Ben-David', role: 'IAM Engineer', team: 'Security', schema: 'p_iam', initials: 'LB', scope: 'All departments', scopeShort: 'All rows',
    blurb: 'Runs access reviews and cleans up accounts. Sees every account and entitlement, but no compensation or ID numbers.' },
  { id: 'audit', name: 'Tamar Klein', role: 'Internal Auditor', team: 'Risk & Audit', schema: 'p_audit', initials: 'TK', scope: 'All departments', scopeShort: 'All rows',
    blurb: 'Tests controls for the yearly audit. Reads everything except compensation, with ID numbers shortened to the last 4 digits.' }
];
const PERS = Object.fromEntries(PERSONAS.map(p => [p.id, p]));
// Column classifications (catalog)
const COLS = {
  employees: [
    ['emp_id', 'VARCHAR', 'Internal', 'Employee number from the HR system.'],
    ['full_name', 'VARCHAR', 'PII', 'First and last name.'],
    ['email', 'VARCHAR', 'PII', 'Work email address.'],
    ['national_id', 'VARCHAR', 'PII · Restricted', 'Government ID number (synthetic range starting with 9).'],
    ['date_of_birth', 'DATE', 'PII', 'Date of birth.'],
    ['department', 'VARCHAR', 'Internal', 'Department name.'],
    ['job_title', 'VARCHAR', 'Internal', 'Current job title.'],
    ['location', 'VARCHAR', 'Internal', 'Office or Remote.'],
    ['manager_id', 'VARCHAR', 'Internal', 'emp_id of the direct manager.'],
    ['hire_date', 'DATE', 'Internal', 'First day of work.'],
    ['termination_date', 'DATE', 'Confidential', 'Last day of work, for leavers.'],
    ['status', 'VARCHAR', 'Internal', 'active, leaver or on_leave.'],
    ['salary_usd', 'INTEGER', 'Compensation', 'Yearly base salary in US dollars.'],
    ['cost_center', 'VARCHAR', 'Internal', 'Finance cost center code.']],
  accounts: [
    ['account_id', 'VARCHAR', 'Internal', 'Account key across all connected systems.'],
    ['emp_id', 'VARCHAR', 'Internal', 'The employee who uses the account. Empty for service accounts.'],
    ['owner_emp_id', 'VARCHAR', 'Internal', 'The person accountable for the account. Empty means nobody owns it.'],
    ['system', 'VARCHAR', 'Internal', 'The application the account lives in.'],
    ['username', 'VARCHAR', 'Internal', 'Login name in that system.'],
    ['account_type', 'VARCHAR', 'Internal', 'human, privileged or service.'],
    ['created_at', 'TIMESTAMP', 'Internal', 'When the account was created.'],
    ['last_login_at', 'TIMESTAMP', 'Internal', 'Most recent successful login.'],
    ['mfa_enabled', 'BOOLEAN', 'Internal', 'Whether multi-factor sign-in is on.'],
    ['status', 'VARCHAR', 'Internal', 'active or disabled.']],
  entitlements: [
    ['ent_id', 'VARCHAR', 'Internal', 'Entitlement key.'],
    ['system', 'VARCHAR', 'Internal', 'The application that grants it.'],
    ['ent_name', 'VARCHAR', 'Internal', 'Role, group or permission name.'],
    ['sensitivity', 'VARCHAR', 'Internal', 'low, medium, high or critical.'],
    ['owner_emp_id', 'VARCHAR', 'Internal', 'Business owner who approves requests.'],
    ['owning_department', 'VARCHAR', 'Internal', 'Department that owns the system.']],
  grants: [
    ['grant_id', 'VARCHAR', 'Internal', 'One entitlement held by one account.'],
    ['account_id', 'VARCHAR', 'Internal', 'The account that holds it.'],
    ['ent_id', 'VARCHAR', 'Internal', 'The entitlement held.'],
    ['granted_at', 'TIMESTAMP', 'Internal', 'When it was granted.'],
    ['granted_via', 'VARCHAR', 'Internal', 'role (birthright), request (approved ticket) or direct (granted by an admin, no ticket).'],
    ['expires_at', 'TIMESTAMP', 'Internal', 'When time-bound access ends. Empty means permanent.'],
    ['last_used_at', 'TIMESTAMP', 'Internal', 'Last time the entitlement was used.']],
  access_events: [
    ['event_id', 'VARCHAR', 'Internal', 'Event key.'],
    ['account_id', 'VARCHAR', 'Internal', 'Account that acted.'],
    ['event_ts', 'TIMESTAMP', 'Internal', 'When it happened (UTC).'],
    ['system', 'VARCHAR', 'Internal', 'Where it happened.'],
    ['action', 'VARCHAR', 'Internal', 'login, login_failed, read, export or admin_change.'],
    ['result', 'VARCHAR', 'Internal', 'success or failure.'],
    ['src_country', 'VARCHAR', 'Confidential', 'Country of the source IP address.']],
  tickets: [
    ['ticket_id', 'VARCHAR', 'Internal', 'Service desk ticket number.'],
    ['requester_emp_id', 'VARCHAR', 'Internal', 'Who opened it.'],
    ['ticket_type', 'VARCHAR', 'Internal', 'access_request, access_revoke, incident, onboarding or offboarding.'],
    ['ent_id', 'VARCHAR', 'Internal', 'Entitlement asked for, on access tickets.'],
    ['priority', 'VARCHAR', 'Internal', 'P1 (urgent) to P4.'],
    ['status', 'VARCHAR', 'Internal', 'open, in_progress, resolved or rejected.'],
    ['opened_at', 'TIMESTAMP', 'Internal', 'When it was opened.'],
    ['resolved_at', 'TIMESTAMP', 'Internal', 'When it was closed.'],
    ['sla_hours', 'INTEGER', 'Internal', 'Target time to resolve, by priority.']]
};
const TABLE_META = {
  employees: { src: 'HRIS', fresh: 'Nightly 02:00 UTC', desc: 'One row per employee, current and former.' },
  accounts: { src: 'Identity directory + connectors', fresh: 'Hourly', desc: 'Every account in every connected system, human and service.' },
  entitlements: { src: 'IGA catalog', fresh: 'Nightly 02:30 UTC', desc: 'Roles, groups and permissions that can be granted.' },
  grants: { src: 'IGA catalog', fresh: 'Hourly', desc: 'Which account holds which entitlement, and how it was granted.' },
  access_events: { src: 'SIEM (sign-in & audit logs)', fresh: 'Every 15 min', desc: 'Sign-ins, reads, exports and admin changes for the last 90 days.' },
  tickets: { src: 'Service desk', fresh: 'Hourly', desc: 'Access requests, incidents and on/offboarding tickets for the last 12 months.' }
};
// rule per persona: key `table.col` -> {kind, expr}. Missing = full access. kind: pseudonym | partial | redact | generalize | deny
const M = {
  pseudo: c => ({ kind: 'pseudonymized', expr: `'PSN-' || upper(substr(md5(emp_id || 'qz'), 1, 6))` }),
  emailMask: () => ({ kind: 'partially masked', expr: `substr(email, 1, 1) || '•••@corvane.example'` }),
  redactId: () => ({ kind: 'redacted', expr: `'•••••••••'` }),
  last4: () => ({ kind: 'last 4 only', expr: `'•••••' || right(national_id, 4)` }),
  dobYear: () => ({ kind: 'year only', expr: `strftime(date_of_birth, '%Y') || '-••-••'` }),
  dobRedact: () => ({ kind: 'redacted', expr: `'••••-••-••'` }),
  salRound: () => ({ kind: 'rounded to 10k', expr: `CAST(round(salary_usd / 10000) * 10000 AS INTEGER)` }),
  deny: () => ({ kind: 'denied' })
};
const CLS = {
  analyst: { 'employees.full_name': M.pseudo(), 'employees.email': M.emailMask(), 'employees.national_id': M.redactId(), 'employees.date_of_birth': M.dobYear(), 'employees.salary_usd': M.salRound() },
  hr: { 'employees.national_id': M.last4() },
  iam: { 'employees.national_id': M.redactId(), 'employees.date_of_birth': M.dobRedact(), 'employees.salary_usd': M.deny() },
  audit: { 'employees.national_id': M.last4(), 'employees.date_of_birth': M.dobYear(), 'employees.salary_usd': M.deny() }
};
const HRQ = HR_SCOPE.map(d => `'${d}'`).join(', ');
const RLS = {
  analyst: {}, iam: {}, audit: {},
  hr: {
    employees: `department IN (${HRQ})`,
    accounts: `emp_id IN (SELECT emp_id FROM raw.employees WHERE department IN (${HRQ}))`,
    grants: `account_id IN (SELECT account_id FROM raw.accounts WHERE emp_id IN (SELECT emp_id FROM raw.employees WHERE department IN (${HRQ})))`,
    tickets: `requester_emp_id IN (SELECT emp_id FROM raw.employees WHERE department IN (${HRQ}))`
  }
};
const DENY_TABLE = { hr: ['access_events'] };
const RLS_TEXT = { hr: 'Only rows for Engineering, Customer Support and Operations' };
function personaTables(pid) { return TABLES.filter(t => !(DENY_TABLE[pid] || []).includes(t)); }
function colRule(pid, t, c) { return (CLS[pid] || {})[t + '.' + c] || null; }
function viewSQL(pid) {
  const p = PERS[pid], out = [`CREATE SCHEMA IF NOT EXISTS ${p.schema};`];
  for (const t of personaTables(pid)) {
    const cols = COLS[t].map(([c]) => { const r = colRule(pid, t, c); if (!r) return c; if (r.kind === 'denied') return null; return `${r.expr} AS ${c}`; }).filter(Boolean);
    const w = (RLS[pid] || {})[t];
    out.push(`CREATE OR REPLACE VIEW ${p.schema}.${t} AS SELECT ${cols.join(', ')} FROM raw.${t}${w ? ' WHERE ' + w : ''};`);
  }
  return out.join('\n');
}
/* ---------- guardrails ---------- */
const RULES = [
  { id: 'G1', name: 'Read-only', short: 'Only SELECT queries run', desc: 'Statements that change or remove data (DELETE, UPDATE, INSERT, DROP, ALTER, TRUNCATE, CREATE and more) never run. Changes go through the change process instead.', sev: 'critical' },
  { id: 'G2', name: 'One statement', short: 'One statement per request', desc: 'Stacked statements separated by a semicolon are refused, so a harmless query cannot hide a second one.', sev: 'high' },
  { id: 'G3', name: 'Governed objects only', short: 'Only the governed views', desc: 'Queries can only read the governed views for the asking role. Raw tables, system catalogs and file readers such as read_csv are refused.', sev: 'critical' },
  { id: 'G4', name: 'Table access', short: 'Role can read every table used', desc: 'Every table in the query must be granted to the asking role. For example, the HR role cannot read sign-in events.', sev: 'high' },
  { id: 'G5', name: 'Column access', short: 'No denied columns', desc: 'Columns denied to the role, such as salary for IAM and audit, are refused before the query runs, with the reason.', sev: 'high' },
  { id: 'G6', name: 'Bounded scan', short: 'Large event tables need a filter', desc: 'Reading the access_events table needs a WHERE filter, a LIMIT or an aggregation, so nobody pulls 40,000 raw events by accident.', sev: 'medium' },
  { id: 'G7', name: 'Sensitive join', short: 'No pay or ID joined to activity', desc: 'Compensation or ID numbers cannot be combined with sign-in or activity events. That combination is employee monitoring and needs Legal sign-off.', sev: 'high' },
  { id: 'G8', name: 'Cost budget', short: 'Under 5 credits per query', desc: 'The estimated cost from the query plan must stay under 5 credits. 1 credit is about 100,000 rows read in this demo.', sev: 'medium' }
];
const RULE = Object.fromEntries(RULES.map(r => [r.id, r]));
function sqlStrip(sql) { return sql.replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/'(?:[^']|'')*'/g, "''").replace(/"/g, ''); }
function sqlTables(sql) {
  const s = sqlStrip(sql).toLowerCase(); const ctes = new Set([...s.matchAll(/(?:with|,)\s*([a-z_][a-z0-9_]*)\s+as\s*\(/g)].map(m => m[1]));
  const out = new Set(), id = /^\s*([a-z_][a-z0-9_]*(?:\s*\.\s*[a-z_][a-z0-9_]*)?)/;
  const add = n => { n = n.replace(/\s+/g, ''); if (!ctes.has(n) && !['select', 'lateral', 'unnest', 'values'].includes(n)) out.add(n); };
  for (const m of s.matchAll(/\b(?:join|into|update|table)\s+([a-z_][a-z0-9_]*(?:\s*\.\s*[a-z_][a-z0-9_]*)?)/g)) add(m[1]);
  for (const m of s.matchAll(/\bfrom\b([\s\S]*?)(?=\bwhere\b|\bgroup\b|\border\b|\blimit\b|\bjoin\b|\bhaving\b|\bunion\b|\bleft\b|\bright\b|\binner\b|\bcross\b|\bfull\b|\bnatural\b|\bon\b|\bqualify\b|\bwindow\b|\)|;|$)/g)) {
    for (const part of m[1].split(',')) { const t = part.match(id); if (t && !/^\s*\(/.test(part)) add(t[1]); } }
  return [...out];
}
const SCHEMA_RE = /\b(raw|main|temp|system|memory|p_analyst|p_hr|p_iam|p_audit|information_schema|pg_catalog)\s*\./;
const FN_RE = /\b(read_\w+|query|query_table|sniff_csv|parquet_\w+|glob|duckdb_\w+|pragma_\w+|information_schema|pg_catalog|sqlite_master|getenv|current_setting|which_secret)\s*\(|\b(information_schema|pg_catalog|sqlite_master)\b/;
function guard(sql, pid, est) {
  const s = sqlStrip(sql).trim(), low = s.toLowerCase(); const checks = []; const add = (id, pass, detail) => checks.push({ id, pass, detail });
  const first = (low.match(/^[\s(]*([a-z]+)/) || [])[1] || '';
  const dml = low.match(/\b(delete|update|insert|drop|alter|truncate|create|copy|attach|detach|export|import|install|load|pragma|call|grant|revoke|vacuum|checkpoint|set|reset|merge)\b/);
  const readOnly = (first === 'select' || first === 'with') && !dml;
  add('G1', readOnly, readOnly ? 'SELECT only' : `${(dml ? dml[1] : first || 'statement').toUpperCase()} statement — this would change or remove data`);
  const parts = s.split(';').map(x => x.trim()).filter(Boolean);
  add('G2', parts.length <= 1, parts.length <= 1 ? '1 statement' : `${parts.length} statements found`);
  const tabs = sqlTables(sql);
  const bad = tabs.filter(t => t.includes('.') || !TABLES.includes(t)); const fileFn = low.match(FN_RE); const sch = low.match(SCHEMA_RE);
  const g3 = !bad.length && !fileFn && !sch; add('G3', g3, g3 ? 'Governed views: ' + (tabs.join(', ') || '—') : `Not allowed: ${[...new Set([...bad, fileFn && (fileFn[1] || fileFn[2]), sch && sch[1] + '.'].filter(Boolean))].join(', ')}`);
  const denied = tabs.filter(t => (DENY_TABLE[pid] || []).includes(t));
  add('G4', !denied.length, denied.length ? `${denied.join(', ')} is not granted to ${PERS[pid].role}` : 'All tables granted');
  const denC = []; for (const [k, r] of Object.entries(CLS[pid] || {})) if (r.kind === 'denied') { const [t, c] = k.split('.'); if (new RegExp('\\b' + c + '\\b').test(low) && (tabs.includes(t) || !tabs.length)) denC.push(c); }
  add('G5', !denC.length, denC.length ? `${denC.join(', ')} is denied to ${PERS[pid].role}` : 'No denied columns');
  const ev = tabs.includes('access_events'); const agg = /\b(count|sum|avg|min|max|median|string_agg)\s*\(|\bgroup\s+by\b/.test(low); const bounded = !ev || /\bwhere\b/.test(low) || /\blimit\s+\d+/.test(low) || agg;
  add('G6', bounded, !ev ? 'No large event tables' : bounded ? 'access_events is filtered' : 'access_events read with no filter, limit or aggregation (~40,000 rows)');
  const sens = /\b(salary_usd|national_id)\b/.test(low) && (ev || /\blast_login_at\b/.test(low));
  add('G7', !sens, sens ? 'Pay or ID numbers combined with activity data' : 'No sensitive combination');
  const credits = est ? est.credits : 0; add('G8', credits < 5, est ? `${credits.toFixed(2)} credits estimated` : 'Estimated after planning');
  const fail = checks.find(c => !c.pass); return { checks, pass: !fail, rule: fail ? fail.id : null, reason: fail ? fail.detail : '' };
}
