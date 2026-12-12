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
