/* ====================================================================
   NUTRICIÓN SIMPLE: Comer · Preparar · Comprar  (+ «Más» con todo lo demás)
   ==================================================================== */
UI.sub.nutri = 'comer';
const SIMPLE = ['comer', 'cocina', 'compra', 'mas'];
const MEAL_T = { desayuno: '9:00', media: '11:30', comida: '14:30', merienda: '16:45', cena: '21:30' };
const cDay = () => UI.cDay || today();
const planHas = d => S.planner[d] && MEALS.some(([k]) => (S.planner[d][k] || []).length);
const flatMeal = (d, k) => { const a = plannerItems(d, k).map(i => ({ fid: i.fid, g: i.g })); (S.planner[d] = S.planner[d] || {})[k] = a; return a; };
const ingText = its => { const fm = foodMapNow(); return its.map(i => { const f = fm[i.fid]; if (!f) return ''; const sn = rcShort(i.fid).toLowerCase(), a = rcAmt(i).replace(/ \(.*\)/, ''); if (f.unit && f.unit.g) return f.unit.n.toLowerCase().includes(sn.split(' ')[0].slice(0, 4)) ? a : a + ' de ' + sn; return Math.round(i.g) + ' g de ' + sn; }).filter(Boolean).join(' · '); };

function simpleTabs() {
  const s = UI.sub.nutri, on = k => s === k ? 'on' : '';
  return `<div class="seg" role="tablist" style="padding-bottom:12px">${[['comer', '🍽 Comer'], ['cocina', '🍳 Preparar'], ['compra', '🛒 Comprar'], ['mas', 'Más']].map(t => `<button class="${on(t[0])}" data-act="sub" data-k="nutri" data-s="${t[0]}" style="flex:1;justify-content:center;font-size:15px">${t[1]}</button>`).join('')}</div>`;
}

