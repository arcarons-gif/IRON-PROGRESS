/* v-review.js — apartado EJERCICIOS (revisión, biblioteca editable, material) y apartado MENÚS de nutrición */

/* ====================================================================
   EJERCICIOS
   ==================================================================== */
const POSE_LABELS = {
  press_flat: 'Press tumbado en banco', press_flat_floor: 'Press tumbado en suelo', press_incline: 'Press inclinado', pullup: 'Dominada / tracción vertical',
  row_bar: 'Remo inclinado con barra', row_uni: 'Remo a una mano apoyado en banco', row_seated: 'Remo sentado', curl: 'Curl de bíceps de pie',
  tri_lying: 'Extensión de tríceps tumbado', tri_overhead: 'Tríceps sobre la cabeza', pushdown: 'Extensión de tríceps en polea', squat: 'Sentadilla',
  hinge: 'Bisagra de cadera (peso muerto)', bulgarian: 'Sentadilla búlgara', lunge: 'Zancada', stepup: 'Subida al banco', hip_thrust: 'Hip thrust',
  bridge: 'Puente de glúteo', leg_ext: 'Extensión de cuádriceps', calf: 'Gemelos de pie', calf_seated: 'Gemelos sentado', ohp: 'Press militar',
  pulldown: 'Jalón al pecho', pushup: 'Flexión', hang_knee: 'Elevación de rodillas colgado', leg_raise: 'Elevación de piernas tumbado', crunch: 'Crunch',
  face_pull: 'Face pull', lat_raise: 'Elevación lateral', fly_rear: 'Pájaro (deltoides posterior)'
};
const LOAD_OPTS = {
  db2: ['Dos mancuernas (peso de cada una)', { k: 'db', n: 2 }],
  db1: ['Una mancuerna', { k: 'db', n: 1 }],
  uni2: ['Dos mancuernas, repeticiones por lado', { k: 'db', n: 2, uni: true }],
  uni1: ['Una mancuerna, repeticiones por lado', { k: 'db', n: 1, uni: true }],
  bar: ['Barra con discos (peso total)', { k: 'bar' }],
  bw0: ['Peso corporal / lastre (no suma el peso corporal)', { k: 'bw', bwf: 0 }],
  bw1: ['Peso corporal que sube todo el cuerpo (dominadas)', { k: 'bw', bwf: 1 }],
  bw6: ['Peso corporal parcial (flexiones, ≈65 %)', { k: 'bw', bwf: 0.65 }],
  mach: ['Máquina o polea (kg seleccionados)', { k: 'mach' }],
  disc: ['Disco sostenido', { k: 'disc' }]
};
function loadId(l) {
  if (l.k === 'db') return (l.n === 1 ? 'db1' : 'db2').replace('db', l.uni ? 'uni' : 'db');
  if (l.k === 'bw') return !l.bwf ? 'bw0' : l.bwf >= 0.9 ? 'bw1' : 'bw6';
  return l.k;
}
const EQ_ALL = () => [...Object.keys(EQ_LABELS).map(k => [k, EQ_LABELS[k]]), ...Object.keys(MF_LABELS).map(k => [k, 'Máquina: ' + MF_LABELS[k]])];
const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
const sameArr = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

async function exForm(base) {
  const e = base || { n: '', p: ['pecho'], s: [], load: { k: 'db', n: 2 }, needs: ['dumbbells'], pose: 'curl', start: 0, sp: '', ep: '', steps: [], tech: '', br: '', err: [], note: '' };
  const mus = Object.keys(MUSCLES).map(k => ({ v: k, l: MUSCLES[k] })), mus0 = [{ v: '', l: '— ninguno —' }, ...mus];
  const orig = new Set((e.needs || []).flatMap(n => n.split('|')));
  const eq = EQ_ALL();
  const r = await formDlg({
    title: base ? 'Editar ejercicio' : 'Nuevo ejercicio', submit: 'Guardar',
    note: 'Todo es editable. El historial de cargas se conserva siempre.',
    fields: [
      { name: 'n', label: 'Nombre', value: e.n, required: true, wide: true },
      { name: 'p1', label: 'Músculo principal', type: 'select', value: e.p[0], options: mus },
      { name: 's1', label: 'Secundario 1', type: 'select', value: e.s[0] || '', options: mus0 },
      { name: 's2', label: 'Secundario 2', type: 'select', value: e.s[1] || '', options: mus0 },
      { name: 'load', label: 'Cómo se carga el peso', type: 'select', value: loadId(e.load), options: Object.keys(LOAD_OPTS).map(k => ({ v: k, l: LOAD_OPTS[k][0] })), wide: true },
      { name: 'start', label: 'Peso inicial sugerido', unit: 'kg', type: 'number', value: e.start || 0, min: 0, max: 300, required: true },
      { name: 'pose', label: 'Dibujo (silueta)', type: 'select', value: e.pose, options: Object.keys(POSE_LABELS).map(k => ({ v: k, l: POSE_LABELS[k] })) },
      ...eq.map(([k, l]) => ({ name: 'q_' + k, label: 'Necesita: ' + l, type: 'checkbox', value: orig.has(k) })),
      { name: 'sp', label: 'Posición inicial', type: 'textarea', value: e.sp },
      { name: 'ep', label: 'Posición final', type: 'textarea', value: e.ep },
      { name: 'steps', label: 'Paso a paso (un paso por línea)', type: 'textarea', value: (e.steps || []).join('\n') },
      { name: 'tech', label: 'Técnica correcta', type: 'textarea', value: e.tech },
      { name: 'br', label: 'Respiración', value: e.br, wide: true },
      { name: 'err', label: 'Errores habituales (uno por línea)', type: 'textarea', value: (e.err || []).join('\n') },
      { name: 'note', label: 'Nota (opcional)', type: 'textarea', value: e.note || '' }
    ]
  });
  if (!r) return null;
  let needs = eq.filter(([k]) => r['q_' + k]).map(([k]) => k);
  if (sameArr([...orig].sort(), [...needs].sort())) needs = e.needs || [];   // conserva alternativas «a|b» si no se tocó
  let s = [r.s1, r.s2].filter(x => x && x !== r.p1); s = [...new Set(s)];
  const p = (e.p || [])[0] === r.p1 ? e.p : [r.p1];
  if (base && sameArr(s.slice().sort(), (e.s || []).slice().sort())) s = e.s;
  return { n: r.n, p, s, load: LOAD_OPTS[r.load][1], needs, pose: r.pose, start: r.start, sp: r.sp, ep: r.ep, steps: lines(r.steps), tech: r.tech, br: r.br, err: lines(r.err), note: r.note || '' };
}
ACT.exNew = async () => {
  const d = await exForm(null); if (!d) return;
  const ex = Object.assign({ id: 'x_' + uid(), alt: [] }, d); S.customEx.push(ex); applyExData(); Store.touch('core'); toast('Ejercicio creado', 'ok'); navTo({ name: 'exercise', id: ex.id });
};
ACT.exEdit = async el => {
  const ex = exOf(el.dataset.id); if (!ex) return;
  const d = await exForm(ex); if (!d) return;
  if (ex.base) S.exOver[ex.id] = d; else { const c = S.customEx.find(x => x.id === ex.id); Object.assign(c, d); }
  applyExData(); Store.touch('core'); toast('Ejercicio guardado', 'ok'); render();
};
ACT.exDup = async el => {
  const ex = exOf(el.dataset.id); const c = JSON.parse(JSON.stringify(ex)); ['base', 'edited', 'loadKey', 'deleted'].forEach(k => delete c[k]);
  c.id = 'x_' + uid(); c.n = ex.n + ' (copia)'; S.customEx.push(c); applyExData(); Store.touch('core'); toast('Copia creada: ahora puedes editarla', 'ok'); navTo({ name: 'exercise', id: c.id });
};
ACT.exReset = async el => {
  const ex = exOf(el.dataset.id); if (!(await confirmDlg('Restablecer ejercicio', `«${ex.n}» volverá a su texto, material y datos originales.`, 'Restablecer'))) return;
  delete S.exOver[ex.id]; applyExData(); Store.touch('core'); render();
};
ACT.exDel = async el => {
  const ex = exOf(el.dataset.id); const used = S.plan.reduce((a, d) => a + d.items.filter(i => i.ex === ex.id).length, 0);
  if (!(await confirmDlg('Eliminar ejercicio', `¿Eliminar «${ex.n}»?${used ? ` Se quitará de ${used} sesión(es) del programa.` : ''} El historial de entrenos ya guardados se conserva.`, 'Eliminar', true))) return;
  S.plan.forEach(d => { d.items = d.items.filter(i => i.ex !== ex.id); });
  const c = S.customEx.find(x => x.id === ex.id); if (c) c.deleted = true;
  applyExData(); Store.touch('core'); back();
};

