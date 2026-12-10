/* v-progress.js — progreso: cuerpo, fotos, fuerza, volumen, recuperación, adherencia + Mi entrenador */
V.prog = function () {
  let h = `<div class="screen"><div class="head"><div><div class="sub">Tu evolución real, sin datos inventados</div><h1>Progreso</h1></div><button class="ibtn" data-act="goPage" data-p="coach" aria-label="Mi entrenador">${icon('brain')}</button></div>`;
  h += subTabs('prog', [['cuerpo', 'Cuerpo'], ['fotos', 'Fotos'], ['fuerza', 'Fuerza'], ['volumen', 'Volumen'], ['recup', 'Recuperación'], ['adher', 'Adherencia']]);
  const s = UI.sub.prog;
  return h + (s === 'cuerpo' ? pBody() : s === 'fotos' ? pPhotos() : s === 'fuerza' ? pStrength() : s === 'volumen' ? pVolume() : s === 'recup' ? pRecovery() : pAdher()) + '</div>';
};
const modeTabs = () => `<div class="pill-tabs">${[['day', 'Diario'], ['week', 'Semanal'], ['month', 'Mensual'], ['year', 'Anual']].map(m => `<button class="${UI.chartMode === m[0] ? 'on' : ''}" data-act="chartMode" data-m="${m[0]}">${m[1]}</button>`).join('')}</div>`;
ACT.chartMode = el => { UI.chartMode = el.dataset.m; render(); };

