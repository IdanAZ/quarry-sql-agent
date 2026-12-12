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