/* ---------- duplicar y ordenar sesiones ---------- */
ACT.dupDay = async el => {
  const d = dayOf(el.dataset.id); const c = JSON.parse(JSON.stringify(d)); c.id = uid(); c.name = d.name + ' (copia)'; c.items.forEach(i => { i.id = uid(); });
  S.plan.push(c); Store.touch('core'); toast('Sesión duplicada', 'ok'); navTo({ name: 'editday', id: c.id });
};
ACT.dayMove = el => {
  const i = S.plan.findIndex(d => d.id === el.dataset.id), j = i + Number(el.dataset.d); if (j < 0 || j >= S.plan.length) return;
  [S.plan[i], S.plan[j]] = [S.plan[j], S.plan[i]]; Store.touch('core'); render();
};

/* ---------- hub «Ejercicios» ---------- */
function trainEj() {
  UI.sub.ej = UI.sub.ej || 'rev';
  const s = UI.sub.ej;
  return subTabs('ej', [['rev', 'Revisión'], ['lib', 'Biblioteca'], ['mat', 'Material']]) + (s === 'rev' ? ejReview() : s === 'lib' ? trainLib() : ejMaterial());
}
const MG_ORDER = ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Antebrazos', 'Cuádriceps', 'Isquiosurales', 'Glúteos', 'Gemelos', 'Abdomen'];
function dayMinutes(day) { return day.items.reduce((a, it) => a + it.sets * (40 + it.rest), 0) / 60; }
function weeklySets() {
  const times = {}; Object.values(S.schedule.weekly).forEach(id => { times[id] = (times[id] || 0) + 1; });
  const dir = {}, ind = {};
  S.plan.forEach(d => { const t = times[d.id] || 0; d.items.forEach(it => { const ex = exOf(it.ex); if (!ex) return; ex.p.forEach(m => { dir[MGROUP[m]] = (dir[MGROUP[m]] || 0) + it.sets * t; }); ex.s.forEach(m => { ind[MGROUP[m]] = (ind[MGROUP[m]] || 0) + it.sets * t; }); }); });
  return { dir, ind };
}
function ejReview() {
  const days = S.plan, nEx = days.reduce((a, d) => a + d.items.length, 0), active = Object.keys(S.schedule.weekly).length;
  const ws = weeklySets(), totalSets = Object.values(ws.dir).reduce((a, b) => a + b, 0);
  let bad = 0; days.forEach(d => d.items.forEach(i => { const ex = exOf(i.ex); if (!ex || missingEquip(ex).length) bad++; }));
  let h = `<div class="card hero"><div class="grid2"><div class="stat"><div class="v">${days.length}<small>sesiones</small></div><div class="l">${active} días de entreno por semana</div></div><div class="stat"><div class="v">${nEx}<small>ejercicios</small></div><div class="l">${totalSets} series directas / semana</div></div></div>${bad ? `<div class="hint warn small" style="margin-top:10px">${bad} ejercicio(s) del programa necesitan material que has desactivado. Sustitúyelos en la sesión correspondiente.</div>` : `<div class="hint small" style="margin-top:10px">✓ Todos los ejercicios del programa son compatibles con tu material.</div>`}</div>`;
  days.forEach((day, di) => {
    const min = dayMinutes(day), long = min > 60;
    h += `<div class="card"><div class="ctitle"><div><h3 style="margin:0">${esc(day.name)}</h3><div class="small ${long ? 'amber' : 'muted'}">${esc(day.focus || '')} · ≈ ${nf(min, 0)} min${long ? ' (más de 60 min)' : ''}</div></div><div class="row" style="gap:6px"><button class="ibtn sm" data-act="dayMove" data-id="${day.id}" data-d="-1" ${di === 0 ? 'disabled' : ''} aria-label="Subir sesión">${icon('chev', 'sm').replace('class="icon sm"', 'class="icon sm" style="transform:rotate(-90deg)"')}</button><button class="ibtn sm" data-act="dayMove" data-id="${day.id}" data-d="1" ${di === days.length - 1 ? 'disabled' : ''} aria-label="Bajar sesión">${icon('chev', 'sm').replace('class="icon sm"', 'class="icon sm" style="transform:rotate(90deg)"')}</button><button class="btn sm" data-act="goPage" data-p="editday" data-id="${day.id}">${icon('edit', 'sm')} Editar</button></div></div>
    <table class="tbl"><tr><th>Ejercicio</th><th>Series × reps</th><th>Desc.</th></tr>${day.items.map(it => { const ex = exOf(it.ex), miss = ex ? missingEquip(ex) : ['?']; return `<tr><td><a href="#" data-act="goPage" data-p="exercise" data-id="${it.ex}" style="color:var(--tx);text-decoration:none"><b>${esc(ex ? ex.n : it.ex)}</b></a><div class="small faint">${ex ? esc(ex.p.map(p => MUSCLES[p]).join(', ')) : ''}${miss.length ? ` · <span class="amber">falta: ${esc(miss.join(', '))}</span>` : ''}</div></td><td>${it.sets} × ${it.rmin}-${it.rmax}${ex && ex.load.uni ? '<div class="small faint">por lado</div>' : ''}</td><td>${it.rest} s</td></tr>`; }).join('')}</table></div>`;
  });
  h += `<div class="card"><h4>Series semanales por grupo muscular</h4><div class="small muted" style="margin:4px 0 8px">Según tu semana tipo. «Directas» = músculo principal; «indirectas» = como secundario. Referencia orientativa para hipertrofia: 10-20 series directas por grupo y semana (en bíceps, tríceps, gemelos o abdomen suele bastar menos si ya reciben trabajo indirecto).</div>`;
  MG_ORDER.forEach(g => { const d = ws.dir[g] || 0, i = ws.ind[g] || 0; const tag = d < 10 ? '<span class="amber">bajo</span>' : d > 20 ? '<span class="amber">alto</span>' : '<span class="ok">en rango</span>'; h += `<div style="margin:8px 0"><div class="row sb small"><span>${g}</span><span><b>${d}</b> directas · ${i} indirectas · ${tag}</span></div><div class="bar"><i style="width:${clamp(d / 20 * 100, 0, 100)}%"></i></div></div>`; });
  h += `<div class="small faint">La duración es una estimación: 40 s por serie más el descanso, sin calentamiento.</div></div>`;
  h += `<div class="row wrap"><button class="btn grow" data-act="newDay">${icon('plus', 'sm')} Nueva sesión</button><button class="btn grow" data-act="editWeek">${icon('cal', 'sm')} Días de la semana</button></div><div class="sp8"></div><div class="row wrap"><button class="btn grow" data-act="copyPlan">${icon('copy', 'sm')} Copiar programa como texto</button><button class="btn grow danger" data-act="resetPlan">Restablecer programa original</button></div>`;
  return h;
}
ACT.copyPlan = async () => {
  let t = 'IRON PROGRESS — Programa\n\n';
  S.plan.forEach(d => { t += `${d.name}${d.focus ? ' (' + d.focus + ')' : ''}\n`; d.items.forEach((it, i) => { const ex = exOf(it.ex); t += `${i + 1}. ${ex ? ex.n : it.ex}: ${it.sets} × ${it.rmin}-${it.rmax}${ex && ex.load.uni ? ' por lado' : ''}, descanso ${it.rest} s\n`; }); t += '\n'; });
  t += 'Semana tipo: ' + DAYS.map((d, i) => `${d}: ${S.schedule.weekly[i] && dayOf(S.schedule.weekly[i]) ? dayOf(S.schedule.weekly[i]).name : 'descanso'}`).join(' · ') + '\n';
  try { await navigator.clipboard.writeText(t); toast('Programa copiado', 'ok'); } catch (e) { saveFile('programa.txt', t, 'text/plain'); }
};
ACT.resetPlan = async () => {
  if (!(await confirmDlg('Restablecer programa', 'El programa y la semana tipo volverán a las 4 sesiones originales (Torso A, Pierna A, Torso B, Pierna B). Tus sesiones ya registradas y los ejercicios propios no se borran.', 'Restablecer', true))) return;
  S.plan = defaultPlan(); S.schedule.weekly = Object.assign({}, DEFAULT_WEEK); Store.touch('core'); toast('Programa restablecido', 'ok'); render();
};
function ejMaterial() {
  const e = S.equipment, all = EX;
  const cnt = k => all.filter(x => x.needs.some(n => n.split('|').includes(k))).length;
  let h = `<div class="card"><div class="ctitle"><h4>${icon('dumbbell', 'sm')} Tu material</h4><button class="btn sm ghost" data-act="editEquip">${icon('edit', 'sm')} Editar</button></div>`;
  Object.keys(EQ_LABELS).forEach(k => { h += `<div class="kv"><span>${EQ_LABELS[k]}<div class="small faint">${cnt(k)} ejercicio(s) lo usan</div></span><b class="${e.items[k] ? 'ok' : 'faint'}">${e.items[k] ? 'Sí' : 'No'}</b></div>`; });
  Object.keys(MF_LABELS).forEach(k => { h += `<div class="kv"><span>Multifunción: ${MF_LABELS[k]}<div class="small faint">${cnt(k)} ejercicio(s)</div></span><b class="${e.items.machine && e.machineFns[k] ? 'ok' : 'faint'}">${e.machineFns[k] ? 'Sí' : 'No'}</b></div>`; });
  h += `<div class="kv"><span>Mancuernas (máx. cada una / salto)</span><b>${nf(e.dbMax, 2)} / ${nf(e.dbStep, 2)} kg</b></div><div class="kv"><span>Barra + discos</span><b>${nf(e.barWeight, 1)} + ${nf(e.platesTotal, 1)} kg</b></div></div>`;
  const ok = all.filter(x => !missingEquip(x).length).length;
  h += `<div class="card"><h4>Compatibilidad</h4><div class="stat"><div class="v lime">${ok}<small>de ${all.length}</small></div><div class="l">ejercicios de la biblioteca que puedes hacer con este material</div></div></div>`;
  const nope = all.filter(x => missingEquip(x).length);
  if (nope.length) h += `<div class="card"><h4>No disponibles con tu material</h4><div class="list" style="margin-top:6px">${nope.map(x => `<button class="li" data-act="goPage" data-p="exercise" data-id="${x.id}"><div class="grow"><div class="t">${esc(x.n)}</div><div class="s amber">Falta: ${esc(missingEquip(x).join(', '))}</div></div>${icon('chev', 'sm')}</button>`).join('')}</div></div>`;
  return h;
}

