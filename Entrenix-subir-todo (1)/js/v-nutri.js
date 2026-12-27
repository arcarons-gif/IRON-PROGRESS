/* v-nutri.js — nutrición: diario, alimentos, recetas, plan semanal, lista de la compra */
const allFoods = () => Object.values(foodMapNow());
const nDate = () => UI.nDate || (UI.nDate = today());
const favs = () => S.settings.favs || (S.settings.favs = []);
const mealName = k => (MEALS.find(m => m[0] === k) || [0, k])[1];
const kcalFmt = n => nf(n, 0);
const allergenNote = `<div class="hint warn small"><b>Sin gluten · sin lactosa · sin chocolate.</b> Revisa siempre las etiquetas y la posible contaminación cruzada (avena, embutidos, bebidas vegetales, proteínas y cremas). Los valores de la base son aproximados: introduce los de tu etiqueta cuando los tengas.</div>`;

V.nutri = function () {
  let h = `<div class="screen"><div class="head"><div><div class="sub">Objetivo ${nf(S.settings.kcal, 0)} kcal · ${S.settings.p} P · ${S.settings.c} C · ${S.settings.f} G</div><h1>Nutrición</h1></div></div>`;
  h += subTabs('nutri', [['diario', 'Diario'], ['nutri', 'Nutricionista'], ['menus', 'Menús'], ['alimentos', 'Alimentos'], ['recetas', 'Comidas y recetas'], ['plan', 'Plan semanal'], ['compra', 'Compra']]);
  const s = UI.sub.nutri;
  return h + (s === 'diario' ? nDiary() : s === 'nutri' ? nNutritionist() : s === 'menus' ? nMenus() : s === 'alimentos' ? nFoods() : s === 'recetas' ? nRecipes() : s === 'plan' ? nPlan() : nShop()) + '</div>';
};
function macroBadges(m) { return `<span class="chip">${kcalFmt(m.k)} kcal</span><span class="chip">P ${nf(m.p, 0)}</span><span class="chip">C ${nf(m.c, 0)}</span><span class="chip">G ${nf(m.f, 0)}</span>`; }

