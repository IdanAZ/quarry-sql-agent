// Synthetic enterprise warehouse for Quarry (fictional company: Corvane Industries). Deterministic.
import fs from 'fs';
let s = 20261211; const R = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(R() * a.length)], int = (a, b) => a + Math.floor(R() * (b - a + 1));
const W = (pairs) => { const t = pairs.reduce((x, p) => x + p[1], 0); let r = R() * t; for (const [v, w] of pairs) { if ((r -= w) <= 0) return v; } return pairs[0][0]; };
const NOW = Date.UTC(2026, 11, 10, 18, 0, 0), DAY = 864e5;
const d = ms => new Date(ms).toISOString().slice(0, 10), ts = ms => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
const FIRST = ['Avery','Jordan','Maya','Noah','Lena','Omar','Priya','Theo','Ines','Kai','Sofia','Daniel','Yara','Elias','Mira','Jonas','Talia','Ravi','Clara','Felix','Hana','Leo','Nadia','Owen','Rina','Samuel','Zoe','Adam','Bea','Caleb','Dina','Ethan','Gal','Ivy','Jakob','Keren','Liam','Noa','Oren','Paula','Quinn','Ruth','Simon','Tom','Uma','Vera','Wes','Ella','Amir','Lior','Shira','Ari','Nina','Marco','Julia','Hugo','Alma','Erik','Lucia','Tariq'];
const LAST = ['Adler','Barak','Cohen','Duarte','Eriksen','Farah','Gold','Haddad','Ito','Jansen','Katz','Levin','Mendes','Navarro','Okafor','Peretz','Quint','Rosen','Sato','Tal','Ullman','Vidal','Weiss','Yamada','Zur','Amar','Brandt','Carmi','Dahan','Elkin','Fischer','Gonen','Holm','Ilan','Kessler','Lund','Mizrahi','Nagy','Oz','Pinto','Rahav','Stern','Torres','Vance','Wolff'];
const DEPTS = [['Engineering',300],['Customer Support',150],['Operations',120],['Sales',140],['Finance',70],['Marketing',70],['IT',60],['Data & Analytics',60],['HR',40],['Legal',25]];
const TITLES = { 'Engineering':['Software Engineer','Senior Software Engineer','Staff Engineer','Engineering Manager','QA Engineer','Site Reliability Engineer'], 'Customer Support':['Support Specialist','Senior Support Specialist','Support Team Lead','Support Manager'], 'Operations':['Operations Analyst','Logistics Coordinator','Operations Manager','Procurement Specialist'], 'Sales':['Account Executive','Sales Development Rep','Sales Manager','Solutions Consultant'], 'Finance':['Accountant','Financial Analyst','Payments Specialist','Finance Manager','Controller'], 'Marketing':['Marketing Specialist','Content Lead','Marketing Manager','Growth Analyst'], 'IT':['IT Administrator','Systems Engineer','IT Manager','Service Desk Analyst'], 'Data & Analytics':['Data Analyst','Data Engineer','Analytics Manager','BI Developer'], 'HR':['HR Business Partner','Recruiter','People Operations Specialist','HR Manager'], 'Legal':['Legal Counsel','Paralegal','Compliance Officer'] };
const LOCS = [['Tel Aviv',35],['London',20],['New York',18],['Berlin',12],['Remote',15]];
const CC = { 'Engineering':'CC-100','Customer Support':'CC-210','Operations':'CC-220','Sales':'CC-300','Finance':'CC-400','Marketing':'CC-310','IT':'CC-110','Data & Analytics':'CC-120','HR':'CC-500','Legal':'CC-510' };
const SAL = { 'Engineering':[95,190],'Customer Support':[48,85],'Operations':[55,110],'Sales':[60,150],'Finance':[70,160],'Marketing':[60,130],'IT':[65,140],'Data & Analytics':[80,170],'HR':[60,130],'Legal':[90,200] };
// national id: synthetic 9-digit with valid Israeli-style check digit, prefix 9 marks synthetic range
function nid() { const b = [9]; for (let i = 0; i < 7; i++) b.push(int(0, 9)); let sum = 0; for (let i = 0; i < 8; i++) { let x = b[i] * (i % 2 ? 2 : 1); if (x > 9) x -= 9; sum += x; } b.push((10 - sum % 10) % 10); return b.join(''); }
const emps = []; let n = 1001; const used = new Set();
for (const [dep, cnt] of DEPTS) for (let i = 0; i < cnt; i++) {
  let fn, ln, key; do { fn = pick(FIRST); ln = pick(LAST); key = fn + ln; } while (used.has(key) && R() < .9); used.add(key);
  const id = 'E' + (n++); const hire = NOW - int(20, 3200) * DAY;
  const status = W([['active', 90], ['leaver', 7], ['on_leave', 3]]);
  const term = status === 'leaver' ? Math.max(hire + 30 * DAY, NOW - int(1, 540) * DAY - int(0, 3) * DAY) : null;
  const [lo, hi] = SAL[dep]; const t = TITLES[dep]; const title = W(t.map((x, k) => [x, k === 0 ? 5 : /Manager|Lead|Controller|Staff/.test(x) ? 1 : 3]));
  const em = (fn + '.' + ln).toLowerCase() + (used.has(key + 'x') ? int(2, 9) : '') + '@corvane.example'; used.add(key + 'x');
  emps.push({ emp_id: id, full_name: fn + ' ' + ln, email: em, national_id: nid(), date_of_birth: d(Date.UTC(int(1962, 2002), int(0, 11), int(1, 28))), department: dep, job_title: title, location: W(LOCS), manager_id: '', hire_date: d(hire), termination_date: term ? d(term) : '', status, salary_usd: Math.round((lo + R() * (hi - lo) * (/Manager|Staff|Controller|Lead/.test(title) ? 1.15 : 1)) * 1000 / 500) * 500, cost_center: CC[dep] });
}
// managers
for (const [dep] of DEPTS) { const pool = emps.filter(e => e.department === dep); const mgrs = pool.filter(e => /Manager|Lead|Controller/.test(e.job_title)); if (!mgrs.length) mgrs.push(pool[0]); for (const e of pool) { const m = mgrs[Math.floor(R() * mgrs.length)]; e.manager_id = m.emp_id === e.emp_id ? '' : m.emp_id; } }
// systems & entitlements
const SYS = ['SSO Directory','ERP Finance','CRM','Code Repository','Cloud Console','Data Warehouse','HRIS','Ticketing','Payroll','File Share'];
const ENTS = [
 ['SSO Directory','Employee: Standard','low'],['SSO Directory','Directory: Helpdesk Reset','medium'],['SSO Directory','Directory: Global Admin','critical'],['SSO Directory','Directory: Group Manager','high'],
 ['ERP Finance','Ledger: Read','medium'],['ERP Finance','Ledger: Post Journal','high'],['ERP Finance','Payments: Create Vendor','high'],['ERP Finance','Payments: Approve Payment','critical'],['ERP Finance','Payments: Release Batch','critical'],['ERP Finance','ERP: Admin','critical'],
 ['CRM','Accounts: Read','low'],['CRM','Accounts: Edit','medium'],['CRM','Opportunities: Manage','medium'],['CRM','Data: Bulk Export','high'],['CRM','CRM: Admin','critical'],
 ['Code Repository','Repos: Read','low'],['Code Repository','Repos: Write','medium'],['Code Repository','Repos: Maintain','high'],['Code Repository','Org: Owner','critical'],
 ['Cloud Console','Cloud: Viewer','medium'],['Cloud Console','Cloud: Developer','high'],['Cloud Console','Cloud: Billing Admin','high'],['Cloud Console','Cloud: Org Admin','critical'],['Cloud Console','Prod: Break-glass','critical'],
 ['Data Warehouse','Warehouse: Analyst','medium'],['Data Warehouse','Warehouse: PII Reader','high'],['Data Warehouse','Warehouse: Engineer','high'],['Data Warehouse','Warehouse: Admin','critical'],
 ['HRIS','Profile: Self Service','low'],['HRIS','Workers: Read','high'],['HRIS','Workers: Edit','high'],['HRIS','Compensation: Read','critical'],['HRIS','HRIS: Admin','critical'],
 ['Ticketing','Tickets: Requester','low'],['Ticketing','Tickets: Agent','medium'],['Ticketing','Tickets: Admin','high'],
 ['Payroll','Payroll: Viewer','high'],['Payroll','Payroll: Processor','critical'],['Payroll','Payroll: Admin','critical'],
 ['File Share','Share: Department','low'],['File Share','Share: Finance Restricted','high'],['File Share','Share: Legal Hold','high'],['File Share','Share: Admin','critical']];
