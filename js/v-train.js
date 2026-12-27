/* v-train.js — entrenamiento: programa, calendario, biblioteca, historial */
const INP = {};
function subTabs(key, tabs) { return `<div class="seg" role="tablist">${tabs.map(t => `<button class="${UI.sub[key] === t[0] ? 'on' : ''}" data-act="sub" data-k="${key}" data-s="${t[0]}" role="tab">${t[1]}</button>`).join('')}</div>`; }
ACT.sub = el => { UI.sub[el.dataset.k] = el.dataset.s; render(); };
const exLine = it => { const ex = exOf(it.ex); return `${it.sets} × ${it.rmin}-${it.rmax}${ex && ex.load.uni ? ' /lado' : ''} · ${it.rest} s`; };

V.train = function () {
  let h = `<div class="screen"><div class="head"><div><div class="sub">Programa de hipertrofia · 4 días</div><h1>Entrenamiento</h1></div></div>`;
  if (S.active) h += `<div class="card hero"><h4>Sesión en curso</h4><h3>${esc(S.active.dayName)}</h3><button class="btn primary block" data-act="resumeLive">${icon('play')} Reanudar</button></div>`;
  h += subTabs('train', [['plan', 'Programa'], ['cal', 'Calendario'], ['ej', 'Ejercicios'], ['hist', 'Historial']]);
  const s = UI.sub.train;
  return h + (s === 'plan' ? trainPlan() : s === 'cal' ? trainCal() : s === 'ej' ? trainEj() : trainHist()) + '</div>';
};
function trainPlan() {
  const wk = programWeek(), ph = phaseFor(wk);
  let h = `<div class="card hero"><div class="row sb"><h4>Semana ${wk > 0 ? wk : '—'} ${wk > 12 ? '(ciclo completado)' : 'de 12'}</h4><span class="chip lime">RIR ${ph.rir}</span></div><h2 style="margin:6px 0">${esc(ph.name)}</h2><p class="muted">${esc(ph.desc)}</p><div class="row" style="gap:4px">${PHASES.map(p => `<div class="bar grow ${wk >= p.from && wk <= p.to ? '' : ''}" style="height:6px;${wk > p.to ? '' : ''}" title="${esc(p.name)}"><i style="width:${wk > p.to ? 100 : wk >= p.from ? ((wk - p.from + 1) / (p.to - p.from + 1) * 100) : 0}%"></i></div>`).join('')}</div><div class="small faint" style="margin-top:6px">Semanas 1-2 · 3-4 · 5-8 · 9-12. Inicio del programa: ${esc(fmtDate(S.profile.programStart, { day: 'numeric', month: 'long', year: 'numeric' }))}</div></div>`;
  h += `<div class="card"><div class="ctitle"><h4>${icon('cal', 'sm')} Semana tipo</h4><button class="btn sm ghost" data-act="editWeek">${icon('edit', 'sm')} Cambiar días</button></div>${DAYS.map((d, i) => { const id = S.schedule.weekly[i], day = id && dayOf(id); return `<div class="kv"><span>${d}</span><b class="${day ? '' : 'faint'}">${day ? esc(day.name) : 'Descanso'}</b></div>`; }).join('')}</div>`;
  S.plan.forEach(day => {
    const bad = day.items.filter(i => missingEquip(exOf(i.ex)).length).length;
    h += `<div class="card"><div class="ctitle"><div><h3 style="margin:0">${esc(day.name)}</h3><div class="small muted">${esc(day.focus || '')} · ${day.items.length} ejercicios</div></div><div class="row" style="gap:6px"><button class="ibtn sm" data-act="goPage" data-p="editday" data-id="${day.id}" aria-label="Editar">${icon('edit', 'sm')}</button></div></div>
    <div class="list">${day.items.map(it => { const ex = exOf(it.ex), miss = ex ? missingEquip(ex) : []; return `<button class="li" data-act="goPage" data-p="exercise" data-id="${it.ex}"><div class="grow"><div class="t">${esc(ex ? ex.n : it.ex)}</div><div class="s">${exLine(it)}${miss.length ? ` · <span class="amber">falta: ${esc(miss.join(', '))}</span>` : ''}</div></div>${icon('chev', 'sm')}</button>`; }).join('')}</div>${bad ? `<div class="hint warn small" style="margin:8px 0">${bad} ejercicio(s) requieren material que has desactivado. Edita la sesión para usar su alternativa.</div>` : ''}<button class="btn block" style="margin-top:10px" data-act="startWorkout" data-day="${day.id}" ${S.active ? 'disabled' : ''}>${icon('play', 'sm')} Entrenar ${esc(day.name)} ahora</button></div>`;
  });
  h += `<button class="btn block" data-act="newDay">${icon('plus', 'sm')} Nueva sesión</button><div class="sp8"></div><button class="btn block" data-act="pastNew">${icon('list', 'sm')} Registrar un entreno anterior</button>`;
  return h;
}
ACT.editWeek = async () => {
  const opts = [{ v: '', l: 'Descanso' }, ...S.plan.map(d => ({ v: d.id, l: d.name }))];
  const r = await formDlg({ title: 'Días de entrenamiento', fields: DAYS.map((d, i) => ({ name: 'd' + i, label: d, type: 'select', value: S.schedule.weekly[i] || '', options: opts })), note: 'Se aplica a las fechas futuras. Las sesiones ya registradas no cambian.' });
  if (!r) { return; } const w = {}; DAYS.forEach((d, i) => { if (r['d' + i]) w[i] = r['d' + i]; }); S.schedule.weekly = w; Store.touch('core'); render();
};
ACT.newDay = async () => { const r = await formDlg({ title: 'Nueva sesión', fields: [{ name: 'name', label: 'Nombre', required: true }, { name: 'focus', label: 'Enfoque (opcional)' }] }); if (!r) return; const d = { id: uid(), name: r.name, focus: r.focus, items: [] }; S.plan.push(d); Store.touch('core'); navTo({ name: 'editday', id: d.id }); };

