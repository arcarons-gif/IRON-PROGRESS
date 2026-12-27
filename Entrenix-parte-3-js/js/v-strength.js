/* v-strength.js — índice de fuerza: cuánto has mejorado frente a tu primer registro en cada ejercicio con carga (sin comparar con otras personas) */
(() => {
  function compute() {
    const ids = new Set(); (S.sessions || []).forEach(s => s.exercises.forEach(e => ids.add(e.exId)));
    const per = []; // {ex, first, best, hist:[{date,val}]}
    ids.forEach(id => {
      const ex = exOf(id); if (!ex) return; const H = exerciseHistory(id); if (H.length < 2) return;
      const pts = H.map(h => { let v = 0; h.sets.forEach(s => { const e = e1rm(ex, s, h.bw); if (e && e > v) v = e; }); return { date: h.date, val: v }; }).filter(p => p.val > 0);
      if (pts.length < 2) return; per.push({ ex, pts, first: pts[0].val, best: Math.max(...pts.map(p => p.val)) });
    });
    if (!per.length) return null;
    const dates = [...new Set(per.flatMap(p => p.pts.map(x => x.date)))].sort();
    const series = dates.map(d => {
      const vals = per.map(p => { const done = p.pts.filter(x => x.date <= d); if (!done.length) return null; return Math.max(...done.map(x => x.val)) / p.first * 100; }).filter(v => v != null);
      return { x: d, y: vals.reduce((a, b) => a + b, 0) / vals.length };
    });
    const rows = per.map(p => ({ n: p.ex.n, pct: (p.best / p.first - 1) * 100, first: p.first, best: p.best })).sort((a, b) => b.pct - a.pct);
    return { index: series[series.length - 1].y, series, rows, n: per.length };
  }
  const _pg = V.prog;
  V.prog = function () {
    const h = _pg.apply(this, arguments);
    try {
      if (UI.sub.prog !== 'fuerza') return h;
      const c = compute(); let i = h.indexOf('<div class="card'), j = h.indexOf('<details class="acc"'); if (j >= 0 && (i < 0 || j < i)) i = j; if (i < 0) i = Math.max(0, h.lastIndexOf('</div>'));
      let card;
      if (!c) card = `<div class="card"><h4>💪 Índice de fuerza</h4><p class="small muted" style="margin-top:6px">Necesito al menos 2 sesiones con carga del mismo ejercicio para medir tu progreso. Se calcula con tu fuerza máxima estimada (1RM) frente a tu primer registro.</p></div>`;
      else {
        const d = c.index - 100, top = c.rows.slice(0, 4);
        card = `<div class="card"><div class="ctitle"><h4>💪 Índice de fuerza</h4></div><div class="row" style="align-items:baseline;gap:10px"><div style="font-size:34px;font-weight:800">${nf(c.index, 0)}</div><div class="small muted">${d >= 0 ? '+' : ''}${nf(d, 1)} % frente a tu primer registro (100) · ${c.n} ejercicios</div></div>
        ${c.series.length > 1 ? lineChart(c.series, { label: 'Índice de fuerza', dec: 0 }) : ''}
        <div class="small faint" style="margin:6px 0">Mayor mejora:</div>${top.map(r => `<div class="kv"><span>${esc(r.n)}</span><b>${r.pct >= 0 ? '+' : ''}${nf(r.pct, 0)} %</b></div>`).join('')}
        <div class="small faint" style="margin-top:6px">Compara solo contigo mismo: es la media de cuánto ha subido tu 1RM estimado en cada ejercicio.</div></div>`;
      }
      return h.slice(0, i) + card + h.slice(i);
    } catch (e) { return h; }
  };
  window.StrengthIndex = { compute };
})();
