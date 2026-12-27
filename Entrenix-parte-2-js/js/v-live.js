/* v-live.js — modo entrenamiento en directo y resumen de sesión */
const newSet = (type, w, reps) => ({ id: uid(), type, w, reps, rir: null, diff: null, tech: true, pain: false, done: false });
const elapsedAt = (A, now) => Math.max(0, (A.pausedAt || now) - A.startedAt - A.pausedTotal);
const timerRemain = t => t.paused ? t.remain : Math.max(0, t.endsAt - Date.now());
let _liveTick = null, _openSet = null;

function buildActiveEx(it, week) {
  const rec = recommend(it), n = effSets(it, week);
  const hist = exerciseHistory(it.ex); const lastSets = hist.length ? hist[hist.length - 1].sets : [];
  const sets = [];
  for (let i = 0; i < n; i++) { const ls = lastSets[Math.min(i, lastSets.length - 1)]; sets.push(newSet('work', rec.base, ls ? clamp(ls.reps, 1, 100) : it.rmin)); }
  return { exId: it.ex, planId: it.id, target: { sets: n, rmin: it.rmin, rmax: it.rmax, rest: it.rest }, sets, rec: { kind: rec.kind, w: rec.w, base: rec.base, text: rec.text, applied: false }, last: lastSets.map(s => ({ w: s.w, reps: s.reps })), lastDate: hist.length ? hist[hist.length - 1].date : null, note: '', skipped: false };
}
function startSession(dayId, date) {
  if (S.active) { UI.live = true; render(true); return; }
  const day = dayOf(dayId); if (!day || !day.items.length) { toast('Esta sesión no tiene ejercicios', 'err'); return; }
  date = date || today(); const week = programWeek(date);
  S.active = { id: uid(), dayId, dayName: day.name, date, startedAt: Date.now(), pausedAt: null, pausedTotal: 0, cur: 0, bw: latestWeight(), week, exercises: day.items.map(it => buildActiveEx(it, week)), timer: null };
  Store.touch('active'); UI.live = true; UI.restMin = false; _openSet = null; render(true);
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => { }); } catch (e) { }
}
ACT.startWorkout = el => startSession(el.dataset.day, el.dataset.date);
ACT.resumeLive = () => { UI.live = true; render(true); };
ACT.exitLive = () => { UI.live = false; render(true); toast('Sesión guardada: puedes reanudarla desde Inicio'); };

