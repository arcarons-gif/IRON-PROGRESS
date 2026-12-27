/* v-dietista.js — «Tu nutricionista»: genera menús por día según tu entrenamiento, tus gustos y tu objetivo */
const GEN = {
  share: { desayuno: 0.25, media: 0.10, comida: 0.33, merienda: 0.10, cena: 0.22 },
  pshare: { desayuno: 0.24, media: 0.08, comida: 0.32, merienda: 0.10, cena: 0.26 },
  cap: { pollo: 230, ternera: 210, pavo: 230, salmon: 190, merluza: 250, atun: 160, tofu: 200, huevo: 220, tortitas: 60, avena: 110, pan_sg: 160, aceite: 25, aguacate: 100, almendras: 35, nueces: 35, cacahuete: 35, datiles: 40, miel: 25, platano: 250, manzana: 270, naranja: 300, soja_yog: 375, soja_beb: 500, prot_veg: 40, verduras: 300, brocoli: 300, lentejas: 400, garbanzos: 350, patata: 500, boniato: 450, arroz: 130, pasta_sg: 130, quinoa: 110, arroz_coc: 400 },
  roles: {
    desayuno: { carb: ['avena', 'pan_sg', 'tortitas', 'quinoa'], prot: ['huevo', 'soja_yog', 'tofu', 'prot_veg'], fruit: ['platano', 'manzana', 'naranja'], nuts: ['almendras', 'nueces', 'cacahuete', 'aguacate'] },
    media: { fruit: ['platano', 'manzana', 'naranja', 'datiles'], nuts: ['almendras', 'nueces', 'cacahuete'], prot: ['soja_yog', 'prot_veg'] },
    comida: { prot: ['pollo', 'ternera', 'pavo', 'salmon', 'merluza', 'atun', 'tofu'], carb: ['arroz', 'pasta_sg', 'quinoa', 'patata', 'boniato', 'arroz_coc'], leg: ['lentejas', 'garbanzos'], veg: ['verduras', 'brocoli'], oil: ['aceite'] },
    merienda: { dairy: ['soja_yog', 'soja_beb'], carb: ['tortitas', 'pan_sg'], fruit: ['platano', 'manzana', 'naranja', 'datiles'], nuts: ['almendras', 'nueces', 'cacahuete'] },
    cena: { prot: ['pollo', 'ternera', 'pavo', 'salmon', 'merluza', 'atun', 'tofu', 'huevo'], carb: ['patata', 'boniato', 'arroz_coc', 'pan_sg', 'pasta_sg', 'quinoa'], veg: ['verduras', 'brocoli'], oil: ['aceite'] }
  },
  /* receta de cada comida: [rol, macro que cubre, parte de lo que falta] — fijo = gramos */
  steps: {
    desayuno: [['prot', 'p', 0.6], ['carb', 'c', 0.7], ['fruit', 'c', 1], ['nuts', 'f', 1]],
    media: [['fruit', 'c', 0.6], ['nuts', 'f', 1], ['prot', 'p', 0.7]],
    comida: [['prot', 'p', 0.62], ['veg', 150], ['carb', 'c', 1], ['oil', 'f', 1]],
    merienda: [['dairy', 'p', 0.8], ['fruit', 'c', 0.7], ['carb', 'c', 1], ['nuts', 'f', 1]],
    cena: [['prot', 'p', 0.68], ['veg', 200], ['carb', 'c', 1], ['oil', 'f', 1]]
  }
};
/* entreno a las 18:00: más hidratos y poca grasa en la merienda (pre) y cena con proteína+hidratos (post) */
const TRAIN_SHARE = { desayuno: 0.22, media: 0.08, comida: 0.30, merienda: 0.17, cena: 0.23 };
const genSeeds = () => S.settings.genSeeds || (S.settings.genSeeds = {});
const LEGS = ['cuadriceps', 'gluteos', 'isquios', 'gemelos', 'aductores'];
function dayKind(d) {
  const pl = plannedFor(d), ss = sessionsOn(d);
  const ids = [...new Set([...pl.map(p => p.dayId), ...ss.map(s => s.dayId)])].filter(id => id !== 'libre' && dayOf(id));
  if (!ids.length && !ss.length) return { k: 'descanso', name: 'Descanso', f: 0.9, ids };
  let legs = 0; ids.forEach(id => dayOf(id).items.forEach(it => { const ex = exOf(it.ex); if (ex && ex.p && LEGS.includes(ex.p[0])) legs++; }));
  const nm = ids.length ? ids.map(id => dayOf(id).name).join(' + ') : 'Entreno libre';
  return legs >= 3 ? { k: 'pierna', name: nm, f: 1.06, ids } : { k: 'fuerza', name: nm, f: 1, ids };
}
/* media del factor de la semana: así tu objetivo diario es la MEDIA semanal (entreno sube, descanso baja, el total cuadra) */
const _mfMemo = {};
function weekMeanF(d) {
  const ws = weekStart(d), now = Date.now(), m = _mfMemo[ws]; if (m && now - m.t < 1500) return m.v;
  let t = 0; for (let i = 0; i < 7; i++) t += dayKind(addDays(ws, i)).f; const v = t / 7 || 1; _mfMemo[ws] = { t: now, v }; return v;
}
function dayTarget(d) {
  const st = S.settings, kd = dayKind(d), baseline = Math.round(st.kcal * kd.f / weekMeanF(d) / 10) * 10;
  const mode = Lifestyle.resolve(d, S.wellness?.periods || [], baseline);
  const k = mode.targetKcal >= 4 * st.p + 9 * Math.round(st.f * (kd.k === 'descanso' ? 0.95 : 1)) ? mode.targetKcal : baseline;
  const p = st.p, f = Math.round(st.f * (kd.k === 'descanso' ? 0.95 : 1)), c = Math.max(0, Math.round((k - 4 * p - 9 * f) / 4));
  return { kind: kd, k, p, c, f, lifestyle: mode.mode, targetNeedsReview: mode.requiresReview || k !== mode.targetKcal };
}
function genPool(ids, meal, role, d, seedKey) {
  const fm = foodMapNow();
  let L = ids.map(id => fm[id]).filter(f => f && !foodFlags(f).length && foodPref(f.id) !== 'dislike');
  if (!L.length) return [];
  if (S.settings.gustosDone) { const lk = L.filter(f => foodPref(f.id) === 'like'); if (lk.length) L = lk; }
  const liked = L.filter(f => foodPref(f.id) === 'like');
  const pool = [...L, ...liked];
  let h = 0; for (const ch of meal + role) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const sd = (genSeeds()[seedKey] || 0) + (genSeeds()[String(seedKey).slice(0, 10)] || 0), stp = [3, 5, 7, 11, 13].find(x => pool.length % x !== 0) || 1, off = (h + d * 3 + sd * stp) % pool.length;
  return [...pool.slice(off), ...pool.slice(0, off)].filter((f, i, a) => a.findIndex(x => x.id === f.id) === i);
}
const gRound = (f, g, cap) => {
  g = Math.min(g, cap);
  if (f.unit && f.unit.g >= 50) { const u = f.id === 'huevo' ? 1 : 0.5; g = Math.round(g / f.unit.g / u) * u * f.unit.g; if (g < f.unit.g * u) g = f.unit.g * u; return Math.min(g, Math.max(cap, f.unit.g * u)); }
  return Math.max(5, Math.round(g / 5) * 5);
};
function genDay(date, dIdx) {
  const T = dayTarget(date), fm = foodMapNow(), out = {}, used = new Set(), adj = [], train = T.kind.k !== 'descanso', SH = train ? TRAIN_SHARE : GEN.share;
  const wantFish = (dIdx === 1 || dIdx === 4), wantLeg = (dIdx === 0 || dIdx === 3 || dIdx === 5);
  MEALS.forEach(([meal]) => {
    const tgt = { p: T.p * GEN.pshare[meal], f: T.f * SH[meal] * (train && meal === 'merienda' ? 0.4 : 0.95), c: T.c * SH[meal] }, rem = { ...tgt };
    const items = [], R = GEN.roles[meal], seedKey = date + meal;
    GEN.steps[meal].forEach(st => {
      let role = st[0], ids = R[role];
      if (meal === 'comida' && role === 'carb' && wantLeg && genPool(R.leg, meal, 'leg', dIdx, seedKey).length) role = 'leg';
      if (role === 'leg') ids = R.leg;
      const pool0 = genPool(ids, meal, role, dIdx, seedKey); let pool = pool0.filter(f => !used.has(meal + role + f.id)); if (!pool.length) pool = pool0;
      if (role === 'prot' && (meal === 'comida' || meal === 'cena')) {
        pool = pool.filter(f => !items.length || true);
        const other = out.comida && meal === 'cena' ? out.comida.map(x => x.fid) : [];
        { const p2 = pool.filter(f => !other.includes(f.id)); if (p2.length) pool = p2; } 
        if (wantFish && meal === (dIdx === 1 ? 'comida' : 'cena')) { const fish = pool.filter(f => ['salmon', 'merluza', 'atun', 'bacalao', 'dorada'].includes(f.id)); if (fish.length) pool = [...fish, ...pool.filter(f => !fish.includes(f))]; }
      }
      if (meal === 'cena' && role === 'carb' && out.comida && out.comida.some(x => R.carb.includes(x.fid))) { const o = out.comida.map(x => x.fid); { const p2 = pool.filter(f => !o.includes(f.id)); if (p2.length) pool = p2; } }
      const f = pool[0]; if (!f) return;
      let g;
      if (typeof st[1] === 'number') g = st[1];
      else { const m = st[1], need = Math.max(0, rem[m] * st[2]); if (!f[m] || f[m] < 0.5) return; g = need / f[m] * 100; if (need < 1) return; }
      const cap = GEN.cap[f.id] || 300; g = gRound(f, g, cap); if (g <= 0) return;
      if (role === 'oil') g = Math.min(g, 20);
      const it = { fid: f.id, g }; items.push(it); if (role === 'carb' || role === 'leg') adj.push({ it, f, cap, meal });
      const s = scaleF(f, g); rem.p -= s.p; rem.c -= s.c; rem.f -= s.f;
    });
    out[meal] = items;
  });
  /* corrección fina de energía con los hidratos principales */
  const tot = () => itemsTotals(MEALS.flatMap(([m]) => out[m]));
  for (let n = 0; n < 4; n++) {
    const t = tot(), diff = T.k - t.k; if (Math.abs(diff) < T.k * 0.03 || !adj.length) break;
    adj.forEach(a => { const dg = diff / adj.length / (a.f.k / 100); let ng = Math.max(a.f.unit ? 5 : 20, Math.min(a.cap, a.it.g + dg)); a.it.g = gRound(a.f, ng, a.cap); });
  }
  return { items: out, total: tot(), target: T };
}
const genWeekStart = w => addDays(weekStart(today()), 7 * w);
function genApply(w, overwrite) {
  const ws = genWeekStart(w); let n = 0, skipped = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i);
    if (d < today()) continue;
    const has = S.planner[d] && MEALS.some(([k]) => (S.planner[d][k] || []).length);
    if (has && !overwrite) { skipped++; continue; }
    const r = genDay(d, i); S.planner[d] = {}; MEALS.forEach(([k]) => { S.planner[d][k] = r.items[k].map(x => ({ fid: x.fid, g: x.g })); }); n++;
  }
  Store.touch('core'); return { n, skipped };
}
ACT.nutriGen = async el => {
  const w = +el.dataset.w, ws = genWeekStart(w);
  const has = Array.from({ length: 7 }, (_, i) => addDays(ws, i)).some(d => d >= today() && S.planner[d] && MEALS.some(([k]) => (S.planner[d][k] || []).length));
  let over = false;
  if (has) { const r = await formDlg({ title: 'Ya hay menús en esa semana', submit: 'Generar', fields: [{ name: 'o', label: 'Sustituir también los días que ya tienen menú', type: 'checkbox', value: false }], note: 'Si no lo marcas, solo relleno los días vacíos (desde hoy).' }); if (!r) return; over = !!r.o; }
  const r = genApply(w, over); UI.genWeek = w;
  toast(r.n ? `${r.n} día(s) generados` + (r.skipped ? ` · ${r.skipped} conservados` : '') : 'No había días que rellenar', r.n ? 'ok' : undefined); render();
};
ACT.nutriDayRegen = el => { const d = el.dataset.d, i = diffDays(weekStart(d), d); genSeeds()[d] = (genSeeds()[d] || 0) + 1; const r = genDay(d, i); S.planner[d] = {}; MEALS.forEach(([k]) => { S.planner[d][k] = r.items[k].map(x => ({ fid: x.fid, g: x.g })); }); Store.touch('core'); render(); };
ACT.nutriWeek = el => { UI.genWeek = +el.dataset.w; render(); };