/* ---------------- COMER ---------------- */
function loggedCard(d) {
  const es = dayEntries(d); if (!es.length) return `<button class="btn block ghost" style="margin-top:10px" data-act="sub" data-k="nutri" data-s="diario">Anotar lo que he comido →</button>`;
  const t = dayTotals(d);
  return `<div class="card"><div class="ctitle"><h4>Lo que he comido</h4><b class="num">${kcalFmt(t.k)} kcal</b></div><div class="small muted" style="margin-bottom:6px">P ${nf(t.p, 0)} · C ${nf(t.c, 0)} · G ${nf(t.f, 0)}</div>${MEALS.map(([k, nm]) => { const l = es.filter(e => e.meal === k); if (!l.length) return ''; return `<div style="margin-top:8px"><div class="small lime">${nm} <span class="faint">· objetivo ≈ ${kcalFmt(mealGoal(d, k).k)} kcal</span></div>${l.map(e => `<button class="li" data-act="editEntry" data-id="${e.id}" data-d="${d}" style="padding:6px 0;min-height:0"><div class="grow small">${esc(e.name.replace(/ \(.*\)/, ''))} · ${nf(e.g, 0)} g${e.off ? ' <span class="amber">(fuera de dieta)</span>' : ''}</div><span class="small muted">${kcalFmt(entryM(e).k)} kcal ✎</span></button>`).join('')}</div>`; }).join('')}<button class="btn block" style="margin-top:12px" data-act="sub" data-k="nutri" data-s="diario">Añadir o editar en el diario →</button></div>`;
}
function nComer() {
  const d = cDay(), ws = weekStart(d), T = dayTarget(d), eaten = S.settings.eaten || {};
  let h = `<div class="row sb" style="margin-bottom:8px"><button class="ibtn" data-act="cWeek" data-n="-7" aria-label="Semana anterior">${icon('chevl')}</button><b>${fmtDate(ws)} – ${fmtDate(addDays(ws, 6))}</b><button class="ibtn" data-act="cWeek" data-n="7" aria-label="Semana siguiente">${icon('chev')}</button></div>
  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-bottom:12px">${Array.from({ length: 7 }, (_, i) => { const x = addDays(ws, i); return `<button data-act="cPick" data-d="${x}" style="border-radius:12px;padding:7px 0;border:1px solid ${x === d ? 'var(--lime)' : 'var(--line)'};background:${x === d ? 'var(--limeSoft)' : 'var(--card2)'};color:var(--tx);display:flex;flex-direction:column;align-items:center;gap:2px"><span class="small muted">${DAYS3[i]}</span><b>${isoDay(x).getDate()}</b><i style="width:6px;height:6px;border-radius:50%;background:${planHas(x) ? 'var(--lime)' : 'transparent'}"></i><span class="small" style="line-height:1;height:10px;color:var(--lime)">${dayEntries(x).length ? '✓' : ''}</span></button>`; }).join('')}</div>`;
  h += `<h2 style="margin:0 0 2px;text-transform:capitalize">${d === today() ? 'Hoy · ' : ''}${dName(d)} ${isoDay(d).getDate()}</h2><div class="small muted" style="margin-bottom:12px">${esc(T.kind.name)} · ${T.kind.k === 'descanso' ? 'día de descanso' : 'entrenas ≈18:00'}</div>`;
  if (!planHas(d)) return h + loggedCard(d) + `<div class="card"><h3 style="margin:0 0 6px">Sin menú este día</h3><p class="muted small" style="margin:0 0 12px">Te lo preparo según tu entrenamiento, sin gluten ni lactosa y sin lo que no te gusta.</p><button class="btn primary block" data-act="calGen">${icon('bolt', 'sm')} Crear mi menú de 2 semanas</button><button class="btn block" style="margin-top:8px" data-act="cDayGen" data-d="${d}">Solo este día</button></div>`;
  let pk = 0, ek = 0;
  MEALS.forEach(([k, name]) => {
    const its = plannerItems(d, k); if (!its.length) return;
    const r = mealRecipe(k, its, rcVar(d + k)), done = !!eaten[d + k]; pk += r.tot.k; if (done) ek += r.tot.k;
    h += `<div class="card" style="${done ? 'opacity:.6' : ''}"><div class="row sb small muted"><span>${name} · ${MEAL_T[k]}</span><span>⏱ ${r.min} min · ${kcalFmt(r.tot.k)} / ${kcalFmt(mealGoal(d, k).k)} kcal</span></div><div style="font-size:17px;font-weight:700;margin:6px 0 4px;line-height:1.25">${esc(r.name)}</div><div class="small muted" style="line-height:1.5">${esc(ingText(its))}</div>
    <div class="row" style="gap:6px;margin-top:10px"><button class="btn sm grow" data-act="mealRecipe" data-d="${d}" data-m="${k}">📖 Cómo se hace</button><button class="btn sm grow" data-act="cChange" data-d="${d}" data-m="${k}">🔄 Cambiar</button><button class="btn sm ${done ? '' : 'primary'}" data-act="cEat" data-d="${d}" data-m="${k}">${done ? '✓ Hecho' : '✓ Comido'}</button></div></div>`;
  });
  h += `<div class="card flat"><div class="row sb"><span class="muted">Comido hoy según el menú</span><b class="num">${kcalFmt(ek)} / ${kcalFmt(pk)} kcal</b></div><div class="bar" style="margin-top:8px"><i style="width:${pk ? Math.min(100, ek / pk * 100) : 0}%"></i></div></div>` + loggedCard(d);
  return h;
}
ACT.cWeek = el => { UI.cDay = addDays(cDay(), +el.dataset.n); render(); };
ACT.cPick = el => { UI.cDay = el.dataset.d; render(); };
ACT.cDayGen = el => { const d = el.dataset.d, r = genDay(d, diffDays(weekStart(d), d)); S.planner[d] = {}; MEALS.forEach(([k]) => { S.planner[d][k] = r.items[k].map(x => ({ fid: x.fid, g: x.g })); }); Store.touch('core'); render(); };
ACT.cEat = el => {
  const d = el.dataset.d, k = el.dataset.m, key = d + k, eaten = S.settings.eaten || (S.settings.eaten = {});
  if (eaten[key]) { S.food[d] = (S.food[d] || []).filter(e => e.plan !== key); delete eaten[key]; Store.touch('food', d); Store.touch('core'); toast('Desmarcado', 'ok'); render(); return; }
  const fm = foodMapNow(), arr = (S.food[d] = S.food[d] || []);
  plannerItems(d, k).forEach(i => { const f = fm[i.fid]; if (f) arr.push({ id: uid(), meal: k, fid: f.id, name: f.n, g: round(i.g, 1), per: { k: f.k, p: f.p, c: f.c, f: f.f }, ts: Date.now(), plan: key }); });
  eaten[key] = 1; Store.touch('food', d); Store.touch('core'); toast('Anotado en tu diario', 'ok'); render();
};
function regenMeal(d, k) {
  const sk = d + k; genSeeds()[sk] = (genSeeds()[sk] || 0) + 1; (S.settings.noSpecial || (S.settings.noSpecial = {}))[sk] = 1;
  const r = genDay(d, diffDays(weekStart(d), d)); (S.planner[d] = S.planner[d] || {})[k] = r.items[k].map(x => ({ fid: x.fid, g: x.g }));
  if ((S.settings.eaten || {})[sk]) { S.food[d] = (S.food[d] || []).filter(e => e.plan !== sk); delete S.settings.eaten[sk]; Store.touch('food', d); }
  Store.touch('core');
}
ACT.cChange = el => {
  const d = el.dataset.d, k = el.dataset.m, its = plannerItems(d, k), fm = foodMapNow();
  const m = openSheet(`<h2>Cambiar ${mealName(k).toLowerCase()}</h2><div class="small muted" style="margin-bottom:10px">Elige qué quieres cambiar. Mantengo las calorías y la proteína.</div><div class="col"><button class="btn block primary" data-a="new">🔄 Dame otra comida distinta</button><button class="btn block" data-a="ing">Cambiar un ingrediente</button><button class="btn block" data-a="dis">✕ Hay algo que no me gusta</button><button class="btn block" data-a="how">Otra forma de cocinarlo</button><button class="btn block ghost" data-a="x">Cerrar</button></div>`);
  const pickIng = (title, fn) => {
    const mm = openSheet(`<h2>${title}</h2><div class="list">${its.map((i, ix) => fm[i.fid] ? `<button class="li" data-i="${ix}"><div class="grow"><div class="t">${esc(rcShort(i.fid))}</div><div class="s">${esc(rcAmt(i))}</div></div></button>` : '').join('')}</div>`);
    mm.el.addEventListener('click', ev => { const b = ev.target.closest('[data-i]'); if (!b) return; mm.close(); fn(+b.dataset.i); });
  };
  m.el.addEventListener('click', ev => {
    const b = ev.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; m.close();
    if (a === 'new') { regenMeal(d, k); toast('Comida nueva', 'ok'); render(); }
    else if (a === 'how') { S.settings.recVar[d + k] = rcVar(d + k) + 1; Store.touch('core'); showMealRecipe(d, k); }
    else if (a === 'ing') pickIng('¿Qué ingrediente cambias?', ix => { const arr = flatMeal(d, k); altSheet(arr[ix].fid, arr[ix].g, (af, g) => { arr[ix] = { fid: af.id, g }; Store.touch('core'); render(); }); });
    else if (a === 'dis') pickIng('¿Cuál no te gusta?', ix => { const arr = flatMeal(d, k), it = arr[ix]; setPref(it.fid, 'dislike'); const s = swapItem(it); if (s) { arr[ix] = s; toast('Cambiado por ' + rcShort(s.fid) + '. No volverá a salir.', 'ok'); } else toast('Anotado, pero no encuentro sustituto', 'err'); Store.touch('core'); render(); });
  });
};