/* ---------- vista ---------- */
V.live = function () {
  const A = S.active; if (!A) return '';
  if (A.cur >= A.exercises.length) A.cur = A.exercises.length - 1;
  const e = A.exercises[A.cur], def = exOf(e.exId), cfg = loadCfg(def), ph = phaseFor(A.week);
  const all = A.exercises.filter(x => !x.skipped).flatMap(x => x.sets), done = all.filter(s => s.done).length, pct = all.length ? done / all.length * 100 : 0;
  const allDone = e.sets.every(s => s.done) || e.skipped;
  const unit = def.load.uni ? ' por lado' : '';
  let h = `<div class="screen live"><div class="live-top"><div class="row sb"><button class="ibtn" data-act="exitLive" aria-label="Salir">${icon('chevl')}</button><div style="text-align:center"><div class="time" id="lv-time">${fmtDur(elapsedAt(A, Date.now()) / 1000)}</div><div class="small faint">${esc(A.dayName)} · ${done}/${all.length} series${A.pausedAt ? ' · <b class="amber">en pausa</b>' : ''}</div></div><button class="ibtn" data-act="lvMenu" aria-label="Más opciones">${icon('gear')}</button></div><div class="bar" style="margin-top:8px"><i style="width:${pct}%"></i></div>${A.timer && UI.restMin ? `<div style="text-align:center;margin-top:8px"><button class="mini-rest" data-act="restOpen">${icon('timer', 'sm')}<span id="rt-mini">${fmtDur(timerRemain(A.timer) / 1000)}</span></button></div>` : ''}</div>`;
  h += `<div class="card"><div class="row sb" style="margin-bottom:6px"><span class="chip">Ejercicio ${A.cur + 1} de ${A.exercises.length}</span><div class="row" style="gap:6px"><button class="ibtn sm" data-act="lvList" aria-label="Lista de ejercicios">${icon('list', 'sm')}</button><button class="ibtn sm" data-act="exMenu" aria-label="Opciones del ejercicio">${icon('swap', 'sm')}</button></div></div><h2 style="font-size:28px;line-height:1.05">${esc(def.n)}</h2>
  <div class="row wrap" style="margin:8px 0">${e.skipped ? '<span class="chip red">Omitido</span>' : `<span class="chip lime">${e.target.sets} × ${e.target.rmin}-${e.target.rmax}${unit}</span><span class="chip">RIR ${ph.rir}</span><span class="chip">${icon('timer', 'sm')} ${e.target.rest} s</span>`}</div>`;
  if (e.skipped) h += `<button class="btn block" data-act="exSkip">Recuperar ejercicio</button>`;
  else {
    h += `<div style="max-width:300px;margin:0 auto 10px">${exAnim(def)}</div>`;
    const kindCls = { increase: '', hold: '', maxed: '', decrease: 'warn', pain: 'alert', start: '' }[e.rec.kind] || '';
    h += `<div class="hint ${kindCls}"><div class="row sb" style="align-items:flex-start;gap:8px"><div><b>Peso recomendado: ${nf(e.rec.kind === 'increase' && !e.rec.applied ? e.rec.w : (e.rec.applied ? e.rec.w : e.rec.base), 2)} kg</b>${e.rec.kind === 'increase' && !e.rec.applied ? ` <span class="small muted">(actual: ${nf(e.rec.base, 2)} kg)</span>` : ''}<div class="small muted" style="margin-top:3px">${esc(e.rec.text)}</div></div></div>${(e.rec.kind === 'increase' || e.rec.kind === 'decrease') && !e.rec.applied ? `<button class="btn sm primary" style="margin-top:8px" data-act="applyRec">${e.rec.kind === 'increase' ? 'Subir' : 'Bajar'} a ${nf(e.rec.w, 2)} kg</button><span class="small faint" style="margin-left:8px">Tú decides</span>` : ''}${e.rec.applied ? '<div class="small lime" style="margin-top:6px">✓ Recomendación aplicada por ti</div>' : ''}</div>`;
    if (e.last && e.last.length) h += `<div class="small muted" style="margin:8px 2px">Sesión anterior (${esc(fmtDate(e.lastDate))}): ${e.last.map(s => `${nf(s.w, 2)} kg × ${s.reps}`).join(' · ')}</div>`;
    h += `<div style="margin-top:6px"><div class="row small faint" style="padding:0 2px;gap:8px"><span style="width:30px;text-align:center">Serie</span><span class="grow" style="text-align:center">${esc(cfg.unit.replace('kg ', 'kg · '))}</span><span class="grow" style="text-align:center">Reps${def.load.uni ? ' / lado' : ''}</span><span style="width:58px;text-align:center">Hecha</span></div>`;
    let wn = 0;
    e.sets.forEach((s, i) => { if (s.type !== 'warm' && s.type !== 'drop') wn++; h += setRow(e, def, s, i, s.type === 'warm' ? 'C' : s.type === 'drop' ? 'D' : s.type === 'fail' ? 'F' : wn, cfg); });
    h += `</div><div class="row" style="margin-top:12px"><button class="btn grow" data-act="addSet">${icon('plus', 'sm')} Serie</button><button class="btn grow" data-act="addWarm">${icon('plus', 'sm')} Calentamiento</button></div>`;
    if (e.note) h += `<div class="small muted" style="margin-top:10px">📝 ${esc(e.note)}</div>`;
  }
  h += '</div>';
  const last = A.cur === A.exercises.length - 1;
  h += `<div class="row" style="gap:10px"><button class="btn" data-act="exPrev" ${A.cur === 0 ? 'disabled' : ''} aria-label="Anterior">${icon('chevl')}</button><button class="btn grow ${allDone && !last ? 'primary' : ''}" data-act="exNext" ${last ? 'disabled' : ''}>Siguiente ejercicio ${icon('chev')}</button></div><div style="height:12px"></div><button class="btn block ${last && allDone ? 'primary' : ''} big" data-act="finish">${icon('check')} Finalizar entrenamiento</button>`;
  h += restSheet(A) + '</div>';
  return h;
};
function setRow(e, def, s, i, label, cfg) {
  const open = _openSet === s.id; const lastIdx = s.type === 'warm' ? null : e.sets.slice(0, i + 1).filter(x => x.type !== 'warm').length - 1;
  const ls = lastIdx != null && e.last && e.last[Math.min(lastIdx, e.last.length - 1)];
  let h = `<div class="set ${s.done ? 'done' : ''}" data-si="${i}"><button class="n ${s.type === 'warm' ? 'w' : s.type === 'drop' ? 'dr' : s.type === 'fail' ? 'fl' : ''}" data-act="setOpen" aria-label="Opciones de la serie">${label}</button>
  <div class="step"><button data-act="wStep" data-d="-1" aria-label="Menos peso">−</button><input inputmode="decimal" data-chg="setW" value="${esc(String(s.w ?? 0).replace('.', ','))}" aria-label="Peso"><button data-act="wStep" data-d="1" aria-label="Más peso">+</button></div>
  <div class="step"><button data-act="rStep" data-d="-1" aria-label="Menos repeticiones">−</button><input inputmode="numeric" data-chg="setReps" value="${s.reps ?? ''}" placeholder="0" aria-label="Repeticiones"><button data-act="rStep" data-d="1" aria-label="Más repeticiones">+</button></div>
  <button class="chk-btn ${s.done ? 'on' : ''}" data-act="setDone" aria-label="Serie completada">${icon('check', 'lg')}</button>`;
  if (ls) h += `<div class="prev">Anterior: ${nf(ls.w, 2)} kg × ${ls.reps}${s.rir != null ? ' · RIR ' + s.rir : ''}${s.pain ? ' · ⚠ dolor' : ''}</div>`;
  else if (s.rir != null || s.pain) h += `<div class="prev">${s.rir != null ? 'RIR ' + s.rir : ''}${s.pain ? ' · ⚠ dolor' : ''}</div>`;
  if (open) {
    h += `<div class="set-more" style="flex-direction:column;gap:8px"><div class="row wrap" style="gap:6px"><span class="small faint" style="width:70px">RIR</span>${[0, 1, 2, 3, 4, 5].map(v => `<button class="chip ${s.rir === v ? 'on' : ''}" data-act="setRir" data-v="${v}">${v === 5 ? '5+' : v}</button>`).join('')}</div>
    <div class="row wrap" style="gap:6px"><span class="small faint" style="width:70px">Dificultad</span>${DIFFS.map(d => `<button class="chip ${s.diff === d[0] ? 'on' : ''}" data-act="setDiff" data-v="${d[0]}">${d[1]}</button>`).join('')}</div>
    <div class="row wrap" style="gap:6px"><span class="small faint" style="width:70px">Tipo</span><button class="chip ${s.type !== 'warm' && s.type !== 'drop' && s.type !== 'fail' ? 'on' : ''}" data-act="setType" data-v="work">Efectiva</button><button class="chip ${s.type === 'warm' ? 'on' : ''}" data-act="setType" data-v="warm">Calentamiento</button><button class="chip ${s.type === 'drop' ? 'on' : ''}" data-act="setType" data-v="drop">Drop set</button><button class="chip ${s.type === 'fail' ? 'on' : ''}" data-act="setType" data-v="fail">Al fallo</button></div>
    <div class="row wrap" style="gap:6px"><span class="small faint" style="width:70px">Control</span><button class="chip ${s.tech !== false ? 'on' : ''}" data-act="setTech">Técnica correcta</button><button class="chip ${s.pain ? 'red' : ''}" data-act="setPain">${icon('alert', 'sm')} Dolor</button><button class="chip" data-act="setDel">${icon('trash', 'sm')} Eliminar</button></div></div>`;
  }
  return h + '</div>';
}
function restSheet(A) {
  const t = A.timer; if (!t || UI.restMin) return '';
  const rem = timerRemain(t), fin = !t.paused && rem <= 0;
  const e = A.exercises[A.cur];
  return `<div class="rest" id="rest"><div><div class="row sb" style="margin-bottom:8px"><h4>${fin ? '¡Descanso terminado!' : 'Descanso'}</h4><button class="btn sm ghost" data-act="restMin">Minimizar</button></div>
  <div style="display:flex;justify-content:center;margin:6px 0 12px"><div class="ring" style="width:170px;height:170px"><svg width="170" height="170"><circle class="bg" cx="85" cy="85" r="76" fill="none" stroke-width="12"/><circle class="fg" id="rt-fg" cx="85" cy="85" r="76" fill="none" stroke-width="12" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * 76}" stroke-dashoffset="${2 * Math.PI * 76 * (1 - (t.total ? rem / (t.total * 1000) : 0))}" style="transition:none"/></svg><div class="in"><div class="num" id="rt-time" style="font-size:46px;line-height:1">${fmtDur(rem / 1000)}</div><div class="small faint">${t.paused ? 'en pausa' : esc(t.label || '')}</div></div></div></div>
  <div class="row" style="margin-bottom:8px"><button class="btn grow" data-act="restPause">${icon(t.paused ? 'play' : 'pause', 'sm')} ${t.paused ? 'Reanudar' : 'Pausa'}</button><button class="btn grow" data-act="restReset">${icon('reset', 'sm')} Reiniciar</button></div>
  <div class="row"><button class="btn grow" data-act="restAdd" data-s="15">+15 s</button><button class="btn grow" data-act="restAdd" data-s="30">+30 s</button><button class="btn primary grow" data-act="restSkip">${icon('skip', 'sm')} ${fin ? 'Continuar' : 'Saltar'}</button></div></div></div>`;
}