/* ---------- diario ---------- */
function nDiary() {
  const d = nDate(), tot = dayTotals(d), st = S.settings, dl = S.daily[d] || {};
  let h = `<div class="row sb" style="margin-bottom:12px"><button class="ibtn" data-act="nDay" data-d="-1" aria-label="Día anterior">${icon('chevl')}</button><button class="btn ghost" data-act="nToday"><b class="num" style="font-size:20px;text-transform:uppercase">${d === today() ? 'Hoy' : esc(fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' }))}</b></button><button class="ibtn" data-act="nDay" data-d="1" aria-label="Día siguiente">${icon('chev')}</button></div>`;
  const rem = { k: st.kcal - tot.k, p: st.p - tot.p, c: st.c - tot.c, f: st.f - tot.f };
  h += `<div class="card hero"><div class="row" style="gap:16px">${ring(st.kcal ? tot.k / st.kcal * 100 : 0, 120, 12, `<div class="num" style="font-size:28px;line-height:1">${kcalFmt(tot.k)}</div><div class="small faint">de ${kcalFmt(st.kcal)}</div>`)}<div class="grow col" style="gap:10px">${macroBar('Proteínas', tot.p, st.p, 'blue')}${macroBar('Carbohidratos', tot.c, st.c, 'amber')}${macroBar('Grasas', tot.f, st.f, 'red')}</div></div>
  <div class="grid2" style="margin-top:14px;gap:8px"><div class="card flat" style="padding:10px"><div class="small muted">Pendientes</div><b class="num" style="font-size:22px;${rem.k < 0 ? 'color:var(--amber)' : ''}">${rem.k >= 0 ? kcalFmt(rem.k) : '+' + kcalFmt(-rem.k)} kcal</b></div><div class="card flat" style="padding:10px"><div class="small muted">P · C · G pendientes</div><b class="num" style="font-size:20px">${nf(Math.max(0, rem.p), 0)} · ${nf(Math.max(0, rem.c), 0)} · ${nf(Math.max(0, rem.f), 0)} g</b></div></div></div>`;
  h += allergenNote + '<div class="sp12"></div>';
  MEALS.forEach(([k, name]) => {
    const es = dayEntries(d).filter(e => e.meal === k), mt = es.reduce((a, e) => { const m = entryM(e); return { k: a.k + m.k, p: a.p + m.p, c: a.c + m.c, f: a.f + m.f }; }, { k: 0, p: 0, c: 0, f: 0 });
    h += `<div class="card"><div class="ctitle"><div><h3 style="margin:0">${name}</h3><div class="small muted">${es.length ? kcalFmt(mt.k) + ' kcal · P ' + nf(mt.p, 0) + ' · C ' + nf(mt.c, 0) + ' · G ' + nf(mt.f, 0) : 'Sin registros'}</div><div class="small faint">Objetivo ≈ ${kcalFmt(mealGoal(d, k).k)} kcal · P ${nf(mealGoal(d, k).p, 0)} · C ${nf(mealGoal(d, k).c, 0)} · G ${nf(mealGoal(d, k).f, 0)}</div></div><div class="row" style="gap:6px">${es.length ? `<button class="ibtn sm" data-act="saveMeal" data-meal="${k}" aria-label="Guardar como comida">${icon('star', 'sm')}</button>` : ''}<button class="btn sm primary" data-act="addFood" data-meal="${k}">${icon('plus', 'sm')} Añadir</button></div></div>${es.length ? `<div class="list">${es.map(e => { const m = entryM(e), f = foodMapNow()[e.fid], fl = f ? foodFlags(f) : []; return `<button class="li" data-act="editEntry" data-id="${e.id}"><div class="grow"><div class="t">${esc(e.name)}${e.off ? ' <span class="chip">fuera de dieta</span>' : ''}${fl.length ? ` <span class="tag-al">⚠ ${esc(fl.join(', '))}</span>` : ''}</div><div class="s">${nf(e.g, 0)} g · P ${nf(m.p, 0)} · C ${nf(m.c, 0)} · G ${nf(m.f, 0)}</div></div><div class="r"><b>${kcalFmt(m.k)}</b><div class="s">kcal</div></div></button>`; }).join('')}</div>` : ''}</div>`;
  });
  h += `<div class="row wrap" style="margin-bottom:12px"><button class="btn sm" data-act="copyYesterday">${icon('copy', 'sm')} Copiar ayer</button><button class="btn sm" data-act="planToDiary" data-d="${d}">${icon('cal', 'sm')} Cargar plan del día</button></div>`;
  h += `<div class="card"><div class="ctitle"><h4>${icon('drop', 'sm')} Agua</h4><b class="num">${nf((dl.water || 0) / 1000, 2)} / ${nf(st.water / 1000, 1)} L</b></div><div class="bar blue"><i style="width:${clamp((dl.water || 0) / st.water * 100, 0, 100)}%"></i></div><div class="row" style="margin-top:10px"><button class="btn sm grow" data-act="waterD" data-ml="250">+250 ml</button><button class="btn sm grow" data-act="waterD" data-ml="500">+500 ml</button><button class="btn sm grow" data-act="waterD" data-ml="-250">−250</button></div></div>`;
  h += `<div class="card"><div class="ctitle"><h4>${icon('pill', 'sm')} Suplementos</h4></div>${S.settings.supps.map(s => { const on = !!(dl.supps && dl.supps[s.id]); return `<button class="li" data-act="supp" data-id="${esc(s.id)}" data-date="${d}"><div class="chk-btn ${on ? 'on' : ''}" style="width:40px;height:40px;border-radius:12px">${on ? icon('check') : ''}</div><div class="grow"><div class="t">${esc(s.name)}</div><div class="s">${esc(s.dose)}</div></div></button>`; }).join('') || '<div class="muted small">Sin suplementos configurados (Perfil → Nutrición).</div>'}<div class="small faint" style="margin-top:6px">Creatina monohidrato: 3-5 g al día; la proteína solo cuando necesites completar objetivos.</div></div>`;
  return h;
}
ACT.nDay = el => { UI.nDate = addDays(nDate(), Number(el.dataset.d)); render(); };
ACT.nToday = () => { UI.nDate = today(); render(); };
ACT.waterD = el => { const d = dailyOf(nDate()); d.water = Math.max(0, (d.water || 0) + Number(el.dataset.ml)); Store.touch('daily', nDate()); render(); };
function logFood(date, meal, food, g, off) {
  (S.food[date] = S.food[date] || []).push({ id: uid(), meal, fid: food.id, name: food.n, g: round(g, 1), per: { k: food.k, p: food.p, c: food.c, f: food.f, ...(food.mic ? { mic: food.mic } : {}) }, ts: Date.now(), ...(off ? { off: true } : {}) });
  Store.touch('food', date);
}
async function askGrams(food, def) {
  const f = [{ name: 'g', label: 'Cantidad', unit: 'g', type: 'number', value: def ?? (food.unit ? food.unit.g : 100), min: 1, max: 3000, required: true }];
  if (food.unit) f.push({ name: 'u', label: `o en unidades (${food.unit.n} ≈ ${food.unit.g} g)`, type: 'number', min: 0.25, max: 50 });
  const r = await formDlg({ title: food.n, fields: f, submit: 'Aceptar', note: `Por 100 g: ${kcalFmt(food.k)} kcal · P ${nf(food.p, 1)} · C ${nf(food.c, 1)} · G ${nf(food.f, 1)}${food.approx ? ' (aprox.)' : ''}` });
  if (!r) return null; return r.u ? r.u * food.unit.g : r.g;
}
async function flagCheck(f) { const fl = foodFlags(f); if (!fl.length) return true; return confirmDlg('Alimento no apto', `«${f.n}» está marcado como que contiene ${fl.join(', ')}. Tú no tolerarás gluten, lactosa ni chocolate. ¿Registrarlo de todas formas?`, 'Registrar', true); }
function pickFood(cb) {
  let q0 = '';
  const list = q => { const fm = allFoods().filter(f => !q || f.n.toLowerCase().includes(q.toLowerCase()) || f.cat.toLowerCase().includes(q.toLowerCase())); fm.sort((a, b) => (prefScore(b.id) - prefScore(a.id)) || a.n.localeCompare(b.n, 'es')); return fm.map(f => `<button class="li" data-id="${f.id}"><div class="grow"><div class="t">${foodPref(f.id) === 'like' ? '♥ ' : foodPref(f.id) === 'dislike' ? '✕ ' : ''}${esc(f.n)}${foodFlags(f).length ? ' <span class="tag-al">⚠ ' + esc(foodFlags(f).join(', ')) + '</span>' : ''}</div><div class="s">${kcalFmt(f.k)} kcal · P ${nf(f.p, 1)} · C ${nf(f.c, 1)} · G ${nf(f.f, 1)} /100 g${f.al.length ? ' · ' + esc(f.al.join(', ')) : ''}</div></div></button>`).join('') || `<div class="empty">No lo tengo en la base de datos.</div>`; };
  const newBtn = q => `<button class="btn primary block" data-new style="margin:8px 0">${icon('plus', 'sm')} ${q.trim() ? 'Añadir «' + esc(q.trim()) + '» como alimento nuevo' : 'Añadir un alimento nuevo'}</button>`;
  const m = openSheet(`<h2>Elegir alimento</h2><div class="field"><input id="pf" placeholder="Buscar alimento" autocomplete="off"></div><div id="pfn">${newBtn('')}</div><div class="list" id="pfl">${list('')}</div>`);
  m.el.querySelector('#pf').addEventListener('input', e => { q0 = e.target.value; m.el.querySelector('#pfl').innerHTML = list(q0); m.el.querySelector('#pfn').innerHTML = newBtn(q0); });
  m.el.addEventListener('click', async ev => { const b = ev.target.closest('[data-id]'); if (b) { m.close(); cb(foodMapNow()[b.dataset.id]); } if (ev.target.closest('[data-new]')) { m.close(); const f = await newFoodFlow(q0.trim()); if (f) cb(f); } });
}
ACT.addFood = el => {
  const meal = el.dataset.meal, d = nDate();
  const m = openSheet(`<h2>Añadir a ${mealName(meal).toLowerCase()}</h2><div class="col"><button class="btn block" data-a="food">${icon('food', 'sm')} Buscar alimento</button><button class="btn block" data-a="fav" ${favs().length ? '' : 'disabled'}>${icon('star', 'sm')} Favoritos</button><button class="btn block" data-a="rec">${icon('list', 'sm')} Comida guardada o receta</button></div>`);
  m.el.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b) return; m.close();
    if (b.dataset.a === 'food') pickFood(async f => { if (!f || !(await flagCheck(f))) return; const g = await askGrams(f); if (g) { logFood(d, meal, f, g); render(); } });
    if (b.dataset.a === 'fav') { const fm = foodMapNow(); const m2 = openSheet(`<h2>Favoritos</h2><div class="list">${favs().map(id => fm[id]).filter(Boolean).map(f => `<button class="li" data-id="${f.id}"><div class="grow"><div class="t">★ ${esc(f.n)}</div><div class="s">${kcalFmt(f.k)} kcal /100 g</div></div></button>`).join('')}</div>`); m2.el.addEventListener('click', async e2 => { const x = e2.target.closest('[data-id]'); if (!x) return; m2.close(); const f = fm[x.dataset.id]; if (!(await flagCheck(f))) return; const g = await askGrams(f); if (g) { logFood(d, meal, f, g); render(); } }); }
    if (b.dataset.a === 'rec') pickRecipe(async (r, x) => { const fm = foodMapNow(); recipeItems(r, x).forEach(i => { const f = fm[i.fid]; if (f) logFood(d, meal, f, i.g); }); toast('Añadido: ' + r.name, 'ok'); render(); }, meal);
  });
};
ACT.editEntry = async el => {
  const d = nDate(), e = dayEntries(d).find(x => x.id === el.dataset.id); if (!e) return;
  const r = await formDlg({ title: e.name, fields: [{ name: 'g', label: 'Cantidad', unit: 'g', type: 'number', value: e.g, min: 1, max: 3000, required: true }, { name: 'meal', label: 'Comida', type: 'select', value: e.meal, options: MEALS.map(m => ({ v: m[0], l: m[1] })) }, { name: 'del', label: 'Eliminar este registro', type: 'checkbox', value: false }] });
  if (!r) return; if (r.del) { S.food[d] = S.food[d].filter(x => x.id !== e.id); } else { e.g = r.g; e.meal = r.meal; } Store.touch('food', d); render();
};
ACT.copyYesterday = async () => { const d = nDate(), y = addDays(d, -1), es = dayEntries(y); if (!es.length) { toast('Ayer no hay registros', 'err'); return; } if (dayEntries(d).length && !(await confirmDlg('Copiar ayer', 'Se añadirán las comidas de ayer a las de hoy.', 'Copiar'))) return; es.forEach(e => (S.food[d] = S.food[d] || []).push({ ...e, id: uid(), ts: Date.now() })); Store.touch('food', d); render(); };
ACT.planToDiary = async el => { const d = el.dataset.d; let n = 0; const fm = foodMapNow(); const add = []; MEALS.forEach(([k]) => plannedItems(d, k).forEach(i => { if (fm[i.fid]) add.push([k, fm[i.fid], i.g]); })); if (!add.length) { toast('No hay plan para este día', 'err'); return; } if (!(await confirmDlg('Cargar plan', `Se añadirán ${add.length} alimentos del plan al diario de ${fmtDate(d)}.`, 'Añadir'))) return; add.forEach(a => logFood(nDate(), a[0], a[1], a[2])); render(); };
const plannedItems = plannerItems;
ACT.saveMeal = async el => {
  const d = nDate(), es = dayEntries(d).filter(e => e.meal === el.dataset.meal); const r = await formDlg({ title: 'Guardar comida', fields: [{ name: 'name', label: 'Nombre', required: true, value: mealName(el.dataset.meal) + ' guardado' }] }); if (!r) return;
  S.recipes.push({ id: uid(), name: r.name, kind: 'comida', meal: el.dataset.meal, items: es.map(e => ({ fid: e.fid, g: e.g })), steps: '', servings: 1 }); Store.touch('core'); toast('Comida guardada', 'ok');
};