function nNutritionist() {
  const w = UI.genWeek || 0, ws = genWeekStart(w), st = S.settings, c = prefCounts();
  let h = `<div class="card hero"><h4>Tu nutricionista</h4><h2 style="margin:6px 0 4px;font-size:26px">Menús que encajan con tu entrenamiento</h2><p class="muted small">Calculo cada día según el entreno que te toca (más carbohidratos en pierna, menos en descanso), mantengo tu proteína (${st.p} g) y tus grasas, evito gluten, lactosa, chocolate y lo que no te gusta, y con ese plan se genera la lista de la compra.</p>
  <div class="row wrap" style="margin-top:10px"><button class="btn primary" data-act="nutriGen" data-w="${w}">${icon('bolt', 'sm')} Generar ${w ? 'la próxima semana' : 'esta semana'}</button><button class="btn" data-act="sub" data-k="nutri" data-s="compra">${icon('cart', 'sm')} Lista de la compra</button></div></div>`;
  h += `<div class="pill-tabs"><button class="${w === 0 ? 'on' : ''}" data-act="nutriWeek" data-w="0">Esta semana</button><button class="${w === 1 ? 'on' : ''}" data-act="nutriWeek" data-w="1">Próxima semana</button></div>`;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), T = dayTarget(d), has = S.planner[d] && MEALS.some(([k]) => (S.planner[d][k] || []).length);
    const tot = has ? itemsTotals(MEALS.flatMap(([k]) => plannerItems(d, k))) : null, dv = tot ? tot.k - T.k : 0;
    const chip = { pierna: 'lime', fuerza: '', descanso: '' }[T.kind.k];
    h += `<div class="card"><div class="ctitle"><div><h3 style="margin:0">${DAYS[i]} ${parseISO(d).getDate()}${d === today() ? ' · hoy' : ''}</h3><div class="small muted">${esc(T.kind.name)} <span class="chip ${chip}">${T.kind.k}</span></div></div>${d >= today() ? `<button class="btn sm" data-act="${has ? 'nutriDayRegen' : 'nutriGenDay'}" data-d="${d}" ${has ? '' : ''}>${icon('swap', 'sm')} ${has ? 'Otra opción' : 'Generar'}</button>` : ''}</div>
    ${T.kind.k !== 'descanso' ? '<div class="small lime" style="margin-top:6px">Entreno ≈18:00 · merienda ≈16:45 (hidratos, poca grasa) · cena después con proteína e hidratos</div>' : ''}<div class="small" style="margin-top:6px">Objetivo: <b>${kcalFmt(T.k)}</b> kcal · P ${T.p} · C ${T.c} · G ${T.f}</div>`;
    if (has) {
      h += `<div class="small ${Math.abs(dv) > T.k * 0.06 ? 'amber' : 'muted'}">Plan: ${kcalFmt(tot.k)} kcal (${dv >= 0 ? '+' : '−'}${kcalFmt(Math.abs(dv))}) · P ${nf(tot.p, 0)} · C ${nf(tot.c, 0)} · G ${nf(tot.f, 0)}</div><div class="list" style="margin-top:8px">${MEALS.map(([k, name]) => { const its = (S.planner[d][k] || []).flatMap(entryItems); if (!its.length) return ''; const fm = foodMapNow(); return `<div class="li"><div class="grow"><div class="t">${name} <a href="#" data-act="mealRecipe" data-d="${d}" data-m="${k}" class="lime small" style="margin-left:6px">📖 Ver receta</a></div><div class="s">${its.map(x => fm[x.fid] ? esc(fm[x.fid].n.replace(/ \(.*\)/, '')) + ' ' + nf(x.g, 0) + ' g' : '').filter(Boolean).join(' · ')}</div></div></div>`; }).join('')}</div>`;
    }
    h += '</div>';
  }
  h += `<div class="card"><h4>Reglas que sigo</h4><ul class="small muted" style="margin:6px 0 0 18px;line-height:1.55"><li>Proteína fija cada día y repartida en 5 tomas.</li><li>Pierna: +6 % de energía en hidratos. Descanso: −10 % en hidratos.</li><li>Entrenas a las 18:00: en días de entreno la merienda (≈16:45) lleva más hidratos y poca grasa, y la cena repone con proteína e hidratos.</li><li>Pescado 2 veces a la semana, legumbres 3 veces (si te gustan).</li><li>Sin repetir la misma proteína en comida y cena.</li><li>Los alimentos con ♥ salen más; los marcados con ✕ no salen nunca.</li><li>Todo es editable: toca cualquier comida en «Plan semanal».</li></ul><div class="small faint" style="margin-top:8px">${c.l} te gustan · ${c.d} no te gustan. <button class="btn sm ghost" data-act="sub" data-k="nutri" data-s="alimentos">Ajustar gustos</button></div></div>`;
  return h;
}
ACT.nutriGenDay = el => { const d = el.dataset.d, i = diffDays(weekStart(d), d); const r = genDay(d, i); S.planner[d] = {}; MEALS.forEach(([k]) => { S.planner[d][k] = r.items[k].map(x => ({ fid: x.fid, g: x.g })); }); Store.touch('core'); render(); };

