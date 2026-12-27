/* v-programs.js — biblioteca de programas, superseries, calculadora de discos, cardio y pasos, lesiones */
const PR_SL = {
  chest: ['pbb', 'pbm', 'press_suelo', 'flexiones'], chestInc: ['pin', 'pec_deck', 'press_suelo', 'flexiones'], pull: ['dpr', 'jalon_pecho', 'dsu', 'run'], row: ['rbr', 'remo_polea', 'run'], shoulder: ['pmi', 'press_arnold'], lat: ['ela', 'elev_lat_polea'], rear: ['paj', 'face_pull'],
  biceps: ['cba', 'cma', 'curl_alterno'], triceps: ['tpo', 'etl', 'ext_triceps_cabeza', 'press_cerrado'], quad: ['sgo', 'sbu', 'step_up', 'zat', 'ecu'], ham: ['pmrb', 'pmrm', 'leg_curl_mf', 'hth'], glute: ['hth', 'puente_gluteo', 'zat', 'glute_kick_cable'], calf: ['gpi', 'gse', 'gemelos_uni'], abs: ['cdi', 'crunch_banco_abd', 'erb', 'crunch_suelo']
};
/* [slot, series, repMin, repMax, descanso] */
const PR_DAYS = {
  FA: ['Cuerpo completo A', 'Todo el cuerpo', [['quad', 3, 8, 12, 120], ['chest', 3, 8, 10, 120], ['row', 3, 8, 12, 120], ['shoulder', 2, 8, 12, 90], ['ham', 2, 10, 12, 90], ['abs', 2, 12, 15, 60]]],
  FB: ['Cuerpo completo B', 'Todo el cuerpo', [['ham', 3, 8, 12, 120], ['pull', 3, 6, 10, 120], ['chestInc', 3, 8, 12, 120], ['lat', 2, 12, 15, 60], ['quad', 2, 10, 12, 90], ['biceps', 2, 10, 12, 60]]],
  FC: ['Cuerpo completo C', 'Todo el cuerpo', [['glute', 3, 8, 12, 120], ['chest', 3, 8, 12, 120], ['pull', 3, 8, 12, 120], ['triceps', 2, 10, 12, 60], ['biceps', 2, 10, 12, 60], ['calf', 2, 12, 15, 60]]],
  TA: ['Torso A', 'Pecho, espalda y brazos', [['chest', 3, 8, 10, 150], ['pull', 3, 6, 10, 120], ['chestInc', 3, 10, 12, 120], ['row', 3, 8, 12, 120], ['lat', 3, 12, 15, 60], ['biceps', 2, 10, 12, 60], ['triceps', 2, 10, 12, 60]]],
  TB: ['Torso B', 'Hombros, espalda y brazos', [['shoulder', 3, 8, 10, 120], ['pull', 3, 6, 10, 120], ['chestInc', 3, 8, 12, 120], ['row', 3, 10, 12, 90], ['rear', 2, 12, 15, 60], ['lat', 2, 12, 20, 60], ['triceps', 2, 10, 12, 60]]],
  PA: ['Pierna A', 'Cuádriceps y gemelos', [['quad', 3, 10, 15, 120], ['ham', 3, 8, 12, 150], ['quad', 3, 10, 12, 120], ['quad', 2, 12, 15, 60], ['calf', 3, 15, 20, 60], ['abs', 3, 12, 15, 60]]],
  PB: ['Pierna B', 'Glúteos e isquios', [['glute', 3, 8, 12, 120], ['quad', 3, 10, 12, 120], ['ham', 3, 10, 12, 120], ['glute', 2, 12, 15, 60], ['calf', 3, 15, 20, 60], ['abs', 3, 12, 15, 60]]],
  PU: ['Empuje', 'Pecho, hombro y tríceps', [['chest', 3, 8, 10, 150], ['shoulder', 3, 8, 10, 120], ['chestInc', 3, 10, 12, 120], ['lat', 3, 12, 15, 60], ['triceps', 3, 10, 12, 60], ['triceps', 2, 12, 15, 60]]],
  PL: ['Tirón', 'Espalda y bíceps', [['pull', 3, 6, 10, 120], ['row', 3, 8, 12, 120], ['row', 2, 10, 12, 90], ['rear', 3, 12, 15, 60], ['biceps', 3, 10, 12, 60], ['biceps', 2, 12, 15, 60]]],
  LG: ['Pierna', 'Pierna completa', [['quad', 3, 8, 12, 150], ['ham', 3, 8, 12, 150], ['glute', 3, 10, 12, 120], ['quad', 2, 12, 15, 60], ['calf', 3, 15, 20, 60], ['abs', 3, 12, 15, 60]]]
};
const PR_PROGS = {
  2: { n: 'Cuerpo completo 2 días', d: ['FA', 'FB'], w: [0, 3] }, 3: { n: 'Cuerpo completo 3 días', d: ['FA', 'FB', 'FC'], w: [0, 2, 4] }, 4: { n: 'Torso / Pierna 4 días', d: ['TA', 'PA', 'TB', 'PB'], w: [0, 1, 3, 4] },
  5: { n: 'Empuje · Tirón · Pierna + Torso/Pierna', d: ['PU', 'PL', 'LG', 'TA', 'PB'], w: [0, 1, 2, 4, 5] }, 6: { n: 'Empuje / Tirón / Pierna ×2', d: ['PU', 'PL', 'LG', 'PU', 'PL', 'LG'], w: [0, 1, 2, 3, 4, 5] }
};
const PR_MAT = { keep: 'Mi material actual', home: 'Casa: mancuernas, banco y barra de dominadas', gym: 'Gimnasio completo' };
function prSetMat(m) {
  const E = S.equipment; if (m === 'keep') return; const all = m === 'gym', keys = Object.keys(E.items);
  keys.forEach(k => { E.items[k] = all; }); Object.keys(E.machineFns).forEach(k => { E.machineFns[k] = all; });
  if (m === 'home') { ['dumbbells', 'flatBench', 'inclineBench', 'pullupBar'].forEach(k => { E.items[k] = true; }); }
}
function prPick(slot, used) { for (const id of PR_SL[slot]) { const ex = EXMAP[id]; if (ex && !ex.deleted && !used.has(id) && !missingEquip(ex).length) { used.add(id); return id; } } return null; }
function prBuild(days, mins) {
  const P = PR_PROGS[days] || PR_PROGS[4], drop = mins <= 30 ? 2 : mins <= 45 ? 1 : 0;
  const plan = P.d.map((k, i) => {
    const [name, focus, rows] = PR_DAYS[k], used = new Set(), n = P.d.filter((x, j) => j < i && x === k).length;
    const items = rows.slice(0, rows.length - drop).map(r => { const id = prPick(r[0], used); return id ? { id: uid(), ex: id, sets: r[1], rmin: r[2], rmax: r[3], rest: r[4] } : null; }).filter(Boolean);
    return { id: 'd' + uid(), name: name + (n ? ' (2)' : ''), focus, items };
  });
  const w = {}; plan.forEach((d, i) => { w[P.w[i]] = d.id; }); return { plan, w, name: P.n };
}
ACT.progLib = async () => {
  const su = S.settings.setup || {};
  const r = await formDlg({ title: 'Biblioteca de programas', note: 'Crea un programa completo según tus días y tu material. Sustituye el actual (guarda antes una copia si quieres: se conserva el historial de sesiones).', submit: 'Crear programa', fields: [
    { name: 'days', label: 'Días por semana', type: 'select', value: String(su.days || 4), options: [2, 3, 4, 5, 6].map(d => ({ v: String(d), l: PR_PROGS[d].n })) },
    { name: 'mins', label: 'Minutos por sesión', type: 'select', value: String(su.mins || 60), options: [30, 45, 60, 90].map(d => ({ v: String(d), l: d + ' min' })) },
    { name: 'mat', label: 'Material', type: 'select', value: 'keep', options: Object.entries(PR_MAT).map(([v, l]) => ({ v, l })) }] });
  if (!r) return; prSetMat(r.mat); const b = prBuild(+r.days, +r.mins);
  if (!b.plan.every(d => d.items.length)) { toast('Con ese material faltan ejercicios: elige otro material', 'err'); return; }
  S.plan = b.plan; S.schedule.weekly = b.w; S.settings.progName = b.name; Store.touch('core'); toast('Programa creado: ' + b.name, 'ok'); render();
};
/* superseries */
ACT.prSuper = async el => {
  const d = dayOf(el.dataset.id); if (!d) return;
  const r = await formDlg({ title: 'Superseries · ' + d.name, note: 'Une un ejercicio con el siguiente: harás una serie de cada uno sin descanso y descansas al terminar la pareja.', fields: d.items.slice(0, -1).map((it, i) => ({ name: 'k' + i, label: (exOf(it.ex) || {}).n + '  →  ' + (exOf(d.items[i + 1].ex) || {}).n, type: 'select', value: it.ss ? '1' : '0', options: [{ v: '0', l: 'Normal' }, { v: '1', l: 'Superserie con el siguiente' }] })) });
  if (!r) return; d.items.forEach((it, i) => { if (i < d.items.length - 1) it.ss = r['k' + i] === '1'; else it.ss = false; }); Store.touch('core'); render();
};
const _vLiveSS = V.live;
V.live = function () {
  let h = _vLiveSS.apply(this, arguments); const A = S.active; if (!A) return h;
  const e = A.exercises[A.cur], day = dayOf(A.dayId), it = day && day.items.find(x => x.id === e.planId), prev = day && day.items.find(x => x.ss && day.items[day.items.indexOf(x) + 1] && day.items[day.items.indexOf(x) + 1].id === e.planId);
  let b = ''; if (it && it.ss && day.items[day.items.indexOf(it) + 1]) b = `🔗 Superserie con «${(exOf(day.items[day.items.indexOf(it) + 1].ex) || {}).n}»: una serie de cada uno y luego descansas.`; else if (prev) b = `🔗 Superserie con «${(exOf(prev.ex) || {}).n}»: una serie de cada uno y luego descansas.`;
  if (b) h = h.replace(/(<div class="card">)/, `<div class="hint small" style="margin:8px 0">${b}</div>$1`); return h;
};
/* calculadora de discos */
function prPlates(target, bar) {
  const set = [25, 20, 15, 10, 5, 2.5, 1.25], out = []; let side = (target - bar) / 2; if (side < 0) return null;
  const max = S.equipment.discMax || 25; set.filter(p => p <= max || true).forEach(p => { let n = 0; while (side + 1e-9 >= p) { side -= p; n++; } if (n) out.push([p, n]); }); return { out, left: Math.round(side * 2 * 100) / 100 };
}
ACT.plates = () => {
  const bar0 = S.equipment.barWeight || 20; let tg = bar0 + 40, bar = bar0;
  const m = openSheet(`<h3>🏋️ Calculadora de discos</h3><div class="field"><label>Peso total objetivo (kg)</label><input type="text" inputmode="decimal" data-pl="t" value="${tg}"></div><div class="field"><label>Peso de la barra (kg)</label><input type="text" inputmode="decimal" data-pl="b" value="${bar}"></div><div class="card" id="plRes" style="margin-top:8px"></div>`);
  const draw = () => { const r = prPlates(tg, bar); m.el.querySelector('#plRes').innerHTML = `<div class="small muted">Por cada lado</div>` + (!r ? '<div class="muted">El objetivo es menor que la barra.</div>' : (r.out.length ? r.out.map(([p, n]) => `<div class="kv"><span>${p} kg</span><b>× ${n}</b></div>`).join('') : '<div class="muted">Solo la barra.</div>') + (r.left ? `<div class="small faint" style="margin-top:6px">Sobran ${r.left} kg que no se pueden montar con discos estándar.</div>` : '')); };
  draw(); m.el.addEventListener('input', ev => { const k = ev.target.dataset.pl; if (!k) return; const v = parseFloat(String(ev.target.value).replace(',', '.')) || 0; if (k === 't') tg = v; else { bar = v; if (v > 0) S.equipment.barWeight = v; } draw(); });
};
/* cardio y pasos */
const CARDIO = { walk: ['Caminar', 3.5], run: ['Correr', 9], bike: ['Bici', 7], ell: ['Elíptica', 5], swim: ['Natación', 7], hiit: ['HIIT', 8], other: ['Otro', 4.5] };
const cdDay = d => { const x = (S.daily[d || today()] = S.daily[d || today()] || {}); x.cardio = x.cardio || []; return x; };
const cdKcal = (t, min) => Math.round((CARDIO[t] || CARDIO.other)[1] * (latestWeight() || 70) * min / 60);
ACT.cdAdd = async () => {
  const r = await formDlg({ title: 'Añadir cardio', fields: [{ name: 't', label: 'Tipo', type: 'select', value: 'walk', options: Object.entries(CARDIO).map(([v, a]) => ({ v, l: a[0] })) }, { name: 'min', label: 'Minutos', type: 'number', value: 30, required: true }], submit: 'Añadir' });
  if (!r) return; const min = +r.min; if (!(min > 0)) return; const x = cdDay(); x.cardio.push({ id: uid(), t: r.t, min, kcal: cdKcal(r.t, min) }); Store.touch('daily'); toast('Cardio añadido', 'ok'); render();
};
ACT.cdDel = el => { const x = cdDay(); x.cardio = x.cardio.filter(c => c.id !== el.dataset.id); Store.touch('daily'); render(); };
ACT.stSet = async () => { const x = cdDay(); const r = await formDlg({ title: 'Pasos de hoy', fields: [{ name: 's', label: 'Pasos', type: 'number', value: x.steps || '', required: true }], submit: 'Guardar' }); if (!r) return; x.steps = Math.max(0, Math.round(+r.s)); Store.touch('daily'); render(); };
function cdCard() {
  const x = S.daily[today()] || {}, c = x.cardio || [], tot = c.reduce((a, b) => a + b.kcal, 0), min = c.reduce((a, b) => a + b.min, 0), goal = S.settings.stepsGoal || 8000, st = x.steps || 0;
  let wk = 0, wm = 0; for (let i = 0; i < 7; i++) { const d = S.daily[addDays(today(), -i)]; if (d && d.cardio) d.cardio.forEach(b => { wm += b.min; wk += b.kcal; }); }
  return `<div class="card"><div class="ctitle"><h4>🏃 Cardio y pasos</h4><button class="btn sm" data-act="cdAdd">+ Cardio</button></div>
  <div class="row sb"><span>Pasos</span><button class="btn sm ghost" data-act="stSet"><b>${st ? nf(st, 0) : '—'}</b> / ${nf(goal, 0)}</button></div><div style="height:6px;background:var(--card2);border-radius:6px;margin:6px 0"><div style="height:100%;width:${Math.min(100, st / goal * 100)}%;background:var(--lime);border-radius:6px"></div></div>
  ${c.map(b => `<div class="kv"><span>${CARDIO[b.t] ? CARDIO[b.t][0] : 'Cardio'} · ${b.min} min</span><span>~${b.kcal} kcal <button class="ibtn sm" data-act="cdDel" data-id="${b.id}" aria-label="Quitar">✕</button></span></div>`).join('') || '<div class="small faint">Sin cardio hoy.</div>'}
  <div class="small faint" style="margin-top:6px">Hoy ${min} min (~${tot} kcal) · últimos 7 días ${wm} min (~${wk} kcal). Para ganar músculo, el cardio ligero ayuda a la salud sin frenar el progreso si compensas con comida.</div></div>`;
}
const _vHomeCD = V.home;
V.home = function () { const h = _vHomeCD.apply(this, arguments), i = h.indexOf('<div class="card'); return i >= 0 ? h.slice(0, i) + cdCard() + h.slice(i) : h; };
/* lesiones */
const INJ = { rodilla: ['Rodilla', ['sgo', 'sbu', 'zat', 'step_up', 'ecu']], hombro: ['Hombro', ['pmi', 'press_arnold', 'pbb', 'pbm', 'dpr', 'dsu', 'ela']], lumbar: ['Espalda baja', ['rbr', 'pmrb', 'hth', 'run']], codo: ['Codo', ['etl', 'ext_triceps_cabeza', 'cba', 'press_cerrado']], muneca: ['Muñeca', ['cba', 'pbb', 'pbm', 'pmi', 'flexiones']], cadera: ['Cadera', ['zat', 'step_up', 'hth', 'hip_abd_cable', 'hip_add_cable']] };
const injList = () => S.settings.inj || [];
const injBad = id => injList().filter(k => INJ[k] && INJ[k][1].includes(id));
function injSafe(ex) { for (const id of [...(ex.alt || []), ...EX.filter(a => a.p[0] === ex.p[0]).map(a => a.id)]) { const a = EXMAP[id]; if (a && !a.deleted && a.id !== ex.id && !missingEquip(a).length && !injBad(a.id).length) return a; } return null; }
ACT.injForm = async () => {
  const cur = injList(); const r = await formDlg({ title: 'Lesiones o molestias', note: 'Marca las zonas con molestia. Avisaré en tu programa y podré sustituir esos ejercicios por otros más seguros. Si hay dolor, consulta con un fisioterapeuta o médico.', fields: Object.entries(INJ).map(([k, v]) => ({ name: k, label: v[0], type: 'select', value: cur.includes(k) ? '1' : '0', options: [{ v: '0', l: 'Sin molestia' }, { v: '1', l: 'Con molestia' }] })) });
  if (!r) return; S.settings.inj = Object.keys(INJ).filter(k => r[k] === '1'); Store.touch('core'); render();
};
ACT.injFix = async () => {
  let n = 0, miss = 0; S.plan.forEach(d => d.items.forEach(it => { if (injBad(it.ex).length) { const a = injSafe(exOf(it.ex)); if (a && !d.items.some(o => o.ex === a.id)) { it.ex = a.id; n++; } else miss++; } }));
  Store.touch('core'); toast(n ? n + ' ejercicios sustituidos' + (miss ? ' · ' + miss + ' sin alternativa' : '') : 'Nada que sustituir', n ? 'ok' : ''); render();
};
function injCard() {
  const l = injList(), flagged = S.plan.reduce((a, d) => a + d.items.filter(i => injBad(i.ex).length).length, 0);
  return `<div class="card"><div class="ctitle"><h4>🩹 Lesiones y molestias</h4><button class="btn sm" data-act="injForm">${l.length ? 'Editar' : 'Añadir'}</button></div>${l.length ? `<div class="row wrap" style="gap:6px">${l.map(k => `<span class="chip red">${INJ[k][0]}</span>`).join('')}</div>${flagged ? `<div class="hint warn small" style="margin-top:8px">${flagged} ejercicios de tu programa pueden cargar esa zona.</div><button class="btn block" style="margin-top:8px" data-act="injFix">Sustituir por alternativas seguras</button>` : '<div class="small faint" style="margin-top:6px">Tu programa actual no tiene ejercicios de riesgo para esas zonas.</div>'}` : '<div class="small faint">Sin molestias registradas.</div>'}</div>`;
}
/* tarjetas en Programa */
const _trainPlanPR = trainPlan;
trainPlan = function () {
  const h = _trainPlanPR.apply(this, arguments), i = h.indexOf('<div class="card');
  const lib = `<div class="card"><div class="ctitle"><h4>📚 Programas y herramientas</h4></div><p class="muted small" style="margin-bottom:8px">${S.settings.progName ? 'Programa: ' + esc(S.settings.progName) + '. ' : ''}Crea un programa según tus días y material.</p><div class="row wrap" style="gap:8px"><button class="btn primary grow" data-act="progLib">Biblioteca de programas</button><button class="btn grow" data-act="plates">🏋️ Discos</button></div></div>` + injCard();
  const out = i >= 0 ? h.slice(0, i) + lib + h.slice(i) : h + lib;
  return out.replace(/(<button class="ibtn sm" data-act="goPage" data-p="editday" data-id="([^"]+)")/g, (m, a, id) => `<button class="ibtn sm" data-act="prSuper" data-id="${id}" aria-label="Superseries" title="Superseries">🔗</button>` + a);
};
/* el alta guiada crea también el programa si la cuenta aún no tiene entrenos */
const _obApplyPR = obApply;
obApply = function (w) {
  const r = _obApplyPR.apply(this, arguments);
  if (!S.sessions.length) { prSetMat(w.place === 'gym' ? 'gym' : 'home'); const b = prBuild(w.days, w.mins); if (b.plan.every(d => d.items.length)) { S.plan = b.plan; S.schedule.weekly = b.w; S.settings.progName = b.name; Store.touch('core'); } }
  return r;
};