/* ---------- temporizador general y de descanso ---------- */
function liveTick() {
  const A = S.active; if (!A || !UI.live) return;
  const el = $('#lv-time'); if (el) el.textContent = fmtDur(elapsedAt(A, Date.now()) / 1000);
  const t = A.timer; if (!t) return;
  const rem = timerRemain(t);
  const rt = $('#rt-time'); if (rt) rt.textContent = fmtDur(rem / 1000);
  const mi = $('#rt-mini'); if (mi) mi.textContent = fmtDur(rem / 1000);
  const fg = $('#rt-fg'); if (fg) fg.setAttribute('stroke-dashoffset', 2 * Math.PI * 76 * (1 - (t.total ? rem / (t.total * 1000) : 0)));
  if (!t.paused && rem <= 0 && !t.fired) {
    t.fired = true; Store.touch('active');
    if (S.settings.sound) beep(3); if (S.settings.vibrate) vibrate([300, 120, 300, 120, 500]);
    toast('¡Descanso terminado!', 'ok'); UI.restMin = false; render();
  }
}
function startLiveTick() { if (!_liveTick) _liveTick = setInterval(liveTick, 250); }
function stopLiveTick() { clearInterval(_liveTick); _liveTick = null; }
function startRest(e, s) {
  const A = S.active; const pend = A.exercises.filter(x => !x.skipped).flatMap(x => x.sets).filter(x => !x.done).length;
  if (!pend) { A.timer = null; toast('¡Última serie completada! Ya puedes finalizar.', 'ok'); return; }
  const rest = s.type === 'warm' ? Math.min(60, e.target.rest) : e.target.rest;
  A.timer = { endsAt: Date.now() + rest * 1000, total: rest, paused: false, remain: null, fired: false, label: 'Siguiente serie' }; UI.restMin = false;
}
ACT.restPause = () => { const t = S.active.timer; if (!t) return; if (t.paused) { t.paused = false; t.endsAt = Date.now() + t.remain; t.remain = null; } else { t.remain = timerRemain(t); t.paused = true; } Store.touch('active'); render(); };
ACT.restReset = () => { const t = S.active.timer; if (!t) return; t.paused = false; t.fired = false; t.remain = null; t.endsAt = Date.now() + t.total * 1000; Store.touch('active'); render(); };
ACT.restAdd = el => { const t = S.active.timer; if (!t) return; const s = Number(el.dataset.s); t.total += s; t.fired = false; if (t.paused) t.remain += s * 1000; else t.endsAt = Math.max(t.endsAt, Date.now()) + s * 1000; Store.touch('active'); render(); };
ACT.restSkip = () => { S.active.timer = null; Store.touch('active'); render(); };
ACT.restMin = () => { UI.restMin = true; render(); };
ACT.restOpen = () => { UI.restMin = false; render(); };
ACT.lvPause = () => { };