/* ====================================================================
   NUTRICIÓN · MENÚS
   ==================================================================== */
const MENU_IDS = { desayuno: 'm_des', media: 'm_med', comida: 'm_com', merienda: 'm_mer', cena: 'm_cen' };
function menuBase() {
  if (!S.menuBase) { S.menuBase = {}; MEALS.forEach(([k]) => { S.menuBase[k] = S.recipes.find(r => r.id === MENU_IDS[k]) ? [{ rid: MENU_IDS[k], x: 1 }] : []; }); Store.touch('core'); }
  MEALS.forEach(([k]) => { if (!S.menuBase[k]) S.menuBase[k] = []; });
  return S.menuBase;
}
const entryItems = p => { if (p.rid) { const r = S.recipes.find(x => x.id === p.rid); return r ? recipeItems(r, p.x || 1) : []; } return p.fid ? [{ fid: p.fid, g: p.g }] : []; };
const entryName = p => { if (p.rid) { const r = S.recipes.find(x => x.id === p.rid); return r ? r.name + (p.x && p.x !== 1 ? ' ×' + nf(p.x, 2) : '') : '(receta eliminada)'; } const f = foodMapNow()[p.fid]; return f ? f.n + ' · ' + nf(p.g, 0) + ' g' : '(alimento eliminado)'; };
const mealTotals = list => itemsTotals(list.flatMap(entryItems));
const dayBaseItems = () => { const b = menuBase(); return MEALS.flatMap(([k]) => b[k].flatMap(entryItems)); };