/* ---------------- PREPARAR ---------------- */
function cookSessions() {
  const dates = horizonDates(), H = dates.length, gap = UI.shopGap || 4, sessions = [];
  for (let t = 0; t < H; t += gap) sessions.push({ s: t, e: Math.min(H, t + gap), rows: {} });
  sessions.forEach(se => {
    for (let i = se.s; i < se.e; i++) MEALS.forEach(([k, kn]) => {
      const its = plannerItems(dates[i], k); if (!its.length) return;
      const has = id => its.find(x => x.fid === id), cremaK = has('puerro') ? 'Crema vichyssoise' : has('calabaza') ? 'Crema de calabaza' : null;
      const push = (key, label, fid, g, how) => { const row = se.rows[key] || (se.rows[key] = { key, label, fid, how, g: 0, uses: [] }); row.g += g; row.uses.push({ i, k, kn, g }); };
      if (cremaK) push(cremaK, cremaK, null, 1, 'Rehoga, cubre con agua, cuece 20 min y tritura.');
      if (has('huevo') && has('patata') && has('cebolla')) push('tortilla', 'Tortilla de patata', null, 1, 'Cuájala entera; se recalienta 1 min.');
      its.forEach(x => {
        if (cremaK && ['puerro', 'calabaza', 'zanahoria', 'cebolla'].includes(x.fid)) return;
        if (x.fid === 'patata' && has('huevo') && has('cebolla')) return;
        if (COOK_CARB.includes(x.fid)) push(x.fid, rcShort(x.fid), x.fid, x.g, RC_CARB[x.fid][0][0]);
        else if (COOK_VEG.includes(x.fid)) push(x.fid, rcShort(x.fid), x.fid, x.g, RC_VEG[x.fid][0][0]);
        else if (RC_PROT[x.fid] && x.fid !== 'huevo' && x.fid !== 'atun') push(x.fid, rcShort(x.fid), x.fid, x.g, RC_PROT[x.fid][0][0]);
      });
    });
  });
  return { dates, sessions };
}
function nPrep() {
  const { dates, sessions } = cookSessions(), any = sessions.some(s => Object.keys(s.rows).length);
  let h = `<div class="small muted" style="margin-bottom:10px">Cocinas ${sessions.filter(s => Object.keys(s.rows).length).length} veces y el resto de días solo calientas y montas.</div>`;
  if (!any) return h + `<div class="card"><p class="muted">No hay menú planificado.</p><button class="btn primary block" data-act="calGen">${icon('bolt', 'sm')} Crear mi menú</button></div>`;
  sessions.forEach((se, si) => {
    const rows = Object.values(se.rows); if (!rows.length) return; const dS = dates[se.s];
    h += `<div class="card"><div style="font-size:18px;font-weight:700;text-transform:capitalize">🍳 ${dName(dS)} ${isoDay(dS).getDate()}${dS === today() ? ' (hoy)' : ''}</div><div class="small muted" style="margin-bottom:6px">Prepara esto · ≈ ${20 + rows.length * 7} min · te dura hasta el ${dName(dates[se.e - 1]).toLowerCase()} ${isoDay(dates[se.e - 1]).getDate()}</div><div class="list">`;
    rows.sort((a, b) => (a.fid ? 1 : 0) - (b.fid ? 1 : 0)).forEach(r => {
      const key = 'ck|' + dates[0] + '|' + si + '|' + r.key, on = !!S.shop.checked[key], last = Math.max(...r.uses.map(u => u.i)), fresh = FRESH_DAY.includes(r.fid), fz = r.uses.filter(u => u.i - se.s > 3);
      const stor = fresh ? 'Cocínalo el mismo día que lo comes.' : fz.length ? `Nevera 3 días; congela lo de ${fz.map(u => dShort(dates[u.i])).join(', ')}.` : 'Guárdalo en táper en la nevera.';
      const first = r.uses[0], qty = r.fid ? nf(r.g, 0) + ' g' + (['arroz', 'pasta_sg', 'quinoa'].includes(r.fid) ? ' (crudo)' : '') : r.uses.length + (r.uses.length > 1 ? ' raciones' : ' ración');
      h += `<div class="li" style="align-items:flex-start"><button data-act="shopTick" data-k="${esc(key)}" class="chk-btn ${on ? 'on' : ''}" style="width:36px;height:36px;border-radius:10px;flex:none">${on ? icon('check', 'sm') : ''}</button><div class="grow" style="${on ? 'opacity:.45' : ''}"><div class="t">${esc(r.label)} · ${qty}</div><div class="s">${esc(r.how.replace(/\.$/, ''))}. ${esc(stor)}</div><div class="small faint">Lo comes: ${r.uses.map(u => dShort(dates[u.i]) + ' ' + u.kn.toLowerCase()).join(', ')}</div></div><button class="btn sm" data-act="mealRecipe" data-d="${dates[first.i]}" data-m="${first.k}">📖</button></div>`;
    });
    h += '</div></div>';
  });
  return h + `<div class="small faint">Desayunos y meriendas se montan al momento. Pescado: el mismo día de comprarlo o congelado.</div>`;
}

