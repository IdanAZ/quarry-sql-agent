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
