/* v-cocido.js — caldo de cocido casero: alimento, menú, plan y lista de la compra */
[['caldo_cocido', 'Caldo de cocido casero', 20, 1.4, 0.6, 1.3, { n: 'cuenco (300 ml)', g: 300 }, 'Estimado para tu olla: ≈7 L de agua, 30 g de llard y sin desgrasar (15-28 kcal por 100 ml según la grasa). Si lo desgrasas, baja a unas 10-12 kcal. La pilota Bonpreu es sin gluten según su web, pero puede llevar trazas de leche.'],
 ['carne_cocido', 'Carne y huesos con carne del cocido (cocida)', 190, 21, 1, 11, { n: 'ración (150 g)', g: 150 }, 'Mezcla media de pollo, cerdo y ternera cocidos. La pilota Bonpreu es sin gluten según su web, pero puede llevar trazas de leche.'],
 ['bp_pilota_caldo', 'Bonpreu Pilota pel caldo (albóndigas para caldo)', 179, 18, 1.9, 11, { n: 'pilota (≈125 g)', g: 125 }, 'Datos de la web de Bonpreu: sin gluten, lleva huevo y sulfitos, y puede contener leche (trazas). Peso de cada pilota aproximado (500 g en 4 piezas).'],
 ['verd_cocido', 'Verduras y patata del cocido', 45, 1.2, 8.5, 0.3, { n: 'ración (200 g)', g: 200 }, '']
].forEach(d => { if (!FOODS.some(f => f.id === d[0])) FOODS.push(F(d[0], d[1], 'Platos caseros', d[2], d[3], d[4], d[5], { unit: d[6], home: d[0] !== 'bp_pilota_caldo', approx: d[0] !== 'bp_pilota_caldo', warn: d[7] })); });

const COCIDO_ING = [
  ['Cuixetes de pollastre (Bonpreu de l’Era)', '0,505 kg', 4.42],
  ['Ossos d’espinada de porc (Bonpreu)', '0,614 kg', 4.91],
  ['Os de cap de mort de vedella (Bonpreu de l’Era)', '0,400 kg', 3.45],
  ['Pilota pel caldo (Bonpreu, porc i vedella)', '0,500 kg', 5.35],
  ['Ossos blancs i ossos de pernil de porc (2 envasos)', 'preu no llegible', null],
  ['Bossa de verdures per al brou (La Collita: pastanaga, api, porro, patata…)', '', null]
];
const cocidoCfg = () => S.settings.caldo || (S.settings.caldo = { on: false, ml: 300, meal: 'cena' });
function cocidoApply(on) {
  const c = cocidoCfg(); c.on = on; const b = menuBase();
  const drop = a => a.filter(p => p.fid !== 'caldo_cocido');
  MEALS.forEach(([k]) => { b[k] = drop(b[k] || []); });
  Object.keys(S.planner).forEach(d => { if (d >= today()) MEALS.forEach(([k]) => { if (S.planner[d] && S.planner[d][k]) S.planner[d][k] = drop(S.planner[d][k]); }); });
  if (on) {
    b[c.meal].unshift({ fid: 'caldo_cocido', g: c.ml });
    Object.keys(S.planner).forEach(d => { if (d >= today() && S.planner[d] && (S.planner[d][c.meal] || []).length) S.planner[d][c.meal].unshift({ fid: 'caldo_cocido', g: c.ml }); });
  }
  Store.touch('core');
}
ACT.cocidoOn = async () => {
  const r = await formDlg({ title: 'Caldo de cocido en el menú', submit: 'Añadir', note: 'Lo añado al principio de esa comida en tu menú base y en el plan desde hoy. Cuenta poco (≈60 kcal por cuenco de 300 ml).', fields: [{ name: 'meal', label: 'Comida', type: 'select', value: cocidoCfg().meal, options: MEALS.map(m => ({ v: m[0], l: m[1] })) }, { name: 'ml', label: 'Cantidad', unit: 'ml', type: 'number', value: cocidoCfg().ml, min: 100, max: 1000, required: true }] });
  if (!r) return; const c = cocidoCfg(); c.meal = r.meal; c.ml = r.ml; cocidoApply(true); toast('Caldo añadido al menú', 'ok'); render();
};
ACT.cocidoOff = () => { cocidoApply(false); toast('Caldo quitado del menú', 'ok'); render(); };
function cocidoCard() {
  const c = cocidoCfg(), f = foodMapNow().caldo_cocido, t = f.k * c.ml / 100;
  return `<div class="card"><div class="ctitle"><h4>Caldo de cocido</h4>${c.on ? `<button class="btn sm danger" data-act="cocidoOff">Quitar</button>` : `<button class="btn sm primary" data-act="cocidoOn">${icon('plus', 'sm')} Añadir al menú</button>`}</div>
  <div class="small muted" style="margin-top:6px">${c.on ? `En ${mealName(c.meal).toLowerCase()}: ${nf(c.ml, 0)} ml ≈ ${kcalFmt(t)} kcal.` : 'Tu caldo casero (pollo, cerdo, ternera y verduras), a unas 20 kcal por 100 ml.'}</div>
  <div class="small faint" style="margin-top:6px">Estimado para tu olla (≈7 L, 30 g de llard, sin desgrasar). La pilota Bonpreu es sin gluten, pero puede llevar trazas de leche.</div></div>`;
}
/* el generador de menús incluye el caldo en la comida elegida */
const _genDay = genDay;
genDay = function (date, dIdx) {
  const r = _genDay(date, dIdx), c = cocidoCfg();
  if (c.on && r.items[c.meal]) { r.items[c.meal].unshift({ fid: 'caldo_cocido', g: c.ml }); r.total = itemsTotals(MEALS.flatMap(([m]) => r.items[m])); }
  return r;
};
const _nNut2 = nNutritionist;
nNutritionist = function () { const h = _nNut2(), i = h.indexOf('<div class="pill-tabs">'); return i < 0 ? cocidoCard() + h : h.slice(0, i) + cocidoCard() + h.slice(i); };
/* lista de la compra: el caldo no se compra; aparece la tanda de ingredientes del cocido */
const _nShop = nShop;
nShop = function () {
  const h = _nShop(); if (!cocidoCfg().on) return h;
  const tot = COCIDO_ING.reduce((a, x) => a + (x[2] || 0), 0);
  const card = `<div class="card"><h4>Para el cocido (si lo haces esta semana)</h4><div class="list" style="margin-top:6px">${COCIDO_ING.map(x => `<div class="li"><div class="grow"><div class="t">${x[0]}</div><div class="s">${x[1]}</div></div><b>${x[2] ? nf(x[2], 2) + ' €' : '—'}</b></div>`).join('')}</div><div class="small muted" style="margin-top:6px">≈ ${nf(tot, 2)} € sin contar lo que no tiene precio. Lista tomada de tus fotos del cocido de ayer.</div></div>`;
  const k = h.indexOf('<div class="card hero">'); return k < 0 ? h + card : h.slice(0, k) + card + h.slice(k);
};