/* ---------- series ---------- */
const cs = el => { const r = el.closest('[data-si]'); const A = S.active, ex = A.exercises[A.cur]; const i = +r.dataset.si; return { A, ex, def: exOf(ex.exId), s: ex.sets[i], i }; };
ACT.setOpen = el => { const c = cs(el); _openSet = _openSet === c.s.id ? null : c.s.id; render(); };
ACT.wStep = el => { const c = cs(el), cfg = loadCfg(c.def); const d = Number(el.dataset.d); c.s.w = clamp(round((c.s.w || 0) + d * cfg.step, 2), 0, Math.max(cfg.max, c.s.w || 0)); if (d > 0 && (c.s.w || 0) > cfg.max - 1e-9 && c.def.load.k !== 'mach') toast(`Máximo de tu material: ${nf(cfg.max, 2)} kg`); Store.touch('active'); render(); };
ACT.rStep = el => { const c = cs(el); c.s.reps = clamp((c.s.reps || 0) + Number(el.dataset.d), 0, 200); Store.touch('active'); render(); };
CHG.setW = el => { const c = cs(el); const n = num(el.value); if (n == null || n < 0 || n > 600) { toast('Peso no válido', 'err'); el.value = String(c.s.w ?? 0).replace('.', ','); return; } c.s.w = round(n, 2); const cfg = loadCfg(c.def); if (n > cfg.max && c.def.load.k !== 'mach') toast(`Supera el máximo de tu material (${nf(cfg.max, 2)} kg)`); Store.touch('active'); };
CHG.setReps = el => { const c = cs(el); const n = num(el.value); if (n == null || n < 0 || n > 200 || !Number.isInteger(n)) { toast('Repeticiones no válidas', 'err'); el.value = c.s.reps ?? ''; return; } c.s.reps = n; Store.touch('active'); };
ACT.setDone = el => {
  const c = cs(el), s = c.s;
  if (!s.done) { if (!s.reps || s.reps <= 0) { toast('Indica las repeticiones realizadas', 'err'); return; } s.done = true; s.doneAt = Date.now(); audioUnlock(); startRest(c.ex, s); }
  else s.done = false;
  Store.touch('active'); render();
};
ACT.setRir = el => { const c = cs(el); const v = Number(el.dataset.v); c.s.rir = c.s.rir === v ? null : v; Store.touch('active'); render(); };
ACT.setDiff = el => { const c = cs(el); c.s.diff = c.s.diff === el.dataset.v ? null : el.dataset.v; Store.touch('active'); render(); };
ACT.setType = el => { const c = cs(el); c.s.type = el.dataset.v; Store.touch('active'); render(); };
ACT.setTech = el => { const c = cs(el); c.s.tech = c.s.tech === false; Store.touch('active'); render(); };
ACT.setPain = async el => { const c = cs(el); c.s.pain = !c.s.pain; if (c.s.pain) toast('Dolor registrado: detén el ejercicio y revisa la técnica o la carga', 'err'); Store.touch('active'); render(); };
ACT.setDel = async el => { const c = cs(el); if (c.s.done && !(await confirmDlg('Eliminar serie', 'Esta serie ya está completada. ¿Eliminarla?', 'Eliminar', true))) return; c.ex.sets.splice(c.i, 1); Store.touch('active'); render(); };
ACT.addSet = () => { const A = S.active, e = A.exercises[A.cur]; const ref = [...e.sets].reverse().find(s => s.type !== 'warm') || e.sets[e.sets.length - 1]; e.sets.push(newSet('work', ref ? ref.w : e.rec.base, ref ? ref.reps : e.target.rmin)); Store.touch('active'); render(); };
ACT.addWarm = () => { const A = S.active, e = A.exercises[A.cur]; const ref = e.sets[0]; const w = ref ? round((ref.w || 0) * 0.5, 2) : 0; e.sets.unshift(newSet('warm', w, Math.max(e.target.rmax, 8))); Store.touch('active'); render(); };
ACT.applyRec = async el => { const A = S.active, e = A.exercises[A.cur]; const ok = await confirmDlg('Cambiar la carga', `¿Usar ${nf(e.rec.w, 2)} kg en las series pendientes de este ejercicio?`, 'Sí, cambiar'); if (!ok) return; e.sets.forEach(s => { if (!s.done && s.type !== 'warm') s.w = e.rec.w; }); e.rec.applied = true; Store.touch('active'); render(); };
ACT.exNext = () => { const A = S.active; if (A.cur < A.exercises.length - 1) { A.cur++; _openSet = null; Store.touch('active'); render(true); } };
ACT.exPrev = () => { const A = S.active; if (A.cur > 0) { A.cur--; _openSet = null; Store.touch('active'); render(true); } };
ACT.exSkip = () => { const A = S.active, e = A.exercises[A.cur]; e.skipped = !e.skipped; Store.touch('active'); render(); };

