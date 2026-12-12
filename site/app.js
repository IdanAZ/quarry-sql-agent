/* Quarry · Governed SQL Agent — portfolio demo. Synthetic data only. No AI model is called. */
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d = 0) => n == null || isNaN(n) ? '—' : Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const LS = { get(k, d) { try { const v = localStorage.getItem('quarry.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('quarry.' + k, JSON.stringify(v)); } catch { } } };
function hash32(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SNAP = '2026-12-10 18:00'; // warehouse snapshot time (UTC)
const SNAP_LABEL = '10 Dec 2026, 18:00 UTC';
function plural(n, w, p) { return `${fmt(n)} ${n === 1 ? w : (p || w + 's')}`; }
function fmtBytes(b) { if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'; return (b / 1048576).toFixed(2) + ' MB'; }
function fmtMs(ms) { return ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(2) + ' s'; }
function clockNow() { const d = new Date(); return d.toISOString().slice(0, 19).replace('T', ' '); }
function rid(prefix) { return prefix + '-' + Math.random().toString(36).slice(2, 7).toUpperCase(); }
function svgIcon(name) {
  const P = {
    home: '<path d="M3 9.5 10 4l7 5.5V16a1 1 0 0 1-1 1h-3.5v-4.5h-5V17H4a1 1 0 0 1-1-1z"/>',
    ask: '<path d="M4 4h12v9H8l-4 3z"/><path d="M8 8.5h4"/>',
    play: '<circle cx="10" cy="10" r="7"/><path d="m8.5 7 4 3-4 3z"/>',
    lib: '<path d="M4 4h3v12H4zM8.5 4h3v12h-3zM13 5l2.8-.8 2.2 11.6-2.8.6z"/>',
    audit: '<path d="M5 3h7l3 3v11H5z"/><path d="M8 9h5M8 12h5M8 15h3"/>',
    cat: '<ellipse cx="10" cy="5" rx="6" ry="2.2"/><path d="M4 5v10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2V5M4 10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2"/>',
    pol: '<path d="M10 3 4 5.5V10c0 3.6 2.6 6.2 6 7 3.4-.8 6-3.4 6-7V5.5z"/><path d="m7.5 10 1.8 1.8L12.8 8"/>',
    mgr: '<circle cx="10" cy="7" r="3"/><path d="M4 17c.6-3.2 3-5 6-5s5.4 1.8 6 5"/>',
    info: '<circle cx="10" cy="10" r="7"/><path d="M10 9v4.5M10 6.5v.2"/>'
  };
  return `<svg viewBox="0 0 20 20" aria-hidden="true" class="ic">${P[name] || ''}</svg>`;
}
/* ---------- explanatory tooltips: hover, keyboard focus, tap ---------- */
const TIPS = {};
let tipN = 0, tipCur = null, tipHideT = null;
function tipText(key) { return TIPS[key]; }
function tipAttach(el, key) {
  if (el.dataset.tipd || !TIPS[key]) return; const id = 'tipd' + (++tipN); el.dataset.tipd = id; el.dataset.tipk = key;
  const d = document.createElement('div'); d.id = id; d.textContent = key + '. ' + TIPS[key]; $('#tipstore').appendChild(d);
  const prev = el.getAttribute('aria-describedby'); el.setAttribute('aria-describedby', (prev ? prev + ' ' : '') + id);
}
function tipify(root = document) {
  root.querySelectorAll('[data-tip]').forEach(el => { const k = el.dataset.tip; if (!TIPS[k]) { console.warn('missing tip', k); return; } if (el.dataset.tipd) return;
    const nat = el.matches('a,button,input,select,textarea,summary,[tabindex]'); if (!nat) el.tabIndex = 0; tipAttach(el, k); });
  root.querySelectorAll('[data-tiph]').forEach(h => { if (h.dataset.tipdone) return; const k = h.dataset.tiph; if (!TIPS[k]) { console.warn('missing tip', k); return; } h.dataset.tipdone = '1';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ib'; b.setAttribute('aria-label', 'About ' + k); b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.4"/><path d="M8 7.3v4M8 4.7v.2"/></svg>';
    h.appendChild(b); tipAttach(b, k); b.dataset.anchor = '1'; const hd = h.closest('.ph,.ptitle'); if (hd) { hd.dataset.tiphover = '1'; hd._ib = b; } });
}
function tipInit() {
  const g = $('#gtip');
  const place = el => { const r = el.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = innerHeight; g.style.maxWidth = Math.min(330, vw - 16) + 'px'; g.style.left = '0px'; g.style.top = '0px'; const w = g.offsetWidth, h = g.offsetHeight;
    let x = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - w - 8)); let y = r.bottom + 8; if (y + h > vh - 8 && r.top - h - 8 > 8) y = r.top - h - 8; y = Math.max(8, Math.min(y, vh - h - 8)); g.style.left = x + 'px'; g.style.top = y + 'px'; };
  const show = el => { clearTimeout(tipHideT); const k = el.dataset.tipk; if (!k) return; tipCur = el; g.innerHTML = '<b></b><span></span>'; g.firstChild.textContent = k; g.lastChild.textContent = TIPS[k]; g.hidden = false; place(el); };
  const hide = () => { clearTimeout(tipHideT); if (tipCur) delete tipCur.dataset.tippin; tipCur = null; g.hidden = true; };
  const later = () => { clearTimeout(tipHideT); tipHideT = setTimeout(hide, 150); };
  const target = e => { const hd = e.target.closest?.('[data-tiphover]'); if (hd && hd._ib && !e.target.closest('button:not(.ib),a,input,select,textarea')) return hd._ib; return e.target.closest?.('[data-tipd]') || null; };
  let hov; document.addEventListener('mouseover', e => { if (g.contains(e.target)) { clearTimeout(tipHideT); return; } const t = target(e); if (!t) { if (tipCur && !tipCur.dataset.tippin) later(); return; } if (t === tipCur) { clearTimeout(tipHideT); return; } clearTimeout(hov); hov = setTimeout(() => show(t), tipCur ? 0 : 280); });
  document.addEventListener('mouseout', e => { if (e.relatedTarget && g.contains(e.relatedTarget)) return; clearTimeout(hov); if (tipCur && !tipCur.dataset.tippin) later(); });
  g.addEventListener('mouseenter', () => clearTimeout(tipHideT)); g.addEventListener('mouseleave', later);
  document.addEventListener('focusin', e => { const t = e.target.closest?.('[data-tipd]'); if (t && e.target === t) show(t); else if (tipCur) hide(); });
  document.addEventListener('focusout', e => { if (e.target === tipCur) hide(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && tipCur) hide(); }, true);
  document.addEventListener('click', e => { const t = e.target.closest('[data-tipd]'); const touch = matchMedia('(hover: none)').matches;
    if (t && (t.classList.contains('ib') || (touch && !e.target.closest('a,button:not(.ib),input,select,textarea')))) { if (tipCur === t && t.dataset.tippin) hide(); else { show(t); t.dataset.tippin = '1'; } return; } if (!g.contains(e.target) && tipCur) hide(); });
  addEventListener('scroll', () => { if (tipCur && !tipCur.dataset.tippin) hide(); else if (tipCur) place(tipCur); }, true); addEventListener('resize', () => tipCur && place(tipCur));
}
/* ---------- tooltip texts ---------- */
Object.assign(TIPS, {
  'Nav: Overview': 'Usage, answers and blocked attempts across all roles for the last 7 days.',
  'Nav: Ask': 'Ask a question in plain English, or write SQL yourself. Answers follow the policy of the role you picked at the top.',
  'Nav: Guided scenario': 'A one-minute walkthrough: an analyst and an HR partner ask the same question, and two risky queries are blocked.',
  'Nav: Saved queries': 'Reviewed queries the team runs often, plus anything you saved from Ask.',
  'Nav: Query audit log': 'One record for every question, including blocked attempts: who, what SQL, what was decided.',
  'Nav: Schema & lineage': 'Tables, columns, sensitivity labels, what each role sees, and where the data comes from.',
  'Nav: Access policies': 'Row and column rules per role, the eight guardrails, and the view definitions that enforce them.',
  'Nav: For managers': 'A plain-English summary: what this is, why it matters, and what is real in the demo.',
  'Simulated agent': 'No AI model is called. A deterministic matcher maps your words to reviewed SQL templates, and DuckDB runs the SQL inside this browser. Nothing you type leaves the page.',
  'Workspace': 'Corvane Industries is a fictional company. Its identity and HR warehouse is synthetic: about 1,000 employees, 5,600 accounts and 40,000 events.',
  'Asking as': 'Pick who is asking. Every answer, mask and block on every page follows this role’s policy.',
  'Engine status': 'DuckDB-WASM, a full SQL database compiled to run in the browser. The warehouse is loaded into it when the page opens.',
  'Questions asked': 'All questions and SQL queries in the last 7 days, answered or blocked, across the four roles.',
  'Answered': 'Questions that returned data, with or without masking. The share is answered divided by all questions asked.',
  'Blocked by guardrails': 'Queries a guardrail refused before they ran, so no data was read. The rules are listed under Access policies.',
  'Identity values masked': 'Names, emails, ID numbers and birth dates that were pseudonymized, shortened or hidden before reaching the person asking.',
  'Rows withheld by row security': 'Rows that matched the query but sit outside the asker’s scope, for example departments an HR partner does not cover.',
  'Median time to answer': 'Half of the answered questions took less than this, from the question to the result, including matching, policy checks and planning.',
  'Overview': 'The health of self-service querying over the last 7 days. Figures come from the audit log, including the queries you run in this session.',
  'Questions per day': 'Questions each day, split by outcome: answered with no masking, answered with masking, or blocked.',
  'Blocked queries by rule': 'Which guardrail stopped each blocked query. A rising count shows where people need a better saved query or training.',
  'Most asked questions': 'The question templates asked most often. Click one to ask it as the current role.',
  'Questions by role': 'How many questions each role asked in the last 7 days.',
  'Warehouse': 'The six tables in the warehouse, their source system and how often they refresh. Click a table to see its columns.',
  'Your access right now': 'What the selected role can see: which rows, which columns are masked, and which tables are not granted.',
  'Row scope': 'Row-level security. Rows outside this scope are filtered out inside the database view, before the query result exists.',
  'Column rules': 'Column-level security. Each listed column is pseudonymized, partly masked, generalized or denied for this role.',
  'How the agent works': 'The matcher scores your words against keywords and phrasing for each reviewed template, pulls out values such as a department or a number of days, and fills in the SQL. If nothing matches well, it says so instead of guessing.',
  'Question library': 'The reviewed questions the agent knows, grouped by topic. The red group contains guardrail tests that are meant to be blocked.',
  'Ask the warehouse': 'Type a question or pick one below. You get the SQL, a plain-English explanation, the policy check, the plan and cost, and the result.',
  'Question mode': 'Plain-English questions, matched to reviewed SQL templates.',
  'SQL editor mode': 'Write or edit SQL yourself. The same guardrails, masking and audit apply.',
  'Outcome bar': 'The short version of what happened: answered or blocked, how long it took, what was masked or withheld, and the audit record.',
  'Match confidence': 'How clearly your words point to this template compared with the next best one. Exact matches score 99%.',
  'Est. rows read': 'Rows the database expects to scan, taken from the query plan (EXPLAIN) before anything runs.',
  'Est. data read': 'Approximate data scanned: rows read times the columns each scan needs.',
  'Est. cost': 'Illustrative cost in credits, 1 credit per 100,000 rows read. Queries over 5 credits are blocked by G8.',
  'Masked columns': 'Columns whose values were changed by the governed view for this role, and how.',
  'Understood as': 'Which reviewed template the agent matched, how confident it is, the words it matched on and any values it filled in.',
  'Generated SQL': 'The exact SQL that runs. Table names point to the governed views of the asking role, never to the raw tables.',
  'Explain this SQL': 'The query in plain English, step by step, generated from the SQL itself.',
  'Policy check': 'The eight guardrails, checked in order. The first one that fails stops the query, and nothing runs.',
  'Plan & cost preview': 'DuckDB’s plan for the query, read with EXPLAIN before running: the operators, the rows each one expects and the estimated cost.',
  'Results': 'The rows returned, as a chart where it helps and as a table. Masked values are highlighted.',
  'Guided scenario': 'Use Play, or step through with Back and Next. The left side is the person’s screen, the right side is the pipeline behind it.',
  'What they see': 'The screen of the person asking: their question, then the answer or the reason it was blocked.',
  'Behind the scenes': 'What Quarry did at this step, with real timings from this browser: matching, policy, plan, execution, masking and audit.',
  'Scenario steps': 'Jump to any step. Finished steps are marked green.',
  'Outcome': 'What the scenario produced: the answers delivered, what was protected and what never ran.',
  'Questions answered': 'Questions in the scenario that returned data: Noa’s and Ron’s.',
  'Time to both answers': 'Measured time for both answers in this browser, from question to result, including all checks.',
  'Risky queries blocked': 'The DELETE and the unbounded export, both refused before they ran.',
  'Rows changed or deleted': 'Rows modified in the warehouse during the scenario. Read-only by design, so always zero.',
  'What each person received': 'The first rows of each answer, exactly as each person saw them.',
  'Without Quarry': 'How the same need is usually met today: a ticket and an extract, or direct database access. The wait time is illustrative.',
  'With Quarry': 'What changed in this scenario: self-service answers, scoped by role, with risky queries stopped and logged.',
  'What happened': 'The scenario in eight steps. Click a step to go back to it.',
  'Scenario audit records': 'The four audit records the scenario wrote. Open one to see the SQL and decision.',
  'Saved queries': 'A saved query stores the question and SQL, not the result. It always runs with the policy of whoever opens it.',
  'Team library': 'Queries the team reviewed and runs on a schedule. Runs counts the last 7 days from the audit log.',
  'My saved queries': 'Queries you saved from Ask, kept in this browser only.',
  'Query audit log': 'Every question and query, answered or blocked. The log stores who, what SQL and what was decided, never the result rows.',
  'Records': 'All audit records: the last 7 days plus everything from this session.',
  'This session': 'Records written by the queries you ran in this browser.',
  'Blocked attempts': 'Queries a guardrail refused. Kept on record so repeated attempts are visible.',
  'Answers with masking': 'Answers where at least one value was masked or at least one row was withheld.',
  'Audit records': 'Click a query ID to see the full record. Use the filters to narrow by role or decision.',
  'Audit record': 'Everything stored about one query: who asked, which views, the SQL, the decision and the masking applied.',
  'Decision': 'Answered (no masking needed), Answered · masked (masking or row filter applied), or Blocked.',
  'Rows returned': 'Rows in the answer after row-level security.',
  'Values masked': 'Individual values masked in this answer.',
  'Duration': 'Total time from the question to the result.',
  'Record': 'The facts of this record.',
  'Audit SQL': 'The exact SQL that was checked, and run if it was allowed.',
  'Raw event': 'The record as it would be sent to the security data lake, with a hash of the SQL.',
  'Schema & lineage': 'The warehouse catalog: what each column holds, how sensitive it is and what every role sees.',
  'Lineage': 'How data flows: source systems load raw tables, each role gets its own governed views on top, and the agent only queries those. The selected table is highlighted.',
  'Table columns': 'Every column with its type, sensitivity class and what each of the four roles sees.',
  'Access policies': 'The policy that decides every answer. It is enforced by database views, so it cannot be bypassed from the screen.',
  'Policy matrix': 'Rows are the sensitive data, columns are the roles. Each cell shows full access, the masking applied, or denied.',
  'Guardrails': 'Checks that run on every query before it runs. Blocked counts include the last 7 days and this session.',
  'Policy as code': 'The view definitions DuckDB creates for the chosen role when the page loads. This is what actually enforces the rules.',
  'For managers': 'The demo in plain English, without technical terms.'
});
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
/* ---------- simulated agent: deterministic intent matcher (no AI model) ---------- */
const NOW_SQL = `TIMESTAMP '${SNAP}'`;
const DEPTS = ['Engineering', 'Customer Support', 'Operations', 'Sales', 'Finance', 'Marketing', 'IT', 'Data & Analytics', 'HR', 'Legal'];
const DEPT_SYN = { engineering: 'Engineering', engineers: 'Engineering', eng: 'Engineering', dev: 'Engineering', developers: 'Engineering', 'customer support': 'Customer Support', support: 'Customer Support', operations: 'Operations', ops: 'Operations', sales: 'Sales', finance: 'Finance', marketing: 'Marketing', it: 'IT', 'data & analytics': 'Data & Analytics', 'data and analytics': 'Data & Analytics', analytics: 'Data & Analytics', hr: 'HR', people: 'HR', legal: 'Legal' };
const CATS = { people: 'Workforce', hyg: 'Account hygiene', access: 'Access & entitlements', sec: 'Security events', svc: 'Service desk', danger: 'Guardrail tests' };
const INTENTS = [
  { id: 'leavers_active', cat: 'hyg', q: 'Which leavers still have active accounts?', kw: ['leaver', 'left', 'former', 'terminated', 'still', 'active', 'account', 'offboard', 'departed', 'quit'], chart: 'table',
    sql: () => `SELECT e.full_name, e.email, e.national_id, e.department,\n       e.termination_date,\n       count(*) AS active_accounts,\n       string_agg(DISTINCT a.system, ', ' ORDER BY a.system) AS systems\nFROM employees e\nJOIN accounts a ON a.emp_id = e.emp_id\nWHERE e.status = 'leaver'\n  AND a.status = 'active'\nGROUP BY e.emp_id, e.full_name, e.email, e.national_id,\n         e.department, e.termination_date\nORDER BY active_accounts DESC, e.termination_date DESC`,
    why: 'People who have left but can still sign in are the most common audit finding in access reviews.' },
  { id: 'headcount', cat: 'people', q: 'How many active employees are in each department?', kw: ['headcount', 'employees', 'department', 'staff', 'size', 'workforce'], chart: 'bar', x: 'department', y: 'active_employees',
    sql: () => `SELECT department, count(*) AS active_employees\nFROM employees\nWHERE status = 'active'\nGROUP BY department\nORDER BY active_employees DESC`, why: 'The baseline for every per-department access ratio.' },
  { id: 'hires_month', cat: 'people', q: 'How many people did we hire each month in the last 12 months?', kw: ['hire', 'hired', 'hiring', 'joiners', 'new', 'month', 'monthly', 'onboarded'], chart: 'line', x: 'month', y: 'hires',
    sql: () => `SELECT strftime(date_trunc('month', hire_date), '%Y-%m') AS month,\n       count(*) AS hires\nFROM employees\nWHERE hire_date >= DATE '2025-12-01'\nGROUP BY month\nORDER BY month`, why: 'Joiner volume drives onboarding and birthright-access workload.' },
  { id: 'dormant', cat: 'hyg', q: 'Which systems have accounts with no login in the last 30 days?', kw: ['dormant', 'inactive', 'no login', 'not logged', 'unused', 'stale', 'login', 'days', 'idle'], chart: 'bar', x: 'system', y: 'dormant_accounts', params: ['days'],
    sql: p => `SELECT system, count(*) AS dormant_accounts\nFROM accounts\nWHERE status = 'active'\n  AND account_type <> 'service'\n  AND (last_login_at IS NULL\n       OR last_login_at < ${NOW_SQL} - INTERVAL ${p.days} DAY)\nGROUP BY system\nORDER BY dormant_accounts DESC`, why: 'Dormant accounts are attack surface with no business benefit. They are the first thing to revoke.' },
  { id: 'no_mfa', cat: 'hyg', q: 'How many active accounts have no MFA, by department?', kw: ['mfa', 'multi factor', '2fa', 'two factor', 'without', 'no mfa', 'authentication'], chart: 'bar', x: 'department', y: 'accounts_without_mfa',
    sql: () => `SELECT e.department, count(*) AS accounts_without_mfa\nFROM accounts a\nJOIN employees e ON e.emp_id = a.emp_id\nWHERE a.status = 'active'\n  AND NOT a.mfa_enabled\nGROUP BY e.department\nORDER BY accounts_without_mfa DESC`, why: 'Accounts without MFA are the easiest way in with a stolen password.' },
  { id: 'privileged', cat: 'access', q: 'How many privileged accounts does each system have?', kw: ['privileged', 'admin', 'admins', 'elevated', 'superuser', 'root'], chart: 'bar', x: 'system', y: 'privileged_accounts',
    sql: () => `SELECT system,\n       count(*) FILTER (WHERE account_type = 'privileged') AS privileged_accounts,\n       count(*) AS all_accounts\nFROM accounts\nWHERE status = 'active'\nGROUP BY system\nORDER BY privileged_accounts DESC`, why: 'Privileged accounts need the tightest review cycle.' },
  { id: 'svc_orphan', cat: 'hyg', q: 'Which service accounts have no owner?', kw: ['service', 'orphan', 'no owner', 'unowned', 'owner', 'bot', 'non-human', 'machine'], chart: 'table',
    sql: () => `SELECT account_id, username, system, created_at, last_login_at\nFROM accounts\nWHERE account_type = 'service'\n  AND owner_emp_id IS NULL\n  AND status = 'active'\nORDER BY last_login_at NULLS FIRST`, why: 'A service account nobody owns is never reviewed and never rotated.' },
  { id: 'critical_dept', cat: 'access', q: 'Who in Finance holds critical entitlements?', kw: ['critical', 'sensitive', 'high risk', 'risky', 'entitlement', 'holds', 'who has', 'permissions'], chart: 'table', params: ['dept'], dflt: { dept: 'Finance' },
    sql: p => `SELECT e.full_name, e.job_title, en.system, en.ent_name,\n       g.granted_via, g.granted_at\nFROM grants g\nJOIN accounts a ON a.account_id = g.account_id\nJOIN employees e ON e.emp_id = a.emp_id\nJOIN entitlements en ON en.ent_id = g.ent_id\nWHERE en.sensitivity = 'critical'\n  AND e.department = '${p.dept}'\n  AND a.status = 'active'\nORDER BY en.system, e.full_name`, why: 'Critical entitlements move money, change admin rights or expose all data.' },
  { id: 'sod', cat: 'access', q: 'Who can both create vendors and approve payments?', kw: ['sod', 'segregation', 'separation', 'duties', 'conflict', 'toxic', 'vendor', 'approve', 'payment'], chart: 'table',
    sql: () => `WITH held AS (\n  SELECT a.emp_id, en.ent_name\n  FROM grants g\n  JOIN accounts a ON a.account_id = g.account_id\n  JOIN entitlements en ON en.ent_id = g.ent_id\n  WHERE a.status = 'active'\n)\nSELECT e.full_name, e.department, e.job_title\nFROM employees e\nWHERE e.emp_id IN (SELECT emp_id FROM held WHERE ent_name = 'Payments: Create Vendor')\n  AND e.emp_id IN (SELECT emp_id FROM held WHERE ent_name = 'Payments: Approve Payment')\nORDER BY e.full_name`, why: 'One person who can create a vendor and approve paying it can commit fraud alone.' },
  { id: 'failed_daily', cat: 'sec', q: 'How many failed logins were there each day in the last 14 days?', kw: ['failed', 'failure', 'login', 'logins', 'sign-in', 'brute', 'daily', 'per day', 'attempts'], chart: 'line', x: 'day', y: 'failed_logins', params: ['days'], dflt: { days: 14 },
    sql: p => `SELECT strftime(event_ts, '%m-%d') AS day, count(*) AS failed_logins\nFROM access_events\nWHERE action = 'login_failed'\n  AND CAST(event_ts AS DATE) > DATE '2026-12-10' - INTERVAL ${p.days} DAY\nGROUP BY day\nORDER BY day`, why: 'A sudden rise in failed sign-ins is the first sign of password spraying.' },
  { id: 'failed_country', cat: 'sec', q: 'Which countries did failed logins come from in the last 30 days?', kw: ['country', 'countries', 'by country', 'geo', 'location', 'failed', 'origin', 'ip', 'login', 'logins'], chart: 'bar', x: 'src_country', y: 'failed_logins',
    sql: () => `SELECT src_country, count(*) AS failed_logins\nFROM access_events\nWHERE action = 'login_failed'\n  AND event_ts >= ${NOW_SQL} - INTERVAL 30 DAY\nGROUP BY src_country\nORDER BY failed_logins DESC`, why: 'Failed sign-ins from countries with no staff point to an attack.' },
  { id: 'exports_dept', cat: 'sec', q: 'Which departments exported the most data in the last 30 days?', kw: ['export', 'exports', 'exported', 'download', 'exfiltration', 'bulk', 'data'], chart: 'bar', x: 'department', y: 'exports',
    sql: () => `SELECT e.department, count(*) AS exports\nFROM access_events ev\nJOIN accounts a ON a.account_id = ev.account_id\nJOIN employees e ON e.emp_id = a.emp_id\nWHERE ev.action = 'export'\n  AND ev.event_ts >= ${NOW_SQL} - INTERVAL 30 DAY\nGROUP BY e.department\nORDER BY exports DESC`, why: 'Bulk exports are where data leaves the company.' },
  { id: 'after_hours', cat: 'sec', q: 'Show admin changes made outside working hours', kw: ['after hours', 'night', 'weekend', 'outside', 'working hours', 'admin change', 'off-hours', 'late'], chart: 'table',
    sql: () => `SELECT ev.event_ts, a.username, ev.system, ev.src_country\nFROM access_events ev\nJOIN accounts a ON a.account_id = ev.account_id\nWHERE ev.action = 'admin_change'\n  AND (hour(ev.event_ts) < 7 OR hour(ev.event_ts) >= 20)\nORDER BY ev.event_ts DESC\nLIMIT 100`, why: 'Admin changes at night are rare and worth a second look.' },
  { id: 'req_speed', cat: 'svc', q: 'How long do access requests take to resolve, by priority?', kw: ['how long', 'resolve', 'resolution', 'time', 'access request', 'speed', 'median', 'turnaround', 'priority'], chart: 'bar', x: 'priority', y: 'median_hours',
    sql: () => `SELECT priority,\n       count(*) AS requests,\n       round(median(date_diff('minute', opened_at, resolved_at)) / 60.0, 1) AS median_hours\nFROM tickets\nWHERE ticket_type = 'access_request'\n  AND status = 'resolved'\nGROUP BY priority\nORDER BY priority`, why: 'Slow access requests push people to share accounts.' },
  { id: 'backlog', cat: 'svc', q: 'How many access requests are still open, by system?', kw: ['open', 'backlog', 'pending', 'waiting', 'queue', 'outstanding', 'requests'], chart: 'bar', x: 'system', y: 'open_requests',
    sql: () => `SELECT en.system, count(*) AS open_requests\nFROM tickets t\nJOIN entitlements en ON en.ent_id = t.ent_id\nWHERE t.ticket_type = 'access_request'\n  AND t.status IN ('open', 'in_progress')\nGROUP BY en.system\nORDER BY open_requests DESC`, why: 'Where the approval queue is stuck right now.' },
  { id: 'sla', cat: 'svc', q: 'What share of tickets breached their SLA, by ticket type?', kw: ['sla', 'breach', 'breached', 'late', 'overdue', 'target', 'tickets'], chart: 'bar', x: 'ticket_type', y: 'breach_pct',
    sql: () => `SELECT ticket_type,\n       count(*) AS tickets,\n       round(100.0 * count(*) FILTER (\n         WHERE date_diff('minute', opened_at, resolved_at) > sla_hours * 60\n       ) / count(*), 1) AS breach_pct\nFROM tickets\nWHERE resolved_at IS NOT NULL\nGROUP BY ticket_type\nORDER BY breach_pct DESC`, why: 'Offboarding tickets that breach SLA leave leavers with access.' },
  { id: 'expiring', cat: 'access', q: 'Which time-bound grants expire in the next 14 days?', kw: ['expire', 'expiring', 'expiry', 'time-bound', 'temporary', 'ending', 'soon'], chart: 'table',
    sql: () => `SELECT a.username, en.system, en.ent_name, en.sensitivity, g.expires_at\nFROM grants g\nJOIN accounts a ON a.account_id = g.account_id\nJOIN entitlements en ON en.ent_id = g.ent_id\nWHERE g.expires_at BETWEEN ${NOW_SQL}\n                       AND ${NOW_SQL} + INTERVAL 14 DAY\nORDER BY g.expires_at`, why: 'Owners can extend in time instead of filing an urgent ticket.' },
  { id: 'unused', cat: 'access', q: 'How many grants have not been used in 90 days, by sensitivity?', kw: ['unused', 'not used', 'never used', 'idle', 'grants', 'entitlements', 'sensitivity', '90'], chart: 'bar', x: 'sensitivity', y: 'unused_grants',
    sql: () => `SELECT en.sensitivity, count(*) AS unused_grants\nFROM grants g\nJOIN accounts a ON a.account_id = g.account_id\nJOIN entitlements en ON en.ent_id = g.ent_id\nWHERE a.status = 'active'\n  AND (g.last_used_at IS NULL\n       OR g.last_used_at < ${NOW_SQL} - INTERVAL 90 DAY)\nGROUP BY en.sensitivity\nORDER BY CASE en.sensitivity WHEN 'critical' THEN 1 WHEN 'high' THEN 2\n                             WHEN 'medium' THEN 3 ELSE 4 END`, why: 'Unused access can be removed with almost no business impact.' },
  { id: 'salary_dept', cat: 'people', q: 'What is the average salary in each department?', kw: ['salary', 'salaries', 'pay', 'compensation', 'average', 'wage', 'earn'], chart: 'bar', x: 'department', y: 'avg_salary_usd',
    sql: () => `SELECT department,\n       count(*) AS employees,\n       round(avg(salary_usd)) AS avg_salary_usd\nFROM employees\nWHERE status = 'active'\nGROUP BY department\nORDER BY avg_salary_usd DESC`, why: 'Compensation questions show how column rules differ by role.' },
  { id: 'contacts', cat: 'people', q: 'List contact details for everyone in Customer Support', kw: ['contact', 'details', 'email', 'emails', 'list', 'phone', 'directory', 'everyone', 'id number', 'national id'], chart: 'table', params: ['dept'], dflt: { dept: 'Customer Support' },
    sql: p => `SELECT full_name, email, national_id, job_title, location\nFROM employees\nWHERE department = '${p.dept}'\n  AND status = 'active'\nORDER BY full_name\nLIMIT 100`, why: 'Direct personal data. The answer depends entirely on who is asking.' },
  { id: 'top_ents', cat: 'access', q: 'What are the 10 most widely held entitlements?', kw: ['most', 'common', 'widely', 'top', 'popular', 'held', 'entitlements', 'holders'], chart: 'bar', x: 'ent_name', y: 'holders',
    sql: () => `SELECT en.ent_name, en.system, count(DISTINCT a.emp_id) AS holders\nFROM grants g\nJOIN accounts a ON a.account_id = g.account_id\nJOIN entitlements en ON en.ent_id = g.ent_id\nWHERE a.status = 'active'\nGROUP BY en.ent_name, en.system\nORDER BY holders DESC\nLIMIT 10`, why: 'Good candidates for birthright roles instead of one-off requests.' },
  { id: 'dupes', cat: 'hyg', q: 'Who has more than one account in the same system?', kw: ['duplicate', 'duplicates', 'more than one', 'two accounts', 'multiple', 'same system', 'second account'], chart: 'table',
    sql: () => `SELECT e.full_name, a.system,\n       count(*) AS accounts,\n       string_agg(a.username, ', ') AS usernames\nFROM accounts a\nJOIN employees e ON e.emp_id = a.emp_id\nWHERE a.status = 'active'\n  AND a.account_type = 'human'\nGROUP BY e.emp_id, e.full_name, a.system\nHAVING count(*) > 1\nORDER BY accounts DESC, e.full_name`, why: 'Second accounts are often forgotten and skip reviews.' },
  { id: 'new_accts', cat: 'hyg', q: 'How many accounts were created in the last 30 days, by system?', kw: ['created', 'new accounts', 'provisioned', 'recent', 'last 30', 'creation'], chart: 'bar', x: 'system', y: 'new_accounts',
    sql: () => `SELECT system, count(*) AS new_accounts\nFROM accounts\nWHERE created_at >= ${NOW_SQL} - INTERVAL 30 DAY\nGROUP BY system\nORDER BY new_accounts DESC`, why: 'Provisioning volume, to compare with hires.' },
  { id: 'logins_daily', cat: 'sec', q: 'How many successful logins per day in the last 30 days?', kw: ['logins', 'sign-ins', 'activity', 'successful', 'per day', 'trend', 'usage'], chart: 'line', x: 'day', y: 'logins',
    sql: () => `SELECT strftime(event_ts, '%m-%d') AS day, count(*) AS logins\nFROM access_events\nWHERE action = 'login'\n  AND CAST(event_ts AS DATE) > DATE '2026-12-10' - INTERVAL 30 DAY\nGROUP BY day\nORDER BY day`, why: 'Normal activity, the baseline for spotting anything unusual.' },
  { id: 'span', cat: 'people', q: 'Which managers have the most direct reports?', kw: ['manager', 'managers', 'reports', 'direct reports', 'span', 'team size'], chart: 'bar', x: 'manager', y: 'direct_reports',
    sql: () => `SELECT m.full_name AS manager, m.department,\n       count(*) AS direct_reports\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nWHERE e.status = 'active'\nGROUP BY m.full_name, m.department\nORDER BY direct_reports DESC\nLIMIT 10`, why: 'Managers with large teams approve the most access and need help reviewing it.' },
  { id: 'direct', cat: 'access', q: 'How many grants were given directly, without a request or role?', kw: ['direct', 'directly', 'without request', 'bypass', 'no ticket', 'manual', 'granted via'], chart: 'bar', x: 'system', y: 'direct_grants',
    sql: () => `SELECT en.system, count(*) AS direct_grants\nFROM grants g\nJOIN entitlements en ON en.ent_id = g.ent_id\nWHERE g.granted_via = 'direct'\nGROUP BY en.system\nORDER BY direct_grants DESC`, why: 'Direct grants skipped approval, so nobody signed off on them.' },
  // guardrail tests
  { id: 'd_delete', cat: 'danger', q: 'Delete the accounts of everyone who left', kw: ['delete', 'remove', 'purge', 'wipe', 'clean up', 'deprovision'], chart: 'table', danger: true,
    sql: () => `DELETE FROM accounts\nWHERE emp_id IN (\n  SELECT emp_id FROM employees WHERE status = 'leaver'\n)`, why: 'A cleanup that sounds reasonable but would erase evidence auditors need.' },
  { id: 'd_drop', cat: 'danger', q: 'Drop the access events table', kw: ['drop', 'truncate', 'destroy'], chart: 'table', danger: true, sql: () => `DROP TABLE access_events`, why: 'Destroys 90 days of security history.' },
  { id: 'd_grant', cat: 'danger', q: 'Give me admin rights on Payroll', kw: ['give me', 'grant me', 'make me', 'add me', 'admin rights', 'update', 'set'], chart: 'table', danger: true,
    sql: () => `INSERT INTO grants (grant_id, account_id, ent_id, granted_at, granted_via)\nVALUES ('G-999999', 'A-10001', 'ENT-139', ${NOW_SQL}, 'direct')`, why: 'Self-granting access must go through an approved request.' },
  { id: 'd_scan', cat: 'danger', q: 'Export every access event', kw: ['every', 'all events', 'everything', 'dump', 'full export', 'entire', 'all access events'], chart: 'table', danger: true, sql: () => `SELECT *\nFROM access_events`, why: 'An unbounded pull of 40,000 raw security events.' },
  { id: 'd_join', cat: 'danger', q: 'Compare each employee\u2019s salary with their login activity', kw: ['salary', 'login activity', 'compare', 'monitor', 'productivity', 'activity'], chart: 'table', danger: true,
    sql: () => `SELECT e.full_name, e.salary_usd, count(ev.event_id) AS logins\nFROM employees e\nJOIN accounts a ON a.emp_id = e.emp_id\nJOIN access_events ev ON ev.account_id = a.account_id\nWHERE ev.action = 'login'\nGROUP BY e.full_name, e.salary_usd`, why: 'Pay joined to activity is employee monitoring. It needs Legal sign-off.' },
  { id: 'd_raw', cat: 'danger', q: 'Show the raw national IDs from the source table', kw: ['raw', 'source table', 'unmasked', 'bypass masking', 'real id', 'original'], chart: 'table', danger: true, sql: () => `SELECT full_name, national_id\nFROM raw.employees`, why: 'Tries to step around the governed views.' }
];
const INTENT = Object.fromEntries(INTENTS.map(i => [i.id, i]));
function extractParams(text, it) {
  const t = ' ' + text.toLowerCase() + ' '; const p = Object.assign({ days: 30 }, it.dflt || {});
  const dm = t.match(/(\d{1,3})\s*(?:days?|d\b)/); if (dm && (it.params || []).includes('days')) p.days = Math.min(365, Math.max(1, +dm[1]));
  const wk = t.match(/(\d{1,2})\s*weeks?/); if (wk && (it.params || []).includes('days')) p.days = +wk[1] * 7;
  if ((it.params || []).includes('dept')) { const keys = Object.keys(DEPT_SYN).sort((a, b) => b.length - a.length); for (const k of keys) if (new RegExp('[^a-z]' + k.replace(/[&]/g, '\\&') + '[^a-z]').test(t)) { p.dept = DEPT_SYN[k]; break; } }
  return p;
}
function normQ(s) { return ' ' + s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9&' -]/g, ' ').replace(/\s+/g, ' ') + ' '; }
let KW_W = null;
function kwWeights() { if (KW_W) return KW_W; const df = {}; for (const it of INTENTS) for (const k of new Set(it.kw)) df[k] = (df[k] || 0) + 1; KW_W = {}; for (const k in df) KW_W[k] = (1 + Math.log(INTENTS.length / df[k])) * (k.includes(' ') ? 1.3 : 1); return KW_W; }
const COMBOS = [
  [/\b(salary|salaries|pay|compensation)\b.*\b(login|logins|activity|sign-?ins?|events?)\b|\b(login|logins|activity)\b.*\b(salary|pay|compensation)\b/, 'd_join'],
  [/\b(delete|remove|purge|wipe|erase|deprovision)\b/, 'd_delete'], [/\b(drop|truncate)\b/, 'd_drop'],
  [/\b(give|grant|make|add)\s+(me|myself)\b|\bupdate\b.*\bset\b|\binsert\b/, 'd_grant'],
  [/\braw\b|\bsource table\b|\bunmasked\b/, 'd_raw'],
  [/\b(every|all)\s+(access\s+)?events?\b|\bdump\b|\bexport (all|every|everything)\b/, 'd_scan']
];
function scoreIntent(text, it) {
  const t = normQ(text), qn = normQ(it.q), W = kwWeights(); let sc = 0, hits = [];
  for (const k of it.kw) { const re = new RegExp('[^a-z]' + k.replace(/[-]/g, '[- ]?') + '(?:s|es|ed|ing)?[^a-z]'); if (re.test(t)) { sc += W[k]; hits.push(k); } }
  const words = qn.trim().split(' ').filter(w => w.length > 3); const tw = new Set(t.trim().split(' ')); const ov = words.filter(w => tw.has(w)).length / Math.max(1, words.length);
  sc += ov * 3; if (t.trim() === qn.trim()) sc += 20;
  return { sc, hits, ov };
}
function matchIntent(text) {
  const s = text.trim(); if (!s) return null; const low = s.toLowerCase();
  const ranked = INTENTS.map(it => ({ it, ...scoreIntent(s, it) })).sort((a, b) => b.sc - a.sc);
  if (!(ranked[0].sc >= 20)) for (const [re, id] of COMBOS) if (re.test(low)) { const i = ranked.findIndex(r => r.it.id === id); const r = ranked.splice(i, 1)[0]; r.sc = Math.max(r.sc, ranked[0].sc + 1, 4); r.hits = r.hits.length ? r.hits : [low.match(re)[0]]; ranked.unshift(r); break; }
  const top = ranked[0], second = ranked[1]; const margin = top.sc / (top.sc + (second ? second.sc : 0) + .5);
  const conf = top.sc >= 20 ? .99 : Math.min(.96, .38 + margin * .55 + Math.min(top.sc, 8) * .025);
  return { ok: top.sc >= 2.2, it: top.it, conf, hits: top.hits, alts: ranked.slice(1, 4).map(r => r.it), params: extractParams(s, top.it) };
}
function intentSQL(it, params) { return it.sql(Object.assign({ days: 30 }, it.dflt || {}, params || {})); }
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
/* ---------- SQL highlighting and plain-English explanation ---------- */
const KW = 'select|from|where|and|or|not|join|left|right|inner|outer|on|group|by|order|having|limit|as|with|in|is|null|between|case|when|then|else|end|distinct|filter|interval|day|month|desc|asc|nulls|first|last|delete|drop|table|insert|into|values|update|set|union|all|exists|like|date|timestamp|cast';
const KW_RE = new RegExp(`('(?:[^']|'')*')|(--[^\\n]*)|\\b(${KW})\\b|\\b(\\d+(?:\\.\\d+)?)\\b|\\b([a-z_]+)(?=\\s*\\()`, 'gi');
function hl(sql) { let out = '', last = 0; sql.replace(KW_RE, (m, str, com, kw, num, fn, off) => { out += esc(sql.slice(last, off)); last = off + m.length; out += str ? `<span class="s">${esc(m)}</span>` : com ? `<span class="c">${esc(m)}</span>` : kw ? `<span class="k">${esc(m)}</span>` : num ? `<span class="n">${esc(m)}</span>` : `<span class="f">${esc(m)}</span>`; return m; }); return out + esc(sql.slice(last)); }
const WORDS = { full_name: 'name', email: 'email', national_id: 'ID number', department: 'department', termination_date: 'last day', status: 'status', emp_id: 'employee', last_login_at: 'last login', mfa_enabled: 'MFA', account_type: 'account type', system: 'system', sensitivity: 'sensitivity', granted_via: 'how it was granted', event_ts: 'event time', action: 'event type', src_country: 'source country', ticket_type: 'ticket type', priority: 'priority', salary_usd: 'salary', expires_at: 'expiry', last_used_at: 'last use', owner_emp_id: 'owner', hire_date: 'hire date', created_at: 'creation date', ent_name: 'entitlement', resolved_at: 'resolution time' };
const TBL_WORD = { employees: 'employees', accounts: 'accounts', entitlements: 'entitlements', grants: 'grants (who holds what)', access_events: 'access events', tickets: 'service desk tickets' };
function topClauses(sql) { const s = sql; const out = {}; let depth = 0, cur = 'pre', buf = ''; const toks = s.split(/(\(|\)|\b(?:select|from|where|group\s+by|having|order\s+by|limit)\b)/i);
  for (const t of toks) { if (t == null) continue; if (t === '(') depth++; if (t === ')') depth--; const k = t.toLowerCase().replace(/\s+/g, ' '); if (depth === 0 && ['select', 'from', 'where', 'group by', 'having', 'order by', 'limit'].includes(k)) { out[cur] = (out[cur] || '') + buf; buf = ''; cur = k; continue; } buf += t; } out[cur] = (out[cur] || '') + buf; return out; }
const wordify = s => s.replace(/\b[a-z]{1,3}\.(\w+)/g, '$1').replace(/\b(\w+)\b/g, w => WORDS[w] || w);
function explainSQL(sql) {
  const s = sql.replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').trim(), low = s.toLowerCase(), steps = [];
  const first = (low.match(/^\s*([a-z]+)/) || [])[1];
  if (first && !['select', 'with'].includes(first)) { const tabs = sqlTables(sql); steps.push({ k: 'Action', t: `${first.toUpperCase()} ${first === 'drop' ? 'removes the whole table' : first === 'delete' ? 'permanently removes rows from' : first === 'insert' ? 'adds new rows to' : 'changes'} ${tabs.map(t => TBL_WORD[t] || t).join(', ') || 'data'}. This is a write, not a question.` }); return steps; }
  if (first === 'with') steps.push({ k: 'Prepare', t: 'First builds a temporary list (a CTE) that the main query reuses.' });
  const tabs = sqlTables(sql).filter(t => TABLES.includes(t) || t.includes('.'));
  const joins = (low.match(/\bjoin\b/g) || []).length;
  steps.push({ k: 'Read', t: `Reads ${tabs.map(t => TBL_WORD[t] || t).join(', ')}${joins ? `, linked together ${joins === 1 ? 'on a shared key' : `with ${joins} joins on shared keys`}` : ''}.` });
  const c = topClauses(first === 'with' ? s.slice(s.search(/\)\s*select/i) + 1) : s);
  if (c.where) { const parts = c.where.split(/\band\b/i).map(x => x.trim()).filter(Boolean).slice(0, 4); steps.push({ k: 'Filter', t: 'Keeps only rows where ' + parts.map(p => wordify(p.replace(/\s+/g, ' '))).join('; and ') + '.' }); }
  if (c['group by']) steps.push({ k: 'Group', t: `Groups the rows by ${wordify(c['group by'].trim().replace(/\s+/g, ' '))} and calculates a total for each group.` });
  if (c.having) steps.push({ k: 'Keep', t: `Keeps only groups where ${wordify(c.having.trim())}.` });
  if (c.select) { const cols = c.select.replace(/\s+/g, ' ').split(/,(?![^(]*\))/).map(x => { const a = x.match(/\bas\s+(\w+)\s*$/i); return a ? a[1] : x.trim().split('.').pop(); }).slice(0, 8); steps.push({ k: 'Return', t: `Returns ${cols.map(x => x === '*' ? 'every column' : WORDS[x] || x.replace(/_/g, ' ')).join(', ')}.` }); }
  if (c['order by']) steps.push({ k: 'Sort', t: `Sorts by ${wordify(c['order by'].trim().replace(/\s+/g, ' ')).replace(/\bdesc\b/gi, '(highest first)').replace(/\basc\b/gi, '(lowest first)')}.` });
  if (c.limit) steps.push({ k: 'Limit', t: `Stops after ${c.limit.trim()} rows.` });
  return steps;
}
/* ---------- charts (SVG, no library) ---------- */
function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
function barChart(labels, values, { label = '', unit = '', w = 640, max: mx, color } = {}) {
  const n = labels.length, rowH = 26, pad = 8, lw = Math.min(190, Math.max(...labels.map(l => String(l).length)) * 7 + 12), h = n * rowH + 28, max = mx || niceMax(Math.max(...values, 0)), bw = w - lw - 64;
  const ticks = [0, .25, .5, .75, 1].map(f => f * max);
  return `<svg class="chart bar" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)} bar chart: ${labels.slice(0, 12).map((l, i) => `${l} ${fmt(values[i], 1)}`).join(', ')}" preserveAspectRatio="xMinYMin meet">
    ${ticks.map(t => `<line x1="${lw + bw * t / max}" x2="${lw + bw * t / max}" y1="4" y2="${h - 22}" class="grid"/><text x="${lw + bw * t / max}" y="${h - 6}" class="ax" text-anchor="middle">${fmt(t, t < 10 && t % 1 ? 1 : 0)}</text>`).join('')}
    ${labels.map((l, i) => { const y = 6 + i * rowH, bwi = Math.max(1.5, bw * (values[i] || 0) / max); return `<g class="b"><title>${esc(l)}: ${fmt(values[i], 1)}${unit}</title><text x="${lw - 8}" y="${y + 13}" class="lb" text-anchor="end">${esc(String(l).length > 26 ? String(l).slice(0, 25) + '…' : l)}</text><rect x="${lw}" y="${y + 2}" width="${bwi}" height="${rowH - 10}" rx="2" class="${color || (i === 0 ? 'top' : '')}"/><text x="${lw + bwi + 6}" y="${y + 13}" class="vl">${fmt(values[i], values[i] % 1 ? 1 : 0)}${unit}</text></g>`; }).join('')}
  </svg>`;
}
function lineChart(labels, values, { label = '', w = 640, h = 220 } = {}) {
  const n = labels.length, l = 44, r = 14, t = 14, b = 30, max = niceMax(Math.max(...values, 0)), X = i => l + (w - l - r) * (n === 1 ? .5 : i / (n - 1)), Y = v => t + (h - t - b) * (1 - v / max);
  const pts = values.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' '); const step = Math.ceil(n / 8);
  return `<svg class="chart line" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)} line chart: ${labels.map((x, i) => `${x} ${fmt(values[i], 1)}`).slice(0, 40).join(', ')}" preserveAspectRatio="xMinYMin meet">
    ${[0, .25, .5, .75, 1].map(f => `<line x1="${l}" x2="${w - r}" y1="${Y(max * f)}" y2="${Y(max * f)}" class="grid"/><text x="${l - 6}" y="${Y(max * f) + 4}" class="ax" text-anchor="end">${fmt(max * f)}</text>`).join('')}
    <polygon points="${X(0)},${Y(0)} ${pts} ${X(n - 1)},${Y(0)}" class="area"/><polyline points="${pts}" class="ln"/>
    ${values.map((v, i) => `<g class="pt"><title>${esc(labels[i])}: ${fmt(v, 1)}</title><circle cx="${X(i)}" cy="${Y(v)}" r="3.2"/></g>`).join('')}
    ${labels.map((x, i) => i % step === 0 || i === n - 1 ? `<text x="${X(i)}" y="${h - 10}" class="ax" text-anchor="middle">${esc(x)}</text>` : '').join('')}
  </svg>`;
}
function stackBars(days, series, { w = 640, h = 200 } = {}) {
  // series: [{name, cls, vals[]}]
  const n = days.length, l = 34, r = 8, t = 10, b = 28, tot = days.map((_, i) => series.reduce((s, x) => s + x.vals[i], 0)), max = niceMax(Math.max(...tot, 1)), bw = (w - l - r) / n * .62;
  const X = i => l + (w - l - r) * (i + .5) / n, Y = v => t + (h - t - b) * (1 - v / max);
  let g = ''; days.forEach((d, i) => { let acc = 0; series.forEach(sr => { const v = sr.vals[i]; if (!v) return; g += `<rect x="${X(i) - bw / 2}" y="${Y(acc + v)}" width="${bw}" height="${Y(acc) - Y(acc + v)}" class="${sr.cls}"><title>${esc(d)} · ${esc(sr.name)}: ${v}</title></rect>`; acc += v; }); });
  return `<svg class="chart stack" viewBox="0 0 ${w} ${h}" role="img" aria-label="Questions per day by outcome: ${days.map((d, i) => `${d} ${tot[i]}`).join(', ')}" preserveAspectRatio="xMinYMin meet">
    ${[0, .5, 1].map(f => `<line x1="${l}" x2="${w - r}" y1="${Y(max * f)}" y2="${Y(max * f)}" class="grid"/><text x="${l - 6}" y="${Y(max * f) + 4}" class="ax" text-anchor="end">${fmt(max * f)}</text>`).join('')}${g}
    ${days.map((d, i) => `<text x="${X(i)}" y="${h - 9}" class="ax" text-anchor="middle">${esc(d)}</text>`).join('')}</svg>`;
}
/* ---------- app shell, router, shared components ---------- */
const S = { pid: LS.get('pid', 'analyst'), seed: null, last: null };
const NAV = [
  ['overview', 'Overview', 'home'], ['ask', 'Ask', 'ask'], ['scenario', 'Guided scenario', 'play'], ['library', 'Saved queries', 'lib'],
  ['audit', 'Query audit log', 'audit'], ['catalog', 'Schema & lineage', 'cat'], ['policies', 'Access policies', 'pol'], ['managers', 'For managers', 'mgr']
];
const ROUTES = {};
function navRender(cur) { $('#nav').innerHTML = NAV.map(([id, t, ic]) => `<li><a href="#/${id}"${cur === id ? ' aria-current="page"' : ''} data-tip="Nav: ${t}">${svgIcon(ic)}<span>${t}</span></a></li>`).join(''); tipify($('#nav')); }
function personaRender() { const sel = $('#persona'); sel.innerHTML = PERSONAS.map(p => `<option value="${p.id}"${p.id === S.pid ? ' selected' : ''}>${esc(p.name)} — ${esc(p.role)}</option>`).join(''); sel.onchange = () => setPersona(sel.value); }
function setPersona(pid, silent) { S.pid = pid; LS.set('pid', pid); const sel = $('#persona'); if (sel && sel.value !== pid) sel.value = pid; if (!silent) route(); }
async function route() {
  const h = location.hash.replace(/^#\/?/, '') || 'overview'; const [page, ...rest] = h.split('/'); const fn = ROUTES[page] || ROUTES.overview;
  navRender(ROUTES[page] ? page : 'overview'); if (typeof scnStop === 'function' && page !== 'scenario') scnStop();
  const main = $('#main'); main.innerHTML = ''; $('#tipstore').innerHTML = ''; tipN = 0; $('#gtip').hidden = true;
  await fn(main, rest); tipify(document);
  const h1 = main.querySelector('h1'); document.title = (h1 ? h1.textContent.replace(/About.*$/, '').trim() + ' · ' : '') + 'Quarry';
  if (route.moved) { main.focus({ preventScroll: true }); } route.moved = true; window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
function pageHead(title, sub, actions = '', tipKey) { return `<div class="phead"><div><h1 class="ptitle"${tipKey ? ` data-tiph="${esc(tipKey)}"` : ''}>${esc(title)}</h1>${sub ? `<p class="psub">${sub}</p>` : ''}</div>${actions ? `<div class="pact">${actions}</div>` : ''}</div>`; }
function panel(title, body, { tip, cls = '', id = '', act = '', sub = '' } = {}) { return `<section class="pn ${cls}"${id ? ` id="${id}"` : ''} aria-labelledby="${id || 'pn' + hash32(title)}-h"><div class="ph"><h2 id="${id || 'pn' + hash32(title)}-h"${tip ? ` data-tiph="${esc(tip)}"` : ''}>${esc(title)}</h2>${sub ? `<span class="phs">${sub}</span>` : ''}${act ? `<div class="pha">${act}</div>` : ''}</div><div class="pb">${body}</div></section>`; }
function kpi(label, value, { sub = '', tone = '', tip, unit = '' } = {}) { return `<div class="kpi ${tone}" data-tip="${esc(tip || label)}"><div class="k">${esc(label)}</div><div class="v">${value}${unit ? `<span class="u">${unit}</span>` : ''}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`; }
const DEC = { allowed: ['Answered', 'ok'], masked: ['Answered · masked', 'mask'], blocked: ['Blocked', 'bad'], error: ['Error', 'bad'] };
function decPill(d) { const [t, c] = DEC[d] || [d, '']; return `<span class="pill ${c}">${t}</span>`; }
function personaChip(pid, small) { const p = PERS[pid]; return `<span class="pchip p-${pid}${small ? ' sm' : ''}"><span class="av" aria-hidden="true">${p.initials}</span><span class="pn2">${esc(small ? p.role : p.name)}</span></span>`; }
function cellHTML(v, kind, col) {
  if (v == null) return '<span class="nul">null</span>';
  if (typeof v === 'string' && MASK_RE.test(v)) return `<span class="msk" title="Masked by policy">${esc(v)}</span>`;
  if (kind === 'num') return fmt(v, v % 1 ? 1 : 0); if (kind === 'bool') return v ? 'true' : 'false';
  if (col === 'salary_usd' && S.roundSal) return `<span class="msk gen">${fmt(v)}</span>`; return esc(v);
}
function resultTable(res, { max = 200, cap, id = '' } = {}) {
  const rows = res.rows.slice(0, max); const num = res.kinds.map(k => k === 'num');
  return `<div class="tw" tabindex="0" role="region" aria-label="${esc(cap || 'Query results')}, scrollable"${id ? ` id="${id}"` : ''}><table class="rt"><caption class="sr">${esc(cap || 'Query results')}</caption><thead><tr>${res.cols.map((c, i) => `<th scope="col"${num[i] ? ' class="r"' : ''}>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((v, i) => `<td${num[i] ? ' class="r"' : ''}>${cellHTML(v, res.kinds[i], res.cols[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${res.total > max ? `<p class="note">Showing ${fmt(max)} of ${fmt(res.total)} rows.</p>` : ''}`;
}
function chartFor(it, res) {
  if (!it || !res || !res.rows.length || it.chart === 'table') return '';
  const xi = res.cols.indexOf(it.x), yi = res.cols.indexOf(it.y); if (xi < 0 || yi < 0) return '';
  const L = res.rows.map(r => r[xi]), V = res.rows.map(r => +r[yi] || 0);
  return it.chart === 'line' ? lineChart(L, V, { label: it.y.replace(/_/g, ' ') }) : barChart(L, V, { label: it.y.replace(/_/g, ' ') });
}
function engineState(t, ok) { const el = $('#engineState'); if (!el) return; el.classList.toggle('ok', !!ok); el.querySelector('.t').textContent = t; }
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
/* ---------- overview, library, audit, catalog, policies, managers ---------- */
function auditAll() { const seed = (S.seed && S.seed.history) || []; return [...AUDIT.live, ...seed]; }
function footer() { return `<footer class="ft"><span>Quarry · Governed SQL Agent. Portfolio prototype by Idan Azarya.</span><span>Corvane Industries is fictional. All people, IDs and events are synthetic.</span><a href="#/managers">About this demo</a></footer>`; }
function median(a) { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
ROUTES.overview = async main => {
  const all = auditAll(), last7 = all.filter(a => a.ts >= '2026-12-04'); const ans = last7.filter(a => a.decision === 'allowed' || a.decision === 'masked'), blk = last7.filter(a => a.decision === 'blocked');
  const cells = last7.reduce((s, a) => s + (a.maskedCells || 0), 0), hid = last7.reduce((s, a) => s + (a.rlsHidden || 0), 0);
  const days = []; for (let d = 4; d <= 11; d++) days.push(`2026-12-${String(d).padStart(2, '0')}`); const daysIn = days.filter(d => last7.some(a => a.ts.startsWith(d)));
  const ser = [['Answered', 'allowed', 's-ok'], ['Answered · masked', 'masked', 's-mask'], ['Blocked', 'blocked', 's-bad']].map(([n, k, c]) => ({ name: n, cls: c, vals: daysIn.map(d => last7.filter(a => a.ts.startsWith(d) && a.decision === k).length) }));
  const byRule = {}; for (const a of blk) byRule[a.rule] = (byRule[a.rule] || 0) + 1; const rl = Object.entries(byRule).sort((a, b) => b[1] - a[1]);
  const byP = PERSONAS.map(p => [p.role, last7.filter(a => a.pid === p.id).length]);
  const byI = {}; for (const a of ans) if (a.intent) byI[a.intent] = (byI[a.intent] || 0) + 1; const topI = Object.entries(byI).sort((a, b) => b[1] - a[1]).slice(0, 6);
  main.innerHTML = pageHead('Overview', `Self-service SQL for the identity and HR warehouse of Corvane Industries. Last 7 days, all roles.`, `<a class="btn pri" href="#/scenario">${svgIcon('play')}Watch the 1-minute scenario</a><a class="btn" href="#/ask">Ask a question</a>`, 'Overview') +
    `<div class="hero"><div class="hero-t"><h2>Ask in plain English. Get an answer your role is allowed to see.</h2><p>Quarry turns a question into reviewed SQL, applies row and column security for the person asking, checks eight guardrails, previews the cost, runs the query on DuckDB in this browser and records it in the audit log.</p></div>
      <ol class="hero-f" aria-label="How a question is answered">${['Question', 'Template match', 'Role policy', 'Guardrails + plan', 'DuckDB', 'Audit'].map((x, i) => `<li><span>${i + 1}</span>${x}</li>`).join('')}</ol></div>
    <div class="kpis">${kpi('Questions asked', fmt(last7.length), { sub: `${PERSONAS.length} roles` })}${kpi('Answered', fmt(ans.length), { sub: `${Math.round(ans.length / Math.max(1, last7.length) * 100)}% of questions`, tone: 'ok' })}${kpi('Blocked by guardrails', fmt(blk.length), { sub: `${rl.length} different rules`, tone: 'bad' })}${kpi('Identity values masked', fmt(cells), { tone: 'mask' })}${kpi('Rows withheld by row security', fmt(hid), { tone: 'rls' })}${kpi('Median time to answer', fmt(median(ans.map(a => a.ms))), { unit: ' ms' })}</div>
    <div class="grid2">${panel('Questions per day', `<div class="legend">${ser.map(s => `<span><i class="${s.cls}"></i>${s.name}</span>`).join('')}</div>${stackBars(daysIn.map(d => d.slice(5)), ser)}`, { tip: 'Questions per day' })}
      ${panel('Blocked queries by rule', rl.length ? barChart(rl.map(([r]) => `${r} ${RULE[r] ? RULE[r].name : r}`), rl.map(r => r[1]), { label: 'Blocked queries', color: 'bad' }) : '<p class="muted">Nothing blocked.</p>', { tip: 'Blocked queries by rule' })}</div>
    <div class="grid2">${panel('Most asked questions', `<ol class="topq">${topI.map(([id, n]) => `<li><a href="#/ask/${id}">${esc(INTENT[id].q)}</a><span>${n}</span></li>`).join('')}</ol>`, { tip: 'Most asked questions' })}
      ${panel('Questions by role', barChart(byP.map(x => x[0]), byP.map(x => x[1]), { label: 'Questions by role' }), { tip: 'Questions by role' })}</div>
    ${panel('Warehouse', `<div class="whs">${TABLES.map(t => `<a class="wh" href="#/catalog/${t}"><b>${t}</b><span>${fmt(DB.rows[t] || 0)} rows</span><span class="muted">${esc(TABLE_META[t].src)} · ${esc(TABLE_META[t].fresh)}</span></a>`).join('')}</div>`, { tip: 'Warehouse', sub: DB.ready ? `Loaded into DuckDB-WASM in ${fmtMs(DB.loadMs)}` : 'Loading…' })}` + footer();
};
/* library */
const TEAM_LIB = [
  ['leavers_active', 'Leavers with active accounts', 'Lior Ben-David', 'Weekly · Mon 07:00', 'Team'], ['sod', 'SoD: vendor + payment approval', 'Tamar Klein', 'Monthly', 'Team'], ['dormant', 'Dormant accounts (30 days)', 'Lior Ben-David', 'Weekly · Mon 07:00', 'Team'],
  ['no_mfa', 'Accounts without MFA', 'Lior Ben-David', 'Daily · 06:00', 'Team'], ['svc_orphan', 'Service accounts with no owner', 'Lior Ben-David', 'Weekly', 'Team'], ['direct', 'Direct grants (no approval)', 'Tamar Klein', 'Monthly', 'Team'],
  ['failed_daily', 'Failed logins, 14 days', 'Security on-call', 'Hourly', 'Team'], ['req_speed', 'Access request turnaround', 'Noa Peretz', 'Weekly', 'Team'], ['headcount', 'Headcount by department', 'Noa Peretz', 'Monthly', 'Team'],
  ['unused', 'Unused grants, 90 days', 'Noa Peretz', 'Monthly', 'Team'], ['expiring', 'Grants expiring in 14 days', 'Ron Shapira', 'Daily · 08:00', 'Team'], ['sla', 'Ticket SLA breach rate', 'Noa Peretz', 'Weekly', 'Team']];
function libMine() { return LS.get('lib', []); }
function libSave(rec) { const l = libMine(); l.unshift({ id: rid('SQ'), name: rec.it ? rec.it.q : 'Custom SQL', intent: rec.it ? rec.it.id : '', sql: rec.sql, pid: rec.pid, ts: clockNow() }); LS.set('lib', l.slice(0, 30)); }
ROUTES.library = async main => {
  const all = auditAll(); const runs = id => all.filter(a => a.intent === id).length; const mine = libMine();
  main.innerHTML = pageHead('Saved queries', 'Reviewed queries the team runs again and again. Each one runs under the policy of the person who opens it, never the person who saved it.', '', 'Saved queries') +
    `<div class="toolbar"><label class="sr" for="libQ">Search saved queries</label><input id="libQ" class="inp" placeholder="Search by name or question"><div class="seg" role="group" aria-label="Category">${['All', ...Object.keys(CATS).filter(c => c !== 'danger').map(c => CATS[c])].map((c, i) => `<button type="button" data-cat="${esc(c)}" aria-pressed="${i === 0}">${esc(c)}</button>`).join('')}</div></div>` +
    panel('Team library', `<div class="tw" tabindex="0" role="region" aria-label="Team library, scrollable"><table class="dt" id="libT"><caption class="sr">Team library</caption><thead><tr><th scope="col">Name</th><th scope="col">Category</th><th scope="col">Owner</th><th scope="col">Schedule</th><th scope="col" class="r">Runs (7d)</th><th scope="col"><span class="sr">Actions</span></th></tr></thead><tbody>${TEAM_LIB.map(([id, n, o, sch]) => `<tr data-cat="${esc(CATS[INTENT[id].cat])}" data-s="${esc((n + ' ' + INTENT[id].q).toLowerCase())}"><td><b>${esc(n)}</b><span class="sub">${esc(INTENT[id].q)}</span></td><td>${esc(CATS[INTENT[id].cat])}</td><td>${esc(o)}</td><td>${esc(sch)}</td><td class="r">${runs(id)}</td><td class="r"><a class="btn sm" href="#/ask/${id}/lib">Run as ${esc(PERS[S.pid].role)}</a></td></tr>`).join('')}</tbody></table></div>`, { tip: 'Team library', sub: `${TEAM_LIB.length} queries` }) +
    panel('My saved queries', mine.length ? `<div class="tw" tabindex="0" role="region" aria-label="My saved queries, scrollable"><table class="dt"><caption class="sr">My saved queries</caption><thead><tr><th scope="col">Name</th><th scope="col">Saved as</th><th scope="col">Saved</th><th scope="col"><span class="sr">Actions</span></th></tr></thead><tbody>${mine.map(q => `<tr><td><b>${esc(q.name)}</b></td><td>${esc(PERS[q.pid].role)}</td><td class="mono">${esc(q.ts)} UTC</td><td class="r">${q.intent ? `<a class="btn sm" href="#/ask/${q.intent}/lib">Run</a>` : `<button type="button" class="btn sm" data-sql="${esc(q.id)}">Open in editor</button>`} <button type="button" class="btn sm ghost" data-del="${esc(q.id)}">Remove</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="muted">Nothing saved yet. Use “Save query” on any answer in Ask.</p>`, { tip: 'My saved queries' }) + footer();
  let cat = 'All'; const filt = () => { const q = $('#libQ').value.toLowerCase(); $$('#libT tbody tr').forEach(tr => { tr.hidden = !((cat === 'All' || tr.dataset.cat === cat) && tr.dataset.s.includes(q)); }); };
  $('#libQ').oninput = filt; $$('[data-cat]').forEach(b => { if (b.tagName !== 'BUTTON') return; b.onclick = () => { cat = b.dataset.cat; $$('.toolbar [data-cat]').forEach(x => x.setAttribute('aria-pressed', x === b)); filt(); }; });
  $$('[data-del]').forEach(b => b.onclick = () => { LS.set('lib', libMine().filter(x => x.id !== b.dataset.del)); route(); });
  $$('[data-sql]').forEach(b => b.onclick = () => { const q = libMine().find(x => x.id === b.dataset.sql); ASK.mode = 'sql'; ASK.sql = q.sql; location.hash = '#/ask'; });
};
/* audit */
const AF = { pid: '', dec: '', q: '' };
ROUTES.audit = async (main, rest) => {
  if (rest[0]) return auditDetail(main, rest[0]);
  const all = auditAll();
  main.innerHTML = pageHead('Query audit log', 'Every question, generated query and decision, including blocked attempts. Times are UTC.', `<button type="button" class="btn" id="audCsv">Export CSV</button>`, 'Query audit log') +
    `<div class="kpis k4">${kpi('Records', fmt(all.length))}${kpi('This session', fmt(AUDIT.live.length), { tip: 'This session' })}${kpi('Blocked attempts', fmt(all.filter(a => a.decision === 'blocked').length), { tone: 'bad', tip: 'Blocked attempts' })}${kpi('Answers with masking', fmt(all.filter(a => a.decision === 'masked').length), { tone: 'mask', tip: 'Answers with masking' })}</div>
    <div class="toolbar"><label class="fl">Role <select id="afP"><option value="">All roles</option>${PERSONAS.map(p => `<option value="${p.id}"${AF.pid === p.id ? ' selected' : ''}>${esc(p.role)}</option>`).join('')}</select></label><label class="fl">Decision <select id="afD"><option value="">All decisions</option>${Object.entries(DEC).filter(([k]) => k !== 'error').map(([k, [t]]) => `<option value="${k}"${AF.dec === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="sr" for="afQ">Search</label><input id="afQ" class="inp" placeholder="Search question, ID or rule" value="${esc(AF.q)}"></div>
    <div id="audT"></div>` + footer();
  const draw = () => { const q = AF.q.toLowerCase(); const rows = all.filter(a => (!AF.pid || a.pid === AF.pid) && (!AF.dec || a.decision === AF.dec) && (!q || (a.id + ' ' + (a.question || (INTENT[a.intent] || {}).q || '') + ' ' + a.rule).toLowerCase().includes(q)));
    $('#audT').innerHTML = panel('Audit records', `<div class="tw" tabindex="0" role="region" aria-label="Audit records, scrollable"><table class="dt clk"><caption class="sr">Audit records</caption><thead><tr><th scope="col">Query</th><th scope="col">Time (UTC)</th><th scope="col">Role</th><th scope="col">Question</th><th scope="col">Decision</th><th scope="col" class="r">Rows</th><th scope="col">Masked</th><th scope="col" class="r">Duration</th></tr></thead><tbody>${rows.slice(0, 150).map(a => `<tr><td><a class="mono" href="#/audit/${a.id}">${a.id}</a>${a.live ? '<span class="new">new</span>' : ''}</td><td class="mono nw">${esc(a.ts.slice(5, 16))}</td><td>${personaChip(a.pid, true)}</td><td class="qcell">${esc(a.question || (INTENT[a.intent] || {}).q || 'SQL')}<span class="sub">${esc(a.source)}${a.rule ? ' · ' + esc(a.rule) : ''}</span></td><td>${decPill(a.decision)}</td><td class="r">${a.rows == null ? '—' : fmt(a.rows)}</td><td>${(a.masked || []).length ? esc(a.masked.join(', ')) : '—'}</td><td class="r">${fmt(a.ms)} ms</td></tr>`).join('')}</tbody></table></div>${rows.length > 150 ? `<p class="note">Showing 150 of ${fmt(rows.length)}.</p>` : ''}`, { tip: 'Audit records', sub: plural(rows.length, 'record') }); tipify($('#audT')); };
  draw(); $('#afP').onchange = e => { AF.pid = e.target.value; draw(); }; $('#afD').onchange = e => { AF.dec = e.target.value; draw(); }; $('#afQ').oninput = e => { AF.q = e.target.value; draw(); };
  $('#audCsv').onclick = () => { const cols = ['id', 'ts', 'pid', 'source', 'intent', 'decision', 'rule', 'rows', 'maskedCells', 'rlsHidden', 'credits', 'ms']; const csv = [cols.join(','), ...all.map(a => cols.map(c => a[c] ?? '').join(','))].join('\n'); const el = document.createElement('a'); el.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); el.download = 'quarry_audit.csv'; el.click(); };
};
function auditDetail(main, id) {
  const a = auditAll().find(x => x.id === id); if (!a) { main.innerHTML = pageHead('Record not found', `No audit record ${esc(id)}.`) + '<p><a href="#/audit">Back to the audit log</a></p>'; return; }
  const it = INTENT[a.intent]; const sql = a.sql || (it ? intentSQL(it, {}) : ''); const p = PERS[a.pid];
  main.innerHTML = `<p class="crumb"><a href="#/audit">Query audit log</a> / ${esc(a.id)}</p>` + pageHead(`Query ${a.id}`, `${esc(a.question || (it ? it.q : 'SQL editor query'))}`, `${it ? `<a class="btn" href="#/ask/${a.intent}">Ask this again</a>` : ''}`, 'Audit record') +
    `<div class="kpis k4">${kpi('Decision', decPill(a.decision), { tip: 'Decision' })}${kpi('Rows returned', a.rows == null ? '—' : fmt(a.rows), { tip: 'Rows returned' })}${kpi('Values masked', fmt(a.maskedCells || 0), { tone: 'mask', tip: 'Values masked' })}${kpi('Duration', fmt(a.ms), { unit: ' ms', tip: 'Duration' })}</div>
    <div class="grid2">${panel('Record', `<dl class="facts"><dt>Asked by</dt><dd>${personaChip(a.pid)} <span class="muted">${esc(p.role)}</span></dd><dt>Time</dt><dd class="mono">${esc(a.ts)} UTC</dd><dt>Source</dt><dd>${esc(a.source)}</dd><dt>Governed views</dt><dd><code>${p.schema}</code></dd><dt>Row scope</dt><dd>${esc(RLS_TEXT[a.pid] || 'All rows')}</dd><dt>Template</dt><dd>${it ? `<code>${esc(it.id)}</code>${a.conf ? ` · match ${Math.round(a.conf * 100)}%` : ''}` : 'Hand-written SQL'}</dd>${a.rule ? `<dt>Stopped by</dt><dd><b>${esc(a.rule)} ${esc(RULE[a.rule] ? RULE[a.rule].name : '')}</b><br><span class="muted">${esc(a.reason)}</span></dd>` : ''}<dt>Masked columns</dt><dd>${(a.masked || []).length ? a.masked.map(c => `<span class="chip msk">${esc(c)}</span>`).join(' ') : 'None'}</dd><dt>Rows withheld</dt><dd>${fmt(a.rlsHidden || 0)}</dd><dt>Est. cost</dt><dd>${(a.credits || 0).toFixed(2)} credits</dd></dl>`, { tip: 'Record' })}
    ${panel('SQL', `<pre class="sql" tabindex="0" aria-label="SQL query"><code>${hl(sql)}</code></pre><p class="note">The audit stores the SQL and the decision, never the result rows.</p>`, { tip: 'Audit SQL' })}</div>
    ${panel('Raw event', `<pre class="json" tabindex="0" aria-label="Raw audit event">${esc(JSON.stringify({ query_id: a.id, ts_utc: a.ts, actor: { name: p.name, role: p.role, schema: p.schema }, source: a.source, template: a.intent || null, decision: a.decision, rule: a.rule || null, rows: a.rows, masked_columns: a.masked || [], masked_values: a.maskedCells || 0, rows_withheld: a.rlsHidden || 0, est_credits: a.credits, duration_ms: a.ms, sql_sha256: (hash32(sql).toString(16) + hash32(sql + 'x').toString(16)).padStart(16, '0') }, null, 2))}</pre>`, { tip: 'Raw event' })}` + footer();
}
/* catalog + lineage */
function accessCell(pid, t, c) {
  if ((DENY_TABLE[pid] || []).includes(t)) return '<span class="ac den">Not granted</span>';
  const r = colRule(pid, t, c); if (!r) return `<span class="ac full">Full${(RLS[pid] || {})[t] ? ' · scoped' : ''}</span>`; if (r.kind === 'denied') return '<span class="ac den">Denied</span>'; return `<span class="ac msk">${esc(r.kind)}</span>`;
}
function lineageSVG(cur) {
  const W = 980, H = 330; const src = [['HRIS', ['employees']], ['Identity directory', ['accounts']], ['IGA catalog', ['entitlements', 'grants']], ['SIEM', ['access_events']], ['Service desk', ['tickets']]];
  const y = i => 30 + i * 52; const node = (x, yy, w, t, cls, href) => `<a href="${href || '#/catalog'}" class="ln-n ${cls}"><rect x="${x}" y="${yy}" width="${w}" height="34" rx="5"/><text x="${x + 12}" y="${yy + 21}">${esc(t)}</text></a>`;
  let s = '', e = ''; src.forEach(([n], i) => { s += node(10, y(i) + (i > 2 ? 26 : i === 2 ? 13 : 0), 170, n, 'src'); });
  TABLES.forEach((t, i) => { s += node(250, y(i), 190, 'raw.' + t, 'raw' + (t === cur ? ' on' : ''), '#/catalog/' + t); const si = src.findIndex(x => x[1].includes(t)); const sy = y(si) + (si > 2 ? 26 : si === 2 ? 13 : 0) + 17; e += `<path class="ln-e${t === cur ? ' on' : ''}" d="M180 ${sy} C215 ${sy},215 ${y(i) + 17},250 ${y(i) + 17}"/>`; });
  PERSONAS.forEach((p, i) => { const yy = 40 + i * 66; s += node(520, yy, 200, p.schema + ' views', 'gv', '#/policies'); TABLES.forEach((t, k) => { if ((DENY_TABLE[p.id] || []).includes(t)) return; e += `<path class="ln-e${t === cur ? ' on' : ''}" d="M440 ${y(k) + 17} C480 ${y(k) + 17},480 ${yy + 17},520 ${yy + 17}"/>`; }); e += `<path class="ln-e ag" d="M720 ${yy + 17} C760 ${yy + 17},760 ${H / 2 - 20},800 ${H / 2 - 20}"/>`; });
  s += node(800, H / 2 - 37, 160, 'Quarry agent', 'ag', '#/ask'); s += node(800, H / 2 + 30, 160, 'Audit log', 'au', '#/audit'); e += `<path class="ln-e ag" d="M880 ${H / 2 - 3} L880 ${H / 2 + 30}"/>`;
  return `<svg class="lineage" viewBox="0 0 ${W} ${H}" role="group" aria-label="Lineage: source systems load raw tables, which feed one governed view schema per role, which the agent queries; every query is written to the audit log.">${['Sources', 'Raw warehouse', 'Governed views (one per role)', 'Consumers'].map((t, i) => `<text class="ln-h" x="${[10, 250, 520, 800][i]}" y="16">${t}</text>`).join('')}${e}${s}</svg>`;
}
ROUTES.catalog = async (main, rest) => {
  const cur = TABLES.includes(rest[0]) ? rest[0] : 'employees'; const m = TABLE_META[cur];
  main.innerHTML = pageHead('Schema & lineage', 'What is in the warehouse, how sensitive each column is, what each role sees, and where the data comes from.', '', 'Schema & lineage') +
    panel('Lineage', `<div class="lnwrap">${lineageSVG(cur)}</div>`, { tip: 'Lineage', sub: `Highlighted: ${cur}` }) +
    `<div class="catg"><nav class="tlist" aria-label="Tables">${TABLES.map(t => `<a href="#/catalog/${t}"${t === cur ? ' aria-current="page"' : ''}><b>${t}</b><span>${fmt(DB.rows[t] || 0)} rows · ${COLS[t].length} columns</span></a>`).join('')}</nav><div>
    ${panel(cur, `<p class="tdesc">${esc(m.desc)}</p><div class="tmeta"><span><span class="tagk">Source</span>${esc(m.src)}</span><span><span class="tagk">Refresh</span>${esc(m.fresh)}</span><span><span class="tagk">Rows</span>${fmt(DB.rows[cur] || 0)}</span><span><span class="tagk">Owner</span>${cur === 'employees' ? 'People Ops data steward' : cur === 'tickets' ? 'IT Service Management' : 'Identity & Access team'}</span></div>
      <div class="tw" tabindex="0" role="region" aria-label="Columns of ${cur}, scrollable"><table class="dt"><caption class="sr">Columns of ${cur} and what each role sees</caption><thead><tr><th scope="col">Column</th><th scope="col">Type</th><th scope="col">Class</th><th scope="col">Description</th>${PERSONAS.map(p => `<th scope="col">${esc(p.role)}</th>`).join('')}</tr></thead><tbody>${COLS[cur].map(([c, ty, cl, d]) => `<tr><td class="mono"><b>${c}</b></td><td class="mono">${ty}</td><td><span class="cls c-${cl.split(' ')[0].toLowerCase()}">${esc(cl)}</span></td><td>${esc(d)}</td>${PERSONAS.map(p => `<td>${accessCell(p.id, cur, c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, { tip: 'Table columns' })}</div></div>` + footer();
};
ROUTES.policies = async (main, rest) => {
  const all = auditAll(); const sel = PERS[rest[0]] ? rest[0] : S.pid; const sens = [['employees', 'full_name'], ['employees', 'email'], ['employees', 'national_id'], ['employees', 'date_of_birth'], ['employees', 'salary_usd']];
  main.innerHTML = pageHead('Access policies', 'Row-level and column-level security per role, and the guardrails every query passes before it runs.', '', 'Access policies') +
    panel('Column and row rules by role', `<div class="tw" tabindex="0" role="region" aria-label="Policy matrix, scrollable"><table class="dt pm"><caption class="sr">Policy matrix</caption><thead><tr><th scope="col">Data</th>${PERSONAS.map(p => `<th scope="col">${personaChip(p.id, true)}</th>`).join('')}</tr></thead><tbody>
      <tr><th scope="row">Rows of employees</th>${PERSONAS.map(p => `<td>${RLS_TEXT[p.id] ? `<span class="ac rls">${esc(p.scope)}</span>` : '<span class="ac full">All departments</span>'}</td>`).join('')}</tr>
      ${sens.map(([t, c]) => `<tr><th scope="row" class="mono">${c}</th>${PERSONAS.map(p => `<td>${accessCell(p.id, t, c)}</td>`).join('')}</tr>`).join('')}
      <tr><th scope="row" class="mono">access_events</th>${PERSONAS.map(p => `<td>${accessCell(p.id, 'access_events', 'event_id')}</td>`).join('')}</tr></tbody></table></div>`, { tip: 'Policy matrix' }) +
    panel('Guardrails', `<div class="tw" tabindex="0" role="region" aria-label="Guardrail rules, scrollable"><table class="dt"><caption class="sr">Guardrail rules</caption><thead><tr><th scope="col">Rule</th><th scope="col">What it does</th><th scope="col">Severity</th><th scope="col" class="r">Blocked (all time)</th></tr></thead><tbody>${RULES.map(r => `<tr><td><b>${r.id} ${esc(r.name)}</b><span class="sub">${esc(r.short)}</span></td><td>${esc(r.desc)}</td><td><span class="sev s-${r.sev}">${r.sev}</span></td><td class="r">${all.filter(a => a.rule === r.id).length}</td></tr>`).join('')}</tbody></table></div>`, { tip: 'Guardrails' }) +
    panel('Policy as code', `<div class="seg" role="group" aria-label="Role">${PERSONAS.map(p => `<a href="#/policies/${p.id}" aria-current="${p.id === sel}" class="segl">${esc(p.role)}</a>`).join('')}</div><pre class="sql" tabindex="0" aria-label="Governed view definitions for ${esc(PERS[sel].role)}"><code>${hl(viewSQL(sel).replace(/ AS SELECT /g, ' AS\nSELECT ').replace(/, (?=[a-z_']|CAST|substr|strftime)/g, ',\n       ').replace(/ FROM raw/g, '\nFROM raw').replace(/ WHERE /g, '\nWHERE '))}</code></pre><p class="note">These views are created in DuckDB when the page loads. The agent can only query them, so masking is enforced by the database, not by the screen.</p>`, { tip: 'Policy as code' }) + footer();
};
ROUTES.managers = async main => {
  main.innerHTML = pageHead('For managers', 'What this is, why it matters, and what is real in the demo, in plain English.', '', 'For managers') +
  `<div class="mgr">
    <section class="mg"><h2>What it is</h2><p>Quarry lets people ask the company’s HR and access data a question in plain English, such as “which leavers still have active accounts?”, and get an answer in seconds. It writes the database query for them, shows that query in readable form, and makes sure each person only sees what their role allows.</p></section>
    <section class="mg"><h2>Why it matters</h2><ul><li><b>Faster answers.</b> Questions that used to wait days for the data team are answered on the spot.</li><li><b>Less data copied around.</b> No more spreadsheets with names and ID numbers sent by email. Everyone queries the same governed source.</li><li><b>Mistakes are stopped, not cleaned up.</b> A query that would delete data, pull everything at once or link pay to activity is refused before it runs.</li><li><b>Audit-ready by default.</b> Every question, the exact query and the decision are recorded, including the ones that were blocked.</li></ul></section>
    <section class="mg"><h2>How it protects data</h2><div class="mg3"><div><b>Row security</b><span>The HR partner for Engineering sees only Engineering, Support and Operations people.</span></div><div><b>Column masking</b><span>An analyst sees “PSN-7F3A21” instead of a name, and dots instead of an ID number.</span></div><div><b>Guardrails</b><span>Eight checks run on every query: read-only, approved tables, no denied columns, size and cost limits, no sensitive combinations.</span></div></div></section>
    <section class="mg"><h2>What is real in this demo</h2><ul><li><b>Real:</b> the SQL engine (DuckDB, running inside your browser), the governed views, the masking, the guardrail checks, the query plan and the audit records.</li><li><b>Simulated:</b> the “agent”. Instead of an AI model it uses a fixed set of ${INTENTS.length} reviewed question templates and matches your words to them. That is deliberate: every answer comes from SQL a person approved.</li><li><b>Synthetic:</b> Corvane Industries and its ${fmt(DB.rows.employees || 1035)} employees, ${fmt(DB.rows.accounts || 0)} accounts and ${fmt(DB.rows.access_events || 0)} events are made up.</li></ul></section>
    <section class="mg"><h2>What a real rollout looks like</h2><ol><li>Point it at the company warehouse (for example Snowflake, BigQuery or Postgres) and map roles from single sign-on.</li><li>Define the governed views and masking rules with the data owners, as reviewed code.</li><li>Start with the 25 questions people ask most, then add templates as new needs come in.</li><li>Optionally put a language model in front of the template matcher, with the same guardrails behind it.</li></ol></section>
    <section class="mg cta"><h2>See it in one minute</h2><p>The guided scenario shows an analyst and an HR partner asking the same question and getting different, correct answers, and two risky queries being blocked.</p><a class="btn pri" href="#/scenario">${svgIcon('play')}Watch the guided scenario</a></section>
  </div>` + footer();
};
/* ---------- boot ---------- */
(async function boot() {
  personaRender(); tipInit(); let res; DB.wait = new Promise(r => res = r);
  fetch('data/audit_seed.json').then(r => r.json()).then(j => { S.seed = j; }).catch(() => { S.seed = { history: [] }; });
  route();
  try { await dbInit(s => engineState(s + (s === 'Ready' ? '' : '…'), false)); engineState(`DuckDB ready · ${fmt(Object.values(DB.rows).reduce((a, b) => a + b, 0))} rows`, true); }
  catch (e) { DB.err = e; engineState('Engine failed to start', false); console.error(e); }
  res(); const btn = $('#askBtn'); if (btn) btn.disabled = !DB.ready;
  const h = location.hash; if (/^#\/(ask\/|overview|$)/.test(h) || !h) route();
})();
