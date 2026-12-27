/* v-dash.js — panel de evolución en Inicio: deltas + gráficos */
UI.dashR = UI.dashR || 30;
ACT.dashR = el => { UI.dashR = +el.dataset.r; render(); };
function dashData() {
  const t = today(), st = S.settings;
  const wl = weightLog(), wAt = d => { const a = wl.filter(x => x.date <= d); return a.length ? a[a.length - 1].weight : null; };
  const cur = latestWeight(), w7 = wAt(addDays(t, -7)), w30 = wAt(addDays(t, -30));
  const days = n => Array.from({ length: n }, (_, i) => addDays(t, -(n - 1 - i)));
  const nut = ds => ds.map(d => { const tt = dayTotals(d); return { d, k: tt.k, p: tt.p, has: tt.k > 0 }; });
  const n14 = nut(days(14)), prev7 = nut(days(14).slice(0, 7)), l7 = n14.slice(7);
  const av = (a, f) => { const h = a.filter(x => x.has); return h.length ? Math.round(avg(h.map(f))) : null; };
  const vol = ds => S.sessions.filter(s => s.date >= ds[0] && s.date <= ds[ds.length - 1]).reduce((a, x) => a + sessionStats(x).vol, 0);
  const weeks = Array.from({ length: 8 }, (_, i) => { const ws = addDays(weekStart(t), -7 * (7 - i)), d = Array.from({ length: 7 }, (_, j) => addDays(ws, j)); return { ws, v: vol(d), n: S.sessions.filter(s => s.date >= ws && s.date <= d[6]).length }; });
  const wr = UI.dashR, wpts = wl.filter(x => wr >= 999 || x.date >= addDays(t, -wr)).map(x => ({ x: x.date, y: x.weight }));
  return { t, st, cur, w7, w30, n14, k7: av(l7, x => x.k), kP: av(prev7, x => x.k), p7: av(l7, x => x.p), pP: av(prev7, x => x.p), weeks, wpts };
}
function dDelta(v, dec = 1, unit = '', good = 1) {
  if (v == null || isNaN(v)) return '<span class="faint">—</span>';
  const z = Math.abs(v) < Math.pow(10, -dec) / 2, s = z ? '=' : v > 0 ? '▲' : '▼', c = z ? 'var(--tx2,#999)' : (v * good > 0 ? 'var(--lime)' : 'var(--amber)');
  return `<span style="color:${c};font-weight:700">${s} ${z ? '0' : (v > 0 ? '+' : '') + nf(v, dec)}${unit}</span>`;
}
function dashBars(items, target, o = {}) {
  const W = 340, H = o.h || 130, m = { l: 34, r: 8, t: 10, b: 20 }, mx = Math.max(target || 0, ...items.map(i => i.v), o.min || 1) * 1.15, bw = (W - m.l - m.r) / items.length, sy = v => H - m.b - v / mx * (H - m.t - m.b);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(o.label || 'Barras')}">`;
  [0, .5, 1].forEach(f => { const v = mx * f; s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${sy(v)}" y2="${sy(v)}"/><text x="${m.l - 5}" y="${sy(v) + 3.5}" text-anchor="end">${v >= 1000 ? nf(v / 1000, 1) + 'k' : nf(v, 0)}</text>`; });
  items.forEach((it, i) => { const x = m.l + i * bw + bw * .18, w = bw * .64, y = sy(it.v); s += `<rect x="${x}" y="${y}" width="${w}" height="${Math.max(H - m.b - y, 0)}" rx="3" fill="var(--lime)" opacity="${it.v ? (it.cur ? 1 : .75) : .15}"><title>${esc(it.tip || it.label)}</title></rect><text x="${x + w / 2}" y="${H - 6}" text-anchor="middle">${esc(it.label)}</text>`; });
  if (target) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${sy(target)}" y2="${sy(target)}" stroke="var(--amber)" stroke-dasharray="4 4" stroke-width="1.3"/><text x="${W - m.r}" y="${sy(target) - 4}" text-anchor="end" style="fill:var(--amber)">${esc(o.tl || 'objetivo')}</text>`;
  return s + '</svg>';
}
function homeDash() {
  const D = dashData(), st = D.st, tile = (tab, sub, l, v, d, s) => `<button data-act="tab" data-t="${tab}" data-s="${sub}" style="background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:10px;text-align:left;color:var(--tx);min-width:0"><div class="small muted">${l}</div><div class="num" style="font-size:22px;line-height:1.2">${v}</div><div class="small">${d}</div><div class="small faint">${s}</div></button>`;
  const dw7 = D.w7 != null ? D.cur - D.w7 : null, dw30 = D.w30 != null ? D.cur - D.w30 : null;
  const wk = D.weeks[7], wk0 = D.weeks[6], dvol = wk0.v ? (wk.v - wk0.v) / wk0.v * 100 : null;
  const kd = D.k7 != null && D.kP != null ? D.k7 - D.kP : null, pd = D.p7 != null && D.pP != null ? D.p7 - D.pP : null;
  const tiles = [
    tile('prog', 'cuerpo', 'Peso', nf(D.cur, 1) + ' kg', dDelta(dw7, 1, ' kg') + ' 7 d', dw30 == null ? 'sin dato 30 d' : 'en 30 d: ' + (dw30 > 0 ? '+' : '') + nf(dw30, 1) + ' kg'),
    tile('nutri', 'panel', 'Kcal media 7 d', D.k7 == null ? '—' : kcalFmt(D.k7), dDelta(D.k7 == null ? null : D.k7 - st.kcal, 0, '', 0) + ' vs obj.', kd == null ? '' : 'vs semana previa ' + (kd > 0 ? '+' : '') + kcalFmt(kd)),
    tile('nutri', 'panel', 'Proteína media', D.p7 == null ? '—' : D.p7 + ' g', dDelta(D.p7 == null ? null : D.p7 - st.p, 0, ' g') + ' vs obj.', pd == null ? '' : 'vs previa ' + (pd > 0 ? '+' : '') + pd + ' g'),
    tile('prog', 'cuerpo', 'Volumen semana', nf(wk.v / 1000, 1) + 'k kg', dDelta(dvol, 0, ' %') + ' vs anterior', wk.n + ' sesión(es)')
  ];
  const rb = [30, 90, 999].map(r => `<button class="btn sm ${UI.dashR === r ? 'primary' : 'ghost'}" data-act="dashR" data-r="${r}">${r === 999 ? 'Todo' : r + ' d'}</button>`).join('');
  const refs = [{ y: D.st.goalW || (S.profile.goals ? currentGoal() : 0), label: 'meta' }].filter(r => r.y);
  const wch = D.wpts.length > 1 ? lineChart(D.wpts, { label: 'Peso corporal', refs }) : `<div class="small muted" style="padding:14px 0">Registra al menos 2 pesos para ver la evolución.</div>`;
  const kb = D.n14.map(x => ({ v: x.k, label: String(isoDay(x.d).getDate()), cur: x.d === D.t, tip: fmtDate(x.d, { day: 'numeric', month: 'short' }) + ': ' + kcalFmt(x.k) + ' kcal · ' + Math.round(x.p) + ' g P' }));
  const pb = D.n14.map(x => ({ v: x.p, label: String(isoDay(x.d).getDate()), cur: x.d === D.t, tip: fmtDate(x.d, { day: 'numeric', month: 'short' }) + ': ' + Math.round(x.p) + ' g' }));
  const vb = D.weeks.map((w, i) => ({ v: w.v, label: fmtDate(w.ws, { day: 'numeric' }), cur: i === 7, tip: 'Semana del ' + fmtDate(w.ws, { day: 'numeric', month: 'short' }) + ': ' + nf(w.v, 0) + ' kg · ' + w.n + ' sesiones' }));
  const ct = (t, extra = '') => `<div class="ctitle" style="margin-top:14px"><h4 style="font-size:13px">${t}</h4>${extra}</div>`;
  return `<div class="card"><div class="ctitle"><h4>${icon('chart', 'sm')} Evolución y cambios</h4></div>
  <div class="grid2" style="gap:8px">${tiles.join('')}</div>
  ${ct('Peso corporal', `<div style="display:flex;gap:4px">${rb}</div>`)}${wch}
  ${ct('Calorías · 14 días')}${dashBars(kb, st.kcal, { label: 'Calorías diarias', tl: nf(st.kcal / 1000, 1) + 'k' })}
  ${ct('Proteína · 14 días')}${dashBars(pb, st.p, { label: 'Proteína diaria', tl: st.p + ' g' })}
  ${ct('Volumen semanal · 8 semanas')}${dashBars(vb, 0, { min: 1000, label: 'Volumen semanal' })}
  <div class="small faint" style="margin-top:8px">Las medias solo cuentan días con comidas registradas. ▲ verde = mejora hacia tu objetivo.</div></div>`;
}
const _homeV3 = V.home;
V.home = function () {
  const h = _homeV3(), mk = 'Tus indicadores', i = h.indexOf(mk); if (i < 0) return h;
  const j = h.indexOf('<div class="card', i + 10); let c = ''; try { c = homeDash(); } catch (e) { console.error(e); }
  return j < 0 ? h + c : h.slice(0, j) + c + h.slice(j);
};