/* ---------- base de alimentos ---------- */
function foodForm(f, pre) {
  const v = f || pre || {}, fl = v.flags || {};
  return formDlg({ title: f ? 'Editar alimento' : 'Nuevo alimento', submit: 'Guardar', note: pre && pre.approx ? 'Valores estimados por 100 g/ml. Revísalos y cámbialos si tienes la etiqueta.' : 'Solo el nombre y las calorías son obligatorios (por 100 g o 100 ml). Lo demás puedes dejarlo vacío.', fields: [
    { name: 'n', label: 'Nombre', value: v.n || '', required: true, wide: true }, { name: 'cat', label: 'Categoría', type: 'select', value: v.cat || 'Otros', options: [...new Set([...FOODS.map(x => x.cat), 'Otros'])] },
    { name: 'k', label: 'Calorías por 100 g/ml', unit: 'kcal', type: 'number', value: v.k, min: 0, max: 900, required: true }, { name: 'p', label: 'Proteínas (opcional)', unit: 'g', type: 'number', value: v.p, min: 0, max: 100 }, { name: 'c', label: 'Carbohidratos (opcional)', unit: 'g', type: 'number', value: v.c, min: 0, max: 100 }, { name: 'f', label: 'Grasas (opcional)', unit: 'g', type: 'number', value: v.f, min: 0, max: 100 },
    { name: 'ug', label: 'Unidad habitual (g/ml)', type: 'number', value: v.unit ? v.unit.g : null, min: 1, max: 2000, help: 'Opcional, p. ej. 200 para un vaso' }, { name: 'un', label: 'Nombre de la unidad', value: v.unit ? v.unit.n : '' },
    { name: 'gl', label: 'Contiene gluten', type: 'checkbox', value: fl.gluten }, { name: 'la', label: 'Contiene lactosa', type: 'checkbox', value: fl.lactose }, { name: 'ch', label: 'Contiene chocolate', type: 'checkbox', value: fl.chocolate }] })
    .then(r => { if (!r) return null; r.p = r.p || 0; r.c = r.c || 0; r.f = r.f || 0; if ((r.p || r.c || r.f) && r.p * 4 + r.c * 4 + r.f * 9 > r.k * 1.35 + 30) { toast('Aviso: las calorías no cuadran con los macros (comprueba la etiqueta)'); }
      const nf_ = { id: f ? f.id : 'c_' + uid(), n: r.n, cat: r.cat, k: r.k, p: r.p, c: r.c, f: r.f, al: f ? f.al : [], warn: f ? f.warn : (pre && pre.note) || '', unit: r.ug ? { n: r.un || 'unidad', g: r.ug } : null, flags: { gluten: r.gl, lactose: r.la, chocolate: r.ch }, approx: !!(pre && pre.approx), custom: true };
      const i = S.customFoods.findIndex(x => x.id === nf_.id); if (i >= 0) S.customFoods[i] = nf_; else S.customFoods.push(nf_); Store.touch('core'); return nf_; });
}
function nFoods() {
  const cats = ['Todos', ...new Set(allFoods().map(f => f.cat))]; UI.foodCat = UI.foodCat || 'Todos';
  return `<div class="field"><input placeholder="Buscar alimento" value="${esc(UI.foodQ || '')}" data-inp="foodQ" autocomplete="off"></div><div class="seg">${cats.map(c => `<button class="${UI.foodCat === c ? 'on' : ''}" data-act="foodCat" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div><div class="card"><div class="list" id="food-list">${foodList()}</div></div><button class="btn block" data-act="newFood">${icon('plus', 'sm')} Nuevo alimento</button><p class="small faint" style="margin-top:10px">Los valores marcados «aprox.» son orientativos. Al editarlos con los datos de tu etiqueta pasan a ser tuyos. Etiqueta ⚠ = el alimento está marcado como no apto.</p>`;
}
function foodList() {
  const q = (UI.foodQ || '').toLowerCase(); const fs = allFoods().filter(f => (UI.foodCat === 'Todos' || f.cat === UI.foodCat) && prefMatch(f) && (!q || f.n.toLowerCase().includes(q))).sort((a, b) => a.n.localeCompare(b.n, 'es'));
  return fs.map(f => `<div class="li" style="${foodPref(f.id) === 'dislike' ? 'opacity:.6' : ''}">${prefBtns(f.id)}<button class="grow" style="text-align:left" data-act="editFood" data-id="${f.id}"><div class="t">${esc(f.n)} ${f.approx ? '<span class="chip">aprox.</span>' : ''}${foodFlags(f).length ? ' <span class="tag-al">⚠ ' + esc(foodFlags(f).join(', ')) + '</span>' : ''}</div><div class="s">${kcalFmt(f.k)} kcal · P ${nf(f.p, 1)} · C ${nf(f.c, 1)} · G ${nf(f.f, 1)} por 100 g${f.al.length ? ' · Alérgenos: ' + esc(f.al.join(', ')) : ''}</div>${f.warn ? `<div class="s amber">⚠ ${esc(f.warn)}</div>` : ''}</button></div>`).join('') || '<div class="empty">Sin resultados</div>';
}
INP.foodQ = el => { UI.foodQ = el.value; const l = $('#food-list'); if (l) l.innerHTML = foodList(); };
ACT.foodCat = el => { UI.foodCat = el.dataset.c; render(); };
ACT.favFood = el => { const i = favs().indexOf(el.dataset.id); if (i >= 0) favs().splice(i, 1); else favs().push(el.dataset.id); Store.touch('core'); render(); };
ACT.newFood = async () => { if (await foodForm()) render(); };
ACT.editFood = el => {
  const f = foodMapNow()[el.dataset.id]; if (!f) return; const builtIn = FOODS.some(x => x.id === f.id);
  const m = openSheet(`<h2>${esc(f.n)}</h2><div class="col"><button class="btn block" data-a="alts">${icon('swap', 'sm')} Ver alternativas</button><button class="btn block" data-a="edit">${icon('edit', 'sm')} Editar valores</button>${f.custom ? `<button class="btn block danger" data-a="del">${icon('trash', 'sm')} ${builtIn ? 'Restaurar valores originales' : 'Eliminar alimento'}</button>` : ''}</div>`);
  m.el.addEventListener('click', async ev => { const b = ev.target.closest('[data-a]'); if (!b) return; m.close();
    if (b.dataset.a === 'alts') altSheet(f.id, 100);
    if (b.dataset.a === 'edit') { if (await foodForm(f)) render(); }
    if (b.dataset.a === 'del') { if (!(await confirmDlg(builtIn ? 'Restaurar' : 'Eliminar alimento', builtIn ? 'Se recuperarán los valores aproximados originales.' : 'Los registros ya guardados conservan sus valores; las recetas que lo usen lo perderán.', builtIn ? 'Restaurar' : 'Eliminar', !builtIn))) return; S.customFoods = S.customFoods.filter(x => x.id !== f.id); Store.touch('core'); render(); } });
};

/* ---------- recetas y comidas guardadas ---------- */
function pickRecipe(cb, meal) {
  const m = openSheet(`<h2>Comidas y recetas</h2><div class="list">${S.recipes.slice().sort((a, b) => (b.meal === meal) - (a.meal === meal)).map(r => { const t = recipeTotals(r); return `<button class="li" data-id="${r.id}"><div class="grow"><div class="t">${esc(r.name)}</div><div class="s">${r.kind === 'receta' ? 'Receta' : 'Comida'} · ${kcalFmt(t.k / (r.servings || 1))} kcal · P ${nf(t.p / (r.servings || 1), 0)}${recipeFlags(r).length ? ' · ⚠ ' + esc(recipeFlags(r).join(', ')) : ''}</div></div></button>`; }).join('') || '<div class="empty">Aún no tienes comidas guardadas</div>'}</div>`);
  m.el.addEventListener('click', async ev => { const b = ev.target.closest('[data-id]'); if (!b) return; m.close(); const r = S.recipes.find(x => x.id === b.dataset.id); if (recipeFlags(r).length && !(await confirmDlg('Contiene alimentos no aptos', `Esta receta incluye: ${recipeFlags(r).join(', ')}.`, 'Continuar', true))) return; const f = await formDlg({ title: r.name, fields: [{ name: 'x', label: 'Raciones', type: 'number', value: 1, min: 0.25, max: 10, required: true }] }); if (f) cb(r, f.x); });
}
function nRecipes() {
  UI.recF = UI.recF || 'todas'; const rs = S.recipes.filter(r => UI.recF === 'todas' || r.kind === UI.recF);
  return `<div class="pill-tabs">${[['todas', 'Todas'], ['comida', 'Guardadas'], ['receta', 'Recetas']].map(t => `<button class="${UI.recF === t[0] ? 'on' : ''}" data-act="recF" data-f="${t[0]}">${t[1]}</button>`).join('')}</div><div class="card"><div class="list">${rs.map(r => { const t = recipeTotals(r), n = r.servings || 1; return `<button class="li" data-act="goPage" data-p="recipe" data-id="${r.id}"><div class="grow"><div class="t">${esc(r.name)}</div><div class="s">${r.kind === 'receta' ? 'Receta' : 'Comida guardada'} · ${esc(mealName(r.meal))} · ${r.items.length} ingredientes</div><div class="row wrap" style="gap:4px;margin-top:4px">${macroBadges({ k: t.k / n, p: t.p / n, c: t.c / n, f: t.f / n })}${recipeFlags(r).length ? `<span class="chip red">⚠ ${esc(recipeFlags(r).join(', '))}</span>` : '<span class="chip lime">apto</span>'}</div></div>${icon('chev', 'sm')}</button>`; }).join('') || '<div class="empty">Nada por aquí todavía</div>'}</div></div><button class="btn block" data-act="newRecipe">${icon('plus', 'sm')} Nueva comida o receta</button>`;
}
ACT.recF = el => { UI.recF = el.dataset.f; render(); };
V.recipe = function (p) {
  const r = S.recipes.find(x => x.id === p.id); if (!r) return '<div class="empty">No existe</div>'; const n = r.servings || 1, t = recipeTotals(r), fm = foodMapNow();
  let h = `<div class="screen">${backHead(r.name, (r.kind === 'receta' ? 'Receta' : 'Comida guardada') + ' · por ración', `<button class="ibtn" data-act="editRecipe" data-id="${r.id}" aria-label="Editar">${icon('edit')}</button>`)}`;
  h += `<div class="card hero"><div class="grid2"><div class="stat"><div class="v">${kcalFmt(t.k / n)}<small>kcal</small></div><div class="l">${n} ración(es) en total: ${kcalFmt(t.k)} kcal</div></div><div class="col" style="gap:4px"><span class="chip">P ${nf(t.p / n, 1)} g</span><span class="chip">C ${nf(t.c / n, 1)} g</span><span class="chip">G ${nf(t.f / n, 1)} g</span></div></div></div>`;
  const fl = recipeFlags(r), al = recipeAllergens(r);
  h += `<div class="hint ${fl.length ? 'alert' : ''} small" style="margin-bottom:12px">${fl.length ? `⚠ Contiene ${esc(fl.join(', '))}.` : '✓ Todos los ingredientes están marcados como sin gluten, sin lactosa y sin chocolate.'} ${al.length ? 'Alérgenos: ' + esc(al.join(', ')) + '.' : ''} Comprueba etiquetas y contaminación cruzada.</div>`;
  h += `<div class="card"><h4>Ingredientes</h4><div class="list" style="margin-top:6px">${r.items.map(i => { const f = fm[i.fid]; return f ? `<div class="li"><div class="grow"><div class="t">${esc(f.n)}</div>${f.warn ? `<div class="s amber">⚠ ${esc(f.warn)}</div>` : ''}</div><b>${nf(i.g, 0)} g</b></div>` : `<div class="li muted">Ingrediente eliminado</div>`; }).join('')}</div></div>`;
  if (r.steps) h += `<div class="card"><h4>Preparación</h4><ol style="padding-left:20px">${r.steps.split('\n').filter(Boolean).map(s => `<li style="margin-bottom:6px">${esc(s)}</li>`).join('')}</ol></div>`;
  h += `<div class="row wrap"><button class="btn primary grow" data-act="recToDiary" data-id="${r.id}">${icon('plus', 'sm')} Añadir al diario</button><button class="btn grow" data-act="recToPlan" data-id="${r.id}">${icon('cal', 'sm')} Añadir al plan</button></div><div class="sp8"></div><button class="btn danger block" data-act="delRecipe" data-id="${r.id}">${icon('trash', 'sm')} Eliminar</button></div>`;
  return h;
};
ACT.recToDiary = async el => { const r = S.recipes.find(x => x.id === el.dataset.id); const f = await formDlg({ title: 'Añadir al diario', fields: [{ name: 'meal', label: 'Comida', type: 'select', value: r.meal, options: MEALS.map(m => ({ v: m[0], l: m[1] })) }, { name: 'date', label: 'Fecha', type: 'date', value: nDate(), required: true }, { name: 'x', label: 'Raciones', type: 'number', value: 1, min: 0.25, max: 10, required: true }] }); if (!f) return; if (recipeFlags(r).length && !(await confirmDlg('Contiene alimentos no aptos', recipeFlags(r).join(', '), 'Añadir igualmente', true))) return; const fm = foodMapNow(); recipeItems(r, f.x).forEach(i => fm[i.fid] && logFood(f.date, f.meal, fm[i.fid], i.g)); toast('Añadido al diario', 'ok'); };
ACT.recToPlan = async el => { const r = S.recipes.find(x => x.id === el.dataset.id); const f = await formDlg({ title: 'Añadir al plan', fields: [{ name: 'date', label: 'Fecha', type: 'date', value: today(), required: true }, { name: 'meal', label: 'Comida', type: 'select', value: r.meal, options: MEALS.map(m => ({ v: m[0], l: m[1] })) }] }); if (!f) return; const pl = (S.planner[f.date] = S.planner[f.date] || {}); (pl[f.meal] = pl[f.meal] || []).push({ rid: r.id, x: 1 }); Store.touch('core'); toast('Añadido al plan', 'ok'); };
ACT.delRecipe = async el => { const r = S.recipes.find(x => x.id === el.dataset.id); if (!(await confirmDlg('Eliminar', `¿Eliminar «${r.name}»? También se quitará de tu plan semanal.`, 'Eliminar', true))) return; S.recipes = S.recipes.filter(x => x.id !== r.id); for (const d in S.planner) for (const m in S.planner[d]) S.planner[d][m] = S.planner[d][m].filter(x => x.rid !== r.id); Store.touch('core'); back(); };
ACT.newRecipe = () => recipeEditor(null);
ACT.editRecipe = el => recipeEditor(S.recipes.find(x => x.id === el.dataset.id));
function recipeEditor(r) {
  const R = r ? JSON.parse(JSON.stringify(r)) : { id: uid(), name: '', kind: 'receta', meal: 'comida', items: [], steps: '', servings: 1 };
  const m = openSheet('', { sticky: true }); const box = m.el;
  const draw = () => {
    const fm = foodMapNow(), t = recipeTotals(R, 1), n = R.servings || 1;
    box.innerHTML = `<div class="grab"></div><h2>${r ? 'Editar' : 'Nueva'} comida / receta</h2><div class="fgrid"><div class="field" style="grid-column:1/-1"><label>Nombre *</label><input id="rn" value="${esc(R.name)}"></div><div class="field"><label>Tipo</label><select id="rk"><option value="receta" ${R.kind === 'receta' ? 'selected' : ''}>Receta</option><option value="comida" ${R.kind === 'comida' ? 'selected' : ''}>Comida guardada</option></select></div><div class="field"><label>Momento</label><select id="rm">${MEALS.map(x => `<option value="${x[0]}" ${R.meal === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></div><div class="field"><label>Raciones</label><input id="rs" inputmode="decimal" value="${R.servings}"></div></div>
    <h4>Ingredientes</h4>${R.items.map((i, ix) => `<div class="row" style="margin:6px 0"><div class="grow small">${esc((fm[i.fid] || { n: '(eliminado)' }).n)}</div><input class="inp" style="width:80px;min-height:38px" inputmode="decimal" value="${i.g}" data-gi="${ix}"><span class="small faint">g</span><button class="ibtn sm" data-ri="${ix}" aria-label="Quitar">${icon('x', 'sm')}</button></div>`).join('') || '<div class="muted small">Añade ingredientes</div>'}<button class="btn sm" data-add style="margin:8px 0">${icon('plus', 'sm')} Ingrediente</button>
    <div class="row wrap" style="gap:4px">${macroBadges({ k: t.k / n, p: t.p / n, c: t.c / n, f: t.f / n })}</div><div class="small faint">Por ración · se actualiza al cambiar cantidades</div>
    <div class="field" style="margin-top:10px"><label>Preparación (un paso por línea)</label><textarea id="rp">${esc(R.steps)}</textarea></div><div class="row"><button class="btn grow" data-x>Cancelar</button><button class="btn primary grow" data-ok>Guardar</button></div>`;
  };
  const sync = () => { const g = id => box.querySelector(id); if (g('#rn')) { R.name = g('#rn').value; R.kind = g('#rk').value; R.meal = g('#rm').value; R.steps = g('#rp').value; const s = num(g('#rs').value); R.servings = s && s > 0 ? s : 1; } };
  draw();
  box.addEventListener('change', e => { const gi = e.target.dataset.gi; if (gi != null) { const v = num(e.target.value); if (v && v > 0) R.items[gi].g = v; sync(); draw(); } else if (e.target.id === 'rs') { sync(); draw(); } });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) return m.close();
    const ri = e.target.closest('[data-ri]'); if (ri) { sync(); R.items.splice(+ri.dataset.ri, 1); draw(); }
    if (e.target.closest('[data-add]')) { sync(); pickFood(async f => { if (f) { const g = await askGrams(f); if (g) R.items.push({ fid: f.id, g: round(g, 1) }); } draw(); }); }
    if (e.target.closest('[data-ok]')) { sync(); if (!R.name.trim()) return toast('Escribe un nombre', 'err'); if (!R.items.length) return toast('Añade al menos un ingrediente', 'err'); const i = S.recipes.findIndex(x => x.id === R.id); if (i >= 0) S.recipes[i] = R; else S.recipes.push(R); Store.touch('core'); m.close(); render(); }
  });
}