function nMenus() {
  const b = menuBase(), st = S.settings, tot = itemsTotals(dayBaseItems());
  const diff = tot.k - st.kcal;
  let h = `<div class="hint small" style="margin-bottom:12px">Aquí defines tu <b>menú base</b> (un día completo) y revisas el plan de la semana. El menú base se aplica a los días que elijas y luego puedes cambiar cualquier día en «Plan semanal».</div>`;
  h += `<div class="card hero"><h4>Menú base · día completo</h4><div class="row" style="gap:16px;margin-top:8px">${ring(st.kcal ? tot.k / st.kcal * 100 : 0, 100, 10, `<div class="num" style="font-size:22px;line-height:1">${kcalFmt(tot.k)}</div><div class="small faint">kcal</div>`)}<div class="grow col" style="gap:8px">${macroBar('Proteínas', tot.p, st.p, 'blue')}${macroBar('Carbohidratos', tot.c, st.c, 'amber')}${macroBar('Grasas', tot.f, st.f, 'red')}</div></div>
  <div class="small ${Math.abs(diff) > st.kcal * 0.05 ? 'amber' : 'muted'}" style="margin-top:8px">${tot.k ? `Frente a tu objetivo de ${kcalFmt(st.kcal)} kcal: ${diff >= 0 ? '+' : '−'}${kcalFmt(Math.abs(diff))} kcal.` : 'Todavía no has añadido nada al menú base.'}</div>
  <div class="row wrap" style="margin-top:10px"><button class="btn sm" data-act="menuFit">${icon('bolt', 'sm')} Ajustar al objetivo</button><button class="btn sm primary" data-act="menuApply">${icon('cal', 'sm')} Aplicar a la semana…</button></div></div>`;
  MEALS.forEach(([k, name]) => {
    const list = b[k], t = mealTotals(list);
    h += `<div class="card"><div class="ctitle"><div><h3 style="margin:0">${name}</h3><div class="small muted">${list.length ? `${kcalFmt(t.k)} kcal · P ${nf(t.p, 0)} · C ${nf(t.c, 0)} · G ${nf(t.f, 0)}` : 'Vacío'}</div></div><button class="btn sm primary" data-act="menuAdd" data-m="${k}">${icon('plus', 'sm')} Añadir</button></div>${list.length ? `<div class="list">${list.map((p, i) => { const it = entryItems(p), tt = itemsTotals(it); return `<button class="li" data-act="menuEdit" data-m="${k}" data-i="${i}"><div class="grow"><div class="t">${esc(entryName(p))}</div><div class="s">${kcalFmt(tt.k)} kcal · P ${nf(tt.p, 0)} · C ${nf(tt.c, 0)} · G ${nf(tt.f, 0)}</div></div>${icon('edit', 'sm')}</button>`; }).join('')}</div>` : ''}</div>`;
  });
  h += menuWeekReview();
  const flagged = S.recipes.filter(r => recipeFlags(r).length);
  h += `<div class="card"><div class="ctitle"><h4>Comidas y recetas</h4><button class="btn sm ghost" data-act="sub" data-k="nutri" data-s="recetas">Gestionar</button></div>${MEALS.map(([k, name]) => { const rs = S.recipes.filter(r => r.meal === k); return `<div class="kv"><span>${name}</span><b>${rs.length}</b></div>`; }).join('')}<div class="small ${flagged.length ? 'amber' : 'faint'}" style="margin-top:6px">${flagged.length ? `⚠ ${flagged.length} receta(s) contienen ingredientes marcados como no aptos: ${esc(flagged.map(r => r.name).join(', '))}.` : '✓ Ninguna receta contiene ingredientes marcados como no aptos.'}</div></div>`;
  return h;
}
function menuWeekReview() {
  UI.planWeek = UI.planWeek || weekStart(today()); const ws = UI.planWeek, st = S.settings;
  let h = `<div class="card"><h4>Revisión de la semana</h4><div class="row sb" style="margin:8px 0"><button class="ibtn" data-act="planNav" data-d="-1" aria-label="Semana anterior">${icon('chevl')}</button><b class="num" style="font-size:18px;text-transform:uppercase">${fmtDate(ws)} – ${fmtDate(addDays(ws, 6))}</b><button class="ibtn" data-act="planNav" data-d="1" aria-label="Semana siguiente">${icon('chev')}</button></div>`;
  const rows = []; let n = 0, sum = { k: 0, p: 0, c: 0, f: 0 }; const bad = new Set();
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), items = MEALS.flatMap(([k]) => plannerItems(d, k)), t = itemsTotals(items), has = items.length > 0;
    if (has) { n++; ['k', 'p', 'c', 'f'].forEach(x => { sum[x] += t[x]; }); const fm = foodMapNow(); items.forEach(it => { const f = fm[it.fid]; if (f && foodFlags(f).length) bad.add(f.n); }); }
    const dk = t.k - st.kcal;
    rows.push(`<tr><td>${DAYS[i].slice(0, 3)} ${parseISO(d).getDate()}</td>${has ? `<td>${kcalFmt(t.k)}</td><td>${nf(t.p, 0)}</td><td>${nf(t.c, 0)}</td><td>${nf(t.f, 0)}</td><td class="${Math.abs(dk) > st.kcal * 0.1 ? 'amber' : 'ok'}">${dk >= 0 ? '+' : '−'}${kcalFmt(Math.abs(dk))}</td>` : '<td colspan="5" class="faint">Sin plan</td>'}</tr>`);
  }
  h += `<table class="tbl"><tr><th>Día</th><th>kcal</th><th>P</th><th>C</th><th>G</th><th>Δ obj.</th></tr>${rows.join('')}</table>`;
  if (n) h += `<div class="small muted" style="margin-top:8px">Media de los ${n} día(s) planificados: <b>${kcalFmt(sum.k / n)} kcal</b> · P ${nf(sum.p / n, 0)} · C ${nf(sum.c / n, 0)} · G ${nf(sum.f / n, 0)} (objetivo ${kcalFmt(st.kcal)} · ${st.p} · ${st.c} · ${st.f}).</div>`;
  if (n < 7) h += `<div class="small faint" style="margin-top:4px">${7 - n} día(s) sin planificar.</div>`;
  if (bad.size) h += `<div class="hint alert small" style="margin-top:8px">⚠ El plan incluye alimentos marcados como no aptos: ${esc([...bad].join(', '))}.</div>`;
  h += `<button class="btn block" style="margin-top:10px" data-act="sub" data-k="nutri" data-s="plan">${icon('cal', 'sm')} Editar el plan semanal</button></div>`;
  return h;
}
const entryClone = a => JSON.parse(JSON.stringify(a));
ACT.menuAdd = el => {
  const k = el.dataset.m; const m = openSheet(`<h2>${mealName(k)}</h2><div class="col"><button class="btn block" data-a="rec">${icon('list', 'sm')} Comida guardada o receta</button><button class="btn block" data-a="food">${icon('food', 'sm')} Alimento suelto</button></div>`);
  m.el.addEventListener('click', ev => {
    const bt = ev.target.closest('[data-a]'); if (!bt) return; m.close();
    if (bt.dataset.a === 'rec') pickRecipe((r, x) => { menuBase()[k].push({ rid: r.id, x }); Store.touch('core'); render(); }, k);
    else pickFood(async f => { if (!f || !(await flagCheck(f))) return; const g = await askGrams(f); if (g) { menuBase()[k].push({ fid: f.id, g: round(g, 1) }); Store.touch('core'); render(); } });
  });
};
async function entryQtyDialog(p) {
  if (p.rid) { const r = await formDlg({ title: 'Cantidad', fields: [{ name: 'x', label: 'Raciones', type: 'number', value: p.x || 1, min: 0.1, max: 20, required: true }] }); if (r) p.x = round(r.x, 2); return !!r; }
  const r = await formDlg({ title: 'Cantidad', fields: [{ name: 'g', label: 'Gramos', unit: 'g', type: 'number', value: p.g, min: 1, max: 3000, required: true }] }); if (r) p.g = round(r.g, 1); return !!r;
}
ACT.menuEdit = el => {
  const k = el.dataset.m, i = +el.dataset.i, arr = menuBase()[k], p = arr[i]; if (!p) return;
  const m = openSheet(`<h2>${esc(entryName(p))}</h2><div class="col"><button class="btn block" data-a="qty">${icon('edit', 'sm')} Cambiar cantidad</button>${p.fid ? `<button class="btn block" data-a="alt">${icon('swap', 'sm')} Proponer alternativas</button>` : ''}${p.rid ? `<button class="btn block" data-a="rec">Editar la receta</button>` : ''}<button class="btn block danger" data-a="del">${icon('trash', 'sm')} Quitar del menú</button></div>`);
  m.el.addEventListener('click', async ev => {
    const bt = ev.target.closest('[data-a]'); if (!bt) return; m.close();
    if (bt.dataset.a === 'qty') { if (await entryQtyDialog(p)) { Store.touch('core'); render(); } }
    else if (bt.dataset.a === 'alt') altSheet(p.fid, p.g, (af, g) => { arr[i] = { fid: af.id, g }; Store.touch('core'); render(); })
    else if (bt.dataset.a === 'rec') navTo({ name: 'recipe', id: p.rid });
    else { arr.splice(i, 1); Store.touch('core'); render(); }
  });
};
ACT.menuFit = async () => {
  const b = menuBase(), items = dayBaseItems(); if (!items.length) { toast('El menú base está vacío', 'err'); return; }
  const f = scaleDay(items, S.settings.kcal), t = itemsTotals(items);
  if (Math.abs(f - 1) < 0.02) { toast('El menú base ya está en tu objetivo'); return; }
  if (!(await confirmDlg('Ajustar al objetivo', `Se multiplicarán todas las cantidades por ${nf(f, 2)}: ${kcalFmt(t.k)} → ${kcalFmt(t.k * f)} kcal (P ${nf(t.p * f, 0)}, C ${nf(t.c * f, 0)}, G ${nf(t.f * f, 0)}). Conserva la proporción de macros; para cambiarla edita alimentos concretos.`, 'Ajustar'))) return;
  MEALS.forEach(([k]) => b[k].forEach(p => { if (p.rid) p.x = round((p.x || 1) * f, 2); else p.g = Math.max(5, Math.round(p.g * f / 5) * 5); })); Store.touch('core'); render();
};
ACT.menuApply = async () => {
  const b = menuBase(); if (!dayBaseItems().length) { toast('El menú base está vacío', 'err'); return; }
  const r = await formDlg({ title: 'Aplicar menú base', note: 'Se sustituye lo planificado en los días marcados.', fields: [
    { name: 'w', label: 'Semana', type: 'select', value: '0', options: [{ v: '0', l: 'Esta semana' }, { v: '1', l: 'Próxima semana' }, { v: '2', l: 'En 2 semanas' }, { v: '3', l: 'En 3 semanas' }, { v: 'sel', l: 'La semana mostrada en Revisión' }] },
    ...DAYS.map((d, i) => ({ name: 'd' + i, label: d, type: 'checkbox', value: true }))] });
  if (!r) return;
  const ws = r.w === 'sel' ? (UI.planWeek || weekStart(today())) : addDays(weekStart(today()), 7 * Number(r.w));
  const days = DAYS.map((d, i) => i).filter(i => r['d' + i]).map(i => addDays(ws, i)); if (!days.length) { toast('Marca algún día', 'err'); return; }
  const has = days.some(d => MEALS.some(([k]) => plannerItems(d, k).length));
  if (has && !(await confirmDlg('Sustituir plan', 'Algunos de esos días ya tienen plan y se reemplazará.', 'Aplicar'))) return;
  days.forEach(d => { S.planner[d] = {}; MEALS.forEach(([k]) => { if (b[k].length) S.planner[d][k] = b[k].map(entryClone); }); });
  UI.planWeek = ws; Store.touch('core'); toast(`Menú aplicado a ${days.length} día(s)`, 'ok'); render();
};

/* ---------- plan semanal: editar entradas y copiar días ---------- */
ACT.planEdit = el => {
  const d = el.dataset.d, k = el.dataset.m, i = +el.dataset.i, arr = (S.planner[d] || {})[k] || [], p = arr[i]; if (!p) return;
  const m = openSheet(`<h2>${esc(entryName(p))}</h2><div class="small muted">${mealName(k)} · ${fmtDate(d)}</div><div class="col" style="margin-top:10px"><button class="btn block" data-a="qty">${icon('edit', 'sm')} Cambiar cantidad</button>${p.fid ? `<button class="btn block" data-a="alt">${icon('swap', 'sm')} Proponer alternativas</button>` : ''}<button class="btn block danger" data-a="del">${icon('trash', 'sm')} Quitar</button></div>`);
  m.el.addEventListener('click', async ev => {
    const bt = ev.target.closest('[data-a]'); if (!bt) return; m.close();
    if (bt.dataset.a === 'qty') { if (await entryQtyDialog(p)) { Store.touch('core'); render(); } } else if (bt.dataset.a === 'alt') altSheet(p.fid, p.g, (af, g) => { arr[i] = { fid: af.id, g }; Store.touch('core'); render(); }); else { arr.splice(i, 1); Store.touch('core'); render(); }
  });
};
ACT.planCopyDay = async el => {
  const src = el.dataset.d; const pl = S.planner[src]; if (!pl || !MEALS.some(([k]) => (pl[k] || []).length)) { toast('Este día no tiene plan', 'err'); return; }
  const ws = UI.planWeek;
  const r = await formDlg({ title: 'Copiar día a…', note: 'Se sustituye el plan de los días marcados.', fields: DAYS.map((d, i) => ({ name: 'd' + i, label: d + ' ' + parseISO(addDays(ws, i)).getDate(), type: 'checkbox', value: false })) }); if (!r) return;
  const targets = DAYS.map((d, i) => i).filter(i => r['d' + i]).map(i => addDays(ws, i)).filter(d => d !== src); if (!targets.length) return;
  targets.forEach(d => { S.planner[d] = entryClone(pl); }); Store.touch('core'); toast(`Copiado a ${targets.length} día(s)`, 'ok'); render();
};