/* ---------- selector de ejercicios ---------- */
function pickExercise(cb, filterFn) {
  const list = q => EX.filter(e => (!filterFn || filterFn(e)) && (!q || e.n.toLowerCase().includes(q.toLowerCase()) || e.p.some(p => MUSCLES[p].toLowerCase().includes(q.toLowerCase())))).map(e => { const miss = missingEquip(e); return `<button class="li" data-id="${e.id}" ${miss.length ? 'style="opacity:.45"' : ''}><div class="grow"><div class="t">${esc(e.n)}</div><div class="s">${e.p.map(p => MUSCLES[p]).join(', ')}${miss.length ? ' · falta: ' + esc(miss.join(', ')) : ''}</div></div></button>`; }).join('') || '<div class="empty">Sin resultados</div>';
  const m = openSheet(`<h2>Elegir ejercicio</h2><div class="field"><input id="pq" placeholder="Buscar por nombre o músculo" autocomplete="off"></div><div class="list" id="pl">${list('')}</div>`);
  m.el.querySelector('#pq').addEventListener('input', e => { m.el.querySelector('#pl').innerHTML = list(e.target.value); });
  m.el.addEventListener('click', ev => { const b = ev.target.closest('[data-id]'); if (b) { m.close(); cb(b.dataset.id); } });
}

