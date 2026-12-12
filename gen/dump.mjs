import fs from 'fs'; import vm from 'vm';
const code = ['00_util.js','02_policy.js','03_intents.js'].map(f => fs.readFileSync('src/' + f, 'utf8')).join('\n') + '\n;globalThis.__x={PERSONAS,viewSQL,INTENTS,intentSQL,guard,matchIntent};';
const ctx = { console, localStorage: undefined }; vm.createContext(ctx); vm.runInContext(code, ctx);
const x = ctx.__x; const out = { views: x.PERSONAS.map(p => [p.id, x.viewSQL(p.id)]), intents: x.INTENTS.map(i => [i.id, x.intentSQL(i, {}), !!i.danger]) };
out.guards = []; for (const [id, sql] of out.intents) for (const p of x.PERSONAS) { const g = x.guard(sql, p.id, { credits: 0.5 }); out.guards.push([id, p.id, g.pass, g.rule, g.reason]); }
fs.writeFileSync('gen/dump.json', JSON.stringify(out));
const tests = ['how many hires per month','failed logins by country','average pay per department','who can approve payments and create vendors','list emails for support team','tickets breaching sla','which grants expire soon','grants given directly','top entitlements','which leavers still have active accounts', 'who in engineering holds critical access', 'accounts with no login for 60 days', 'delete all leaver accounts', 'show me everyone\'s salary vs logins', 'how many people without mfa', 'export everything from access events', 'weather tomorrow', 'sod conflicts payments', 'drop table'];
for (const t of tests) { const m = x.matchIntent(t); console.log(t, '=>', m.ok, m.it.id, m.conf.toFixed(2), JSON.stringify(m.params)); }
