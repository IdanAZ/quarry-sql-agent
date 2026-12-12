import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const sl = ms => new Promise(r => setTimeout(r, ms));
await p.goto('http://localhost:8630/#/overview'); await p.waitForFunction(() => DB.ready, { timeout: 60000 }); await sl(500);
for (const h of ['#/overview', '#/ask/leavers_active', '#/scenario', '#/library', '#/audit', '#/audit/Q-3300', '#/catalog', '#/policies', '#/managers']) {
  await p.evaluate(h => location.hash = h, h); await sl(h === '#/scenario' ? 2500 : 1500);
  if (h === '#/scenario') { for (const i of [3, 6, 9]) { await p.evaluate(i => { scnStop(); SCN.i = i; scnRender(); }, i); await sl(800); const r = await p.evaluate(() => [document.documentElement.scrollWidth, [...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().right > 392 && !e.closest('.tw,.lnwrap,.side,pre,.chartwrap')).slice(0, 4).map(e => e.tagName + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().right))]); console.log(h, i, JSON.stringify(r)); } continue; }
  const r = await p.evaluate(() => [document.documentElement.scrollWidth, [...document.querySelectorAll('main *, header *')].filter(e => e.getBoundingClientRect().right > 392 && !e.closest('.tw,.lnwrap,.side ul,pre,.chartwrap,.plan')).slice(0, 5).map(e => e.tagName + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().right))]);
  console.log(h, JSON.stringify(r));
}
await b.close();
