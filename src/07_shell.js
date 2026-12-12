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