/* ---------- editor de sesión ---------- */
V.editday = function (p) {
  const day = dayOf(p.id); if (!day) return '<div class="empty">No existe</div>';
  let h = `<div class="screen">${backHead(day.name, 'Editar sesión', `<button class="ibtn" data-act="renameDay" data-id="${day.id}" aria-label="Renombrar">${icon('edit')}</button>`)}`;
  h += `<div class="card">${day.items.length ? day.items.map((it, i) => { const ex = exOf(it.ex), miss = missingEquip(ex), alt = miss.length ? suggestAlt(ex) : null; return `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div class="row sb"><div class="grow"><div class="t" style="font-weight:600">${i + 1}. ${esc(ex.n)}</div><div class="s small muted">${exLine(it)}</div>${miss.length ? `<div class="small amber">Falta: ${esc(miss.join(', '))}${alt ? ` · <a href="#" data-act="applyAlt" data-id="${day.id}" data-i="${i}" data-a="${alt.id}">Usar ${esc(alt.n)}</a>` : ''}</div>` : ''}</div></div>
    <div class="row" style="margin-top:8px;gap:6px"><button class="ibtn sm" data-act="itUp" data-id="${day.id}" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Subir">${icon('chev', 'sm').replace('class="icon sm"', 'class="icon sm" style="transform:rotate(-90deg)"')}</button><button class="ibtn sm" data-act="itDown" data-id="${day.id}" data-i="${i}" ${i === day.items.length - 1 ? 'disabled' : ''} aria-label="Bajar">${icon('chev', 'sm').replace('class="icon sm"', 'class="icon sm" style="transform:rotate(90deg)"')}</button><button class="btn sm" data-act="itEdit" data-id="${day.id}" data-i="${i}">${icon('edit', 'sm')} Series/reps</button><button class="btn sm" data-act="itSwap" data-id="${day.id}" data-i="${i}">${icon('swap', 'sm')} Cambiar</button><button class="ibtn sm" data-act="itDel" data-id="${day.id}" data-i="${i}" aria-label="Quitar">${icon('trash', 'sm')}</button></div></div>`; }).join('') : '<div class="empty">Sin ejercicios</div>'}</div>
  <button class="btn block" data-act="itAdd" data-id="${day.id}">${icon('plus', 'sm')} Añadir ejercicio</button><div class="sp12"></div><div class="row"><button class="btn grow" data-act="dupDay" data-id="${day.id}">${icon('copy', 'sm')} Duplicar</button><button class="btn danger grow" data-act="delDay" data-id="${day.id}">${icon('trash', 'sm')} Eliminar sesión</button></div></div>`;
  return h;
};
const dayItem = el => { const d = dayOf(el.dataset.id); return { d, i: +el.dataset.i, it: d.items[+el.dataset.i] }; };
ACT.itUp = el => { const { d, i } = dayItem(el); if (i > 0) { [d.items[i - 1], d.items[i]] = [d.items[i], d.items[i - 1]]; Store.touch('core'); render(); } };
ACT.itDown = el => { const { d, i } = dayItem(el); if (i < d.items.length - 1) { [d.items[i + 1], d.items[i]] = [d.items[i], d.items[i + 1]]; Store.touch('core'); render(); } };
ACT.itDel = async el => { const { d, i, it } = dayItem(el); if (!(await confirmDlg('Quitar ejercicio', `¿Quitar «${exOf(it.ex).n}» de ${d.name}? El historial no se borra.`, 'Quitar', true))) return; d.items.splice(i, 1); Store.touch('core'); render(); };
ACT.itEdit = async el => {
  const { d, it } = dayItem(el);
  const r = await formDlg({ title: exOf(it.ex).n, fields: [{ name: 'sets', label: 'Series', type: 'number', value: it.sets, min: 1, max: 10, required: true }, { name: 'rest', label: 'Descanso', unit: 's', type: 'number', value: it.rest, min: 10, max: 600, required: true }, { name: 'rmin', label: 'Repeticiones mín.', type: 'number', value: it.rmin, min: 1, max: 100, required: true }, { name: 'rmax', label: 'Repeticiones máx.', type: 'number', value: it.rmax, min: 1, max: 100, required: true }] });
  if (!r) return; if (r.rmax < r.rmin) { toast('El máximo no puede ser menor que el mínimo', 'err'); return; }
  Object.assign(it, { sets: Math.round(r.sets), rest: Math.round(r.rest), rmin: Math.round(r.rmin), rmax: Math.round(r.rmax) }); Store.touch('core'); render();
};
ACT.itSwap = el => { const { it } = dayItem(el); const ex = exOf(it.ex); const ids = [...new Set([...(ex.alt || []), ...EX.filter(x => x.p.some(p => ex.p.includes(p))).map(x => x.id)])].filter(x => x !== it.ex); pickExercise(id => { it.ex = id; Store.touch('core'); render(); }, e => ids.includes(e.id)); };
ACT.applyAlt = el => { const d = dayOf(el.dataset.id); d.items[+el.dataset.i].ex = el.dataset.a; Store.touch('core'); toast('Ejercicio sustituido', 'ok'); render(); };
ACT.itAdd = el => { const d = dayOf(el.dataset.id); pickExercise(id => { d.items.push({ id: uid(), ex: id, sets: 3, rmin: 8, rmax: 12, rest: 90 }); Store.touch('core'); render(); }); };
ACT.renameDay = async el => { const d = dayOf(el.dataset.id); const r = await formDlg({ title: 'Renombrar sesión', fields: [{ name: 'name', label: 'Nombre', value: d.name, required: true }, { name: 'focus', label: 'Enfoque', value: d.focus }] }); if (!r) return; d.name = r.name; d.focus = r.focus; Store.touch('core'); render(); };
ACT.delDay = async el => { const d = dayOf(el.dataset.id); if (!(await confirmDlg('Eliminar sesión', `Se eliminará «${d.name}» del programa y de la semana tipo. Las sesiones guardadas se conservan.`, 'Eliminar', true))) return; S.plan = S.plan.filter(x => x.id !== d.id); for (const k in S.schedule.weekly) if (S.schedule.weekly[k] === d.id) delete S.schedule.weekly[k]; Store.touch('core'); back(); };

/* ---------- calendario ---------- */
function dayMarks(d) {
  const planned = plannedFor(d), sess = sessionsOn(d), m = [];
  sess.forEach(s => m.push({ c: 'done', l: s.dayName }));
  planned.forEach(p => { if (!planDone(d, p.dayId)) m.push({ c: d < today() ? 'miss' : 'plan', l: dayOf(p.dayId).name }); });
  if (S.body.some(b => b.date === d && b.weight != null)) m.push({ c: 'w' });
  if (S.body.some(b => b.date === d && hasMeasures(b))) m.push({ c: 'm' });
  return m;
}
const MEAS = [['chest', 'Pecho'], ['bicepL', 'Bíceps izq.'], ['bicepR', 'Bíceps dcho.'], ['forearmL', 'Antebrazo izq.'], ['forearmR', 'Antebrazo dcho.'], ['shoulders', 'Hombros'], ['waist', 'Cintura'], ['hips', 'Cadera'], ['thigh', 'Muslo'], ['calf', 'Gemelo']];
const hasMeasures = b => MEAS.some(m => b[m[0]] != null) || b.fat != null;
const initials = n => n.split(' ').map(w => w[0]).join('').toUpperCase();
function trainCal() {
  if (!UI.calMonth) UI.calMonth = today().slice(0, 7); if (!UI.calWeek) UI.calWeek = weekStart(today());
  const wk = UI.calView === 'week';
  let h = `<div class="row sb" style="margin-bottom:10px"><button class="ibtn" data-act="calNav" data-d="-1" aria-label="Anterior">${icon('chevl')}</button><div style="text-align:center"><b class="num" style="font-size:22px;text-transform:uppercase">${wk ? `${fmtDate(UI.calWeek)} – ${fmtDate(addDays(UI.calWeek, 6))}` : `${MONTHS[+UI.calMonth.slice(5) - 1]} ${UI.calMonth.slice(0, 4)}`}</b></div><button class="ibtn" data-act="calNav" data-d="1" aria-label="Siguiente">${icon('chev')}</button></div>
  <div class="pill-tabs"><button class="${!wk ? 'on' : ''}" data-act="calView" data-v="month">Mes</button><button class="${wk ? 'on' : ''}" data-act="calView" data-v="week">Semana</button></div>`;
  if (!wk) {
    const first = UI.calMonth + '-01', start = weekStart(first); const dim = new Date(+UI.calMonth.slice(0, 4), +UI.calMonth.slice(5), 0).getDate(); const weeks = Math.ceil((dow(first) + dim) / 7);
    h += `<div class="cal">${DAYS3.map(d => `<div class="dh">${d}</div>`).join('')}`;
    for (let i = 0; i < weeks * 7; i++) { const d = addDays(start, i), out = d.slice(0, 7) !== UI.calMonth, m = dayMarks(d), lab = m.filter(x => x.l)[0]; h += `<button class="d ${out ? 'out' : ''} ${d === today() ? 'today' : ''}" data-act="calDay" data-d="${d}"><b>${parseISO(d).getDate()}</b><div class="dots">${m.map(x => `<i class="dot ${x.c}"></i>`).join('')}</div>${lab ? `<div class="lb">${esc(initials(lab.l))}</div>` : ''}</button>`; }
    h += '</div>';
  } else {
    h += `<div class="col">${Array.from({ length: 7 }, (_, i) => addDays(UI.calWeek, i)).map(d => { const m = dayMarks(d), pl = plannedFor(d), ss = sessionsOn(d); return `<button class="card" style="margin:0;text-align:left;${d === today() ? 'border-color:var(--lime)' : ''}" data-act="calDay" data-d="${d}"><div class="row sb"><div><b>${DAYS[dow(d)]} ${parseISO(d).getDate()}</b></div><div class="row" style="gap:5px">${m.map(x => `<i class="dot ${x.c}" style="width:9px;height:9px;display:inline-block;border-radius:50%"></i>`).join('')}</div></div><div class="small muted" style="margin-top:4px">${ss.length ? ss.map(s => '✓ ' + esc(s.dayName)).join(' · ') : pl.length ? pl.map(p => esc(dayOf(p.dayId).name) + (p.moved ? ' (reprogramada)' : '') + (d < today() ? ' — sin registrar' : '')).join(' · ') : d < S.profile.programStart ? 'Antes del programa' : 'Descanso'}</div></button>`; }).join('')}</div>`;
  }
  h += `<div class="legend" style="margin-top:12px"><span><i class="dot done" style="display:inline-block;width:10px;height:10px;border-radius:50%"></i>Completado</span><span><i class="dot plan" style="display:inline-block;width:10px;height:10px;border-radius:50%"></i>Programado</span><span><i class="dot miss" style="display:inline-block;width:10px;height:10px;border-radius:50%"></i>Pendiente/perdido</span><span><i class="dot w" style="display:inline-block;width:10px;height:10px;border-radius:50%"></i>Peso</span><span><i class="dot m" style="display:inline-block;width:10px;height:10px;border-radius:50%"></i>Medidas</span></div>`;
  return h;
}
ACT.calNav = el => { const d = Number(el.dataset.d); if (UI.calView === 'week') UI.calWeek = addDays(UI.calWeek, 7 * d); else { const [y, m] = UI.calMonth.split('-').map(Number); const dt = new Date(y, m - 1 + d, 1); UI.calMonth = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}`; } render(); };
ACT.calView = el => { UI.calView = el.dataset.v; render(); };
ACT.calDay = el => {
  const d = el.dataset.d, pl = plannedFor(d), ss = sessionsOn(d), bs = S.body.filter(b => b.date === d);
  let h = `<h2>${esc(fmtLong(d))}</h2><div class="small muted" style="margin-bottom:10px">${programWeek(d) > 0 ? 'Semana ' + programWeek(d) + ' del programa' : 'Antes del inicio del programa'}</div>`;
  ss.forEach(s => { h += `<button class="btn block" style="margin-bottom:8px;justify-content:space-between" data-a="open" data-id="${s.id}"><span>${icon('check', 'sm')} ${esc(s.dayName)} completado</span><span class="muted">${fmtMin(s.durationSec)} ${icon('chev', 'sm')}</span></button>`; });
  pl.filter(p => !planDone(d, p.dayId)).forEach(p => { const dn = dayOf(p.dayId).name; h += `<div class="card flat"><b>${esc(dn)}</b> <span class="chip">${d < today() ? 'sin registrar' : d === today() ? 'hoy' : 'programado'}${p.moved ? ' · reprogramado' : ''}</span><div class="row wrap" style="margin-top:8px">${d <= today() ? `<button class="btn sm primary" data-a="start" data-day="${p.dayId}">${icon('play', 'sm')} Entrenar ahora</button>` : ''}<button class="btn sm" data-a="move" data-day="${p.dayId}">Reprogramar</button><button class="btn sm danger" data-a="skip" data-day="${p.dayId}">Saltar</button></div></div>`; });
  if (!pl.length && !ss.length) h += `<p class="muted">${d < S.profile.programStart ? 'Antes del inicio del programa.' : 'Día de descanso.'}</p>`;
  bs.forEach(b => { h += `<div class="kv"><span>${icon('scale', 'sm')} Registro corporal</span><span>${b.weight != null ? nf(b.weight, 1) + ' kg' : ''}${hasMeasures(b) ? ' · medidas' : ''}</span></div>`; });
  h += `<div class="row wrap" style="margin-top:12px"><button class="btn sm" data-a="addx">${icon('plus', 'sm')} Añadir entrenamiento</button><button class="btn sm" data-a="body">${icon('scale', 'sm')} Peso / medidas</button></div>`;
  const m = openSheet(h);
  m.el.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'open') { m.close(); navTo({ name: 'summary', id: b.dataset.id }); }
    if (a === 'start') { m.close(); startSession(b.dataset.day, today()); }
    if (a === 'body') { m.close(); ACT.addBody({ dataset: { date: d } }); }
    if (a === 'move' || a === 'skip' || a === 'addx') {
      if (a === 'skip') { if (!(await confirmDlg('Saltar sesión', 'Se quitará de esta fecha y no contará como pendiente.', 'Saltar', true))) return; const p = pl.find(x => x.dayId === b.dataset.day); if (p.moved) { const mv = S.schedule.moves.find(x => x.to === d && x.dayId === p.dayId); mv.to = null; } else S.schedule.moves.push({ from: d, to: null, dayId: p.dayId }); Store.touch('core'); m.close(); render(); return; }
      const dayId = a === 'move' ? b.dataset.day : null; m.close();
      const r = await formDlg({ title: a === 'move' ? 'Reprogramar sesión' : 'Añadir entrenamiento', fields: [...(a === 'addx' ? [{ name: 'day', label: 'Sesión', type: 'select', value: S.plan[0] && S.plan[0].id, options: S.plan.map(x => ({ v: x.id, l: x.name })) }] : []), ...(a === 'move' ? [{ name: 'to', label: 'Nueva fecha', type: 'date', value: addDays(d, 1), required: true }] : [])] });
      if (!r) return;
      if (a === 'addx') S.schedule.moves.push({ from: null, to: d, dayId: r.day });
      else { if (r.to === d) return; const p = pl.find(x => x.dayId === dayId); if (p.moved) { const mv = S.schedule.moves.find(x => x.to === d && x.dayId === dayId); mv.to = r.to; } else S.schedule.moves.push({ from: d, to: r.to, dayId }); }
      Store.touch('core'); toast('Calendario actualizado', 'ok'); render();
    }
  });
};