/* ---------------- MÁS ---------------- */
const MAS = [['diario', 'Diario', 'Anota lo que comes, agua, fuera de dieta, foto'], ['panel', 'Estadísticas', 'Panel con ingestas, macros y datos curiosos'], ['cal', 'Calendario del mes', 'Todos tus menús por día'], ['alimentos', 'Mis gustos y alimentos', 'Lo que te gusta y lo que no, base de alimentos'], ['nutri', 'Nutricionista', 'Generar menús y ajustar reglas'], ['compra2', 'Compra detallada', 'Lista semanal simple'], ['menus', 'Menú base', 'Tu menú tipo'], ['recetas', 'Comidas y recetas guardadas', ''], ['plan', 'Plan semanal (editar)', 'Editar alimento a alimento']];
function nMas() { return `<div class="list">${MAS.map(m => `<button class="li" data-act="sub" data-k="nutri" data-s="${m[0]}"><div class="grow"><div class="t">${m[1]}</div>${m[2] ? `<div class="s">${m[2]}</div>` : ''}</div>${icon('chev', 'sm')}</button>`).join('')}</div>`; }

const _V2 = V.nutri;
V.nutri = function () {
  const s = UI.sub.nutri;
  let h = `<div class="screen"><div class="head"><div><div class="sub">Objetivo ${nf(S.settings.kcal, 0)} kcal · ${S.settings.p} P · ${S.settings.c} C · ${S.settings.f} G</div><h1>Nutrición</h1></div></div>`;
  if (SIMPLE.includes(s)) return h + simpleTabs() + (s === 'comer' ? nComer() : s === 'cocina' ? nPrep() : s === 'compra' ? smartShop() : nMas()) + '</div>';
  h += `<button class="btn sm" data-act="sub" data-k="nutri" data-s="mas" style="margin-bottom:12px">${icon('chevl', 'sm')} Volver</button>`;
  const body = s === 'diario' ? nDiary() : s === 'panel' ? nPanel() : s === 'cal' ? nCal() : s === 'nutri' ? nNutritionist() : s === 'compra2' ? nShop() : s === 'menus' ? nMenus() : s === 'alimentos' ? nFoods() : s === 'recetas' ? nRecipes() : nPlan();
  return h + body + '</div>';
};

