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