const owners = { 'SSO Directory':'IT','ERP Finance':'Finance','CRM':'Sales','Code Repository':'Engineering','Cloud Console':'IT','Data Warehouse':'Data & Analytics','HRIS':'HR','Ticketing':'IT','Payroll':'Finance','File Share':'IT' };
const ents = ENTS.map(([sys, name, sen], i) => { const own = emps.filter(e => e.department === owners[sys] && e.status === 'active' && /Manager|Lead|Controller/.test(e.job_title)); return { ent_id: 'ENT-' + String(101 + i), system: sys, ent_name: name, sensitivity: sen, owner_emp_id: own.length ? pick(own).emp_id : '', owning_department: owners[sys] }; });
const byName = Object.fromEntries(ents.map(e => [e.ent_name, e]));
// which entitlements per dept (role-based)
const ROLE = { 'Engineering':['Repos: Read','Repos: Write','Cloud: Viewer','Cloud: Developer','Tickets: Requester','Warehouse: Analyst'], 'Customer Support':['Accounts: Read','Tickets: Agent','Accounts: Edit'], 'Operations':['Ledger: Read','Tickets: Requester','Share: Department','Accounts: Read'], 'Sales':['Accounts: Read','Accounts: Edit','Opportunities: Manage'], 'Finance':['Ledger: Read','Ledger: Post Journal','Payments: Create Vendor','Share: Finance Restricted','Payroll: Viewer'], 'Marketing':['Accounts: Read','Share: Department','Warehouse: Analyst'], 'IT':['Directory: Helpdesk Reset','Tickets: Agent','Cloud: Viewer','Share: Department'], 'Data & Analytics':['Warehouse: Analyst','Warehouse: Engineer','Repos: Read','Warehouse: PII Reader'], 'HR':['Workers: Read','Workers: Edit','Profile: Self Service'], 'Legal':['Share: Legal Hold','Share: Department'] };
const ELEV = { 'Engineering':['Repos: Maintain','Org: Owner','Cloud: Org Admin','Prod: Break-glass'], 'Finance':['Payments: Approve Payment','Payments: Release Batch','ERP: Admin','Payroll: Processor'], 'IT':['Directory: Global Admin','Directory: Group Manager','Share: Admin','Tickets: Admin','Cloud: Billing Admin'], 'HR':['Compensation: Read','HRIS: Admin'], 'Data & Analytics':['Warehouse: Admin'], 'Sales':['Data: Bulk Export','CRM: Admin'], 'Customer Support':['Data: Bulk Export'], 'Operations':['Payments: Create Vendor'] };
const accts = [], grants = []; let an = 10001, gn = 500001;
const uname = e => e.full_name.toLowerCase().replace(/[^a-z ]/g, '').split(' ').map((p, i) => i ? p : p[0]).join('');
function addAcct(e, sys, type, opts = {}) {
  const created = opts.created ?? Math.max(e ? Date.parse(e.hire_date) : NOW - int(100, 2000) * DAY, NOW - 3000 * DAY) + int(0, 5) * DAY;
  const left = e && e.status === 'leaver'; const termMs = left ? Date.parse(e.termination_date) : null;
  let last;
  if (opts.last !== undefined) last = opts.last; else if (left) last = termMs - int(0, 20) * DAY; else last = NOW - Math.floor(Math.pow(R(), 3) * 80) * DAY - int(0, 80000) * 1000;
  if (e && e.status === 'on_leave') last = NOW - int(35, 120) * DAY;
  const stillActive = left ? R() < .32 : true; // leavers whose accounts were never disabled
  const a = { account_id: 'A-' + (an++), emp_id: e ? e.emp_id : '', system: sys, username: opts.user || (e ? uname(e) : 'svc-' + sys.toLowerCase().replace(/[^a-z]/g, '').slice(0, 8) + '-' + int(1, 99)), account_type: type, created_at: ts(Math.min(created, NOW - DAY) - int(0, 30000) * 1000), last_login_at: last ? ts(Math.max(last, Math.min(created, NOW - DAY))) : '', mfa_enabled: opts.mfa ?? (type === 'service' ? 'false' : R() < (sys === 'SSO Directory' ? .93 : .86) ? 'true' : 'false'), status: stillActive ? 'active' : 'disabled' };
  accts.push(a); return a;
}
function grant(a, entName, via, opts = {}) {
  const en = byName[entName]; const g0 = Date.parse(a.created_at.replace(' ', 'T') + 'Z') + int(0, 40) * DAY; const gAt = Math.min(g0, NOW - 2 * DAY);
  const exp = via === 'request' && R() < .55 ? NOW + int(-20, 60) * DAY + int(-40000, 40000) * 1000 : '';
  const lastU = a.last_login_at ? Date.parse(a.last_login_at.replace(' ', 'T') + 'Z') - (R() < .25 ? int(90, 400) * DAY : int(0, 20) * DAY) : '';
  grants.push({ grant_id: 'G-' + (gn++), account_id: a.account_id, ent_id: en.ent_id, granted_at: ts(gAt), granted_via: via, expires_at: exp ? ts(exp) : '', last_used_at: lastU && lastU > gAt ? ts(lastU) : '' });
}
const sysFor = dep => { const set = new Set(['SSO Directory','Ticketing','HRIS']); for (const r of ROLE[dep]) set.add(byName[r].system); return [...set]; };
for (const e of emps) {
  const byS = {}; for (const sys of sysFor(e.department)) byS[sys] = addAcct(e, sys, 'human');
  grant(byS['SSO Directory'], 'Employee: Standard', 'role'); grant(byS['HRIS'], 'Profile: Self Service', 'role'); grant(byS['Ticketing'], 'Tickets: Requester', 'role');
  for (const r of ROLE[e.department]) { const sys = byName[r].system; if (R() < .85) grant(byS[sys], r, R() < .8 ? 'role' : 'request'); }
  const elev = ELEV[e.department] || []; for (const r of elev) if (R() < (/Manager|Lead|Staff|Controller|Admin|Reliability/.test(e.job_title) ? .35 : .05)) { const sys = byName[r].system; const a = R() < .65 ? (byS[sys + '#adm'] || (byS[sys + '#adm'] = addAcct(e, sys, 'privileged', { user: 'adm-' + uname(e) }))) : (byS[sys] || (byS[sys] = addAcct(e, sys, 'human'))); grant(a, r, W([['request', 6], ['direct', 2], ['role', 1]])); }
  if (R() < .03) { const others = Object.keys(ROLE).filter(x => x !== e.department); const r = pick(ROLE[pick(others)]); const sys = byName[r].system; const a = byS[sys] || (byS[sys] = addAcct(e, sys, 'human')); grant(a, r, 'direct'); }
  if (R() < .012) { const a2 = addAcct(e, 'SSO Directory', 'human', { user: uname(e) + '2' }); grant(a2, 'Employee: Standard', 'direct'); }
}
// SoD seeds: a few Finance people with both Create Vendor and Approve Payment
emps.filter(e => e.department === 'Finance' && e.status !== 'leaver').slice(3, 9).forEach(e => { let a = accts.find(x => x.emp_id === e.emp_id && x.system === 'ERP Finance'); if (!a) a = addAcct(e, 'ERP Finance', 'human'); grant(a, 'Payments: Create Vendor', 'request'); grant(a, 'Payments: Approve Payment', 'direct'); });
// service accounts
for (let i = 0; i < 46; i++) { const sys = pick(SYS); const own = R() < .74 ? pick(emps.filter(e => ['IT','Engineering','Data & Analytics'].includes(e.department))) : null; const a = addAcct(null, sys, 'service', { mfa: 'false', last: R() < .3 ? NOW - int(60, 400) * DAY : NOW - int(0, 3) * DAY }); a.emp_id = ''; a.username = 'svc-' + ['etl','sync','backup','report','deploy','scan','bot','export'][i % 8] + '-' + sys.toLowerCase().replace(/[^a-z]/g, '').slice(0, 6) + '-' + (i + 1); a.owner_emp_id = own ? own.emp_id : ''; grant(a, pick(ENTS.filter(x => x[0] === sys)).at(1), 'direct'); }
for (const a of accts) if (a.owner_emp_id === undefined) a.owner_emp_id = a.emp_id;
// access events (last 90 days)
const events = []; let evn = 1; const activeA = accts.filter(a => a.status === 'active');
const COUNTRY = [['IL', 44], ['GB', 18], ['US', 18], ['DE', 11], ['NL', 3], ['FR', 3], ['RO', 1], ['NG', .6], ['VN', .6], ['BR', .8]];
const accLast = new Map(accts.map(a => [a.account_id, a.last_login_at ? Date.parse(a.last_login_at.replace(' ', 'T') + 'Z') : 0]));
for (let k = 0; k < 52000; k++) {
  const a = activeA[Math.floor(Math.pow(R(), 1.4) * activeA.length)]; const lim = accLast.get(a.account_id); if (!lim || lim < NOW - 90 * DAY) continue;
  let t = NOW - Math.floor(R() * 90 * DAY); if (t > lim) t = lim - int(0, 30) * DAY; if (t < NOW - 90 * DAY) continue;
  const dt = new Date(t); const wd = dt.getUTCDay(); if ((wd === 6 || wd === 0) && R() < .7) continue; const hr = W([[6, 2], [7, 6], [8, 10], [9, 12], [10, 12], [11, 11], [12, 9], [13, 10], [14, 11], [15, 10], [16, 8], [17, 5], [18, 3], [19, 2], [20, 1.5], [21, 1.2], [22, .8], [23, .6], [1, .3], [2, .4], [4, .3]]); dt.setUTCHours(hr, int(0, 59), int(0, 59));
  const fail = R() < (k > 47000 ? .2 : .035);
  const action = fail ? 'login_failed' : W([['login', 46], ['read', 40], ['export', a.system === 'CRM' || a.system === 'Data Warehouse' ? 6 : 1.5], ['admin_change', a.account_type === 'privileged' ? 30 : .2]]);
  events.push({ event_id: 'EV-' + String(evn++).padStart(7, '0'), account_id: a.account_id, event_ts: ts(+dt), system: a.system, action, result: fail ? 'failure' : 'success', src_country: fail && R() < .35 ? pick(['RO', 'NG', 'VN', 'BR']) : W(COUNTRY) });
}
// spike of failed logins in last 5 days
for (let k = 0; k < 900; k++) { const a = pick(activeA.filter(x => x.system === 'SSO Directory').slice(0, 400)); const t = NOW - int(0, 4) * DAY - int(0, 86000) * 1000; events.push({ event_id: 'EV-' + String(evn++).padStart(7, '0'), account_id: a.account_id, event_ts: ts(t), system: 'SSO Directory', action: 'login_failed', result: 'failure', src_country: W([['RO', 3], ['NG', 2], ['VN', 3], ['IL', 2], ['BR', 1]]) }); }
events.sort((x, y) => x.event_ts < y.event_ts ? -1 : 1);
// tickets
const tickets = []; let tn = 70001;
for (let k = 0; k < 4200; k++) {
  const e = pick(emps); const type = W([['access_request', 52], ['incident', 20], ['access_revoke', 10], ['onboarding', 9], ['offboarding', 9]]); const pr = W([['P1', 4], ['P2', 16], ['P3', 50], ['P4', 30]]);
  const open = NOW - Math.floor(R() * 365 * DAY); const sla = { P1: 4, P2: 24, P3: 72, P4: 120 }[pr];
  const hours = Math.max(.3, (R() < .82 ? R() * sla * 1.05 : sla * (1 + R() * 3)) * (type === 'access_request' && R() < .3 ? 1.6 : 1));
  const done = open + hours * 3600e3; const status = done > NOW ? W([['open', 2], ['in_progress', 3]]) : W([['resolved', 92], ['rejected', 8]]);
  const ent = type.startsWith('access') ? pick(ents) : null;
  tickets.push({ ticket_id: 'T-' + (tn++), requester_emp_id: e.emp_id, ticket_type: type, ent_id: ent ? ent.ent_id : '', priority: pr, status, opened_at: ts(open), resolved_at: status === 'resolved' || status === 'rejected' ? ts(done) : '', sla_hours: sla });
}
tickets.sort((x, y) => x.opened_at < y.opened_at ? -1 : 1);
const csv = (rows, cols) => [cols.join(','), ...rows.map(r => cols.map(c => { const v = r[c] ?? ''; const sv = String(v); return /[",\n]/.test(sv) ? '"' + sv.replace(/"/g, '""') + '"' : sv; }).join(','))].join('\n') + '\n';
fs.mkdirSync('site/data', { recursive: true });
const out = { employees: [emps, ['emp_id','full_name','email','national_id','date_of_birth','department','job_title','location','manager_id','hire_date','termination_date','status','salary_usd','cost_center']], accounts: [accts, ['account_id','emp_id','owner_emp_id','system','username','account_type','created_at','last_login_at','mfa_enabled','status']], entitlements: [ents, ['ent_id','system','ent_name','sensitivity','owner_emp_id','owning_department']], grants: [grants, ['grant_id','account_id','ent_id','granted_at','granted_via','expires_at','last_used_at']], access_events: [events, ['event_id','account_id','event_ts','system','action','result','src_country']], tickets: [tickets, ['ticket_id','requester_emp_id','ticket_type','ent_id','priority','status','opened_at','resolved_at','sla_hours']] };
for (const [k, [rows, cols]] of Object.entries(out)) { fs.writeFileSync(`site/data/${k}.csv`, csv(rows, cols)); console.log(k, rows.length); }
