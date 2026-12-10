/* v-offdiet.js — registrar lo que comes fuera de la dieta (picoteo, bebidas, extras) */
const OFF_DEF = [
  // id, nombre, kcal, P, C, G, unidad {n,g}, flags [gluten,lactosa,chocolate], aviso
  ['o_olivas', 'Aceitunas / olivas (escurridas)', 145, 1, 3.8, 14, { n: 'ración (30 g)', g: 30 }],
  ['o_pat_bolsa', 'Patatas fritas de bolsa', 536, 6.5, 53, 33, { n: 'bolsa pequeña (45 g)', g: 45 }],
  ['o_pat_fritas', 'Patatas fritas (freidora / bar)', 312, 3.4, 41, 15, { n: 'ración (150 g)', g: 150 }],
  ['o_longaniza', 'Longaniza / butifarra / embutido curado', 340, 17, 1, 29, { n: 'ración (50 g)', g: 50 }, [], 'Los embutidos pueden llevar gluten o lactosa: mira la etiqueta.'],
  ['o_chorizo', 'Chorizo / fuet', 455, 24, 2, 38, { n: 'ración (40 g)', g: 40 }, [], 'Mira la etiqueta: puede llevar lactosa o gluten.'],
  ['o_jamon', 'Jamón serrano', 240, 30, 0, 13, { n: 'ración (50 g)', g: 50 }],
  ['o_queso', 'Queso curado', 400, 25, 0.5, 33, { n: 'ración (40 g)', g: 40 }, [0, 1, 0]],
  ['o_cocacola', 'Coca-Cola / refresco de cola', 42, 0, 10.6, 0, { n: 'lata (330 ml)', g: 330 }],
  ['o_cola_zero', 'Coca-Cola Zero / refresco sin azúcar', 0.5, 0, 0, 0, { n: 'lata (330 ml)', g: 330 }],
  ['o_refresco', 'Refresco de naranja / limón', 45, 0, 11, 0, { n: 'lata (330 ml)', g: 330 }],
  ['o_cerveza', 'Cerveza', 43, 0.5, 3.6, 0, { n: 'caña (200 ml)', g: 200 }, [1, 0, 0], 'La cerveza lleva gluten (alcohol: cuenta como calorías vacías).'],
  ['o_vino', 'Vino tinto / blanco', 85, 0.1, 2.6, 0, { n: 'copa (150 ml)', g: 150 }],
  ['o_pizza', 'Pizza', 270, 11, 33, 10, { n: 'ración (150 g)', g: 150 }, [1, 1, 0]],
  ['o_hamburguesa', 'Hamburguesa con pan (comida rápida)', 250, 13, 24, 11, { n: 'unidad (200 g)', g: 200 }, [1, 1, 0]],
  ['o_croquetas', 'Croquetas', 220, 7, 20, 12, { n: 'unidad (30 g)', g: 30 }, [1, 1, 0]],
  ['o_tortilla', 'Tortilla de patata', 190, 6, 15, 12, { n: 'ración (150 g)', g: 150 }],
  ['o_bocata', 'Pan blanco / bocadillo (solo pan)', 270, 9, 55, 1.2, { n: 'barra pequeña (80 g)', g: 80 }, [1, 0, 0]],
  ['o_croissant', 'Croissant', 400, 8, 45, 21, { n: 'unidad (60 g)', g: 60 }, [1, 1, 0]],
  ['o_galletas', 'Galletas', 450, 6, 70, 16, { n: 'ración (30 g)', g: 30 }, [1, 0, 0]],
  ['o_donut', 'Dónut / bollería', 420, 5, 50, 22, { n: 'unidad (60 g)', g: 60 }, [1, 1, 0]],
  ['o_helado', 'Helado', 207, 3.5, 24, 11, { n: 'bola (60 g)', g: 60 }, [0, 1, 0]],
  ['o_chocolate', 'Chocolate', 540, 6, 55, 32, { n: 'onza (10 g)', g: 10 }, [0, 1, 1]],
  ['o_cacahuete_s', 'Cacahuetes fritos con sal', 600, 26, 12, 50, { n: 'puñado (30 g)', g: 30 }],
  ['o_mayo', 'Mayonesa / salsas', 680, 1, 1, 75, { n: 'cucharada (15 g)', g: 15 }],
  ['o_kechup', 'Kétchup', 100, 1, 25, 0, { n: 'cucharada (15 g)', g: 15 }]
];
OFF_DEF.forEach(d => { if (!FOODS.some(f => f.id === d[0])) FOODS.push(F(d[0], d[1], 'Fuera de dieta', d[2], d[3], d[4], d[5], { unit: d[6], off: true, flags: { gluten: !!(d[7] && d[7][0]), lactose: !!(d[7] && d[7][1]), chocolate: !!(d[7] && d[7][2]) }, warn: d[8] || '' })); });