/* ---- sustituir lo que no te gusta, manteniendo la ingesta ---- */
const dislikedIds = () => allFoods().filter(f => foodPref(f.id) === 'dislike').map(f => f.id);
function swapItem(it) { const a = foodAlts(it.fid, it.g)[0]; return a ? { fid: a.f.id, g: a.g } : null; }
function swapEntries(arr) {
  let n = 0, miss = 0; const out = [];
  arr.forEach(p => {
    const its = entryItems(p);
    if (!its.some(i => foodPref(i.fid) === 'dislike')) { out.push(p); return; }
    its.forEach(i => { if (foodPref(i.fid) === 'dislike') { const s = swapItem(i); if (s) { out.push(s); n++; } else { out.push({ fid: i.fid, g: i.g }); miss++; } } else out.push({ fid: i.fid, g: i.g }); });
  });
  return { out, n, miss };
}
function countDislikedUse() {
  let n = 0; const dis = new Set(dislikedIds()), chk = arr => arr.flatMap(entryItems).forEach(i => { if (dis.has(i.fid)) n++; });
  const b = menuBase(); MEALS.forEach(([k]) => chk(b[k] || []));
  Object.keys(S.planner).forEach(d => { if (d >= today()) MEALS.forEach(([k]) => chk((S.planner[d] || {})[k] || [])); });
  return n;
}
ACT.swapDisliked = async () => {
  const use = countDislikedUse(); if (!use) { toast('Tu menú y tu plan ya no llevan nada que no te guste', 'ok'); return; }
  if (!(await confirmDlg('Sustituir alimentos', `Hay ${use} alimento(s) que no te gustan en tu menú base y en tu plan desde hoy. Los cambio por la mejor alternativa con la misma ingesta. Las comidas guardadas que los lleven se desglosan en alimentos sueltos.`, 'Sustituir'))) return;
  let n = 0, miss = 0; const b = menuBase();
  MEALS.forEach(([k]) => { const r = swapEntries(b[k] || []); b[k] = r.out; n += r.n; miss += r.miss; });
  Object.keys(S.planner).forEach(d => { if (d < today()) return; MEALS.forEach(([k]) => { const a = (S.planner[d] || {})[k]; if (a && a.length) { const r = swapEntries(a); S.planner[d][k] = r.out; n += r.n; miss += r.miss; } }); });
  Store.touch('core'); toast(`${n} sustitución(es)` + (miss ? ` · ${miss} sin alternativa` : ''), 'ok'); render();
};
function dislikeCard() {
  const ids = dislikedIds(), fm = foodMapNow();
  if (!ids.length) return `<div class="card"><h4>Lo que no te gusta</h4><p class="small muted" style="margin:6px 0 10px">Aún no has marcado nada. Marca con ✕ lo que no te gusta y te propongo qué comer en su lugar con la misma ingesta.</p><button class="btn sm primary" data-act="prefQuick">${icon('heart', 'sm')} Valorar alimentos</button> <button class="btn sm" data-act="sub" data-k="nutri" data-s="alimentos">Ir a Alimentos</button></div>`;
  const use = countDislikedUse();
  return `<div class="card"><div class="ctitle"><h4>Lo que no te gusta → qué comer en su lugar</h4></div><div class="list">${ids.map(id => {
    const f = fm[id], rp = f.unit ? f.unit.g : 100, al = foodAlts(id, rp).slice(0, 3);
    return `<div class="li" style="align-items:flex-start"><div class="grow"><div class="t">✕ ${esc(f.n)}</div><div class="s">${nf(rp, 0)} g ≈ ${al.length ? al.map(a => `${nf(a.g, 0)} g de ${esc(a.f.n.replace(/ \(.*\)/, ''))}`).join(' · ') : 'sin alternativa equivalente'}</div></div><button class="btn sm ghost" data-act="altOf" data-id="${id}">Más</button></div>`;
  }).join('')}</div><div class="small ${use ? 'amber' : 'muted'}" style="margin:8px 0">${use ? `Aparecen ${use} vez/veces en tu menú base o plan.` : 'Tu menú y tu plan ya están libres de ellos.'}</div>${use ? `<button class="btn primary block" data-act="swapDisliked">${icon('swap', 'sm')} Sustituir en mi menú y plan</button>` : ''}</div>`;
}
ACT.altOf = el => { const f = foodMapNow()[el.dataset.id]; if (f) altSheet(f.id, f.unit ? f.unit.g : 100); };
const _nNut = nNutritionist;
nNutritionist = function () { const h = _nNut(), i = h.indexOf('<div class="pill-tabs">'); return i < 0 ? dislikeCard() + h : h.slice(0, i) + dislikeCard() + h.slice(i); };
