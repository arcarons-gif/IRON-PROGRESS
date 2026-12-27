/* engine.js — cálculos, progresión, recomendaciones y entrenador (basado en reglas) */
const exOf = id => EXMAP[id];
const dayOf = id => S.plan.find(d => d.id === id);
const foodMapNow = () => Object.fromEntries([...FOODS, ...S.customFoods].map(f => [f.id, f]));

/* ---------- peso corporal ---------- */
function weightLog() {
  const m = {}; S.body.filter(b => b.weight != null).forEach(b => { m[b.date] = b; });
  return Object.values(m).sort((a, b) => a.date < b.date ? -1 : 1);
}
function latestWeight() { const w = weightLog(); return w.length ? w[w.length - 1].weight : S.profile.startWeight; }
function weightAt(date) { const w = weightLog().filter(x => x.date <= date); return w.length ? w[w.length - 1].weight : S.profile.startWeight; }
function currentGoal() { const l = latestWeight(), g = S.profile.goals || []; return g.find(x => x > l + 0.001) || g[g.length - 1] || l; }
function goalProgress() {
  const goal = currentGoal(), cur = latestWeight(), start = S.profile.startWeight;
  const pct = goal > start ? clamp((cur - start) / (goal - start) * 100, 0, 100) : 0;
  return { goal, cur, start, gained: cur - start, pct };
}
function weeklyWeights() {
  const g = {}; weightLog().forEach(w => { const ws = weekStart(w.date); (g[ws] = g[ws] || []).push(w.weight); });
  return Object.keys(g).sort().map(ws => ({ ws, avg: avg(g[ws]), n: g[ws].length }));
}

/* ---------- programa ---------- */
function programWeek(date = today()) { const d = diffDays(S.profile.programStart, date); return d < 0 ? 0 : Math.floor(d / 7) + 1; }
function phaseFor(week) { if (week <= 0) return PHASES[0]; return PHASES.find(p => week >= p.from && week <= p.to) || PHASES[PHASES.length - 1]; }
const effSets = (item, week = programWeek()) => { const ph = phaseFor(week); return ph.sets ? Math.min(ph.sets, item.sets) : item.sets; };
function plannedFor(date) {
  if (date < S.profile.programStart) return [];
  const out = []; const moved = S.schedule.moves.find(m => m.from === date);
  const base = S.schedule.weekly[dow(date)];
  if (base && !moved) out.push({ dayId: base, moved: false });
  S.schedule.moves.filter(m => m.to === date).forEach(m => out.push({ dayId: m.dayId, moved: true, from: m.from }));
  return out.filter(p => dayOf(p.dayId));
}
const sessionsOn = d => S.sessions.filter(s => s.date === d);
/* una sesión registrada ese día cubre el entreno programado; un entreno libre sustituye al del día */
const planDone = (d, dayId) => sessionsOn(d).some(s => s.dayId === dayId || s.dayId === 'libre');
function nextWorkout(from = today()) {
  for (let i = 0; i < 28; i++) {
    const d = addDays(from, i);
    for (const p of plannedFor(d)) { if (!planDone(d, p.dayId)) return { date: d, dayId: p.dayId, isToday: d === today() }; }
  }
  return null;
}
function missingEquip(ex) {
  const E = S.equipment, miss = [];
  const has = n => n in E.items ? !!E.items[n] : n in E.machineFns ? !!(E.items.machine && E.machineFns[n]) : true;
  for (const n of ex.needs || []) { const o = n.split('|'); if (!o.some(has)) miss.push(o.map(needLabel).join(' o ')); }
  return miss;
}
const needLabel = n => EQ_LABELS[n] || MF_LABELS[n] || n;
function suggestAlt(ex) { for (const id of ex.alt || []) { const a = EXMAP[id]; if (a && !a.deleted && !missingEquip(a).length) return a; } return EX.find(a => a.id !== ex.id && a.p[0] === ex.p[0] && !missingEquip(a).length) || null; }

