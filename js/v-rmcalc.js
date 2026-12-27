/* v-rmcalc.js — calculadora de 1RM y porcentajes de carga */
(() => {
  const FORM = { epley: (w, r) => w * (1 + r / 30), brzycki: (w, r) => r >= 37 ? null : w * 36 / (37 - r) };
  ACT.rmCalc = () => {
    const m = openSheet(`<h2>🧮 Calculadora de 1RM</h2><p class="small muted">Estima tu repetición máxima a partir de una serie. Es más fiable con 2-10 repeticiones.</p>
    <div class="grid2" style="gap:8px"><div class="field"><label>Peso (kg)</label><input id="rmw" type="number" inputmode="decimal" placeholder="80"></div><div class="field"><label>Repeticiones</label><input id="rmr" type="number" inputmode="numeric" placeholder="6"></div></div>
    <div id="rmo" class="small muted" style="margin-top:8px">Introduce peso y repeticiones.</div>`);
    const w = m.el.querySelector('#rmw'), r = m.el.querySelector('#rmr'), o = m.el.querySelector('#rmo');
    const go = () => {
      const W = parseFloat(String(w.value).replace(',', '.')), R = parseInt(r.value, 10);
      if (!(W > 0) || !(R >= 1) || R > 30) { o.innerHTML = 'Introduce peso y repeticiones (1-30).'; return; }
      const a = FORM.epley(W, R), b = FORM.brzycki(W, R), rm = b ? (a + b) / 2 : a;
      const rows = [100, 95, 90, 85, 80, 75, 70, 65, 60].map(p => `<div class="kv"><span>${p} %</span><b>${nf(Math.round(rm * p / 100 * 2) / 2, 1)} kg</b></div>`).join('');
      o.innerHTML = `<div class="card" style="margin:0"><div class="small muted">1RM estimado</div><div style="font-size:32px;font-weight:800">${nf(rm, 1)} kg</div><div class="small faint">Media de Epley (${nf(a, 1)}) y Brzycki (${b ? nf(b, 1) : '—'}). Con más de 10 repeticiones la estimación pierde precisión.</div></div><h4 style="margin:12px 0 4px">Cargas por porcentaje</h4>${rows}`;
    };
    w.addEventListener('input', go); r.addEventListener('input', go);
  };
  const _hh = V.train;
  V.train = function () {
    const h = _hh.apply(this, arguments);
    try { const k = 'data-act="plates">'; const i = h.indexOf(k); if (i < 0) return h; const j = h.indexOf('</button>', i); return h.slice(0, j + 9) + '<button class="btn grow" data-act="rmCalc">🧮 1RM</button>' + h.slice(j + 9); } catch (e) { return h; }
  };
})();
