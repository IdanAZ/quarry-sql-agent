import puppeteer from 'puppeteer-core';
const W = +(process.argv[2] || 1440), H = W > 500 ? 900 : 844, only = process.argv[3];
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
const p = await b.newPage(); await p.setViewport({ width: W, height: H, deviceScaleFactor: W > 500 ? 1 : 2, isMobile: W < 500, hasTouch: W < 500 });
const logs = []; p.on('console', m => { if (m.type() !== 'log') logs.push(m.type() + ': ' + m.text()); }); p.on('pageerror', e => logs.push('pageerror: ' + e.message));
const sl = ms => new Promise(r => setTimeout(r, ms));
await p.goto('http://localhost:8630/#/overview'); await p.waitForFunction(() => DB.ready, { timeout: 60000 }); await sl(600);
const go = async (h, wait = 700) => { await p.evaluate(h => location.hash = h, h); await sl(wait); };
const shot = async (n, full = false) => { await p.screenshot({ path: `test/shots/${W}_${n}.png`, fullPage: full }); };
const pages = [['overview', '#/overview'], ['ask', '#/ask/leavers_active', 2200], ['library', '#/library'], ['audit', '#/audit'], ['catalog', '#/catalog/employees'], ['policies', '#/policies'], ['managers', '#/managers']];
for (const [n, h, w] of pages) { if (only && !n.startsWith(only)) continue; await go(h, w || 700); await shot(n); await shot(n + '_full', true); }
if (!only || only === 'scn') {
  await go('#/scenario', 2500);
  for (let i = 0; i < 10; i++) { await p.evaluate(i => { scnStop(); SCN.i = i; scnRender(); }, i); await sl(i === 9 ? 1500 : 1600); await shot('scn' + i, i === 9); }
}
if (!only || only === 'block') { await p.evaluate(() => { ASK.text = 'Delete the accounts of everyone who left'; }); await go('#/ask/d_delete', 1500); await shot('block'); }
console.log(logs.join('\n') || 'no console warnings/errors'); await b.close();