/* ---------- cargas ---------- */
function loadCfg(ex) {
  const E = S.equipment;
  switch (ex.load.k) {
    case 'db': return { step: E.dbStep, min: 0, max: E.dbMax, unit: 'kg por mancuerna' };
    case 'bar': return { step: E.barStep, min: E.barWeight, max: E.barWeight + E.platesTotal, unit: 'kg totales (barra incluida)' };
    case 'mach': return { step: E.machineStep, min: 0, max: 999, unit: 'kg en la máquina' };
    case 'disc': return { step: 2.5, min: 0, max: E.discMax, unit: 'kg del disco' };
    case 'bw': return { step: E.bwStep, min: 0, max: E.dbMax, unit: 'kg de lastre' };
  }
  return { step: 2.5, min: 0, max: 999, unit: 'kg' };
}
function nextWeight(ex, w, dir = 1) {
  const c = loadCfg(ex); const n = round(w + dir * c.step, 2);
  if (dir > 0 && n > c.max + 1e-9) return null;
  if (dir < 0 && n < c.min - 1e-9) return null;
  return n;
}
function startWeight(ex) { const c = loadCfg(ex); return clamp(ex.start || 0, c.min, c.max); }
function setVolume(ex, s, bw) {
  if (!s || !s.reps) return 0; const w = s.w || 0, r = s.reps, L = ex.load;
  if (L.k === 'db') return w * L.n * r * (L.uni ? 2 : 1);
  if (L.k === 'bw') return (w + (L.bwf || 0) * (bw || latestWeight())) * r;
  return w * r;
}
const setReps = (ex, s) => (s.reps || 0) * (ex.load.uni ? 2 : 1);
function effLoad(ex, s, bw) { return (s.w || 0) + (ex.load.k === 'bw' ? (ex.load.bwf || 0) * (bw || latestWeight()) : 0); }
function e1rm(ex, s, bw) { const l = effLoad(ex, s, bw); if (!s.reps || s.reps > 15 || l <= 0) return null; return round(l * (1 + s.reps / 30), 1); }
const isEff = s => s.type !== 'warm' && s.done && s.reps > 0;

/* ---------- historial por ejercicio ---------- */
function exerciseHistory(exId, upTo = null) {
  const out = [];
  for (const s of S.sessions) {
    if (upTo && s.startedAt >= upTo) continue;
    for (const e of s.exercises) {
      if (e.exId !== exId) continue;
      const sets = e.sets.filter(x => isEff(x) && x.type !== 'drop'); if (sets.length) out.push({ date: s.date, sid: s.id, startedAt: s.startedAt, sets, bw: s.bw });
    }
  }
  return out.sort((a, b) => a.startedAt - b.startedAt);
}
function bestOf(exId) {
  const ex = exOf(exId); let best = null;
  for (const h of exerciseHistory(exId)) for (const s of h.sets) {
    const v = prValue(ex, s, h.bw); if (v && (!best || v.val > best.val)) best = { ...v, date: h.date, w: s.w, reps: s.reps };
  }
  return best;
}
function prValue(ex, s, bw) { const e = e1rm(ex, s, bw); if (e) return { val: e, kind: 'e1rm' }; if (s.reps) return { val: s.reps, kind: 'reps' }; return null; }