/* ---------- plan semanal ---------- */
function nPlan() {
  UI.planWeek = UI.planWeek || weekStart(today()); const ws = UI.planWeek;
  let h = `<div class="row sb" style="margin-bottom:10px"><button class="ibtn" data-act="planNav" data-d="-1">${icon('chevl')}</button><b class="num" style="font-size:20px;text-transform:uppercase">${fmtDate(ws)} – ${fmtDate(addDays(ws, 6))}</b><button class="ibtn" data-act="planNav" data-d="1">${icon('chev')}</button></div>`;
  { const t = itemsTotals(dayBaseItems()); if (t.k) h += `<div class="hint small" style="margin-bottom:12px"><b>Menú base:</b> ${kcalFmt(t.k)} kcal · P ${nf(t.p, 0)} · C ${nf(t.c, 0)} · G ${nf(t.f, 0)} (objetivo ${kcalFmt(S.settings.kcal)} · ${S.settings.p} · ${S.settings.c} · ${S.settings.f}). Edítalo en Nutrición → Menú semanal.</div>`; }
  h += `<div class="row wrap" style="margin-bottom:12px"><button class="btn sm" data-act="planInit">${icon('cal', 'sm')} Aplicar menú base a la semana</button><button class="btn sm" data-act="menuApply">Aplicar a días…</button><button class="btn sm danger" data-act="planClear">Vaciar semana</button></div>`;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), items = MEALS.flatMap(([k]) => plannerItems(d, k)), t = itemsTotals(items), pl = S.planner[d] || {};
    h += `<div class="card"><div class="ctitle"><div><h3 style="margin:0">${DAYS[i]} ${parseISO(d).getDate()}</h3><div class="small ${items.length && Math.abs(t.k - S.settings.kcal) > S.settings.kcal * 0.1 ? 'amber' : 'muted'}">${items.length ? `${kcalFmt(t.k)} kcal · P ${nf(t.p, 0)} · C ${nf(t.c, 0)} · G ${nf(t.f, 0)}` : 'Sin plan'}</div></div><div class="row" style="gap:6px">${items.length ? `<button class="ibtn sm" data-act="planFit" data-d="${d}" aria-label="Ajustar al objetivo" title="Ajustar al objetivo">${icon('bolt', 'sm')}</button><button class="ibtn sm" data-act="planToDiary" data-d="${d}" aria-label="Pasar al diario" title="Pasar al diario">${icon('copy', 'sm')}</button><button class="btn sm" data-act="planCopyDay" data-d="${d}">Copiar día</button>` : ''}</div></div>`;
    MEALS.forEach(([k, name]) => { const ps = pl[k] || []; h += `<div class="kv" style="align-items:flex-start"><span style="width:96px;flex:none" class="muted">${name}${ps.length ? `<br><a href="#" data-act="mealRecipe" data-d="${d}" data-m="${k}" class="lime small">📖 receta</a>` : ''}</span><span class="grow" style="text-align:right">${ps.map((p, ix) => { const r = p.rid && S.recipes.find(x => x.id === p.rid); const f = p.fid && foodMapNow()[p.fid]; return `<a href="#" data-act="planEdit" data-d="${d}" data-m="${k}" data-i="${ix}" style="color:var(--tx);text-decoration:none;display:block">${esc(r ? r.name + (p.x && p.x !== 1 ? ' ×' + nf(p.x, 2) : '') : f ? f.n + ' ' + nf(p.g, 0) + ' g' : '?')} <span class="faint">✕</span></a>`; }).join('')}<a href="#" data-act="planAdd" data-d="${d}" data-m="${k}" class="lime">+ añadir</a></span></div>`; });
    h += '</div>';
  }
  return h;
}
ACT.planNav = el => { UI.planWeek = addDays(UI.planWeek, 7 * Number(el.dataset.d)); render(); };
ACT.planAdd = el => {
  const d = el.dataset.d, k = el.dataset.m; const m = openSheet(`<h2>${mealName(k)} · ${fmtDate(d)}</h2><div class="col"><button class="btn block" data-a="rec">${icon('list', 'sm')} Comida guardada o receta</button><button class="btn block" data-a="food">${icon('food', 'sm')} Alimento suelto</button></div>`);
  m.el.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b) return; m.close(); const pl = (S.planner[d] = S.planner[d] || {}); const arr = (pl[k] = pl[k] || []);
    if (b.dataset.a === 'rec') pickRecipe((r, x) => { arr.push({ rid: r.id, x }); Store.touch('core'); render(); }, k);
    else pickFood(async f => { if (!f || !(await flagCheck(f))) return; const g = await askGrams(f); if (g) { arr.push({ fid: f.id, g: round(g, 1) }); Store.touch('core'); render(); } }); });
};
ACT.planDel = el => { const arr = S.planner[el.dataset.d][el.dataset.m]; arr.splice(+el.dataset.i, 1); Store.touch('core'); render(); };
ACT.planInit = async () => {
  const ws = UI.planWeek, b = menuBase(); if (!dayBaseItems().length) { toast('El menú base está vacío: edítalo en «Menús»', 'err'); return; }
  const has = Array.from({ length: 7 }, (_, i) => addDays(ws, i)).some(d => MEALS.some(([k]) => plannerItems(d, k).length)); if (has && !(await confirmDlg('Aplicar menú base', 'Se sustituirá el plan de esta semana.', 'Aplicar'))) return;
  for (let i = 0; i < 7; i++) { const d = addDays(ws, i); S.planner[d] = {}; MEALS.forEach(([k]) => { if (b[k].length) S.planner[d][k] = b[k].map(entryClone); }); } Store.touch('core'); render();
};
ACT.planClear = async () => { if (!(await confirmDlg('Vaciar semana', 'Se borrará el plan de esta semana.', 'Vaciar', true))) return; for (let i = 0; i < 7; i++) delete S.planner[addDays(UI.planWeek, i)]; Store.touch('core'); render(); };
ACT.planFit = async el => {
  const d = el.dataset.d, pl = S.planner[d]; const items = MEALS.flatMap(([k]) => plannerItems(d, k)); const f = scaleDay(items, S.settings.kcal); const t = itemsTotals(items);
  if (Math.abs(f - 1) < 0.02) { toast('Este día ya está en tu objetivo'); return; }
  const after = { k: t.k * f, p: t.p * f, c: t.c * f, f: t.f * f };
  if (!(await confirmDlg('Ajustar al objetivo', `Se multiplicarán todas las cantidades por ${nf(f, 2)}: ${kcalFmt(t.k)} → ${kcalFmt(after.k)} kcal (P ${nf(after.p, 0)}, C ${nf(after.c, 0)}, G ${nf(after.f, 0)}). Esto conserva la proporción de macros del día; si quieres cambiarla, edita alimentos concretos.`, 'Ajustar'))) return;
  for (const k in pl) pl[k].forEach(p => { if (p.rid) p.x = round((p.x || 1) * f, 2); else p.g = Math.max(5, Math.round(p.g * f / 5) * 5); }); Store.touch('core'); render();
};