/* ---------- menús ---------- */
ACT.lvList = () => {
  const A = S.active; const m = openSheet(`<h2>Ejercicios</h2><div class="list">${A.exercises.map((e, i) => { const d = e.sets.filter(s => s.done).length; return `<button class="li" data-go="${i}"><div><div class="t">${i + 1}. ${esc(exOf(e.exId).n)}</div><div class="s">${e.skipped ? 'Omitido' : `${d}/${e.sets.length} series`}</div></div><div class="r">${i === A.cur ? '<span class="chip lime">Actual</span>' : d === e.sets.length && !e.skipped ? icon('check') : ''}</div></button>`; }).join('')}</div>`);
  m.el.addEventListener('click', ev => { const b = ev.target.closest('[data-go]'); if (b) { A.cur = +b.dataset.go; Store.touch('active'); m.close(); render(true); } });
};
ACT.lvMenu = () => {
  const A = S.active; const m = openSheet(`<h2>Sesión</h2><div class="col"><button class="btn block" data-m="pause">${icon(A.pausedAt ? 'play' : 'pause', 'sm')} ${A.pausedAt ? 'Reanudar cronómetro' : 'Pausar cronómetro general'}</button><button class="btn block" data-m="add">${icon('plus', 'sm')} Añadir ejercicio</button><button class="btn block danger" data-m="discard">${icon('trash', 'sm')} Descartar sesión</button></div>`);
  m.el.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-m]'); if (!b) return; const k = b.dataset.m; m.close();
    if (k === 'pause') { if (A.pausedAt) { A.pausedTotal += Date.now() - A.pausedAt; A.pausedAt = null; } else A.pausedAt = Date.now(); Store.touch('active'); render(); }
    if (k === 'add') pickExercise(id => { A.exercises.push(buildActiveEx({ id: uid(), ex: id, sets: 3, rmin: 8, rmax: 12, rest: 90 }, A.week)); A.cur = A.exercises.length - 1; Store.touch('active'); render(true); });
    if (k === 'discard') { if (await confirmDlg('Descartar sesión', 'Se perderán todas las series de esta sesión. Esta acción no se puede deshacer.', 'Descartar', true)) { S.active = null; Store.touch('active'); UI.live = false; render(true); } }
  });
};
ACT.exMenu = () => {
  const A = S.active, e = A.exercises[A.cur], def = exOf(e.exId);
  const m = openSheet(`<h2>${esc(def.n)}</h2><div class="col"><button class="btn block" data-m="info">${icon('info', 'sm')} Ver técnica</button><button class="btn block" data-m="swap">${icon('swap', 'sm')} Sustituir por una alternativa</button><button class="btn block" data-m="note">${icon('edit', 'sm')} Nota del ejercicio</button><button class="btn block" data-m="skip">${icon('skip', 'sm')} Omitir ejercicio</button></div>`);
  m.el.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-m]'); if (!b) return; const k = b.dataset.m; m.close();
    if (k === 'skip') { e.skipped = true; Store.touch('active'); render(); }
    if (k === 'info') exInfoSheet(def);
    if (k === 'note') { const r = await formDlg({ title: 'Nota', fields: [{ name: 'note', label: 'Nota', type: 'textarea', value: e.note }] }); if (r) { e.note = r.note; Store.touch('active'); render(); } }
    if (k === 'swap') swapSheet(e, def);
  });
};
function exInfoSheet(def) { openSheet(`<h2>${esc(def.n)}</h2><h4>Posición inicial</h4><p>${esc(def.sp)}</p><h4>Posición final</h4><p>${esc(def.ep)}</p><h4>Técnica</h4><p>${esc(def.tech)}</p><h4>Respiración</h4><p>${esc(def.br)}</p><h4>Errores habituales</h4><ul>${def.err.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${def.note ? `<p class="hint">${esc(def.note)}</p>` : ''}`); }
function swapSheet(e, def) {
  const ids = [...new Set([...(def.alt || []), ...EX.filter(x => x.id !== def.id && x.p.some(p => def.p.includes(p))).map(x => x.id)])].map(exOf).filter(x => x && x.id !== def.id);
  const m = openSheet(`<h2>Sustituir ejercicio</h2><p class="muted small">Alternativas compatibles con tu material. Se reemplaza solo en esta sesión.</p><div class="list">${ids.map(a => { const miss = missingEquip(a); return `<button class="li" data-id="${a.id}" ${miss.length ? 'disabled style="opacity:.4"' : ''}><div><div class="t">${esc(a.n)}</div><div class="s">${a.p.map(x => MUSCLES[x]).join(', ')}${miss.length ? ' · falta: ' + esc(miss.join(', ')) : ''}</div></div></button>`; }).join('')}</div>`);
  m.el.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-id]'); if (!b || b.disabled) return;
    if (e.sets.some(s => s.done) && !(await confirmDlg('Sustituir', 'Las series ya hechas se borrarán de este ejercicio.', 'Sustituir', true))) return;
    const n = buildActiveEx({ id: e.planId, ex: b.dataset.id, sets: e.target.sets, rmin: e.target.rmin, rmax: e.target.rmax, rest: e.target.rest }, S.active.week); n.subOf = e.exId; Object.assign(e, n); m.close(); Store.touch('active'); render(true);
  });
}