/* ---------- motor de doble progresión ---------- */
function recommend(item) {
  const ex = exOf(item.ex); const hist = exerciseHistory(item.ex); const tgt = effSets(item);
  const cfg = loadCfg(ex);
  if (!hist.length) return { kind: 'start', base: startWeight(ex), w: startWeight(ex), text: `Sin historial: ${nf(startWeight(ex), 2)} ${cfg.unit} es solo una sugerencia inicial. Elige un peso con el que llegues a ${item.rmin} repeticiones o más dejando ${phaseFor(programWeek()).rir} en reserva.`, last: null };
  const last = hist[hist.length - 1]; const sets = last.sets;
  const lastTxt = sets.map(s => `${nf(s.w, 2)}×${s.reps}`).join(' · ');
  const lastObj = { w: sets[0].w, reps: sets.map(s => s.reps), date: last.date };
  if (sets.some(s => s.pain)) return { kind: 'pain', base: sets[0].w, w: sets[0].w, last: lastObj, text: 'Registraste dolor en este ejercicio la última vez. Detén el ejercicio si reaparece, revisa la técnica o sustitúyelo por una alternativa, y consulta a un profesional si persiste.' };
  // peso de trabajo = el más repetido (empate: el mayor)
  const cnt = {}; sets.forEach(s => cnt[s.w] = (cnt[s.w] || 0) + 1);
  const w = Number(Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || b - a)[0]);
  const atW = sets.filter(s => s.w === w);
  const rirOk = atW.every(s => (s.rir == null || s.rir >= 1) && s.diff !== 'limite' && s.tech !== false);
  const full = atW.length >= tgt, hitMax = full && atW.every(s => s.reps >= item.rmax);
  if (hitMax && rirOk) {
    const nw = nextWeight(ex, w, 1);
    if (nw == null) {
      const alts = (ex.alt || []).map(a => exOf(a)).filter(Boolean).slice(0, 2).map(a => a.n).join(' o ');
      return { kind: 'maxed', base: w, w, last: lastObj, text: `Has alcanzado ${nf(w, 2)} kg, el máximo de tu material para este ejercicio. Sigue progresando con más repeticiones (por encima de ${item.rmax}), tempo lento (3 s de bajada), pausas de 1 s, una variante unilateral${alts ? ' o la alternativa: ' + alts : ''}.` };
    }
    return { kind: 'increase', base: w, w: nw, last: lastObj, text: `Completaste ${item.sets}×${item.rmax} con ${nf(w, 2)} kg, buena técnica y RIR adecuado (${lastTxt}). Puedes probar ${nf(nw, 2)} kg. Si no llegas a ${item.rmin} repeticiones, vuelve al peso anterior.` };
  }
  if (hitMax && !rirOk) return { kind: 'hold', base: w, w, last: lastObj, text: `Llegaste al máximo de repeticiones (${lastTxt}) pero con esfuerzo límite o técnica dudosa. Repite ${nf(w, 2)} kg y confirma con RIR ≥ 1 antes de subir.` };
  const below = atW.filter(s => s.reps < item.rmin).length;
  if (below > 0) {
    const prev = hist.length > 1 ? hist[hist.length - 2] : null;
    const prevBelow = prev && prev.sets.some(s => s.w === w && s.reps < item.rmin);
    if (prevBelow) { const dw = nextWeight(ex, w, -1); if (dw != null) return { kind: 'decrease', base: w, w: dw, last: lastObj, text: `Dos sesiones seguidas sin llegar a ${item.rmin} repeticiones con ${nf(w, 2)} kg (${lastTxt}). Valora bajar a ${nf(dw, 2)} kg, revisar el descanso y la técnica.` }; }
    return { kind: 'hold', base: w, w, last: lastObj, text: `No alcanzaste ${item.rmin} repeticiones en todas las series (${lastTxt}). Mantén ${nf(w, 2)} kg y busca el mínimo; si se repite, valora reducir la carga.` };
  }
  return { kind: 'hold', base: w, w, last: lastObj, text: `Mantén ${nf(w, 2)} kg (${lastTxt}). Objetivo: sumar repeticiones hasta ${item.rmax} en todas las series; entonces subirás de peso.` };
}