const offMeal = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 10 ? 'desayuno' : h < 12.5 ? 'media' : h < 16 ? 'comida' : h < 19.5 ? 'merienda' : 'cena'; };
const offEntries = d => dayEntries(d).filter(e => e.off);
function offCard() {
  const d = nDate(), es = offEntries(d), t = es.reduce((a, e) => { const m = entryM(e); return { k: a.k + m.k, p: a.p + m.p, c: a.c + m.c, f: a.f + m.f }; }, { k: 0, p: 0, c: 0, f: 0 });
  const tot = dayTotals(d), over = tot.k - S.settings.kcal;
  return `<div class="card"><div class="ctitle"><div><h4>Fuera de dieta</h4><div class="small muted">${es.length ? `${es.length} cosa(s) · ${kcalFmt(t.k)} kcal · P ${nf(t.p, 0)} · C ${nf(t.c, 0)} · G ${nf(t.f, 0)}` : 'Picoteo, bebidas, extras…'}</div></div><div class="row" style="gap:6px"><button class="btn sm" data-act="offPhoto">${icon('camera', 'sm')} Foto</button><button class="btn sm primary" data-act="offOpen">${icon('plus', 'sm')} Registrar</button></div></div>${es.length && over > 0 ? `<div class="small amber" style="margin-top:6px">Hoy llevas ${kcalFmt(over)} kcal por encima del objetivo. No pasa nada: ajusta la cena o el día siguiente.</div>` : ''}</div>`;
}
const _nDiary = nDiary;
nDiary = function () { const h = _nDiary(), k = '<div class="sp12"></div>', i = h.indexOf(k); return i < 0 ? offCard() + h : h.slice(0, i + k.length) + offCard() + h.slice(i + k.length); };

ACT.offOpen = () => {
  let meal = offMeal(), q = '', added = [];
  const m = openSheet('', {});
  const list = () => { const fs = allFoods().filter(f => f.off && (!q || f.n.toLowerCase().includes(q.toLowerCase()))); return fs.map(f => `<button class="li" data-id="${f.id}"><div class="grow"><div class="t">${esc(f.n)}${foodFlags(f).length ? ` <span class="tag-al">⚠ ${esc(foodFlags(f).join(', '))}</span>` : ''}</div><div class="s">${f.unit ? esc(f.unit.n) + ' · ' : ''}${kcalFmt(f.k)} kcal/100 g</div></div>${icon('plus', 'sm')}</button>`).join('') || `<div class="empty">No está en la lista.</div><button class="btn primary block" data-k="manual" style="margin-top:8px">${icon('plus', 'sm')} Añadir «${esc(q)}» a mano</button>`; };
  const draw = () => {
    m.el.innerHTML = `<div class="grab"></div><div class="row sb"><h2 style="margin:0">Fuera de dieta</h2><button class="ibtn sm" data-k="x" aria-label="Cerrar">${icon('x', 'sm')}</button></div><div class="small muted" style="margin:6px 0">Se anota en el diario de ${esc(fmtDate(nDate()))} y cuenta en tus calorías.</div>
    <div class="seg" style="margin:8px 0">${MEALS.map(([k, n]) => `<button class="${meal === k ? 'on' : ''}" data-meal="${k}">${n}</button>`).join('')}</div>
    ${added.length ? `<div class="hint small" style="margin-bottom:8px">Añadido: ${added.map(a => esc(a)).join(' · ')}</div>` : ''}
    <div class="field"><input id="offq" placeholder="Buscar (olivas, cerveza, pizza…)" value="${esc(q)}" autocomplete="off"></div>
    <button class="btn primary block" data-k="photo" style="margin-bottom:8px">${icon('camera', 'sm')} Foto del envase o de la comida</button><button class="btn block" data-k="manual" style="margin-bottom:8px">${icon('edit', 'sm')} Otro (manual): nombre y calorías</button>
    <div class="list" id="offl">${list()}</div>`;
    const inp = m.el.querySelector('#offq'); inp.addEventListener('input', e => { q = e.target.value; m.el.querySelector('#offl').innerHTML = list(); });
  };
  m.el.addEventListener('click', async e => {
    if (e.target.closest('[data-k="x"]')) { m.close(); render(); return; }
    const mb = e.target.closest('[data-meal]'); if (mb) { meal = mb.dataset.meal; draw(); return; }
    if (e.target.closest('[data-k="photo"]')) { m.close(); ACT.offPhoto(); return; }
    if (e.target.closest('[data-k="manual"]')) {
      const r = await formDlg({ title: 'Otro alimento o bebida', submit: 'Añadir', note: 'Pon lo que has comido en total (la etiqueta o una estimación). Los macros son opcionales.', fields: [{ name: 'n', label: 'Nombre', value: q, required: true, wide: true }, { name: 'g', label: 'Cantidad (g o ml)', type: 'number', unit: 'g', value: 100, min: 1, max: 3000, required: true }, { name: 'k', label: 'Calorías totales', type: 'number', unit: 'kcal', min: 0, max: 5000, required: true }, { name: 'p', label: 'Proteínas', type: 'number', unit: 'g', min: 0, max: 300 }, { name: 'c', label: 'Hidratos', type: 'number', unit: 'g', min: 0, max: 500 }, { name: 'f', label: 'Grasas', type: 'number', unit: 'g', min: 0, max: 300 }] });
      if (!r) return; const per = v => (v || 0) / r.g * 100;
      const food = { id: 'c_' + uid(), n: r.n, cat: 'Fuera de dieta', k: per(r.k), p: per(r.p), c: per(r.c), f: per(r.f), al: [], warn: '', unit: null, flags: { gluten: false, lactose: false, chocolate: false }, approx: true, custom: true, off: true };
      S.customFoods.push(food); Store.touch('core'); logFood(nDate(), meal, food, r.g, true); added.push(`${r.n} ${kcalFmt(r.k)} kcal`); draw(); return;
    }
    const b = e.target.closest('[data-id]'); if (!b) return; const f = foodMapNow()[b.dataset.id]; if (!f) return;
    const g = await askGrams(f); if (!g) return;
    logFood(nDate(), meal, f, g, true); added.push(`${f.n.replace(/ \(.*\)/, '')} ${kcalFmt(f.k * g / 100)} kcal`); toast('Anotado', 'ok'); draw();
  });
  draw();
};