/* ---------- finalizar ---------- */
ACT.finish = async () => {
  const A = S.active; const act = A.exercises.filter(x => !x.skipped);
  const pend = act.flatMap(x => x.sets.filter(s => !s.done)).length, doneN = act.flatMap(x => x.sets.filter(s => s.done)).length;
  if (!doneN) { if (await confirmDlg('Sin series completadas', 'No has completado ninguna serie. ¿Descartar la sesión?', 'Descartar', true)) { S.active = null; Store.touch('active'); UI.live = false; render(true); } return; }
  if (!(await confirmDlg('Finalizar entrenamiento', pend ? `Hay ${pend} series sin completar: no se guardarán.` : 'Se guardará la sesión con todas las series completadas.', 'Finalizar'))) return;
  const end = Date.now();
  const sess = { id: A.id, date: A.date, startedAt: A.startedAt, endedAt: end, durationSec: Math.round(elapsedAt(A, end) / 1000), dayId: A.dayId, dayName: A.dayName, week: A.week, bw: A.bw, rating: null, note: '',
    exercises: act.map(e => ({ exId: e.exId, planId: e.planId, target: e.target, note: e.note, subOf: e.subOf, sets: e.sets.filter(s => s.done).map(s => ({ id: s.id, type: s.type, w: s.w, reps: s.reps, rir: s.rir, diff: s.diff, tech: s.tech, pain: s.pain, done: true })) })).filter(e => e.sets.length) };
  S.sessions.push(sess); S.sessions.sort((a, b) => a.startedAt - b.startedAt); S.active = null; _openSet = null;
  Store.touch('sess', sess.date); Store.touch('active'); UI.live = false; UI.tab = 'train'; UI.page = null; navTo({ name: 'summary', id: sess.id, fresh: true });
  beep(2, 660);
};