/* ====================================================================
   FOTOS · importar álbum completo (varias fotos a la vez)
   ==================================================================== */
/* fecha de captura desde EXIF (JPEG); devuelve 'YYYY-MM-DD' o null */
async function exifDate(file) {
  try {
    const buf = await file.slice(0, 131072).arrayBuffer(), v = new DataView(buf);
    if (v.getUint16(0) !== 0xFFD8) return null;
    let o = 2;
    while (o + 4 < v.byteLength) {
      const mk = v.getUint16(o), len = v.getUint16(o + 2);
      if (mk === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) {
        const t = o + 10, le = v.getUint16(t) === 0x4949, g16 = p => v.getUint16(p, le), g32 = p => v.getUint32(p, le);
        const readIfd = (ifd, want) => { const n = g16(t + ifd); for (let i = 0; i < n; i++) { const e = t + ifd + 2 + i * 12; if (g16(e) === want) return { type: g16(e + 2), cnt: g32(e + 4), val: g32(e + 8), pos: e + 8 }; } return null; };
        const str = e => { if (!e) return null; let s = ''; const p = t + e.val; for (let i = 0; i < Math.min(e.cnt - 1, 19); i++) s += String.fromCharCode(v.getUint8(p + i)); return s; };
        const ex = readIfd(g32(t + 4), 0x8769);
        let s = ex ? str(readIfd(ex.val, 0x9003)) || str(readIfd(ex.val, 0x9004)) : null;
        if (!s) s = str(readIfd(g32(t + 4), 0x0132));
        const m = s && s.match(/^(\d{4}):(\d{2}):(\d{2})/);
        return m && +m[1] > 1990 ? `${m[1]}-${m[2]}-${m[3]}` : null;
      }
      if ((mk & 0xFF00) !== 0xFF00) break;
      o += 2 + len;
    }
  } catch (e) { }
  return null;
}
function nameDate(name) {
  const m = name.match(/(20\d{2})[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}
const isoLocal = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

/* búsqueda de respaldo: cualquier «AAAA:MM:DD hh:mm:ss» en la cabecera (sirve para HEIC, PNG, TIFF…) */
async function scanDate(file) {
  try {
    const u = new Uint8Array(await file.slice(0, 524288).arrayBuffer()); let str = '';
    for (let i = 0; i < u.length; i += 8192) str += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    const re = /(\d{4}):(\d{2}):(\d{2}) \d{2}:\d{2}:\d{2}/g; let m; const yMax = new Date().getFullYear() + 1;
    while ((m = re.exec(str))) { if (+m[1] >= 1995 && +m[1] <= yMax && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31) return `${m[1]}-${m[2]}-${m[3]}`; }
  } catch (e) { }
  return null;
}

/* ---------- página «Importar álbum» ---------- */
const ALB = { items: [], busy: false, reading: '', prog: '', show: 40 };
ACT.albMore = () => { ALB.show += 60; render(); albThumbs(); };
const albSort = () => ALB.items.sort((a, b) => a.date === b.date ? a.file.name.localeCompare(b.file.name, undefined, { numeric: true }) : a.date < b.date ? -1 : 1);
const albDoubtful = it => it.src === 'archivo' || it.src === 'hoy';
ACT.importAlbum = () => { ALB.items = []; ALB.busy = false; ALB.reading = ''; ALB.prog = ''; ALB.show = 40; navTo({ name: 'album' }); };
V.album = function () {
  const it = ALB.items, n = it.length, doubt = it.filter(albDoubtful).length, dates = it.map(x => x.date).sort();
  let h = `<div class="screen">${backHead('Importar álbum', 'Fotos de progreso', '')}`;
  h += `<div class="card"><p class="muted small" style="margin-bottom:10px">La fecha de cada foto se lee de sus datos internos (EXIF); si no los tiene se usa el nombre del archivo o su fecha. <b>Revisa las fechas antes de importar.</b></p><div class="hint warn small" style="margin-bottom:10px"><b>Importante en iPhone:</b> elige las fotos en <b>tandas de 50 a 100</b>. Con cientos a la vez, iOS se queda «preparándolas» y parece que no pasa nada. Tras cada tanda, vuelve a pulsar «Añadir más»: la lista se acumula y al final lo importas todo de una vez.</div><label class="btn primary block" for="albfile">${icon('camera', 'sm')} ${n ? 'Añadir más fotos' : 'Elegir fotos'}</label><input type="file" accept="image/*" multiple id="albfile" data-chg="albFile" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0"><div class="sp8"></div><label class="btn block" for="albfile2">Elegir originales (más rápido en iPhone)</label><input type="file" accept="image/heic,image/heif,image/jpeg,image/png,image/webp" multiple id="albfile2" data-chg="albFile" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0"><div class="small faint" style="margin-top:6px">«Originales» evita que iOS convierta cada foto antes de entregarla. Si no te funciona, usa el botón de arriba.</div>${ALB.reading ? `<div class="small muted" style="margin-top:10px" id="albread">${esc(ALB.reading)}</div>` : ''}</div>`;
  if (!n) return h + '</div>';
  h += `<div class="card hero"><div class="row sb"><div><b class="num" style="font-size:22px">${n}</b> <span class="muted">foto(s)</span><div class="small muted">${esc(fmtDate(dates[0], { day: 'numeric', month: 'short', year: 'numeric' }))} → ${esc(fmtDate(dates[n - 1], { day: 'numeric', month: 'short', year: 'numeric' }))}</div></div><button class="btn primary" data-act="albGo" ${ALB.busy ? 'disabled' : ''}>${icon('up', 'sm')} Importar ${n}</button></div>${ALB.busy || ALB.prog ? `<div class="small muted" id="albprog" style="margin-top:8px">${esc(ALB.prog)}</div>` : ''}${doubt ? `<div class="hint warn small" style="margin-top:10px"><b>${doubt}</b> foto(s) con fecha dudosa (marcadas en ámbar): no tienen fecha de captura y la del archivo puede ser la de copia. Corrígelas una a una o pon la misma fecha a todas las dudosas:<div class="row" style="margin-top:8px;gap:6px"><input type="date" class="inp" id="albfix" max="${today()}" style="min-height:38px;flex:1"><button class="btn sm" data-act="albFix">Aplicar a dudosas</button></div></div>` : `<div class="small ok" style="margin-top:8px">✓ Todas las fotos tienen fecha asignada (revísalas igualmente).</div>`}
  <div class="row wrap" style="margin-top:10px"><select class="inp" data-chg="albAll" style="min-height:38px"><option value="">Vista de todas…</option>${Object.entries(VIEWS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><button class="btn sm" data-act="albCycle">Frontal/Lateral/Posterior por orden en cada fecha</button><button class="btn sm" data-act="albOrder">Ordenar por fecha</button></div></div>`;
  h += `<div class="card"><div class="list">${it.slice(0, ALB.show).map((x, ix) => `<div class="row" style="gap:8px;padding:8px 0;border-bottom:1px solid var(--line);align-items:flex-start"><img data-athumb="${ix}" alt="" src="${x.thumb || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='}" style="width:56px;height:56px;object-fit:cover;border-radius:8px;flex:none;background:var(--card2,#222)"><div class="grow" style="min-width:0"><div class="small faint" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.file.name)}</div><div class="small ${albDoubtful(x) ? 'amber' : 'faint'}">Fecha: ${esc(x.src)}</div><div style="display:grid;grid-template-columns:1.6fr 1fr;gap:6px;margin-top:4px"><input type="date" class="inp" style="min-height:40px;width:100%;min-width:0" value="${x.date}" max="${today()}" data-chg="albDate" data-i="${ix}"><select class="inp" style="min-height:40px;width:100%;min-width:0" data-chg="albView" data-i="${ix}">${Object.entries(VIEWS).map(([k, l]) => `<option value="${k}" ${x.view === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div><button class="ibtn sm" data-act="albDel" data-i="${ix}" aria-label="Quitar">${icon('x', 'sm')}</button></div>`).join('')}</div></div>`;
  return h + '</div>';
};
CHG.albFile = async el => {
  const files = [...el.files].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name));
  if (!files.length) { toast('No hay imágenes en la selección', 'err'); return; }
  const known = new Set(ALB.items.map(x => x.file.name + '|' + x.file.size));
  const todo = files.filter(f => !known.has(f.name + '|' + f.size));
  ALB.reading = `Leyendo fechas… 0 de ${todo.length}`; render();
  for (let i = 0; i < todo.length; i++) {
    const f = todo[i]; let src = 'EXIF', d = await exifDate(f);
    if (!d) { d = await scanDate(f); src = 'EXIF'; }
    if (!d) { d = nameDate(f.name); src = 'nombre'; }
    if (!d && f.lastModified) { d = isoLocal(f.lastModified); src = 'archivo'; }
    if (!d) { d = today(); src = 'hoy'; }
    if (d > today()) d = today();
    ALB.items.push({ file: f, date: d, src, view: 'front', thumb: '' });
    if (i % 5 === 4 || i === todo.length - 1) { const r = document.getElementById('albread'); if (r) r.textContent = `Leyendo fechas… ${i + 1} de ${todo.length}`; await new Promise(r => setTimeout(r, 0)); }
  }
  ALB.reading = files.length - todo.length ? `${files.length - todo.length} foto(s) repetida(s) ignoradas.` : ''; albSort(); render(true);
  albThumbs();
};
/* miniaturas de una en una (no se retiene ninguna imagen grande en memoria) */
let _thumbRun = 0;
async function albThumbs() {
  const run = ++_thumbRun;
  for (let i = 0; i < Math.min(ALB.items.length, ALB.show); i++) {
    if (run !== _thumbRun || ALB.busy || !UI.page || UI.page.name !== 'album') return;
    const x = ALB.items[i]; if (x.thumb) continue;
    try {
      const bmp = await new Promise((res, rej) => { const im = new Image(), u = URL.createObjectURL(x.file); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(); }; im.src = u; });
      const k = 96 / Math.max(bmp.width, bmp.height), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); x.thumb = c.toDataURL('image/jpeg', 0.6);
      const el = document.querySelector(`[data-athumb="${ALB.items.indexOf(x)}"]`); if (el) el.src = x.thumb;
    } catch (e) { x.thumb = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><rect width="56" height="56" fill="#333"/></svg>'); }
    if (i % 4 === 3) await new Promise(r => setTimeout(r, 0));
  }
}
CHG.albDate = el => { const x = ALB.items[+el.dataset.i]; if (!x) return; x.date = el.value && el.value <= today() ? el.value : x.date; if (x.src !== 'EXIF') x.src = 'editada'; render(); };
CHG.albView = el => { const x = ALB.items[+el.dataset.i]; if (x) x.view = el.value; };
CHG.albAll = el => { if (!el.value) return; ALB.items.forEach(x => { x.view = el.value; }); render(); };
ACT.albDel = el => { ALB.items.splice(+el.dataset.i, 1); render(); };
ACT.albOrder = () => { albSort(); render(); };
ACT.albCycle = () => { const seq = ['front', 'side', 'back'], cnt = {}; albSort(); ALB.items.forEach(x => { cnt[x.date] = cnt[x.date] || 0; x.view = seq[cnt[x.date] % 3]; cnt[x.date]++; }); toast('Vistas asignadas por orden de nombre en cada fecha', 'ok'); render(); };
ACT.albFix = () => { const v = (document.getElementById('albfix') || {}).value; if (!v || v > today()) { toast('Elige una fecha válida', 'err'); return; } ALB.items.forEach(x => { if (albDoubtful(x)) { x.date = v; x.src = 'editada'; } }); albSort(); render(); };
ACT.albGo = async () => {
  if (ALB.busy || !ALB.items.length) return; ALB.busy = true; render();
  const items = ALB.items.slice(); let ok = 0; const fail = [];
  for (let i = 0; i < items.length; i++) {
    const p = document.getElementById('albprog'); ALB.prog = `Importando ${i + 1} de ${items.length}…`; if (p) p.textContent = ALB.prog;
    try { await Photos.add(items[i].file, items[i].date, items[i].view); ok++; } catch (err) { console.error(err); fail.push(items[i].file.name); }
    await new Promise(r => setTimeout(r, 0));
  }
  ALB.busy = false; ALB.items = []; UI.sub.prog = 'fotos'; UI.page = null; UI.stack = []; UI.tab = 'prog'; render(true);
  toast(fail.length ? `Importadas ${ok}. No se pudieron leer ${fail.length} (p. ej. ${fail[0]})` : `${ok} foto(s) importadas`, fail.length ? 'err' : 'ok');
};


/* ====================================================================
   REGISTRAR UN ENTRENO ANTERIOR
   ==================================================================== */
const PS = { date: '', time: '18:00', dur: 60, dayId: '', name: '', bw: '', note: '', ex: [] };
const psBlank = () => ({ w: '', reps: '', rir: '' });
ACT.pastNew = () => { Object.assign(PS, { date: today(), time: '18:00', dur: 60, dayId: '', name: '', bw: '', note: '', ex: [] }); navTo({ name: 'past' }); };
V.past = function () {
  const ph = d => { const h = exerciseHistory(d); return h.length ? h[h.length - 1].sets.map(s => `${nf(s.w, 2)}×${s.reps}`).join(' · ') : ''; };
  let h = `<div class="screen">${backHead('Entreno anterior', 'Registrar un entreno que ya hiciste', '')}`;
  h += `<div class="card"><div class="fgrid"><div class="field"><label>Fecha *</label><input type="date" value="${PS.date}" max="${today()}" data-chg="psDate"></div><div class="field"><label>Hora de inicio</label><input type="time" value="${PS.time}" data-chg="psTime"></div><div class="field"><label>Duración (min)</label><input inputmode="numeric" value="${PS.dur}" data-inp="psDur"></div><div class="field"><label>Peso corporal (kg)</label><input inputmode="decimal" value="${esc(PS.bw)}" placeholder="${nf(weightAt(PS.date), 1)}" data-inp="psBw"></div><div class="field" style="grid-column:1/-1"><label>Sesión</label><select data-chg="psDay"><option value="">Entreno libre</option>${S.plan.map(d => `<option value="${d.id}" ${PS.dayId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></div>${PS.dayId ? '' : `<div class="field" style="grid-column:1/-1"><label>Nombre (opcional)</label><input value="${esc(PS.name)}" placeholder="Entreno libre" data-inp="psName"></div>`}</div>${PS.dayId ? `<button class="btn block" data-act="psLoad">${icon('list', 'sm')} Cargar los ejercicios de «${esc(dayOf(PS.dayId).name)}»</button>` : ''}</div>`;
  PS.ex.forEach((e, ei) => {
    const ex = exOf(e.exId), miss = missingEquip(ex), last = ph(e.exId);
    h += `<div class="card"><div class="ctitle"><div class="grow"><h3 style="margin:0">${esc(ex.n)}</h3><div class="row wrap" style="gap:4px;margin-top:6px">${(ex.needs.length ? ex.needs : ['peso corporal']).map(n => `<span class="chip ${miss.length ? '' : ''}">${esc(n.split('|').map(needLabel).join(' o '))}</span>`).join('')}</div></div><div class="row" style="gap:4px"><button class="ibtn sm" data-act="psUp" data-e="${ei}" aria-label="Subir" ${ei === 0 ? 'disabled' : ''}>${icon('chev', 'sm').replace('class="icon sm"', 'class="icon sm" style="transform:rotate(-90deg)"')}</button><button class="ibtn sm" data-act="psDelEx" data-e="${ei}" aria-label="Quitar ejercicio">${icon('trash', 'sm')}</button></div></div>
    <div class="small faint" style="margin:6px 0">${esc(LOADTXT[ex.loadKey])}${last ? `<br>Último registro: ${esc(last)}` : ''}</div>
    <div class="row small faint" style="gap:6px;padding:0 0 4px"><span style="width:22px">#</span><span class="grow">Peso (kg)</span><span class="grow">Reps${ex.load.uni ? ' /lado' : ''}</span><span style="width:64px">RIR</span><span style="width:36px"></span></div>
    ${e.sets.map((st, si) => `<div class="row" style="gap:6px;margin-bottom:6px"><span style="width:22px" class="muted">${si + 1}</span><input class="inp grow" style="min-height:44px;min-width:0" inputmode="decimal" placeholder="0" value="${esc(st.w)}" data-inp="psSet" data-e="${ei}" data-s="${si}" data-f="w"><input class="inp grow" style="min-height:44px;min-width:0" inputmode="numeric" placeholder="reps" value="${esc(st.reps)}" data-inp="psSet" data-e="${ei}" data-s="${si}" data-f="reps"><input class="inp" style="min-height:44px;width:64px" inputmode="numeric" placeholder="—" value="${esc(st.rir)}" data-inp="psSet" data-e="${ei}" data-s="${si}" data-f="rir"><button class="ibtn sm" data-act="psDelSet" data-e="${ei}" data-s="${si}" aria-label="Quitar serie">${icon('x', 'sm')}</button></div>`).join('')}
    <button class="btn sm" data-act="psAddSet" data-e="${ei}">${icon('plus', 'sm')} Serie</button></div>`;
  });
  h += `<button class="btn block" data-act="psAddEx">${icon('plus', 'sm')} Añadir ejercicio</button><div class="sp12"></div><div class="card"><div class="field"><label>Notas (opcional)</label><textarea data-inp="psNote" placeholder="Cómo fue el entreno">${esc(PS.note)}</textarea></div></div><button class="btn primary block" data-act="psSave">${icon('check', 'sm')} Guardar entreno</button><div class="small faint" style="margin-top:8px">Las series sin repeticiones se ignoran. RIR = repeticiones que te quedaban en reserva (opcional). Cuenta para tu historial, récords y estadísticas.</div></div>`;
  return h;
};
INP.psDur = el => { PS.dur = el.value; }; INP.psBw = el => { PS.bw = el.value; }; INP.psName = el => { PS.name = el.value; }; INP.psNote = el => { PS.note = el.value; };
INP.psSet = el => { const st = PS.ex[+el.dataset.e].sets[+el.dataset.s]; st[el.dataset.f] = el.value; };
CHG.psDate = el => { if (el.value && el.value <= today()) PS.date = el.value; render(); };
CHG.psTime = el => { PS.time = el.value || '18:00'; };
CHG.psDay = el => { PS.dayId = el.value; render(); };
ACT.psLoad = () => {
  const day = dayOf(PS.dayId); if (!day) return;
  if (PS.ex.length && !PS.ex.every(e => e.sets.every(s => !s.reps && !s.w))) { /* ya hay datos: se añaden al final sin borrar */ }
  day.items.forEach(it => { if (!PS.ex.some(e => e.exId === it.ex)) PS.ex.push({ exId: it.ex, sets: Array.from({ length: it.sets }, psBlank) }); }); render();
};
ACT.psAddEx = () => pickExercise(id => { PS.ex.push({ exId: id, sets: [psBlank(), psBlank(), psBlank()] }); render(); });
ACT.psDelEx = async el => { const e = PS.ex[+el.dataset.e]; if (e.sets.some(s => s.reps || s.w) && !(await confirmDlg('Quitar ejercicio', 'Se descartarán las series escritas.', 'Quitar', true))) return; PS.ex.splice(+el.dataset.e, 1); render(); };
ACT.psUp = el => { const i = +el.dataset.e; if (i > 0) { [PS.ex[i - 1], PS.ex[i]] = [PS.ex[i], PS.ex[i - 1]]; render(); } };
ACT.psAddSet = el => { const e = PS.ex[+el.dataset.e], l = e.sets[e.sets.length - 1]; e.sets.push(l ? { w: l.w, reps: l.reps, rir: l.rir } : psBlank()); render(); };
ACT.psDelSet = el => { const e = PS.ex[+el.dataset.e]; e.sets.splice(+el.dataset.s, 1); if (!e.sets.length) e.sets.push(psBlank()); render(); };
ACT.psSave = async () => {
  if (!PS.date || PS.date > today()) { toast('Pon una fecha válida', 'err'); return; }
  const dur = num(PS.dur); if (!dur || dur < 1 || dur > 600) { toast('La duración debe estar entre 1 y 600 min', 'err'); return; }
  const bw = PS.bw === '' ? weightAt(PS.date) : num(PS.bw); if (!bw || bw < 20 || bw > 300) { toast('Peso corporal no válido', 'err'); return; }
  const out = [];
  for (const e of PS.ex) {
    const ex = exOf(e.exId), sets = [];
    for (const st of e.sets) {
      if (String(st.reps).trim() === '' && String(st.w).trim() === '') continue;
      const reps = num(st.reps), w = String(st.w).trim() === '' ? 0 : num(st.w), rir = String(st.rir).trim() === '' ? null : num(st.rir);
      if (reps == null || reps < 1 || reps > 100 || !Number.isInteger(reps)) { toast(`${ex.n}: las repeticiones deben ser un número entero (1-100)`, 'err'); return; }
      if (w == null || w < 0 || w > 500) { toast(`${ex.n}: peso no válido`, 'err'); return; }
      if (w === 0 && ex.load.k !== 'bw' && !(await confirmDlg('Peso 0 kg', `En «${ex.n}» hay una serie con 0 kg. ¿Es correcto?`, 'Sí, guardar'))) return;
      if (rir != null && (rir < 0 || rir > 10)) { toast(`${ex.n}: el RIR va de 0 a 10`, 'err'); return; }
      sets.push({ id: uid(), type: 'work', w, reps, rir, diff: null, tech: true, pain: false, done: true });
    }
    if (sets.length) out.push({ exId: e.exId, planId: null, target: { sets: sets.length, rmin: 0, rmax: 0, rest: 0 }, note: '', sets });
  }
  if (!out.length) { toast('Añade al menos una serie con repeticiones', 'err'); return; }
  let start = new Date(`${PS.date}T${PS.time || '18:00'}:00`).getTime(); if (!isFinite(start)) start = new Date(`${PS.date}T12:00:00`).getTime();
  if (start + dur * 60000 > Date.now()) start = Date.now() - dur * 60000;
  const day = PS.dayId ? dayOf(PS.dayId) : null;
  const sess = { id: uid(), date: PS.date, startedAt: start, endedAt: start + dur * 60000, durationSec: Math.round(dur * 60), dayId: day ? day.id : 'libre', dayName: day ? day.name : (PS.name.trim() || 'Entreno libre'), week: programWeek(PS.date), bw, rating: null, note: PS.note.trim(), past: true, exercises: out };
  S.sessions.push(sess); S.sessions.sort((a, b) => a.startedAt - b.startedAt); Store.touch('sess', sess.date);
  UI.page = null; UI.stack = []; UI.tab = 'train'; navTo({ name: 'summary', id: sess.id, fresh: false }); toast('Entreno guardado', 'ok');
};


/* ====================================================================
   SELECTOR VISUAL DE EJERCICIOS: primero el músculo, luego fotos para elegir
   ==================================================================== */
const PICK_GROUPS = ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Antebrazos', 'Cuádriceps', 'Isquiosurales', 'Glúteos', 'Gemelos', 'Abdomen'];
function pickExerciseVisual(cb, o = {}) {
  const multi = !!o.multi, sel = []; let grp = o.group || null;
  const pool = () => EX.filter(e => !o.filter || o.filter(e));
  const m = openSheet('', { sticky: true }), box = m.el;
  const card = e => { const miss = missingEquip(e), on = sel.includes(e.id); return `<button class="pick-card ${on ? 'on' : ''} ${miss.length ? 'dim' : ''}" data-id="${e.id}"><div class="ex-img">${exSVG(e, 'B')}</div><div class="t">${esc(e.n)}</div><div class="s">${miss.length ? 'Falta: ' + esc(miss.join(', ')) : esc((e.needs.length ? e.needs : ['peso corporal']).map(n => n.split('|').map(needLabel)[0]).join(' · '))}</div><span class="ck">✓</span></button>`; };
  const bar = () => multi ? `<div class="pick-bar"><button class="btn primary block" data-ok ${sel.length ? '' : 'disabled'}>${sel.length ? `Añadir ${sel.length} ejercicio${sel.length > 1 ? 's' : ''}` : 'Toca los ejercicios para elegirlos'}</button></div>` : '';
  const drawGroups = () => {
    grp = null;
    box.innerHTML = `<div class="grab"></div><div class="row sb"><h2 style="margin:0">¿Qué músculo?</h2><button class="ibtn sm" data-x aria-label="Cerrar">${icon('x', 'sm')}</button></div><div class="field" style="margin:10px 0"><input id="pq" placeholder="O busca por nombre de ejercicio" autocomplete="off"></div><div id="pbody"><div class="pick-groups">${PICK_GROUPS.map(g => `<button data-g="${g}">${g}<small>${pool().filter(e => MGROUP[e.p[0]] === g).length} ejercicios</small></button>`).join('')}<button data-g="*">Todos<small>${pool().length} ejercicios</small></button></div></div>${bar()}`;
  };
  const list = q => {
    q = (q || '').toLowerCase().trim(); let main, sec = [];
    if (q) main = pool().filter(e => e.n.toLowerCase().includes(q) || e.p.some(x => MUSCLES[x].toLowerCase().includes(q)));
    else if (grp === '*') main = pool();
    else { main = pool().filter(e => MGROUP[e.p[0]] === grp); sec = pool().filter(e => MGROUP[e.p[0]] !== grp && e.s.some(x => MGROUP[x] === grp)); }
    return (main.length ? `<div class="pick-grid">${main.map(card).join('')}</div>` : '<div class="empty">Sin resultados</div>') + (sec.length ? `<h4 style="margin:14px 0 8px">También trabajan este músculo</h4><div class="pick-grid">${sec.map(card).join('')}</div>` : '');
  };
  const drawList = () => {
    box.innerHTML = `<div class="grab"></div><div class="row sb"><button class="btn sm" data-back>${icon('chevl', 'sm')} Músculos</button><button class="ibtn sm" data-x aria-label="Cerrar">${icon('x', 'sm')}</button></div><h2 style="margin:10px 0 6px">${grp === '*' ? 'Todos los ejercicios' : esc(grp)}</h2><div class="field" style="margin-bottom:10px"><input id="pq" placeholder="Buscar" autocomplete="off"></div><div id="pbody">${list('')}</div>${bar()}`;
  };
  const refresh = () => { const b = box.querySelector('#pbody'); const q = box.querySelector('#pq'); if (grp) { b.innerHTML = list(q ? q.value : ''); } const ok = box.querySelector('[data-ok]'); if (ok) { ok.disabled = !sel.length; ok.textContent = sel.length ? `Añadir ${sel.length} ejercicio${sel.length > 1 ? 's' : ''}` : 'Toca los ejercicios para elegirlos'; } };
  if (grp) { grp = PICK_GROUPS.includes(grp) ? grp : '*'; drawList(); } else drawGroups();
  box.addEventListener('input', e => { if (e.target.id !== 'pq') return; const q = e.target.value; if (!grp && q.trim()) { grp = '*'; const v = q; drawList(); const nq = box.querySelector('#pq'); nq.value = v; nq.focus(); nq.dispatchEvent(new Event('input', { bubbles: true })); return; } refresh(); });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) return m.close();
    if (e.target.closest('[data-back]')) { drawGroups(); return; }
    const g = e.target.closest('[data-g]'); if (g) { grp = g.dataset.g; drawList(); return; }
    const c = e.target.closest('[data-id]');
    if (c) { const id = c.dataset.id; if (!multi) { m.close(); cb(id); return; } const i = sel.indexOf(id); if (i >= 0) sel.splice(i, 1); else sel.push(id); c.classList.toggle('on'); refresh(); return; }
    if (e.target.closest('[data-ok]') && sel.length) { m.close(); cb(sel.slice()); }
  });
}
/* el selector antiguo (usado al añadir/sustituir ejercicios en sesiones) pasa a ser el visual */
function pickExercise(cb, filterFn) { pickExerciseVisual(id => cb(id), { filter: filterFn }); }