/* ---------- estadísticas de sesión ---------- */
function sessionStats(s) {
  let eff = 0, reps = 0, vol = 0, exs = 0; const mus = {};
  for (const e of s.exercises) {
    const ex = exOf(e.exId); if (!ex) continue; const es = e.sets.filter(isEff); if (!es.length) continue; exs++;
    es.forEach(st => { eff++; reps += setReps(ex, st); vol += setVolume(ex, st, s.bw); ex.p.forEach(m => mus[m] = (mus[m] || 0) + 1); ex.s.forEach(m => mus[m] = (mus[m] || 0) + 0.5); });
  }
  return { eff, reps, vol, exs, mus, dur: s.durationSec || 0 };
}
function detectPRs(sess) {
  const out = []; let baselines = 0;
  for (const e of sess.exercises) {
    const ex = exOf(e.exId); const es = e.sets.filter(isEff); if (!es.length) continue;
    const prev = exerciseHistory(e.exId, sess.startedAt); let prevBest = null;
    prev.forEach(h => h.sets.forEach(s => { const v = prValue(ex, s, h.bw); if (v && (!prevBest || v.val > prevBest.val)) prevBest = v; }));
    let top = null, topSet = null; es.forEach(s => { const v = prValue(ex, s, sess.bw); if (v && (!top || v.val > top.val)) { top = v; topSet = s; } });
    if (!top) continue;
    if (!prevBest) baselines++;
    else if (top.val > prevBest.val + 1e-6) out.push({ exId: e.exId, w: topSet.w, reps: topSet.reps, val: top.val, kind: top.kind, prev: prevBest.val });
  }
  return { prs: out, baselines };
}
function prevSameDay(sess) {
  const l = S.sessions.filter(s => s.dayId === sess.dayId && s.startedAt < sess.startedAt && s.id !== sess.id);
  return l.length ? l[l.length - 1] : null;
}
function weekSessions(ws = weekStart(today())) { const we = addDays(ws, 6); return S.sessions.filter(s => s.date >= ws && s.date <= we); }
function plannedInWeek(ws = weekStart(today())) { let n = 0; for (let i = 0; i < 7; i++) n += plannedFor(addDays(ws, i)).length; return n; }
function setsByGroup(sessions) {
  const g = {}; sessions.forEach(s => s.exercises.forEach(e => { const ex = exOf(e.exId); if (!ex) return; const n = e.sets.filter(isEff).length; if (!n) return;
    ex.p.forEach(m => { g[MGROUP[m]] = (g[MGROUP[m]] || 0) + n; }); ex.s.forEach(m => { g[MGROUP[m]] = (g[MGROUP[m]] || 0) + n * 0.5; }); }));
  return g;
}
function trainingStreak() {
  // sesiones previstas ya vencidas, de la más reciente a la más antigua; se consideran cumplidas si hay una sesión del mismo día del plan en ±3 días
  const slots = []; for (let d = S.profile.programStart; d <= today(); d = addDays(d, 1)) plannedFor(d).forEach(p => slots.push({ date: d, dayId: p.dayId }));
  const used = new Set(); const ok = slots.map(sl => { const m = S.sessions.find(s => !used.has(s.id) && ((s.dayId === sl.dayId && Math.abs(diffDays(sl.date, s.date)) <= 3) || (s.dayId === 'libre' && s.date === sl.date))); if (m) { used.add(m.id); return true; } return false; });
  let n = 0; for (let i = slots.length - 1; i >= 0; i--) { if (ok[i]) n++; else if (slots[i].date === today()) continue; else break; }
  return { n, planned: slots.length - (slots.length && slots[slots.length - 1].date === today() && !ok[slots.length - 1] ? 1 : 0), done: ok.filter(Boolean).length };
}
function trainingAdherence(days = 28) {
  const from = addDays(today(), -days + 1) < S.profile.programStart ? S.profile.programStart : addDays(today(), -days + 1);
  let planned = 0; for (let d = from; d <= today(); d = addDays(d, 1)) { const ps = plannedFor(d); planned += ps.filter(p => d < today() || planDone(d, p.dayId)).length; }
  const done = S.sessions.filter(s => s.date >= from && s.date <= today()).length;
  return { planned, done, pct: planned ? Math.min(100, Math.round(done / planned * 100)) : null };
}

