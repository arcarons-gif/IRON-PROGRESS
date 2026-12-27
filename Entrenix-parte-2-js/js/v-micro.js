/* v-micro.js — Detalle nutricional (fibra, azúcares, sodio, minerales, vitaminas) con «desconocido» en vez de cero */
(function () {
  if (typeof Nutrients === 'undefined' || typeof V === 'undefined') return;
  const LBL = { fiber: ['Fibra', 'g', 30], sugar: ['Azúcares', 'g', null], saturatedFat: ['Grasa saturada', 'g', null], cholesterol: ['Colesterol (alimentario)', 'mg', null], sodium: ['Sodio', 'mg', null], potassium: ['Potasio', 'mg', null], calcium: ['Calcio', 'mg', null], iron: ['Hierro', 'mg', null], magnesium: ['Magnesio', 'mg', null], vitaminC: ['Vitamina C', 'mg', null], vitaminD: ['Vitamina D', 'µg', null] };
  const KEYS = Object.keys(LBL);
  /* referencias de etiquetado de la UE (VRN) y límites orientativos; NO son recomendaciones personales */
  const REF = { fiber: [25, 'min'], potassium: [2000, 'min'], calcium: [800, 'min'], iron: [14, 'min'], magnesium: [375, 'min'], vitaminC: [80, 'min'], vitaminD: [5, 'min'], saturatedFat: [20, 'max'], sodium: [2000, 'max'] };
  const pct = (k, v) => { const r = REF[k]; if (!r || !(v >= 0)) return ''; const p = Math.round(v / r[0] * 100); return ` <span class="small faint">· ${p} % ${r[1] === 'max' ? 'del límite' : 'de la referencia'}</span>`; };
  function rows(d) {
    const ents = dayEntries(d).filter(e => e && e.g > 0).map(e => ({ grams: e.g, per100g: Object.fromEntries(KEYS.map(k => [k, e.per && e.per.mic ? e.per.mic[k] : undefined])) }));
    return { n: ents.length, t: Nutrients.totals(ents) };
  }
  const fmt = (v, u) => (v >= 100 ? Math.round(v) : v >= 10 ? v.toFixed(0) : v.toFixed(1)) + ' ' + u;
  function card(d) {
    const { n, t } = rows(d); if (!n) return '';
    const body = KEYS.map(k => {
      const r = t[k], l = LBL[k]; let val, note = '';
      if (r.knownEntries === 0) { val = '<span class="faint">desconocido</span>'; }
      else if (r.complete) val = `<b>${fmt(r.knownTotal, l[1])}</b>${pct(k, r.knownTotal)}`;
      else { val = `<b>≥ ${fmt(r.knownTotal, l[1])}</b>${pct(k, r.knownTotal)}`; note = `<div class="small faint">parcial: faltan datos en ${r.missingEntries} de ${r.knownEntries + r.missingEntries} alimentos</div>`; }
      return `<div style="padding:7px 0;border-bottom:1px solid var(--line)"><div class="row sb"><span>${l[0]}</span><span>${val}</span></div>${note}</div>`;
    }).join('');
    return accHtml('micro', '🔬 Detalle nutricional', 'Fibra, azúcares, sodio, minerales y vitaminas', `<div class="small muted" style="margin-bottom:6px">Solo suma lo que viene informado en cada alimento; lo que falta no se cuenta como cero. Son datos orientativos, no un diagnóstico. Los porcentajes usan valores de referencia de etiquetado de la UE para un adulto, no una recomendación personal.</div>${body}`, false);
  }
  const _nut = V.nutri;
  V.nutri = function () {
    const h = _nut.apply(this, arguments);
    try { if ((UI.sub.nutri || 'comer') !== 'comer') return h; const c = card(cDay()); if (!c) return h; const i = h.lastIndexOf('<details class="acc"'); return i < 0 ? h.replace(/<\/div>\s*$/, c + '</div>') : h.slice(0, i) + c + h.slice(i); } catch (e) { return h; }
  };
})();
