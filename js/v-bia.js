/* v-bia.js — composición corporal (báscula de impedancia, p. ej. Arboleaf) en Progreso → Cuerpo */
const BIA = [
  ['fat', '% grasa', '%', 1, 'bajar'], ['muscleKg', 'Masa muscular', 'kg', 1, 'subir'], ['leanKg', 'Peso sin grasa', 'kg', 1, 'subir'],
  ['musclePct', 'Músculo esquelético', '%', 1, 'subir'], ['water', 'Agua corporal', '%', 1, ''], ['visceral', 'Grasa visceral', '', 0, 'bajar'],
  ['subcut', 'Grasa subcutánea', '%', 1, 'bajar'], ['protein', 'Proteína', '%', 1, ''], ['bone', 'Masa ósea', 'kg', 2, ''], ['bmr', 'TMB', 'kcal', 0, ''], ['bmi', 'IMC', '', 1, '']
];
UI.biaK = UI.biaK || 'fat';
const biaSeries = k => S.body.filter(b => b[k] != null).sort((a, b) => a.date < b.date ? -1 : 1).map(b => ({ x: b.date, y: b[k] }));
ACT.biaSel = el => { UI.biaK = el.dataset.k; render(); };
function biaCard() {
  const has = S.body.some(b => BIA.some(r => r[0] !== 'fat' && b[r[0]] != null) || b.fat != null);
  const sel = BIA.find(r => r[0] === UI.biaK) || BIA[0], pts = biaSeries(sel[0]);
  const lastOf = k => { const a = biaSeries(k); return a.length ? a[a.length - 1] : null; };
  const delta = k => { const a = biaSeries(k); if (a.length < 2) return null; return a[a.length - 1].y - a[a.length - 2].y; };
  const dec = r => r[3], fmt = (r, v) => nf(v, dec(r)) + (r[2] ? ' ' + r[2] : '');
  const dcol = (r, d) => !d || !r[4] ? '' : ((r[4] === 'subir') === (d > 0) ? 'var(--lime)' : 'var(--amber)');
  const tiles = ['fat', 'muscleKg', 'leanKg', 'water'].map(k => { const r = BIA.find(x => x[0] === k), l = lastOf(k), d = delta(k); return `<button data-act="biaSel" data-k="${k}" style="background:var(--card2);border:1px solid ${UI.biaK === k ? 'var(--lime)' : 'var(--line)'};border-radius:14px;padding:10px;text-align:left;color:var(--tx);min-width:0"><div class="small muted">${r[1]}</div><div class="num" style="font-size:22px">${l ? fmt(r, l.y) : '—'}</div><div class="small" style="color:${dcol(r, d)}">${d == null ? '<span class="faint">1 medición</span>' : (d > 0 ? '▲ +' : d < 0 ? '▼ ' : '= ') + nf(d, dec(r)) + ' vs anterior'}</div></button>`; }).join('');
  const chips = BIA.map(r => `<button class="${UI.biaK === r[0] ? 'on' : ''}" data-act="biaSel" data-k="${r[0]}">${r[1]}</button>`).join('');
  const rows = BIA.filter(r => biaSeries(r[0]).length).map(r => { const a = biaSeries(r[0]), f = a[0].y, l = a[a.length - 1].y, d = l - f; return `<tr><td>${r[1]}</td><td>${nf(f, dec(r))}</td><td><b>${nf(l, dec(r))}</b> ${r[2]}</td><td style="color:${dcol(r, d)}">${d >= 0 ? '+' : ''}${nf(d, dec(r))}</td></tr>`; }).join('');
  const seed = !S.settings.biaSeedDone && !S.body.some(b => b.date === '2026-12-12' && b.muscleKg != null) ? `<div class="hint small" style="margin-bottom:10px">Tienes una medición de la báscula del 12/12/2026 (63,6 kg · 9,4 % grasa · 54,7 kg músculo). <button class="btn sm primary" data-act="biaSeed">Cargarla</button> <button class="btn sm ghost" data-act="biaSkip">No</button></div>` : '';
  return `<div class="card"><div class="ctitle"><h4>${icon('chart', 'sm')} Composición corporal</h4></div>${seed}
  <div class="small muted" style="margin-bottom:8px">Datos de báscula de impedancia: orientativos, útiles para ver tendencias. Mídete a la misma hora y en las mismas condiciones.</div>
  <button class="btn primary block" data-act="addBia">${icon('plus', 'sm')} Registrar medición de báscula</button><div class="sp12"></div>
  ${has ? `<div class="grid2" style="gap:8px">${tiles}</div><div class="seg" style="margin-top:12px;overflow-x:auto">${chips}</div>
  <div style="margin-top:8px"><div class="small muted">${esc(sel[1])}${sel[2] ? ' (' + sel[2] + ')' : ''}</div>${pts.length > 1 ? lineChart(pts, { label: sel[1], dec: dec(sel) }) : `<div class="small muted" style="padding:12px 0">${pts.length ? 'Solo hay 1 medición: registra otra para ver la evolución.' : 'Sin datos de esta medida todavía.'}</div>`}</div>
  ${rows ? `<table class="tbl" style="margin-top:8px"><tr><th></th><th>Inicial</th><th>Actual</th><th>Cambio</th></tr>${rows}</table>` : ''}` : `<div class="empty" style="margin:0">${icon('chart')}<div>Aún no hay mediciones de composición corporal.</div></div>`}</div>`;
}
async function biaForm(vals) {
  const f = (name, label, unit, min, max) => ({ name, label, unit, type: 'number', value: vals[name], min, max });
  return formDlg({ title: 'Medición de báscula', note: 'Copia los valores de tu app de báscula. Todo es opcional salvo la fecha.', fields: [{ name: 'date', label: 'Fecha', type: 'date', value: vals.date, required: true, max: today() }, f('weight', 'Peso', 'kg', 30, 250), f('fat', '% grasa', '%', 1, 60), f('muscleKg', 'Masa muscular', 'kg', 10, 120), f('leanKg', 'Peso sin grasa', 'kg', 20, 150), f('musclePct', 'Músculo esquelético', '%', 10, 80), f('water', 'Agua corporal', '%', 20, 85), f('visceral', 'Grasa visceral', '', 1, 40), f('subcut', 'Grasa subcutánea', '%', 1, 60), f('protein', 'Proteína', '%', 5, 40), f('bone', 'Masa ósea', 'kg', 0.5, 8), f('bmr', 'TMB', 'kcal', 800, 3500), f('bmi', 'IMC', '', 10, 60)] });
}
function biaSave(r) {
  let e = S.body.find(x => x.date === r.date); if (!e) { e = { id: uid(), date: r.date }; S.body.push(e); }
  ['weight', 'fat', 'muscleKg', 'leanKg', 'musclePct', 'water', 'visceral', 'subcut', 'protein', 'bone', 'bmr', 'bmi'].forEach(k => { if (r[k] != null) e[k] = r[k]; });
  if (r.fat != null) e.fatSrc = 'Báscula de impedancia'; delete e.src; Store.touch('body');
}
ACT.addBia = async () => { const r = await biaForm({ date: today() }); if (!r) return; if (!['weight', 'fat', 'muscleKg', 'leanKg', 'musclePct', 'water', 'visceral', 'subcut', 'protein', 'bone', 'bmr', 'bmi'].some(k => r[k] != null)) { toast('Introduce al menos un valor', 'err'); return; } biaSave(r); toast('Medición guardada', 'ok'); render(); };
ACT.biaSeed = () => { biaSave({ date: '2026-12-12', weight: 63.6, fat: 9.4, muscleKg: 54.7, leanKg: 57.7, musclePct: 58.6, water: 65.5, visceral: 2, subcut: 8.5, protein: 20.6, bone: 2.89, bmr: 1614, bmi: 19.2 }); S.settings.biaSeedDone = true; Store.touch('core'); toast('Medición cargada', 'ok'); render(); };
ACT.biaSkip = () => { S.settings.biaSeedDone = true; Store.touch('core'); render(); };
const _pBodyBia = pBody;
pBody = function () { const h = _pBodyBia(); let c = ''; try { c = biaCard(); } catch (e) { console.error(e); } return c + h; };