/* ---------- nutrición ---------- */
const scaleF = (f, g) => ({ k: f.k * g / 100, p: f.p * g / 100, c: f.c * g / 100, f: f.f * g / 100 });
const entryM = e => scaleF(e.per, e.g);
function dayEntries(date) { return S.food[date] || []; }
function dayTotals(date) { const t = { k: 0, p: 0, c: 0, f: 0 }; dayEntries(date).forEach(e => { const m = entryM(e); t.k += m.k; t.p += m.p; t.c += m.c; t.f += m.f; }); return t; }
function foodFlags(f) { const o = [], av = (typeof obAvoid === 'function' ? obAvoid() : {}); if (f.flags) { if (f.flags.gluten && av.gluten) o.push('gluten'); if (f.flags.lactose && av.lactose) o.push('lactosa'); if (f.flags.chocolate && av.chocolate) o.push('chocolate'); } return o; }
function recipeItems(r, x = 1) { return r.items.map(i => ({ fid: i.fid, g: i.g / (r.servings || 1) * x })); }
function itemsTotals(items) { const fm = foodMapNow(); const t = { k: 0, p: 0, c: 0, f: 0 }; items.forEach(i => { const f = fm[i.fid]; if (!f) return; const m = scaleF(f, i.g); t.k += m.k; t.p += m.p; t.c += m.c; t.f += m.f; }); return t; }
const recipeTotals = (r, x = 1) => itemsTotals(recipeItems(r, x));
function recipeFlags(r) { const fm = foodMapNow(); const s = new Set(); r.items.forEach(i => { const f = fm[i.fid]; if (f) foodFlags(f).forEach(x => s.add(x)); }); return [...s]; }
function recipeAllergens(r) { const fm = foodMapNow(); const s = new Set(); r.items.forEach(i => { const f = fm[i.fid]; if (f) f.al.forEach(x => s.add(x)); }); return [...s]; }
function plannerItems(date, meal) {
  const out = []; ((S.planner[date] || {})[meal] || []).forEach(p => {
    if (p.rid) { const r = S.recipes.find(x => x.id === p.rid); if (r) recipeItems(r, p.x || 1).forEach(i => out.push(i)); }
    else if (p.fid) out.push({ fid: p.fid, g: p.g });
  }); return out;
}
function scaleDay(items, targetK) { const t = itemsTotals(items).k; return t ? targetK / t : 1; }
function nutritionAdherence(days = 14) {
  let logged = 0, onTarget = 0;
  for (let i = 0; i < days; i++) { const d = addDays(today(), -i); if (!dayEntries(d).length) continue; logged++; const k = dayTotals(d).k; if (k >= S.settings.kcal * 0.9 && k <= S.settings.kcal * 1.1) onTarget++; }
  return { logged, onTarget, pct: logged ? Math.round(onTarget / logged * 100) : null };
}
function calorieAdvice() {
  const w = weeklyWeights().filter(x => x.n >= 2); if (w.length < 3) return null;
  const a = w[w.length - 3], b = w[w.length - 2], c = w[w.length - 1];
  if (diffDays(a.ws, b.ws) !== 7 || diffDays(b.ws, c.ws) !== 7) return null;
  const d1 = b.avg - a.avg, d2 = c.avg - b.avg;
  const adh = ws => { let days = 0; for (let i = 0; i < 7; i++) { const d = addDays(ws, i); if (d <= today() && dayTotals(d).k >= S.settings.kcal * 0.9) days++; } return days; };
  if (d1 < 0.25 && d2 < 0.25) {
    if (adh(b.ws) >= 4 && adh(c.ws) >= 3) return { type: 'up', delta: 175, d1, d2, text: `La media semanal de tu peso ha subido ${nf(d1 * 1000, 0)} g y ${nf(d2 * 1000, 0)} g en las dos últimas semanas (objetivo orientativo: 250-400 g) y has cumplido razonablemente las calorías. Se recomienda subir entre 150 y 200 kcal diarias (propuesta: +175 kcal).` };
    return { type: 'adherence', d1, d2, text: 'Tu peso no está subiendo lo previsto, pero aún no hay suficiente registro de comidas con las calorías cumplidas. Registra tu alimentación y cumple el objetivo antes de ajustarlo.' };
  }
  if (d1 > 0.6 && d2 > 0.6) return { type: 'down', delta: -100, d1, d2, text: `Tu peso medio sube más de 600 g por semana de forma sostenida (${nf(d1 * 1000, 0)} g y ${nf(d2 * 1000, 0)} g). Revisa y ajusta ligeramente las calorías (propuesta: −100 kcal diarias).` };
  return null;
}

/* ---------- recuperación ---------- */
const dailyOf = d => S.daily[d] || (S.daily[d] = {});
function recentRecovery(n = 7) { const out = []; for (let i = 0; i < n; i++) { const d = addDays(today(), -i); const r = (S.daily[d] || {}).rec; if (r) out.push({ date: d, ...r }); } return out; }