/* ---------- biblioteca ---------- */
function libList() {
  const q = UI.libQ.toLowerCase(), mu = UI.libM;
  const l = EX.filter(e => (!q || e.n.toLowerCase().includes(q)) && (!mu || e.p.includes(mu) || e.s.includes(mu)));
  return l.map(e => { const miss = missingEquip(e); return `<button class="li" data-act="goPage" data-p="exercise" data-id="${e.id}"><div style="width:64px;flex:none" class="ex-img">${exSVG(e, 'B')}</div><div class="grow"><div class="t">${esc(e.n)}${e.base ? '' : ' <span class="chip lime">propio</span>'}</div><div class="s">${e.p.map(p => MUSCLES[p]).join(', ')}</div>${miss.length ? `<div class="s amber">Falta: ${esc(miss.join(', '))}</div>` : ''}</div>${icon('chev', 'sm')}</button>`; }).join('') || '<div class="empty">Sin resultados</div>';
}
function trainLib() {
  const grp = ['pecho', 'dorsal', 'hombro_lat', 'biceps', 'triceps', 'cuadriceps', 'isquios', 'gluteos', 'gemelos', 'abdomen'];
  return `<div class="field"><input placeholder="Buscar ejercicio" value="${esc(UI.libQ)}" data-inp="libQ" autocomplete="off"></div><div class="seg"><button class="${!UI.libM ? 'on' : ''}" data-act="libM" data-m="">Todos</button>${grp.map(g => `<button class="${UI.libM === g ? 'on' : ''}" data-act="libM" data-m="${g}">${MUSCLES[g]}</button>`).join('')}</div><div class="card"><div class="list" id="lib-list">${libList()}</div></div><button class="btn block primary" data-act="exNew">${icon('plus', 'sm')} Nuevo ejercicio</button><button class="btn block" data-act="exCatalog" style="margin-top:8px">📚 Explorar catálogo de ejercicios</button><div class="small faint" style="margin-top:8px">${EX.length} ejercicios · ${EX.filter(e => !missingEquip(e).length).length} compatibles con tu material actual. Toca uno para verlo, editarlo o duplicarlo.</div>`;
}
INP.libQ = el => { UI.libQ = el.value; const l = $('#lib-list'); if (l) l.innerHTML = libList(); };
ACT.libM = el => { UI.libM = el.dataset.m; render(); };

