/* v-extras.js — comer fuera, suplementos, importar receta, logros y rachas, importar Hevy/Strong, pendientes */
const fold2 = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
/* ---------- 1. comer fuera ---------- */
const RESTO = [
  ['Menú del día (primero, segundo y postre)', 850, 38, 90, 36, 'ración'], ['Paella (plato)', 650, 28, 85, 20, 'plato', 'g'], ['Pizza entera mediana', 1100, 45, 135, 40, 'pizza', 'g'], ['Hamburguesa completa con patatas', 950, 35, 90, 48, 'menú', 'g'],
  ['Kebab / dürüm', 800, 38, 75, 38, 'unidad', 'g'], ['Sushi (8 piezas variadas)', 400, 18, 62, 8, 'bandeja'], ['Bocadillo de lomo con queso', 650, 32, 62, 28, 'unidad', 'g'], ['Ensalada mixta con atún', 350, 22, 14, 22, 'plato'],
  ['Pasta con salsa (plato)', 700, 22, 105, 22, 'plato', 'g'], ['Tapas variadas (ración media)', 500, 22, 30, 32, 'ración'], ['Pollo asado con patatas', 750, 48, 55, 36, 'ración'], ['Entrecot con guarnición', 800, 52, 40, 48, 'ración'],
  ['Arroz tres delicias / chino', 650, 20, 95, 20, 'plato', 'g'], ['Desayuno de bar (tostada y café con leche)', 350, 10, 52, 11, 'ración', 'g'], ['Postre (tarta / helado)', 380, 5, 48, 19, 'ración']
];
function restoFood(r, i) { const id = 'rf_' + i; let f = (S.customFoods || []).find(x => x.id === id); if (!f) { f = { id, n: r[0] + ' (restaurante)', cat: 'Fuera de dieta', k: r[1], p: r[2], c: r[3], f: r[4], al: [], warn: 'Estimación media de restaurante: varía mucho con el local y la ración.', unit: { n: r[5], g: 100 }, flags: { gluten: /pizza|pasta|bocadillo|kebab|menú|hamburguesa|tapas|desayuno|postre|chino/i.test(r[0]), lactose: /queso|pizza|postre|hamburguesa|desayuno/i.test(r[0]), chocolate: false }, approx: true, custom: true }; S.customFoods.push(f); Store.touch('core'); } return f; }
ACT.eatOut = () => {
  const m = openSheet(`<h2>🍽️ Comer fuera</h2><p class="muted small">Estimaciones medias por ración. Si dudas, redondea al alza o descríbelo al asistente.</p><div class="list">${RESTO.map((r, i) => `<button class="li" data-i="${i}"><div class="grow"><div class="t">${esc(r[0])}</div><div class="s">${r[1]} kcal · P ${r[2]} · C ${r[3]} · G ${r[4]}</div></div></button>`).join('')}</div><button class="btn block" style="margin-top:8px" data-ai="1">💬 Descríbeselo al asistente (con foto)</button>`);
  m.el.addEventListener('click', async e => {
    if (e.target.closest('[data-ai]')) { m.close(); if (window.__chatAsk) window.__chatAsk('Voy a comer fuera. Te cuento qué es y me ayudas a estimar calorías y macros: '); return; }
    const b = e.target.closest('[data-i]'); if (!b) return; const r = RESTO[+b.dataset.i], f = restoFood(r, +b.dataset.i); if (!(await flagCheck(f))) return;
    const meal = await pickMeal(); if (!meal) return; const per = r[1]; f.k = r[1] / 1; logFood(today(), meal, { ...f, k: r[1], p: r[2], c: r[3], f: r[4] }, 100, true); m.close(); toast('Añadido: ' + r[1] + ' kcal', 'ok'); render();
  });
};
async function pickMeal() { const h = new Date().getHours(), def = h < 10 ? 'desayuno' : h < 12 ? 'media' : h < 16 ? 'comida' : h < 19 ? 'merienda' : 'cena'; const r = await formDlg({ title: '¿En qué comida?', submit: 'Añadir', fields: [{ name: 'm', label: 'Comida', type: 'select', value: def, options: MEALS.map(([v, l]) => ({ v, l })) }] }); return r ? r.m : null; }
/* ---------- 3. importar receta (pegando texto) ---------- */
const RC_U = { g: 1, gr: 1, kg: 1000, ml: 1, l: 1000, cl: 10 };
function rcParse(txt) {
  const lines = txt.split(/\n+/).map(s => s.trim()).filter(Boolean), name = lines.length && !/^\d/.test(lines[0]) ? lines.shift().replace(/^receta[: ]*/i, '') : 'Receta importada', fm = allFoods(), items = [], miss = []; const steps = [];
  lines.forEach(l => {
    const m = l.replace(/^(?:[-•*·]\s*|\d+[.)]\s+(?=\d))/, '').match(/^(\d+(?:[.,]\d+)?)\s*(kg|gr|g|ml|cl|l|cucharadas?|cucharaditas?|unidades?|u)?\.?\s*(?:de\s+)?(.+)$/i);
    if (!m) { if (l.length > 25) steps.push(l.replace(/^\d+[.)]\s*/, '')); return; }
    const q = parseFloat(m[1].replace(',', '.')), u = (m[2] || '').toLowerCase(), words = fold2(m[3]).replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w.length > 2).map(w => w.length > 4 ? w.replace(/(es|s)$/, '') : w);
    let best = null, sc = 0; fm.forEach(f => { const n = fold2(f.n); let s = 0; words.forEach(w => { if (n.includes(w)) s += w.length; }); if (fold2(f.id) === words[0]) s += 3; if (s > sc) { sc = s; best = f; } });
    if (!best || sc < 4) { miss.push(l); return; }
    let g = q * (RC_U[u] || 0); if (!g) g = /cucharad/.test(u) ? q * (/ita/.test(u) ? 5 : 15) : q * ((best.unit && best.unit.g) || 100);
    items.push({ fid: best.id, g: Math.round(g) });
  });
  return { name: name.slice(0, 60), items, steps, miss };
}
ACT.rcImport = () => {
  const m = openSheet(`<h2>🔗 Importar receta</h2><p class="muted small">Pega aquí el texto de la receta (título, ingredientes con cantidad y pasos). Las webs no se pueden leer desde la app, así que copia el texto de la página.</p><div class="field"><label>Texto de la receta</label><textarea id="rcT" rows="9" placeholder="Pollo al limón\n300 g pechuga de pollo\n1 limón\n1 cucharada aceite de oliva\nCocina el pollo en la sartén…"></textarea></div><div id="rcR"></div><div class="row" style="gap:8px;margin-top:8px"><button class="btn grow" data-ai="1">💬 Que lo haga el asistente</button><button class="btn primary grow" data-ok="1">Importar</button></div>`);
  m.el.addEventListener('click', async e => {
    const t = m.el.querySelector('#rcT').value; if (e.target.closest('[data-ai]')) { m.close(); if (window.__chatAsk) window.__chatAsk('Quiero importar esta receta y adaptarla a mis alimentos y mis restricciones: ' + t); return; }
    if (!e.target.closest('[data-ok]')) return; const r = rcParse(t); if (!r.items.length) { toast('No he reconocido ingredientes: pon cantidades como «200 g pollo»', 'err'); return; }
    const ok = await confirmDlg('Importar «' + r.name + '»', `${r.items.length} ingredientes reconocidos` + (r.miss.length ? `. No reconocidos: ${r.miss.slice(0, 5).join('; ')}` : '') + '.', 'Guardar');
    if (!ok) return; S.recipes.push({ id: uid(), name: r.name, kind: 'comida', meal: 'comida', items: r.items, steps: r.steps.join('\n'), servings: 1 }); Store.touch('core'); m.close(); toast('Receta guardada', 'ok'); render();
  });
};
/* ---------- 4. logros, rachas y retos ---------- */
function stats() {
  const dates = new Set(Object.keys(S.food).filter(d => (S.food[d] || []).length)); let fs = 0, fb = 0, run = 0;
  for (let i = 0; i < 400; i++) { const d = addDays(today(), -i); if (dates.has(d)) { run++; fb = Math.max(fb, run); } else { if (i === 0) continue; if (!fs) fs = run; run = 0; } } if (!fs) fs = run; 
  const wk = {}; S.sessions.forEach(s => { const w = weekStart(s.date); wk[w] = (wk[w] || 0) + 1; }); let ws = 0, w0 = weekStart(today()); if (!wk[w0]) w0 = addDays(w0, -7); while (wk[w0] >= 2) { ws++; w0 = addDays(w0, -7); }
  let vol = 0; S.sessions.forEach(s => s.exercises.forEach(e => { const ex = exOf(e.exId); if (ex) e.sets.forEach(st => { if (st.done !== false && st.type !== 'warm') vol += setVolume(ex, st, s.bw) || 0; }); }));
  let pd = 0; dates.forEach(d => { if (dayTotals(d).p >= S.settings.p * 0.9) pd++; });
  const w0g = weightLog().length ? weightLog()[0].weight : null, gain = latestWeight() && w0g ? latestWeight() - w0g : 0;
  return { sess: S.sessions.length, foodDays: dates.size, foodStreak: fs, foodBest: Math.max(fb, fs), wkStreak: ws, vol, protDays: pd, gain, steps: Object.values(S.daily).filter(d => d && d.steps >= 10000).length };
}
const BADGES = [['🥇', 'Primer entreno', s => s.sess >= 1], ['💪', '10 entrenos', s => s.sess >= 10], ['🏅', '25 entrenos', s => s.sess >= 25], ['🏆', '50 entrenos', s => s.sess >= 50], ['👑', '100 entrenos', s => s.sess >= 100],
['🍽️', 'Primer día registrado', s => s.foodDays >= 1], ['🔥', 'Racha de 7 días comiendo', s => s.foodBest >= 7], ['🔥', 'Racha de 30 días', s => s.foodBest >= 30], ['🥩', '10 días con proteína cumplida', s => s.protDays >= 10], ['📅', '4 semanas seguidas entrenando', s => s.wkStreak >= 4],
['🏋️', '10 toneladas movidas', s => s.vol >= 10000], ['🏋️', '100 toneladas movidas', s => s.vol >= 100000], ['⚖️', '+1 kg desde el inicio', s => s.gain >= 1], ['⚖️', '+3 kg desde el inicio', s => s.gain >= 3], ['👟', '5 días de 10.000 pasos', s => s.steps >= 5]];
function weeklyChallenge() {
  const ws = weekStart(today()), we = addDays(ws, 6), n = Math.floor(parseISO(ws).getTime() / 6048e5) % 4, tgt = (S.settings.setup && S.settings.setup.days) || 4;
  const sess = S.sessions.filter(s => s.date >= ws && s.date <= we).length; let fd = 0, pd = 0, st = 0; for (let i = 0; i < 7; i++) { const d = addDays(ws, i); if ((S.food[d] || []).length) fd++; if (dayTotals(d).p >= S.settings.p * 0.9) pd++; if (((S.daily[d] || {}).steps || 0) >= 8000) st++; }
  return [['Completa tus ' + tgt + ' entrenos', sess, tgt], ['Registra la comida 7 días', fd, 7], ['Cumple la proteína 5 días', pd, 5], ['8.000 pasos 4 días', st, 4]][n];
}
function achCard() {
  const s = stats(), got = BADGES.filter(b => b[2](s)), c = weeklyChallenge(), xp = s.sess * 10 + s.foodDays * 2 + got.length * 25, lvl = Math.floor(Math.sqrt(xp / 20)) + 1;
  return `<div class="card"><div class="ctitle"><h4>🏆 Logros y rachas</h4><span class="chip lime">Nivel ${lvl}</span></div>
  <div class="row" style="gap:8px;margin-bottom:8px"><div class="card" style="flex:1;margin:0;text-align:center"><div class="num">${s.foodStreak}</div><div class="small muted">días seguidos comida</div></div><div class="card" style="flex:1;margin:0;text-align:center"><div class="num">${s.wkStreak}</div><div class="small muted">semanas entrenando</div></div></div>
  <div class="small muted">Reto de la semana: <b>${c[0]}</b></div><div style="height:6px;background:var(--card2);border-radius:6px;margin:4px 0 10px"><div style="height:100%;width:${Math.min(100, c[1] / c[2] * 100)}%;background:var(--lime);border-radius:6px"></div></div><div class="small faint" style="margin:-6px 0 8px">${Math.min(c[1], c[2])} de ${c[2]}${c[1] >= c[2] ? ' · ¡conseguido! 🎉' : ''}</div>
  <div class="row wrap" style="gap:6px">${BADGES.map(b => { const ok = b[2](s); return `<span class="chip ${ok ? 'lime' : ''}" style="${ok ? '' : 'opacity:.4'}">${b[0]} ${b[1]}</span>`; }).join('')}</div><div class="small faint" style="margin-top:8px">${got.length} de ${BADGES.length} logros</div></div>`;
}
/* ---------- 5. importar Hevy / Strong ---------- */
const HV = [['bench press (dumbbell)', 'pbm'], ['bench press (barbell)', 'pbb'], ['incline bench press (dumbbell)', 'pin'], ['pull up', 'dpr'], ['chin up', 'dsu'], ['bent over row (barbell)', 'rbr'], ['lateral raise', 'ela'], ['bicep curl (barbell)', 'cba'], ['hammer curl', 'cma'], ['triceps pushdown', 'tpo'], ['lat pulldown', 'jalon_pecho'], ['seated cable row', 'remo_polea'], ['overhead press (dumbbell)', 'pmi'], ['arnold press', 'press_arnold'], ['face pull', 'face_pull'], ['romanian deadlift', 'pmrb'], ['hip thrust', 'hth'], ['lunge', 'zat'], ['goblet squat', 'sgo'], ['bulgarian split squat', 'sbu'], ['leg extension', 'ecu'], ['leg curl', 'leg_curl_mf'], ['calf raise', 'gpi'], ['crunch', 'crunch_suelo'], ['push up', 'flexiones'], ['step up', 'step_up'], ['pec deck', 'pec_deck'], ['skullcrusher', 'etl'], ['one arm row', 'run'], ['dumbbell row', 'run'], ['press', 'pmi']];
function csvRows(t) { const rows = []; let r = [], c = '', q = false; const sep = t.split('\n')[0].includes(';') && !t.split('\n')[0].includes(',') ? ';' : ','; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"') q = true; else if (ch === sep) { r.push(c); c = ''; } else if (ch === '\n') { r.push(c.replace(/\r$/, '')); rows.push(r); r = []; c = ''; } else c += ch; } if (c || r.length) { r.push(c.replace(/\r$/, '')); rows.push(r); } return rows.filter(x => x.length > 1); }
function exMatch(name) { const n = fold2(name).replace(/\s+/g, ' ').trim(); for (const e of EX) if (fold2(e.n) === n) return e.id; for (const [k, id] of HV) if (n === k || n.startsWith(k)) return id; const t = n.split(/[\s()-]+/).filter(w => w.length > 3); let best = null, sc = 0; for (const [k, id] of HV) { const s = t.filter(w => k.includes(w)).length; if (s > sc) { sc = s; best = id; } } return sc >= 2 ? best : null; }
function importRows(rows) {
  const h = rows.shift().map(x => fold2(x).trim()), ix = n => h.findIndex(x => n.some(k => x === k)), C = { title: ix(['title', 'workout name']), start: ix(['start_time', 'date']), end: ix(['end_time']), ex: ix(['exercise_title', 'exercise name']), type: ix(['set_type']), w: ix(['weight_kg', 'weight']), reps: ix(['reps']), rpe: ix(['rpe']), dur: ix(['duration']) };
  if (C.ex < 0 || C.w < 0 || C.reps < 0 || C.start < 0) return { err: 'No reconozco las columnas (se esperan las de Hevy o Strong).' };
  const grp = new Map(), miss = {}; let sets = 0;
  rows.forEach(r => { const st = new Date(String(r[C.start]).replace(' ', 'T')); if (isNaN(st)) return; const key = r[C.start] + '|' + (r[C.title] || ''); const id = exMatch(r[C.ex]); if (!id) { miss[r[C.ex]] = (miss[r[C.ex]] || 0) + 1; return; } const reps = parseInt(r[C.reps]); if (!(reps > 0)) return; let g = grp.get(key); if (!g) { g = { st, title: r[C.title] || 'Entreno importado', end: C.end >= 0 && r[C.end] ? new Date(String(r[C.end]).replace(' ', 'T')) : null, ex: new Map() }; grp.set(key, g); } if (!g.ex.has(id)) g.ex.set(id, []); const warm = C.type >= 0 && /warm/i.test(r[C.type]); const rpe = C.rpe >= 0 && r[C.rpe] ? Math.max(0, Math.min(10, 10 - parseFloat(r[C.rpe]))) : null; g.ex.get(id).push({ id: uid(), type: warm ? 'warm' : 'work', w: Math.max(0, parseFloat(String(r[C.w]).replace(',', '.')) || 0), reps, rir: rpe, diff: null, tech: true, pain: false, done: true }); sets++; });
  const have = new Set(S.sessions.map(s => s.startedAt)); let n = 0;
  grp.forEach(g => { const date = iso(g.st), startedAt = g.st.getTime(); if (have.has(startedAt)) return; const dur = g.end && g.end > g.st ? Math.round((g.end - g.st) / 1000) : 3600; const bw = weightAt(date) || latestWeight() || 70; S.sessions.push({ id: uid(), date, startedAt, endedAt: startedAt + dur * 1000, durationSec: dur, dayId: 'libre', dayName: g.title.slice(0, 40), week: programWeek(date), bw, rating: null, note: 'Importado', past: true, exercises: [...g.ex].map(([exId, ss]) => ({ exId, planId: null, target: { sets: ss.length, rmin: 0, rmax: 0, rest: 0 }, note: '', sets: ss })) }); n++; });
  S.sessions.sort((a, b) => a.startedAt - b.startedAt); Store.touch('sess'); return { n, sets, miss };
}
ACT.impHevy = () => {
  const m = openSheet(`<h2>📥 Importar entrenos</h2><p class="muted small">Elige el archivo CSV exportado de Hevy (Ajustes → Exportar datos) o de Strong. Se añaden como entrenos libres; los repetidos se ignoran.</p><input type="file" id="hvF" accept=".csv,text/csv,text/plain" style="margin:8px 0"><div id="hvR" class="small"></div>`);
  m.el.querySelector('#hvF').onchange = async ev => { const f = ev.target.files[0]; if (!f) return; const r = importRows(csvRows(await f.text())); const o = m.el.querySelector('#hvR'); if (r.err) { o.innerHTML = '<div class="hint warn">' + esc(r.err) + '</div>'; return; } const ms = Object.entries(r.miss); o.innerHTML = `<div class="hint">✅ ${r.n} entrenos y ${r.sets} series importados.</div>` + (ms.length ? `<div class="small muted" style="margin-top:6px">Sin equivalente en la app (omitidos): ${ms.slice(0, 8).map(a => esc(a[0])).join(', ')}${ms.length > 8 ? '…' : ''}</div>` : ''); render(); };
};
/* ---------- 6. pendientes de hoy ---------- */
function todoCard() {
  const t = today(), h = new Date().getHours(), items = [], tot = dayTotals(t), tg = S.settings;
  const pl = typeof plannedFor === 'function' ? plannedFor(t) : []; pl.forEach(p => { if (!planDone(t, p.dayId)) { const d = dayOf(p.dayId); items.push('🏋️ Entrenar: ' + (d ? d.name : 'sesión de hoy')); } });
  [['desayuno', 9], ['comida', 15], ['cena', 22]].forEach(([m, hh]) => { if (h >= hh - 2 && !(S.food[t] || []).some(e => e.meal === m)) items.push('🍽️ Registrar ' + (MEALS.find(x => x[0] === m) || [0, m])[1].toLowerCase()); });
  if (h >= 12 && tot.p < tg.p * 0.5) items.push('🥩 Proteína: llevas ' + Math.round(tot.p) + ' de ' + tg.p + ' g');
  const sp = S.settings.supps || [], sx = (S.daily[t] || {}).supps || {}; sp.filter(s => !sx[s.id]).forEach(s => items.push('💊 ' + s.name));
  if (h >= 20 && !weightLog().some(w => w.date === t) && new Date().getDay() === 1) items.push('⚖️ Pesarte (lunes)');
  if (!items.length) return '';
  return `<div class="card"><div class="ctitle"><h4>📌 Pendiente hoy</h4></div>${items.slice(0, 6).map(x => `<div class="small" style="padding:3px 0">${x}</div>`).join('')}<div class="small faint" style="margin-top:6px">La app no puede enviar notificaciones con el móvil bloqueado: para avisos usa el calendario (Perfil → avisos).</div></div>`;
}
/* ---------- tarjetas ---------- */
const _vHomeEX = V.home;
V.home = function () {
  const h = _vHomeEX.apply(this, arguments), i = h.indexOf('<div class="card');
  const tools = `<div class="card"><div class="ctitle"><h4>🧰 Extras</h4></div><div class="row wrap" style="gap:8px"><button class="btn grow" data-act="eatOut">🍽️ Comer fuera</button><button class="btn grow" data-act="rcImport">🔗 Importar receta</button><button class="btn grow" data-act="impHevy">📥 Importar Hevy/Strong</button></div></div>`;
  const add = todoCard() + tools; return i >= 0 ? h.slice(0, i) + add + h.slice(i) : h + add;
};
const _pBodyEX = typeof pBody === 'function' ? pBody : null;
const _vProgEX = V.prog;
if (_vProgEX) V.prog = function () { const h = _vProgEX.apply(this, arguments), i = h.indexOf('<div class="card'); return i >= 0 ? h.slice(0, i) + achCard() + h.slice(i) : h + achCard(); };
