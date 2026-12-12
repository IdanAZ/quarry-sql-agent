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
