/* charts.js — gráficos SVG propios */
let _cid = 0;
function aggregate(points, mode) {
  if (mode === 'day') return points.slice();
  const g = {};
  points.forEach(p => { const k = mode === 'week' ? weekStart(p.x) : mode === 'month' ? p.x.slice(0, 7) + '-01' : p.x.slice(0, 4) + '-01-01'; (g[k] = g[k] || []).push(p.y); });
  return Object.keys(g).sort().map(k => ({ x: k, y: avg(g[k]) }));
}
function lineChart(points, o = {}) {
  const W = o.w || 340, H = o.h || 180, m = { l: 36, r: 12, t: 14, b: 24 };
  if (!points.length) return '';
  const id = 'g' + (++_cid);
  const xs = points.map(p => parseISO(p.x).getTime()); let x0 = Math.min(...xs), x1 = Math.max(...xs);
  if (x0 === x1) { x0 -= 864e5 * 3; x1 += 864e5 * 3; }
  let ys = points.map(p => p.y); (o.refs || []).forEach(r => ys.push(r.y));
  let y0 = Math.min(...ys), y1 = Math.max(...ys); const pad_ = (y1 - y0) * 0.15 || Math.max(1, Math.abs(y0) * 0.05); y0 -= pad_; y1 += pad_;
  if (o.zero) y0 = Math.min(0, y0);
  const sx = x => m.l + (x - x0) / (x1 - x0) * (W - m.l - m.r), sy = y => H - m.b - (y - y0) / (y1 - y0) * (H - m.t - m.b);
  const dec = o.dec ?? 1; let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(o.label || 'Gráfico')}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--lime)" stop-opacity=".55"/><stop offset="1" stop-color="var(--lime)" stop-opacity="0"/></linearGradient></defs>`;
  for (let i = 0; i <= 3; i++) { const v = y0 + (y1 - y0) * i / 3, y = sy(v); s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/><text x="${m.l - 5}" y="${y + 3.5}" text-anchor="end">${nf(v, dec)}</text>`; }
  (o.refs || []).forEach(r => { const y = sy(r.y); s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}" stroke="var(--amber)" stroke-dasharray="4 4" stroke-width="1.3"/><text x="${W - m.r}" y="${y - 4}" text-anchor="end" style="fill:var(--amber)">${esc(r.label)}</text>`; });
  const pts = points.map(p => [sx(parseISO(p.x).getTime()), sy(p.y)]);
  if (pts.length > 1) { s += `<path class="ar" style="fill:url(#${id})" d="M${pts[0][0]} ${H - m.b} ${pts.map(p => 'L' + p[0] + ' ' + p[1]).join(' ')} L${pts[pts.length - 1][0]} ${H - m.b} Z"/>`; s += `<polyline class="ln" points="${pts.map(p => p.join(',')).join(' ')}"/>`; }
  if (pts.length <= 45) pts.forEach(p => { s += `<circle class="pt" cx="${p[0]}" cy="${p[1]}" r="3.2"/>`; });
  const lastP = points[points.length - 1], lp = pts[pts.length - 1];
  s += `<text x="${Math.min(lp[0], W - m.r - 2)}" y="${lp[1] - 8}" text-anchor="${lp[0] > W - 50 ? 'end' : 'middle'}" style="fill:var(--tx);font-weight:700;font-size:11px">${nf(lastP.y, dec)}</text>`;
  const labs = points.length === 1 ? [points[0]] : [points[0], points[Math.floor((points.length - 1) / 2)], lastP];
  const seen = new Set(); labs.forEach((p, i) => { if (seen.has(p.x)) return; seen.add(p.x); const x = sx(parseISO(p.x).getTime()); s += `<text x="${x}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === labs.length - 1 ? 'end' : 'middle'}">${fmtDate(p.x, { day: 'numeric', month: 'short', ...(o.mode === 'year' ? { year: 'numeric' } : o.mode === 'month' ? { month: 'short', year: '2-digit', day: undefined } : {}) })}</text>`; });
  return s + '</svg>';
}
function barChart(items, o = {}) {
  const W = o.w || 340, H = o.h || 170, m = { l: 34, r: 8, t: 12, b: 24 }; if (!items.length) return '';
  const mx = Math.max(...items.map(i => i.v), 1) * 1.12, bw = (W - m.l - m.r) / items.length;
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(o.label || 'Gráfico de barras')}">`;
  for (let i = 0; i <= 3; i++) { const v = mx * i / 3, y = H - m.b - v / mx * (H - m.t - m.b); s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/><text x="${m.l - 5}" y="${y + 3.5}" text-anchor="end">${v >= 1000 ? nf(v / 1000, 1) + 'k' : nf(v, 0)}</text>`; }
  items.forEach((it, i) => { const h = it.v / mx * (H - m.t - m.b), x = m.l + i * bw + bw * 0.16, w = bw * 0.68; s += `<rect x="${x}" y="${H - m.b - h}" width="${w}" height="${Math.max(h, 0)}" rx="4" fill="var(--lime)" opacity="${it.cur ? 1 : .7}"/>`; if (items.length <= 12) s += `<text x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${esc(it.label)}</text>`; });
  return s + '</svg>';
}
const ring = (pct, size, stroke, inner = '') => { const r = (size - stroke) / 2, c = 2 * Math.PI * r; return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle class="bg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}"/><circle class="fg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - clamp(pct, 0, 100) / 100)}"/></svg><div class="in">${inner}</div></div>`; };
const macroBar = (label, val, target, cls = '', unit = 'g') => { const pct = target ? clamp(val / target * 100, 0, 100) : 0; return `<div class="macro"><div class="top"><span>${label}</span><span><b>${nf(val, 0)}</b> <span class="faint">/ ${nf(target, 0)} ${unit}</span></span></div><div class="bar ${cls}"><i style="width:${pct}%"></i></div></div>`; };