/* ---------- Mi entrenador (reglas transparentes) ---------- */
function coachInsights() {
  const out = []; const add = (level, icon, title, text, rule) => out.push({ level, icon, title, text, rule });
  const t = today(), nw = nextWorkout(), hasData = S.sessions.length || S.body.length > 1 || Object.keys(S.food).length;
  // hoy
  const todayPlan = plannedFor(t), doneToday = sessionsOn(t);
  if (doneToday.length) add('ok', 'check', 'Hoy ya has entrenado', 'Sesión registrada. Prioriza proteína, hidratación y sueño para recuperar.', 'Hay una sesión guardada con fecha de hoy.');
  else if (todayPlan.length) add('info', 'dumbbell', `Hoy toca ${dayOf(todayPlan[0].dayId).name}`, 'Pulsa «Comenzar entrenamiento» cuando estés listo.', 'Hoy hay una sesión programada sin registrar.');
  else add('info', 'moon', 'Hoy corresponde descansar', nw ? `Tu próximo entrenamiento es ${dayOf(nw.dayId).name} el ${fmtDate(nw.date, { weekday: 'long', day: 'numeric', month: 'short' })}.` : 'No hay sesiones programadas.', 'No hay sesión programada hoy.');
  // progresión
  const cand = nw ? dayOf(nw.dayId) : null;
  if (cand) { const ups = cand.items.map(i => ({ i, r: recommend(i) })).filter(x => x.r.kind === 'increase'); ups.slice(0, 2).forEach(x => add('ok', 'trophy', `Hoy puedes intentar aumentar el peso en ${exOf(x.i.ex).n.toLowerCase()}`, `Última vez: ${x.r.last.reps.join('/')} reps con ${nf(x.r.base, 2)} kg. Sugerencia: ${nf(x.r.w, 2)} kg (confirmas tú).`, 'Doble progresión: todas las series en el máximo del rango con RIR ≥ 1.'));
    const pains = cand.items.map(i => ({ i, r: recommend(i) })).filter(x => x.r.kind === 'pain'); pains.forEach(x => add('alert', 'alert', `Revisa el dolor en ${exOf(x.i.ex).n.toLowerCase()}`, 'Detén el ejercicio si reaparece, usa una alternativa y consulta a un profesional si persiste.', 'Dolor marcado en la última sesión de este ejercicio.')); }
  // peso estancado
  const ww = weeklyWeights().filter(x => x.n >= 2);
  if (ww.length >= 3) { const a = ww[ww.length - 3], b = ww[ww.length - 2], c = ww[ww.length - 1]; if (diffDays(a.ws, b.ws) === 7 && diffDays(b.ws, c.ws) === 7 && Math.abs(b.avg - a.avg) < 0.15 && Math.abs(c.avg - b.avg) < 0.15) add('warn', 'scale', 'Tu peso corporal lleva dos semanas estancado', `Medias semanales: ${nf(a.avg, 2)} → ${nf(b.avg, 2)} → ${nf(c.avg, 2)} kg.`, 'Variación de la media semanal inferior a 150 g durante dos semanas.'); }
  const ca = calorieAdvice(); if (ca) add(ca.type === 'adherence' ? 'info' : 'warn', 'flame', ca.type === 'up' ? 'Conviene subir las calorías' : ca.type === 'down' ? 'Conviene bajar ligeramente las calorías' : 'Registra la alimentación', ca.text, 'Media semanal del peso + cumplimiento calórico (nada se cambia sin tu confirmación).');
  // proteína
  const last7 = []; for (let i = 0; i < 7; i++) { const d = addDays(t, -i); if (dayEntries(d).length) last7.push(dayTotals(d).p); }
  if (last7.length >= 3) { const m = avg(last7); if (m < S.settings.p * 0.9) add('warn', 'food', 'Estás consumiendo menos proteínas de las previstas', `Media de ${nf(m, 0)} g en ${last7.length} días registrados frente a ${S.settings.p} g de objetivo.`, 'Media de proteínas < 90 % del objetivo en los últimos 7 días con registro.'); }
  // rendimiento vs mes anterior
  const from1 = addDays(t, -27), from2 = addDays(t, -55); let better = 0, tot = 0;
  const ids = new Set(); S.sessions.forEach(s => s.exercises.forEach(e => ids.add(e.exId)));
  ids.forEach(id => { const ex = exOf(id); if (!ex) return; const h = exerciseHistory(id); const cur = h.filter(x => x.date >= from1), prv = h.filter(x => x.date >= from2 && x.date < from1); if (!cur.length || !prv.length) return;
    const best = l => Math.max(...l.flatMap(x => x.sets.map(s => (prValue(ex, s, x.bw) || { val: 0 }).val))); tot++; if (best(cur) > best(prv)) better++; });
  if (tot >= 2) { if (better / tot >= 0.5) add('ok', 'bolt', 'Tu rendimiento ha mejorado respecto al mes anterior', `Has mejorado tu mejor serie en ${better} de ${tot} ejercicios comparables.`, 'Mejor e1RM/repeticiones de los últimos 28 días vs. los 28 anteriores.'); else add('warn', 'chart', 'Tu rendimiento no ha mejorado respecto al mes anterior', `Solo ${better} de ${tot} ejercicios comparables mejoran. Revisa descanso, sueño y calorías.`, 'Mejor e1RM/repeticiones de los últimos 28 días vs. los 28 anteriores.'); }
  // fatiga
  const rec = recentRecovery(7);
  const hiFat = rec.filter(r => r.fatigue >= 4).length;
  const lowSleep = rec.filter(r => r.sleep != null).slice(0, 5); const sl = lowSleep.length >= 3 ? avg(lowSleep.map(r => r.sleep)) : null;
  // descenso sostenido
  let decl = 0; ids.forEach(id => { const h = exerciseHistory(id); if (h.length >= 3) { const ex = exOf(id); const v = h.slice(-3).map(x => Math.max(...x.sets.map(s => (prValue(ex, s, x.bw) || { val: 0 }).val))); if (v[2] < v[1] && v[1] < v[0]) decl++; } });
  if (hiFat >= 3) add('warn', 'heart', 'Has acumulado varias sesiones con fatiga elevada', `${hiFat} de tus últimos ${rec.length} registros marcan fatiga muscular 4-5/5.${decl >= 2 ? ' Además baja el rendimiento en varios ejercicios: valora una semana de descarga (≈ 50-60 % del volumen).' : ' Revisa descanso, sueño y calorías.'}`, 'Fatiga ≥ 4/5 en 3 o más de los últimos 7 registros.');
  else if (decl >= 3) add('warn', 'heart', 'Rendimiento en descenso sostenido', `En ${decl} ejercicios tu mejor serie baja en tres sesiones seguidas. Revisa el descanso y valora una semana de descarga.`, 'Mejor serie estimada decreciente durante tres sesiones.');
  if (sl != null && sl < 7) add('warn', 'bed', 'Duermes menos de 7 horas de media', `Media de ${nf(sl, 1)} h en tus últimos ${lowSleep.length} registros. Dormir más suele mejorar la recuperación.`, 'Media de sueño < 7 h en los últimos registros.');
  const pain = rec.filter(r => r.pain && r.pain.trim() && diffDays(r.date, t) <= 3);
  if (pain.length) add('alert', 'alert', 'Has registrado molestias recientes', `«${pain[0].pain}». Evita forzar la zona; si persiste o empeora, consulta a un profesional sanitario.`, 'Campo de molestias/dolor con texto en los últimos 3 días.');
  // fase
  const wk = programWeek(); if (wk > 0) add('info', 'cal', `Semana ${Math.min(wk, 99)} · ${phaseFor(wk).name}`, `${phaseFor(wk).desc}${wk > 12 ? ' Has completado las 12 semanas: puedes repetir el ciclo o editar el programa.' : ''}`, 'Fase según la semana del programa.');
  if (!hasData) add('info', 'info', 'Aún no hay datos suficientes', 'Registra tu primer entrenamiento, tu peso y tus comidas: el entrenador usará esos datos para recomendarte.', 'No hay registros todavía.');
  return out;
}