/* ---------- resumen / detalle de sesión ---------- */
V.summary = function (p) {
  const sess = S.sessions.find(s => s.id === p.id); if (!sess) return '<div class="empty">Sesión no encontrada</div>';
  const st = sessionStats(sess), pr = detectPRs(sess), prev = prevSameDay(sess), pst = prev ? sessionStats(prev) : null;
  const mx = Math.max(1, ...Object.values(st.mus)), heat = {}; Object.keys(st.mus).forEach(k => heat[k] = st.mus[k] / mx);
  const diff = (a, b, unit = '') => b ? `<span class="${a >= b ? 'lime' : 'amber'}">${a >= b ? '+' : ''}${nf(a - b, unit === '%' ? 0 : 0)}${unit}</span>` : '<span class="faint">—</span>';
  let h = `<div class="screen">${backHead(p.fresh ? '¡Entrenamiento completado!' : sess.dayName, p.fresh ? esc(sess.dayName) + ' · ' + esc(fmtLong(sess.date)) : esc(fmtLong(sess.date)))}`;
  h += `<div class="card hero"><div class="grid2" style="gap:14px"><div class="stat"><div class="v">${fmtDur(sess.durationSec)}</div><div class="l">Duración total</div></div><div class="stat"><div class="v">${st.exs}</div><div class="l">Ejercicios completados</div></div><div class="stat"><div class="v">${st.eff}</div><div class="l">Series efectivas</div></div><div class="stat"><div class="v">${nfg(st.reps)}</div><div class="l">Repeticiones totales</div></div></div><div class="stat" style="margin-top:14px"><div class="v lime">${nfg(st.vol, 0)}<small>kg</small></div><div class="l">Volumen total levantado (peso real movido; en mancuernas = ambas manos)</div></div></div>`;
  h += cardT('Récords personales', 'trophy', pr.prs.length ? pr.prs.map(r => `<div class="kv"><span>${esc(exOf(r.exId).n)}</span><b class="lime">${r.kind === 'e1rm' ? nf(r.w, 2) + ' kg × ' + r.reps : r.reps + ' reps'} <span class="small faint">${r.kind === 'e1rm' ? '(1RM est. ' + nf(r.val, 1) + ')' : ''}</span></b></div>`).join('') : `<div class="muted small">${pr.baselines ? `Primeras marcas registradas en ${pr.baselines} ejercicios: serán tu referencia.` : 'Sin nuevos récords esta vez. La constancia también cuenta.'}</div>`);
  h += cardT('Comparación con el entrenamiento anterior', 'chart', pst ? `<div class="kv"><span>Volumen</span><span>${nfg(pst.vol)} → <b>${nfg(st.vol)}</b> kg ${diff(st.vol, pst.vol, ' kg')}</span></div><div class="kv"><span>Series efectivas</span><span>${pst.eff} → <b>${st.eff}</b></span></div><div class="kv"><span>Duración</span><span>${fmtMin(prev.durationSec)} → <b>${fmtMin(sess.durationSec)}</b></span></div><div class="small faint" style="margin-top:6px">Frente a ${esc(prev.dayName)} del ${esc(fmtDate(prev.date))}</div>` : '<div class="muted small">Es la primera vez que registras esta sesión: no hay anterior con la que comparar.</div>');
  h += cardT('Músculos trabajados', 'user', `${muscleMap({ heat })}<div class="row wrap" style="margin-top:8px">${Object.entries(st.mus).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span class="chip">${MUSCLES[k]} · ${nf(v, 1)}</span>`).join('')}</div><div class="small faint" style="margin-top:6px">Series directas = 1; series de apoyo (músculo secundario) = 0,5.</div>`);
  h += `<div class="card"><div class="ctitle"><h4>${icon('star', 'sm')} Valoración de la sesión</h4></div><div class="stars" role="group" aria-label="Valoración">${[1, 2, 3, 4, 5].map(n => `<button class="${sess.rating >= n ? 'on' : ''}" data-act="rate" data-id="${sess.id}" data-v="${n}" aria-label="${n} estrellas">★</button>`).join('')}</div><div class="fgrid" style="margin-top:12px"><div class="field"><label>Duración (min)</label><input inputmode="numeric" data-chg="sessDur" data-id="${sess.id}" value="${Math.round(sess.durationSec / 60)}"></div></div><div class="field"><label>Notas</label><textarea data-chg="sessNote" data-id="${sess.id}" placeholder="Cómo te has sentido, qué ajustar la próxima vez…">${esc(sess.note || '')}</textarea></div></div>`;
  h += `<div class="card"><div class="ctitle"><h4>${icon('list', 'sm')} Detalle de series</h4></div>${sess.exercises.map((e, ei) => { const d = exOf(e.exId); return `<div style="margin-bottom:12px"><div class="t" style="font-weight:600">${esc(d ? d.n : e.exId)}${e.subOf ? ' <span class="chip">sustituido</span>' : ''}</div><table class="tbl"><tr><th>#</th><th>Peso</th><th>Reps</th><th>RIR</th><th>Tipo</th><th></th></tr>${e.sets.map((s, si) => `<tr><td>${si + 1}</td><td>${nf(s.w, 2)} kg</td><td>${s.reps}${d && d.load.uni ? ' /lado' : ''}</td><td>${s.rir ?? '—'}</td><td>${s.type === 'warm' ? 'Calent.' : 'Efectiva'}${s.pain ? ' ⚠' : ''}</td><td><button class="ibtn sm" data-act="editSet" data-id="${sess.id}" data-e="${ei}" data-s="${si}" aria-label="Editar serie">${icon('edit', 'sm')}</button></td></tr>`).join('')}</table>${e.note ? `<div class="small muted">📝 ${esc(e.note)}</div>` : ''}</div>`; }).join('')}</div>`;
  h += `<div class="row"><button class="btn danger" data-act="delSession" data-id="${sess.id}">${icon('trash', 'sm')} Eliminar sesión</button><button class="btn primary grow" data-act="back">Hecho</button></div></div>`;
  return h;
};
ACT.rate = el => { const s = S.sessions.find(x => x.id === el.dataset.id); s.rating = s.rating === +el.dataset.v ? null : +el.dataset.v; Store.touch('sess', s.date); render(); };
CHG.sessNote = el => { const s = S.sessions.find(x => x.id === el.dataset.id); s.note = el.value.trim(); Store.touch('sess', s.date); };
CHG.sessDur = el => { const s = S.sessions.find(x => x.id === el.dataset.id); const n = num(el.value); if (n == null || n < 1 || n > 600) { toast('Duración no válida (1-600 min)', 'err'); el.value = Math.round(s.durationSec / 60); return; } s.durationSec = Math.round(n * 60); Store.touch('sess', s.date); render(); };
ACT.editSet = async el => {
  const s = S.sessions.find(x => x.id === el.dataset.id), e = s.exercises[+el.dataset.e], st = e.sets[+el.dataset.s];
  const r = await formDlg({ title: 'Editar serie', fields: [{ name: 'w', label: 'Peso', unit: 'kg', type: 'number', value: st.w, min: 0, max: 600, required: true }, { name: 'reps', label: 'Repeticiones', type: 'number', value: st.reps, min: 1, max: 200, required: true }, { name: 'rir', label: 'RIR (opcional)', type: 'number', value: st.rir, min: 0, max: 10 }, { name: 'type', label: 'Tipo', type: 'select', value: st.type, options: [{ v: 'work', l: 'Efectiva' }, { v: 'warm', l: 'Calentamiento' }] }, { name: 'del', label: 'Eliminar esta serie', type: 'checkbox', value: false }] });
  if (!r) return;
  if (r.del) { if (!(await confirmDlg('Eliminar serie', '¿Seguro?', 'Eliminar', true))) return; e.sets.splice(+el.dataset.s, 1); if (!e.sets.length) s.exercises.splice(+el.dataset.e, 1); }
  else { st.w = r.w; st.reps = Math.round(r.reps); st.rir = r.rir; st.type = r.type; }
  Store.touch('sess', s.date); render();
};
ACT.delSession = async el => { const s = S.sessions.find(x => x.id === el.dataset.id); if (!(await confirmDlg('Eliminar sesión', `Se borrará «${s.dayName}» del ${fmtDate(s.date)} con todas sus series. No se puede deshacer.`, 'Eliminar', true))) return; S.sessions = S.sessions.filter(x => x.id !== s.id); Store.touch('sess', s.date); toast('Sesión eliminada'); back(); };

ACT.dropActive = async () => { if (await confirmDlg('Descartar sesión', 'Se perderán las series de esta sesión en curso. No se puede deshacer.', 'Descartar', true)) { S.active = null; Store.touch('active'); UI.live = false; render(true); } };