/* ---------------- anotaciones pendientes (una sola vez) ---------------- */
const PENDING = [{ id: 'cena-contracuixa-20261203', date: '2026-12-03', meal: 'cena', fid: 'bp_contracuixa_pebre', g: 366, text: 'Contramuslo de pollo deshuesado con pimienta (Bonpreu, 366 g)' }];
const pendingCard = () => PENDING.filter(p => !(S.settings.pendingDone || {})[p.id]).map(p => `<div class="card hero"><div class="small muted">Pendiente de anotar · ${mealName(p.meal).toLowerCase()} del ${fmtDate(p.date)}</div><div style="font-weight:700;margin:4px 0">${esc(p.text)}</div><div class="small muted" style="margin-bottom:10px">${nf(p.g, 0)} g · ≈ ${kcalFmt(foodMapNow()[p.fid].k * p.g / 100)} kcal · P ${nf(foodMapNow()[p.fid].p * p.g / 100, 0)} g</div><button class="btn primary block" data-act="pendAdd" data-id="${p.id}">✓ Añadir a la cena de hoy</button></div>`).join('');
ACT.pendAdd = el => {
  const p = PENDING.find(x => x.id === el.dataset.id), f = p && foodMapNow()[p.fid]; if (!f) return;
  logFood(p.date, p.meal, f, p.g); (S.settings.pendingDone || (S.settings.pendingDone = {}))[p.id] = 1; Store.touch('core');
  UI.cDay = p.date; toast('Añadido a la cena', 'ok'); render();
};
const _V4 = V.nutri;
V.nutri = function () { let h = _V4(); if (UI.sub.nutri === 'comer') { const c = pendingCard(); if (c) { const k = h.indexOf('<div class="row sb" style="margin-bottom:8px">'); if (k > 0) h = h.slice(0, k) + c + h.slice(k); } } return h; };