/* ---------- entreno anterior: flujo simplificado ---------- */
V.past = function () {
  const ph = d => { const h = exerciseHistory(d); return h.length ? h[h.length - 1].sets.map(s => `${nf(s.w, 2)}×${s.reps}`).join(' · ') : ''; };
  const q = n => addDays(today(), -n), dq = [['Hoy', 0], ['Ayer', 1], ['Hace 2 días', 2], ['Hace 3 días', 3]];
  let h = `<div class="screen">${backHead('Entreno anterior', 'Registrar un entreno que ya hiciste', '')}`;
  h += `<div class="card"><h4>1 · ¿Cuándo?</h4><div class="row wrap" style="margin:8px 0">${dq.map(([l, n]) => `<button class="chipbtn ${PS.date === q(n) ? 'on' : ''}" data-act="psDateQ" data-n="${n}">${l}</button>`).join('')}</div><div class="field"><label>O elige otra fecha</label><input type="date" value="${PS.date}" max="${today()}" data-chg="psDate"></div>
  <details style="margin-top:8px"><summary class="small muted" style="cursor:pointer;padding:6px 0">Más opciones (hora, duración, peso corporal, sesión del programa)</summary><div class="fgrid" style="margin-top:8px"><div class="field"><label>Hora de inicio</label><input type="time" value="${PS.time}" data-chg="psTime"></div><div class="field"><label>Duración (min)</label><input inputmode="numeric" value="${PS.dur}" data-inp="psDur"></div><div class="field"><label>Peso corporal (kg)</label><input inputmode="decimal" value="${esc(PS.bw)}" placeholder="${nf(weightAt(PS.date), 1)}" data-inp="psBw"></div><div class="field"><label>Sesión del programa</label><select data-chg="psDay"><option value="">Entreno libre</option>${S.plan.map(d => `<option value="${d.id}" ${PS.dayId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></div>${PS.dayId ? '' : `<div class="field" style="grid-column:1/-1"><label>Nombre (opcional)</label><input value="${esc(PS.name)}" placeholder="Entreno libre" data-inp="psName"></div>`}</div>${PS.dayId ? `<button class="btn block" data-act="psLoad">${icon('list', 'sm')} Cargar los ejercicios de «${esc(dayOf(PS.dayId).name)}»</button>` : ''}</details></div>`;
  h += `<div class="card"><h4>2 · ¿Qué músculo trabajaste?</h4><p class="small muted" style="margin:4px 0 10px">Toca un músculo y elige los ejercicios por su foto. Puedes repetir con otros músculos.</p><div class="pick-groups">${PICK_GROUPS.map(g => `<button data-act="psGrp" data-g="${g}">${g}</button>`).join('')}<button data-act="psGrp" data-g="*">Ver todos</button></div></div>`;
  if (PS.ex.length) h += `<h4 style="margin:6px 4px">3 · Peso y repeticiones</h4>`;
  PS.ex.forEach((e, ei) => {
    const ex = exOf(e.exId), miss = missingEquip(ex), last = ph(e.exId);
    h += `<div class="card"><div class="row" style="gap:10px;align-items:flex-start"><div class="ex-img" style="width:76px;flex:none">${exSVG(ex, 'B')}</div><div class="grow" style="min-width:0"><h3 style="margin:0;font-size:17px">${esc(ex.n)}</h3><div class="row wrap" style="gap:4px;margin-top:6px">${(ex.needs.length ? ex.needs : ['peso corporal']).map(n => `<span class="chip">${esc(n.split('|').map(needLabel).join(' o '))}</span>`).join('')}</div></div><div class="col" style="gap:4px"><button class="ibtn sm" data-act="psUp" data-e="${ei}" aria-label="Subir" ${ei === 0 ? 'disabled' : ''}>${icon('chev', 'sm').replace('class="icon sm"', 'class="icon sm" style="transform:rotate(-90deg)"')}</button><button class="ibtn sm" data-act="psDelEx" data-e="${ei}" aria-label="Quitar ejercicio">${icon('trash', 'sm')}</button></div></div>
    <div class="small faint" style="margin:8px 0">${esc(LOADTXT[ex.loadKey])}${last ? `<br>Último registro: ${esc(last)}` : ''}</div>
    <div class="row small faint" style="gap:6px;padding:0 0 4px"><span style="width:22px">#</span><span class="grow">Peso (kg)</span><span class="grow">Reps${ex.load.uni ? ' /lado' : ''}</span><span style="width:64px">RIR</span><span style="width:36px"></span></div>
    ${e.sets.map((st, si) => `<div class="row" style="gap:6px;margin-bottom:6px"><span style="width:22px" class="muted">${si + 1}</span><input class="inp grow" style="min-height:44px;min-width:0" inputmode="decimal" placeholder="0" value="${esc(st.w)}" data-inp="psSet" data-e="${ei}" data-s="${si}" data-f="w"><input class="inp grow" style="min-height:44px;min-width:0" inputmode="numeric" placeholder="reps" value="${esc(st.reps)}" data-inp="psSet" data-e="${ei}" data-s="${si}" data-f="reps"><input class="inp" style="min-height:44px;width:64px" inputmode="numeric" placeholder="—" value="${esc(st.rir)}" data-inp="psSet" data-e="${ei}" data-s="${si}" data-f="rir"><button class="ibtn sm" data-act="psDelSet" data-e="${ei}" data-s="${si}" aria-label="Quitar serie">${icon('x', 'sm')}</button></div>`).join('')}
    <button class="btn sm" data-act="psAddSet" data-e="${ei}">${icon('plus', 'sm')} Serie</button></div>`;
  });
  h += `<div class="card"><div class="field"><label>Notas (opcional)</label><textarea data-inp="psNote" placeholder="Cómo fue el entreno">${esc(PS.note)}</textarea></div></div><button class="btn primary block" data-act="psSave">${icon('check', 'sm')} Guardar entreno</button><div class="small faint" style="margin-top:8px">Las series sin repeticiones se ignoran. RIR = repeticiones que te quedaban en reserva (opcional). Cuenta para tu historial, récords y estadísticas.</div></div>`;
  return h;
};
ACT.psDateQ = el => { PS.date = addDays(today(), -Number(el.dataset.n)); render(); };
ACT.psGrp = el => pickExerciseVisual(ids => { ids.forEach(id => { if (!PS.ex.some(e => e.exId === id)) PS.ex.push({ exId: id, sets: [psBlank(), psBlank(), psBlank()] }); }); render(); window.scrollTo(0, document.body.scrollHeight * 0.45); }, { multi: true, group: el.dataset.g });
ACT.psAddEx = () => pickExerciseVisual(ids => { ids.forEach(id => PS.ex.push({ exId: id, sets: [psBlank(), psBlank(), psBlank()] })); render(); }, { multi: true });