V.exercise = function (p) {
  const ex = exOf(p.id); if (!ex) return '<div class="empty">No encontrado</div>';
  const hist = exerciseHistory(ex.id), best = bestOf(ex.id), miss = missingEquip(ex);
  const pts = hist.map(h => { const v = Math.max(...h.sets.map(s => (e1rm(ex, s, h.bw) || 0))); return { x: h.date, y: v || Math.max(...h.sets.map(s => s.reps)) }; });
  const isReps = hist.length && !pts.some(x => x.y > 0 && hist.some(h => h.sets.some(s => e1rm(ex, s, h.bw))));
  let h = `<div class="screen">${backHead(ex.n, ex.p.map(x => MUSCLES[x]).join(' · ') + (ex.base ? (ex.edited ? ' · editado' : '') : ' · propio'), `<button class="ibtn" data-act="exEdit" data-id="${ex.id}" aria-label="Editar ejercicio">${icon('edit')}</button>`)}`;
  h += exAnim(ex);
  h += `<div class="grid2" style="margin:12px 0"><div class="ex-img"><span class="ph">Inicio</span>${exSVG(ex, 'A')}</div><div class="ex-img"><span class="ph">Final</span>${exSVG(ex, 'B')}</div></div>`;
  if (miss.length) h += `<div class="hint warn" style="margin-bottom:12px"><b>Falta material:</b> ${esc(miss.join(', '))}. ${suggestAlt(ex) ? `Alternativa disponible: <a href="#" data-act="goPage" data-p="exercise" data-id="${suggestAlt(ex).id}">${esc(suggestAlt(ex).n)}</a>.` : ''}</div>`;
  h += `<div class="card"><div class="kv"><span>Posición inicial</span></div><p>${esc(ex.sp)}</p><div class="kv"><span>Posición final</span></div><p>${esc(ex.ep)}</p></div>`;
  h += `<div class="card"><h4>Paso a paso</h4><ol style="padding-left:20px;margin:8px 0">${ex.steps.map(s => `<li style="margin-bottom:6px">${esc(s)}</li>`).join('')}</ol><h4 style="margin-top:12px">Técnica correcta</h4><p>${esc(ex.tech)}</p><h4>Respiración</h4><p>${esc(ex.br)}</p><h4>Errores habituales</h4><ul style="padding-left:20px;margin:6px 0">${ex.err.map(s => `<li>${esc(s)}</li>`).join('')}</ul>${ex.note ? `<div class="hint" style="margin-top:8px">${esc(ex.note)}</div>` : ''}</div>`;
  h += `<div class="card"><h4>Músculos</h4>${muscleMap({ p: ex.p, s: ex.s })}<div class="row wrap" style="margin-top:8px">${ex.p.map(m => `<span class="chip on">${MUSCLES[m]}</span>`).join('')}${ex.s.map(m => `<span class="chip">${MUSCLES[m]}</span>`).join('')}</div><div class="small faint" style="margin-top:6px">Principales (lima intenso) y secundarios (lima suave).</div></div>`;
  h += `<div class="card"><h4>Material necesario</h4><div class="row wrap" style="margin:8px 0">${(ex.needs.length ? ex.needs : ['peso corporal']).map(n => `<span class="chip">${esc(n.split('|').map(needLabel).join(' o '))}</span>`).join('')}</div><div class="small muted">${esc(LOADTXT[ex.loadKey])}</div></div>`;
  h += `<div class="card"><h4>Ejercicios alternativos</h4><div class="list">${(ex.alt || []).map(exOf).filter(Boolean).map(a => { const m = missingEquip(a); return `<button class="li" data-act="goPage" data-p="exercise" data-id="${a.id}"><div class="grow"><div class="t">${esc(a.n)}</div><div class="s">${m.length ? 'Falta: ' + esc(m.join(', ')) : 'Compatible con tu material'}</div></div>${icon('chev', 'sm')}</button>`; }).join('')}</div></div>`;
  h += `<div class="card"><div class="ctitle"><h4>${icon('trophy', 'sm')} Récord personal</h4></div>${best ? `<div class="stat"><div class="v lime">${best.kind === 'e1rm' ? nf(best.w, 2) + ' kg × ' + best.reps : best.reps + ' reps'}</div><div class="l">${esc(fmtDate(best.date, { day: 'numeric', month: 'long', year: 'numeric' }))}${best.kind === 'e1rm' ? ` · 1RM estimado ${nf(best.val, 1)} kg (estimación Epley, no un máximo real)` : ''}</div></div>` : '<div class="muted small">Aún sin registros de este ejercicio.</div>'}</div>`;
  h += `<div class="card"><div class="ctitle"><h4>${icon('chart', 'sm')} Evolución</h4></div>${pts.length ? lineChart(pts, { label: 'Evolución de ' + ex.n, dec: 1 }) + `<div class="small faint">${isReps ? 'Repeticiones de la mejor serie' : 'Mejor serie por sesión, como 1RM estimado (kg)'}</div>` : '<div class="muted small">El gráfico aparecerá cuando registres este ejercicio.</div>'}</div>`;
  h += `<div class="card"><div class="ctitle"><h4>${icon('list', 'sm')} Historial de cargas</h4></div>${hist.length ? `<table class="tbl"><tr><th>Fecha</th><th>Series (kg × reps)</th></tr>${hist.slice().reverse().slice(0, 12).map(x => `<tr><td>${esc(fmtDate(x.date))}</td><td>${x.sets.map(s => `${nf(s.w, 2)}×${s.reps}`).join(' · ')}</td></tr>`).join('')}</table>` : '<div class="muted small">Sin historial.</div>'}</div>`;
  h += `<div class="card"><h4>Gestionar ejercicio</h4><div class="col" style="margin-top:8px"><button class="btn block" data-act="exEdit" data-id="${ex.id}">${icon('edit', 'sm')} Editar</button><button class="btn block" data-act="exDup" data-id="${ex.id}">${icon('copy', 'sm')} Duplicar como ejercicio propio</button>${ex.base && ex.edited ? `<button class="btn block" data-act="exReset" data-id="${ex.id}">Restablecer valores originales</button>` : ''}${ex.base ? '' : `<button class="btn block danger" data-act="exDel" data-id="${ex.id}">${icon('trash', 'sm')} Eliminar ejercicio</button>`}</div></div></div>`;
  return h;
};

/* ---------- historial ---------- */
function trainHist() {
  const addBtn = `<button class="btn primary block" data-act="pastNew" style="margin-bottom:12px">${icon('plus', 'sm')} Registrar un entreno anterior</button>`;
  if (!S.sessions.length) return addBtn + `<div class="empty">${icon('list')}<div>Todavía no has completado ningún entrenamiento. Cuando finalices el primero aparecerá aquí.</div></div>`;
  const list = S.sessions.slice().reverse();
  return addBtn + `<div class="card"><div class="list">${list.map(s => { const st = sessionStats(s); return `<button class="li" data-act="goPage" data-p="summary" data-id="${s.id}"><div class="grow"><div class="t">${esc(s.dayName)}</div><div class="s">${esc(fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))} · ${fmtMin(s.durationSec)} · ${st.eff} series</div></div><div class="r"><b class="num">${nfg(st.vol)}</b><div class="s">kg vol.</div></div></button>`; }).join('')}</div></div>`;
}