/* ---------- cuerpo ---------- */
function bodySeries(key) { return S.body.filter(b => b[key] != null).sort((a, b) => a.date < b.date ? -1 : 1).map(b => ({ x: b.date, y: b[key] })); }
function pBody() {
  UI.meas = UI.meas || 'weight'; const gp = goalProgress();
  let h = `<button class="btn primary block" data-act="addBody" data-date="${today()}">${icon('plus', 'sm')} Registrar peso o medidas</button><div class="sp12"></div>${modeTabs()}`;
  const pts = aggregate(bodySeries(UI.meas), UI.chartMode);
  h += `<div class="seg"><button class="${UI.meas === 'weight' ? 'on' : ''}" data-act="measSel" data-k="weight">Peso</button>${MEAS.map(m => `<button class="${UI.meas === m[0] ? 'on' : ''}" data-act="measSel" data-k="${m[0]}">${m[1]}</button>`).join('')}<button class="${UI.meas === 'fat' ? 'on' : ''}" data-act="measSel" data-k="fat">% grasa</button></div>`;
  const label = UI.meas === 'weight' ? 'Peso corporal (kg)' : UI.meas === 'fat' ? '% grasa (introducido manualmente)' : (MEAS.find(m => m[0] === UI.meas) || [0, ''])[1] + ' (cm)';
  h += `<div class="card"><div class="ctitle"><h4>${esc(label)}</h4>${UI.chartMode !== 'day' ? '<span class="chip">media por periodo</span>' : ''}</div>${pts.length ? lineChart(pts, { label, mode: UI.chartMode, dec: 1, refs: UI.meas === 'weight' ? [{ y: gp.goal, label: 'Objetivo ' + gp.goal + ' kg' }] : [] }) : `<div class="empty" style="margin:0">${icon('chart')}<div>Sin datos de esta medida todavía.</div></div>`}</div>`;
  const rows = [['Peso', 'weight', 'kg'], ...MEAS.map(m => [m[1], m[0], 'cm']), ['% grasa', 'fat', '%']];
  const first = {}, last = {}; S.body.slice().sort((a, b) => a.date < b.date ? -1 : 1).forEach(b => rows.forEach(r => { if (b[r[1]] != null) { if (first[r[1]] == null) first[r[1]] = b[r[1]]; last[r[1]] = b[r[1]]; } }));
  h += `<div class="card"><h4>Resumen de medidas</h4><table class="tbl"><tr><th></th><th>Inicial</th><th>Actual</th><th>Cambio</th></tr>${rows.filter(r => last[r[1]] != null).map(r => `<tr><td>${r[0]}</td><td>${nf(first[r[1]], 1)}</td><td><b>${nf(last[r[1]], 1)}</b> ${r[2]}</td><td class="${last[r[1]] - first[r[1]] > 0 ? 'lime' : ''}">${last[r[1]] - first[r[1]] >= 0 ? '+' : ''}${nf(last[r[1]] - first[r[1]], 1)}</td></tr>`).join('')}</table>${S.body.some(b => b.fat != null) ? '' : '<div class="small faint" style="margin-top:8px">El % de grasa solo se muestra si lo introduces tú a partir de una medición real. No se estima desde fotos.</div>'}</div>`;
  h += `<div class="card"><h4>Registros</h4><div class="list" style="margin-top:6px">${S.body.slice().sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 40).map(b => `<button class="li" data-act="editBody" data-id="${b.id}"><div class="grow"><div class="t">${esc(fmtDate(b.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</div><div class="s">${[b.weight != null ? nf(b.weight, 1) + ' kg' : '', hasMeasures(b) ? 'medidas' : '', b.fat != null ? nf(b.fat, 1) + ' % grasa (' + esc(b.fatSrc || '') + ')' : '', b.src === 'inicial' ? 'peso inicial' : ''].filter(Boolean).join(' · ')}</div></div>${icon('edit', 'sm')}</button>`).join('')}</div></div>`;
  return h;
}
ACT.measSel = el => { UI.meas = el.dataset.k; render(); };
async function bodyForm(b, date) {
  let vals = b ? { ...b } : { date };
  for (; ;) {
    const f = (name, label, unit, min, max) => ({ name, label, unit, type: 'number', value: vals[name], min, max });
    const r = await formDlg({ title: b ? 'Editar registro' : 'Peso y medidas', note: 'Todo es opcional salvo la fecha. Un registro por fecha: si ya existe, se completa.', fields: [{ name: 'date', label: 'Fecha', type: 'date', value: vals.date, required: true, max: today() }, f('weight', 'Peso', 'kg', 30, 250), f('chest', 'Pecho', 'cm', 40, 220), f('shoulders', 'Hombros', 'cm', 60, 220), f('bicepL', 'Bíceps izq.', 'cm', 15, 80), f('bicepR', 'Bíceps dcho.', 'cm', 15, 80), f('forearmL', 'Antebrazo izq.', 'cm', 15, 60), f('forearmR', 'Antebrazo dcho.', 'cm', 15, 60), f('waist', 'Cintura', 'cm', 40, 200), f('hips', 'Cadera', 'cm', 50, 200), f('thigh', 'Muslo', 'cm', 25, 120), f('calf', 'Gemelo', 'cm', 20, 70), f('fat', '% grasa (medición real)', '%', 2, 70), { name: 'fatSrc', label: 'Origen del % grasa', type: 'select', value: vals.fatSrc || '', options: ['', 'Báscula de bioimpedancia', 'Lipocalibre/plicómetro', 'DEXA', 'Medición profesional', 'Otro'] }, ...(b ? [{ name: 'del', label: 'Eliminar este registro', type: 'checkbox', value: false }] : [])] });
    if (!r) return null; vals = { ...vals, ...r };
    if (r.del) return { del: true };
    if (r.fat != null && !r.fatSrc) { toast('Indica el origen del % de grasa (no se estima por fotos)', 'err'); continue; }
    if (r.fat == null) r.fatSrc = ''; if (!['weight', 'chest', 'shoulders', 'bicepL', 'bicepR', 'forearmL', 'forearmR', 'waist', 'hips', 'thigh', 'calf', 'fat'].some(k => r[k] != null)) { toast('Introduce al menos un valor', 'err'); continue; }
    return r;
  }
}
ACT.addBody = async el => {
  const date = (el.dataset && el.dataset.date) || today(); const r = await bodyForm(null, date); if (!r) return;
  let e = S.body.find(x => x.date === r.date); if (!e) { e = { id: uid(), date: r.date }; S.body.push(e); }
  ['weight', 'chest', 'shoulders', 'bicepL', 'bicepR', 'forearmL', 'forearmR', 'waist', 'hips', 'thigh', 'calf', 'fat'].forEach(k => { if (r[k] != null) e[k] = r[k]; }); if (r.fat != null) e.fatSrc = r.fatSrc; delete e.src;
  Store.touch('body'); toast('Registro guardado', 'ok'); render();
};
ACT.editBody = async el => {
  const b = S.body.find(x => x.id === el.dataset.id); const r = await bodyForm(b, b.date); if (!r) return;
  if (r.del) { if (!(await confirmDlg('Eliminar registro', 'Se borrará este registro corporal.', 'Eliminar', true))) return; S.body = S.body.filter(x => x.id !== b.id); }
  else { ['weight', 'chest', 'shoulders', 'bicepL', 'bicepR', 'forearmL', 'forearmR', 'waist', 'hips', 'thigh', 'calf', 'fat'].forEach(k => { if (r[k] != null) b[k] = r[k]; else delete b[k]; }); b.fatSrc = r.fat != null ? r.fatSrc : ''; b.date = r.date; delete b.src; }
  Store.touch('body'); render();
};

/* ---------- fotos ---------- */
const VIEWS = { front: 'Frontal', side: 'Lateral', back: 'Posterior' };
function pPhotos() {
  const ph = S.photosMeta.slice().sort((a, b) => a.date < b.date ? 1 : -1);
  let h = `<div class="hint small" style="margin-bottom:12px">${icon('eye', 'sm')} Tus fotos son privadas: se guardan solo en este dispositivo (IndexedDB) y no se suben a ningún servidor. Se incluyen en la copia de seguridad JSON si lo eliges.</div><button class="btn primary block" data-act="addPhoto">${icon('camera', 'sm')} Añadir foto de progreso</button><div class="sp8"></div><button class="btn block" data-act="importAlbum">${icon('up', 'sm')} Importar álbum completo (varias fotos)</button><div class="sp12"></div>`;
  if (!ph.length) return h + `<div class="empty">${icon('camera')}<div>Aún no hay fotos. Haz una foto frontal, lateral y posterior cada pocas semanas con la misma luz y distancia.</div></div>`;
  if (ph.length >= 2) {
    const view = UI.cmpView || ph[0].view; const same = ph.filter(p => p.view === view).sort((a, b) => a.date < b.date ? -1 : 1);
    h += `<div class="card"><div class="ctitle"><h4>Comparador antes / después</h4></div><div class="pill-tabs">${Object.entries(VIEWS).map(([k, l]) => `<button class="${view === k ? 'on' : ''}" data-act="cmpView" data-v="${k}">${l}</button>`).join('')}</div>`;
    if (same.length < 2) h += `<div class="muted small">Necesitas al menos dos fotos «${VIEWS[view]}» para comparar.</div>`;
    else {
      const a = UI.cmpA && same.find(p => p.id === UI.cmpA) ? UI.cmpA : same[0].id, b = UI.cmpB && same.find(p => p.id === UI.cmpB) ? UI.cmpB : same[same.length - 1].id;
      const opt = id => same.map(p => `<option value="${p.id}" ${p.id === id ? 'selected' : ''}>${esc(fmtDate(p.date, { day: 'numeric', month: 'short', year: 'numeric' }))}</option>`).join('');
      h += `<div class="fgrid"><div class="field"><label>Antes</label><select data-chg="cmpA">${opt(a)}</select></div><div class="field"><label>Después</label><select data-chg="cmpB">${opt(b)}</select></div></div><div class="compare" id="cmp"><img data-pid="${b}" alt="Después"><img class="top" data-pid="${a}" alt="Antes" id="cmp-top"><div class="line" id="cmp-line"></div></div><input type="range" min="0" max="100" value="50" id="cmp-r" aria-label="Deslizador antes y después" style="margin-top:10px"><div class="row sb small muted"><span>← Antes</span><span>Después →</span></div>`;
    }
    h += '</div>';
  }
  const byDate = {}; ph.forEach(p => (byDate[p.date] = byDate[p.date] || []).push(p));
  Object.keys(byDate).sort().reverse().forEach(d => { h += `<div class="card"><h4>${esc(fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</h4><div class="photo-grid" style="margin-top:8px">${byDate[d].map(p => `<button class="ph" data-act="photoOpen" data-id="${p.id}"><img data-pid="${p.id}" alt="${VIEWS[p.view]}"><span>${VIEWS[p.view]}</span></button>`).join('')}</div></div>`; });
  return h;
}
CHG.cmpA = el => { UI.cmpA = el.value; render(); }; CHG.cmpB = el => { UI.cmpB = el.value; render(); };
ACT.cmpView = el => { UI.cmpView = el.dataset.v; UI.cmpA = UI.cmpB = null; render(); };
ACT.addPhoto = () => {
  const m = openSheet(`<h2>Nueva foto</h2><div class="fgrid"><div class="field"><label>Fecha</label><input type="date" id="pd" value="${today()}" max="${today()}"></div><div class="field"><label>Vista</label><select id="pv">${Object.entries(VIEWS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div></div><label class="btn primary block" for="pfile">${icon('camera', 'sm')} Elegir o hacer foto</label><input type="file" accept="image/*" id="pfile" style="display:none"><p class="small faint" style="margin-top:10px">La foto se reduce de tamaño y se guarda solo en este dispositivo.</p>`);
  m.el.querySelector('#pfile').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; if (!/^image\//.test(f.type)) { toast('El archivo no es una imagen', 'err'); return; } try { await Photos.add(f, m.el.querySelector('#pd').value || today(), m.el.querySelector('#pv').value); m.close(); toast('Foto guardada', 'ok'); render(); } catch (err) { toast('No se pudo guardar la foto: ' + err.message, 'err'); } });
};
ACT.photoOpen = async el => {
  const p = S.photosMeta.find(x => x.id === el.dataset.id); const d = await Photos.get(p.id);
  const m = openSheet(`<h2>${VIEWS[p.view]} · ${esc(fmtDate(p.date, { day: 'numeric', month: 'long', year: 'numeric' }))}</h2><img src="${d}" alt="" style="width:100%;border-radius:14px;max-height:60vh;object-fit:contain;background:#000"><div class="row" style="margin-top:12px"><button class="btn danger grow" data-del>${icon('trash', 'sm')} Eliminar</button><button class="btn grow" data-x>Cerrar</button></div>`);
  m.el.querySelector('[data-x]').onclick = () => m.close();
  m.el.querySelector('[data-del]').onclick = async () => { if (await confirmDlg('Eliminar foto', 'Se borrará de este dispositivo.', 'Eliminar', true)) { await Photos.del(p.id); m.close(); render(); } };
};
async function hydratePhotos() {
  const imgs = $$('img[data-pid]'); const cache = {};
  for (const i of imgs) { const id = i.dataset.pid; if (!cache[id]) cache[id] = await Photos.get(id); if (cache[id]) i.src = cache[id]; }
  const r = $('#cmp-r'); if (r) r.oninput = () => { const v = r.value; $('#cmp-top').style.clipPath = `inset(0 ${100 - v}% 0 0)`; $('#cmp-line').style.left = v + '%'; };
  if (r) r.oninput();
}

/* ---------- fuerza ---------- */
function pStrength() {
  const ids = [...new Set(S.sessions.flatMap(s => s.exercises.map(e => e.exId)))].filter(id => exOf(id));
  if (!ids.length) return `<div class="empty">${icon('dumbbell')}<div>La evolución de fuerza aparecerá cuando registres tus primeros entrenamientos.</div></div>`;
  UI.strEx = ids.includes(UI.strEx) ? UI.strEx : ids[0]; const ex = exOf(UI.strEx), hist = exerciseHistory(ex.id);
  const pts = aggregate(hist.map(h => ({ x: h.date, y: Math.max(...h.sets.map(s => e1rm(ex, s, h.bw) || 0)) || Math.max(...h.sets.map(s => s.reps)) })), UI.chartMode);
  const wpts = aggregate(hist.map(h => ({ x: h.date, y: Math.max(...h.sets.map(s => s.w)) })), UI.chartMode);
  let h = `<div class="field"><label>Ejercicio</label><select data-chg="strEx">${ids.map(id => `<option value="${id}" ${id === UI.strEx ? 'selected' : ''}>${esc(exOf(id).n)}</option>`).join('')}</select></div>${modeTabs()}`;
  h += `<div class="card"><div class="ctitle"><h4>Peso máximo por sesión</h4></div>${lineChart(wpts, { label: 'Peso máximo', mode: UI.chartMode, dec: 1 })}<div class="small faint">${esc(LOADTXT[ex.loadKey])}</div></div>`;
  h += `<div class="card"><div class="ctitle"><h4>1RM estimado</h4><span class="chip amber">estimación</span></div>${pts.some(p => p.y > 0) ? lineChart(pts, { label: '1RM estimado', mode: UI.chartMode, dec: 1 }) : '<div class="muted small">Sin datos suficientes.</div>'}<div class="small faint">Fórmula de Epley sobre tu mejor serie (solo hasta 15 repeticiones). Es una estimación orientativa, no un máximo real: no la uses para intentar un 1RM sin seguridad.</div></div>`;
  h += `<div class="card"><div class="ctitle"><h4>${icon('trophy', 'sm')} Récords personales</h4></div><div class="list">${ids.map(id => ({ id, b: bestOf(id) })).filter(x => x.b).sort((a, b) => exOf(a.id).n.localeCompare(exOf(b.id).n, 'es')).map(x => `<button class="li" data-act="goPage" data-p="exercise" data-id="${x.id}"><div class="grow"><div class="t">${esc(exOf(x.id).n)}</div><div class="s">${esc(fmtDate(x.b.date))}${x.b.kind === 'e1rm' ? ' · 1RM est. ' + nf(x.b.val, 1) + ' kg' : ''}</div></div><b class="num lime">${x.b.kind === 'e1rm' ? nf(x.b.w, 2) + ' kg × ' + x.b.reps : x.b.reps + ' reps'}</b></button>`).join('')}</div></div>`;
  return h;
}
CHG.strEx = el => { UI.strEx = el.value; render(); };

/* ---------- volumen y frecuencia ---------- */
function pVolume() {
  if (!S.sessions.length) return `<div class="empty">${icon('chart')}<div>Aquí verás el volumen semanal, las series por músculo y tu frecuencia cuando completes entrenamientos.</div></div>`;
  const ws0 = weekStart(today()); const weeks = Array.from({ length: 12 }, (_, i) => addDays(ws0, -7 * (11 - i)));
  const vol = weeks.map(w => ({ label: fmtDate(w, { day: 'numeric', month: 'numeric' }), v: Math.round(sum(weekSessions(w).map(s => sessionStats(s).vol))), cur: w === ws0 }));
  const freq = weeks.map(w => ({ label: fmtDate(w, { day: 'numeric', month: 'numeric' }), v: weekSessions(w).length, cur: w === ws0 }));
  const g = setsByGroup(weekSessions(ws0)), gmax = Math.max(1, ...Object.values(g));
  const mus = {}; weekSessions(ws0).forEach(s => { const st = sessionStats(s); for (const k in st.mus) mus[k] = (mus[k] || 0) + st.mus[k]; }); const mm = Math.max(1, ...Object.values(mus)), heat = {}; for (const k in mus) heat[k] = mus[k] / mm;
  const tot = sum(S.sessions.map(s => s.durationSec || 0));
  let h = `<div class="card"><div class="ctitle"><h4>Volumen semanal (kg)</h4></div>${barChart(vol, { label: 'Volumen semanal' })}<div class="small faint">Volumen = peso real movido × repeticiones (mancuernas: ambas manos; ejercicios unilaterales: ambos lados; dominadas: incluye tu peso corporal).</div></div>`;
  h += `<div class="card"><div class="ctitle"><h4>Frecuencia (sesiones/semana)</h4></div>${barChart(freq, { label: 'Frecuencia' })}</div>`;
  h += `<div class="card"><div class="ctitle"><h4>Series esta semana por grupo</h4></div>${Object.keys(g).length ? Object.entries(g).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="macro" style="margin-bottom:8px"><div class="top"><span>${k}</span><b>${nf(v, 1)}</b></div><div class="bar"><i style="width:${v / gmax * 100}%"></i></div></div>`).join('') : '<div class="muted small">Sin series esta semana.</div>'}<div class="small faint">Series efectivas: cuentan completas para músculos principales y ×0,5 para secundarios.</div></div>`;
  h += `<div class="card"><div class="ctitle"><h4>Mapa muscular de la semana</h4></div>${Object.keys(mus).length ? muscleMap({ heat }) : '<div class="muted small">Se iluminará con tus entrenamientos de esta semana.</div>'}</div>`;
  h += `<div class="card"><div class="grid2"><div class="stat"><div class="v">${S.sessions.length}</div><div class="l">Sesiones</div></div><div class="stat"><div class="v">${nf(tot / 3600, 1)}<small>h</small></div><div class="l">Tiempo total entrenado</div></div></div></div>`;
  return h;
}

/* ---------- recuperación ---------- */
const SCALE5 = [['', '—'], [1, '1 · muy bajo'], [2, '2 · bajo'], [3, '3 · medio'], [4, '4 · alto'], [5, '5 · muy alto']];
ACT.recForm = async el => {
  const date = (el && el.dataset && el.dataset.date) || today(); const cur = (S.daily[date] || {}).rec || {};
  const sel = (name, label) => ({ name, label, type: 'select', value: cur[name] ?? '', options: SCALE5 });
  const r = await formDlg({ title: 'Recuperación · ' + fmtDate(date), note: 'Escalas del 1 al 5. Sirven para detectar tendencias; no son una puntuación clínica.', fields: [{ name: 'sleep', label: 'Horas de sueño', unit: 'h', type: 'number', value: cur.sleep, min: 0, max: 16 }, sel('sleepQ', 'Calidad del sueño'), sel('energy', 'Energía'), sel('fatigue', 'Fatiga muscular'), sel('stress', 'Estrés'), sel('motivation', 'Motivación'), { name: 'pain', label: 'Molestias o dolor (zona y descripción)', type: 'textarea', value: cur.pain || '' }] });
  if (!r) return; const rec = {}; ['sleepQ', 'energy', 'fatigue', 'stress', 'motivation'].forEach(k => { if (r[k] !== '' && r[k] != null) rec[k] = Number(r[k]); }); if (r.sleep != null) rec.sleep = r.sleep; if (r.pain) rec.pain = r.pain;
  dailyOf(date).rec = rec; Store.touch('daily', date); toast('Recuperación guardada', 'ok'); render();
};
function recoveryTips() {
  const r = recentRecovery(5), t = []; if (!r.length) return t; const a = k => { const v = r.map(x => x[k]).filter(x => x != null); return v.length ? avg(v) : null; };
  const sl = a('sleep'), fa = a('fatigue'), en = a('energy'), st = a('stress'), mo = a('motivation');
  if (sl != null && sl < 7) t.push(`Duermes ${nf(sl, 1)} h de media. Intenta acercarte a 7-9 h, sobre todo las noches previas a entrenar piernas.`);
  if (fa != null && fa >= 4) t.push('Fatiga muscular alta de forma repetida: mantén el RIR en la parte alta del rango, cuida proteína y calorías y valora un día extra de descanso o una semana de descarga.');
  if (en != null && en <= 2) t.push('Energía baja varios días: revisa que cumples las calorías y el sueño; si persiste, consulta a un profesional.');
  if (st != null && st >= 4) t.push('Estrés alto: sesiones más cortas, paseos o técnicas de relajación pueden ayudar a recuperar.');
  if (mo != null && mo <= 2) t.push('Motivación baja: reduce el objetivo de la sesión a lo esencial; mantener la rutina cuenta más que un día perfecto.');
  const pain = r.find(x => x.pain && diffDays(x.date, today()) <= 3); if (pain) t.push('Has anotado molestias: evita cargar la zona afectada, usa un ejercicio alternativo y consulta a un profesional sanitario si dura o empeora (esta app no diagnostica).');
  if (!t.length) t.push('Tus registros recientes no muestran señales de alerta. Sigue así.');
  return t;
}
function pRecovery() {
  const logs = []; for (let i = 0; i < 14; i++) { const d = addDays(today(), -i); const r = (S.daily[d] || {}).rec; if (r) logs.push({ date: d, ...r }); }
  const sp = logs.filter(l => l.sleep != null).reverse().map(l => ({ x: l.date, y: l.sleep }));
  let h = `<button class="btn primary block" data-act="recForm" data-date="${today()}">${icon('plus', 'sm')} Registrar hoy</button><div class="sp12"></div>`;
  if (!logs.length) return h + `<div class="empty">${icon('moon')}<div>Registra sueño, energía, fatiga, estrés y motivación para recibir consejos de recuperación.</div></div>`;
  h += `<div class="card"><div class="ctitle"><h4>${icon('bed', 'sm')} Consejos de recuperación</h4></div>${recoveryTips().map(t => `<p>• ${esc(t)}</p>`).join('')}<div class="small faint">Reglas simples sobre tus últimos registros; no sustituyen consejo médico.</div></div>`;
  if (sp.length) h += `<div class="card"><div class="ctitle"><h4>Horas de sueño</h4></div>${lineChart(sp, { label: 'Horas de sueño', dec: 1, refs: [{ y: 7, label: '7 h' }] })}</div>`;
  h += `<div class="card"><h4>Últimos registros</h4><div class="list" style="margin-top:6px">${logs.map(l => `<button class="li" data-act="recForm" data-date="${l.date}"><div class="grow"><div class="t">${esc(fmtDate(l.date, { weekday: 'short', day: 'numeric', month: 'short' }))}</div><div class="s">${[l.sleep != null ? nf(l.sleep, 1) + ' h sueño' : '', l.energy ? 'energía ' + l.energy : '', l.fatigue ? 'fatiga ' + l.fatigue : '', l.stress ? 'estrés ' + l.stress : '', l.motivation ? 'motivación ' + l.motivation : ''].filter(Boolean).join(' · ')}${l.pain ? ' · ⚠ ' + esc(l.pain) : ''}</div></div>${icon('edit', 'sm')}</button>`).join('')}</div></div>`;
  return h;
}

/* ---------- adherencia ---------- */
function pAdher() {
  const ta = trainingAdherence(28), na = nutritionAdherence(14), st = trainingStreak();
  let cre = 0, wat = 0, logged = 0; for (let i = 0; i < 14; i++) { const d = S.daily[addDays(today(), -i)] || {}; if (d.supps && d.supps.creatina) cre++; if ((d.water || 0) >= S.settings.water) wat++; }
  let h = `<div class="grid2"><div class="card"><h4>Entrenamiento</h4><div style="text-align:center;margin:10px 0">${ring(ta.pct || 0, 110, 11, `<div class="num" style="font-size:28px">${ta.pct == null ? '—' : ta.pct + '%'}</div>`)}</div><div class="small muted" style="text-align:center">${ta.planned ? `${ta.done} de ${ta.planned} sesiones previstas (28 días)` : 'Sin sesiones vencidas aún'}</div></div><div class="card"><h4>Nutrición</h4><div style="text-align:center;margin:10px 0">${ring(na.pct || 0, 110, 11, `<div class="num" style="font-size:28px">${na.pct == null ? '—' : na.pct + '%'}</div>`)}</div><div class="small muted" style="text-align:center">${na.logged ? `${na.onTarget} de ${na.logged} días registrados dentro de ±10 % de las kcal` : 'Aún no hay días registrados'}</div></div></div><div class="sp12"></div>`;
  h += `<div class="card"><div class="kv"><span>Racha de sesiones cumplidas</span><b>${st.n}</b></div><div class="kv"><span>Creatina (últimos 14 días)</span><b>${cre} / 14</b></div><div class="kv"><span>Agua en objetivo (14 días)</span><b>${wat} / 14</b></div></div>`;
  const ca = calorieAdvice(); h += `<div class="card"><div class="ctitle"><h4>${icon('flame', 'sm')} Ajuste inteligente de calorías</h4></div>${ca ? `<p>${esc(ca.text)}</p>${ca.delta ? `<button class="btn primary block" data-act="applyCal">${ca.delta > 0 ? 'Subir' : 'Bajar'} ${Math.abs(ca.delta)} kcal al objetivo</button>` : ''}` : `<p class="muted small">Usa la media semanal del peso. Objetivo orientativo: +250-400 g por semana. Si durante dos semanas seguidas no subes lo suficiente y has cumplido la dieta, te propondré +150-200 kcal; si subes demasiado rápido, un ligero ajuste a la baja. Nunca se cambia nada sin tu confirmación. Necesito al menos 3 semanas con 2 o más pesajes.</p>`}</div>`;
  return h;
}
ACT.applyCal = async () => {
  const ca = calorieAdvice(); if (!ca || !ca.delta) return;
  if (!(await confirmDlg('Cambiar objetivo calórico', `${S.settings.kcal} → ${S.settings.kcal + ca.delta} kcal diarias. Los hidratos de carbono pasarán de ${S.settings.c} a ${Math.round(S.settings.c + ca.delta / 4)} g.`, 'Aplicar'))) return;
  S.settings.kcal += ca.delta; S.settings.c = Math.round(S.settings.c + ca.delta / 4); Store.touch('core'); toast('Objetivo actualizado', 'ok'); render();
};

/* ---------- Mi entrenador ---------- */
V.coach = function () {
  const ins = coachInsights();
  let h = `<div class="screen">${backHead('Mi entrenador', 'Recomendaciones según tus datos')}<div class="hint small" style="margin-bottom:12px">${icon('info', 'sm')} Esto es un <b>motor de reglas transparente</b>, no una inteligencia artificial conversacional. Cada consejo indica la regla que lo ha generado y nada cambia sin tu confirmación.</div><div class="card">${ins.map((i, ix) => `<div class="coach-item ${i.level}"><div class="ic">${icon(i.icon)}</div><div class="grow"><div class="t">${esc(i.title)}</div><div class="d">${esc(i.text)}</div><details><summary class="small faint">¿Por qué?</summary><div class="small muted" style="margin-top:4px">${esc(i.rule)}</div></details></div></div>`).join('')}</div>`;
  const ca = calorieAdvice(); if (ca && ca.delta) h += `<button class="btn primary block" data-act="applyCal">${ca.delta > 0 ? 'Subir' : 'Bajar'} ${Math.abs(ca.delta)} kcal al objetivo</button><div class="sp12"></div>`;
  const nw = nextWorkout(); if (nw) { const d = dayOf(nw.dayId); h += `<div class="card"><div class="ctitle"><h4>${icon('dumbbell', 'sm')} Progresión sugerida para ${esc(d.name)}</h4></div><div class="list">${d.items.map(it => { const r = recommend(it); const lab = { start: 'Primera vez', hold: 'Mantener', increase: 'Subir carga', decrease: 'Valorar bajar', maxed: 'Máximo de material', pain: 'Revisar dolor' }[r.kind]; return `<div class="li"><div class="grow"><div class="t">${esc(exOf(it.ex).n)}</div><div class="s">${esc(r.text)}</div></div><span class="chip ${r.kind === 'increase' ? 'lime' : r.kind === 'pain' ? 'red' : ''}">${lab}</span></div>`; }).join('')}</div></div>`; }
  return h + '</div>';
};