/* ---------- lista de la compra ---------- */
function nShop() {
  UI.shopW = UI.shopW || 0; const ws = addDays(weekStart(today()), 7 * UI.shopW); const agg = {};
  for (let i = 0; i < 7; i++) { const d = addDays(ws, i); MEALS.forEach(([k]) => plannerItems(d, k).forEach(it => { agg[it.fid] = (agg[it.fid] || 0) + it.g; })); }
  const fm = foodMapNow(), ids = Object.keys(agg).filter(id => fm[id]);
  let h = `<div class="pill-tabs"><button class="${UI.shopW === 0 ? 'on' : ''}" data-act="shopW" data-w="0">Esta semana</button><button class="${UI.shopW === 1 ? 'on' : ''}" data-act="shopW" data-w="1">Próxima semana</button></div>`;
  if (!ids.length) return h + `<div class="empty">${icon('cart')}<div>La lista se genera sola a partir de tu plan semanal (${fmtDate(ws)} – ${fmtDate(addDays(ws, 6))}). Aún no hay comidas planificadas.</div><button class="btn sm" style="margin-top:10px" data-act="sub" data-k="nutri" data-s="plan">Ir al plan semanal</button></div>`;
  const cats = {}; ids.forEach(id => (cats[fm[id].cat] = cats[fm[id].cat] || []).push(id));
  Object.keys(cats).sort().forEach(c => { h += `<div class="card"><h4>${esc(c)}</h4><div class="list" style="margin-top:6px">${cats[c].sort((a, b) => fm[a].n.localeCompare(fm[b].n, 'es')).map(id => { const f = fm[id], key = ws + '|' + id, on = !!S.shop.checked[key]; return `<button class="li" data-act="shopTick" data-k="${esc(key)}"><div class="chk-btn ${on ? 'on' : ''}" style="width:36px;height:36px;border-radius:10px">${on ? icon('check', 'sm') : ''}</div><div class="grow" style="${on ? 'opacity:.45;text-decoration:line-through' : ''}"><div class="t">${esc(f.n)}</div>${f.unit ? `<div class="s">≈ ${nf(agg[id] / f.unit.g, 1)} × ${esc(f.unit.n)}</div>` : ''}</div><b>${agg[id] >= 1000 ? nf(agg[id] / 1000, 2) + ' kg' : nf(agg[id], 0) + ' g'}</b></button>`; }).join('')}</div></div>`; });
  h += `<div class="row"><button class="btn grow" data-act="shopCopy">${icon('copy', 'sm')} Copiar lista</button><button class="btn grow" data-act="shopClear">Limpiar marcas</button></div><p class="small faint" style="margin-top:8px">Cantidades en crudo/peso del alimento según tu plan. Comprueba en la etiqueta «sin gluten» y «sin lactosa».</p>`;
  return h;
}
ACT.shopW = el => { UI.shopW = Number(el.dataset.w); render(); };
ACT.shopTick = el => { S.shop.checked[el.dataset.k] = !S.shop.checked[el.dataset.k]; Store.touch('core'); render(); };
ACT.shopClear = () => { S.shop.checked = {}; Store.touch('core'); render(); };
ACT.shopCopy = async () => { const ws = addDays(weekStart(today()), 7 * (UI.shopW || 0)); const agg = {}; for (let i = 0; i < 7; i++) MEALS.forEach(([k]) => plannerItems(addDays(ws, i), k).forEach(it => { agg[it.fid] = (agg[it.fid] || 0) + it.g; })); const fm = foodMapNow(); const txt = 'Lista de la compra (' + fmtDate(ws) + ' – ' + fmtDate(addDays(ws, 6)) + ')\n' + Object.keys(agg).filter(id => fm[id]).map(id => `- ${fm[id].n}: ${nf(agg[id], 0)} g`).join('\n'); try { await navigator.clipboard.writeText(txt); toast('Lista copiada', 'ok'); } catch (e) { saveFile('lista-compra.txt', txt, 'text/plain'); } };
