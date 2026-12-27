/* v-train2.js — Entreno: pantalla "Hoy" con un solo botón + sesión en vivo rediseñada */
UI.sub.train = 'hoy';
(() => {
  const st = document.createElement('style');
  st.textContent = `.tday{padding:18px 16px}
.tday .lbl{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--tx3)}
.tday .nm{font-family:var(--fd);font-size:40px;font-weight:800;line-height:1.02;margin:6px 0 4px}
.tday .meta{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 16px}
.tday .go{width:100%;min-height:68px;border-radius:18px;font-size:20px;font-weight:800;letter-spacing:.04em}
.tday.restday{background:var(--card)}
.tday .go[disabled]{background:var(--card2);color:var(--tx3);border-color:var(--line)}
.wkstrip{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:4px}
.wkstrip div{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 0;border-radius:12px;background:var(--card2);font-size:12px;color:var(--tx3)}
.wkstrip div b{font-size:15px;color:var(--tx)}
.wkstrip div.today{outline:1.5px solid var(--lime)}
.wkstrip div i{width:8px;height:8px;border-radius:50%;background:transparent;border:1.5px solid var(--tx3)}
.wkstrip div.done i{background:var(--lime);border-color:var(--lime)}
.wkstrip div.plan i{border-color:var(--lime)}
.wkstrip div.none i{border:0;background:transparent}
.lv-prog{display:flex;gap:4px;margin:4px 0 12px}
.lv-prog button{flex:1;height:8px;border-radius:6px;background:var(--card2);border:0;padding:0;min-width:0}
.lv-prog button.d{background:var(--lime)}
.lv-prog button.p{background:rgba(200,255,0,.45)}
.lv-prog button.c{outline:2px solid var(--tx);outline-offset:1px}
.lv-prog button.s{background:var(--red);opacity:.6}
.lvx .xt{font-family:var(--fd);font-size:30px;font-weight:800;line-height:1.05;text-transform:uppercase;margin:6px 0 8px}
.lvx .sug{display:flex;gap:12px;align-items:center}
.lvx .sug .art{width:118px;flex:none;border-radius:14px;overflow:hidden;background:var(--card2)}
.lvx .sug .art svg{width:100%;height:auto;display:block}
.lvx .sug .bn{font-family:var(--fd);font-size:36px;font-weight:800;line-height:1}
.lvx .set{border-radius:14px;border:1px solid var(--line);padding:10px;margin-top:8px;background:var(--card2)}
.lvx .set.cur{border-color:var(--lime);background:rgba(200,255,0,.07)}
.lvx .set.done{opacity:.55}
.lvbar{position:sticky;bottom:calc(10px + var(--sab,0px));z-index:30;margin-top:14px;display:flex;gap:10px}
.lvbar .btn{min-height:60px;border-radius:16px;font-size:17px;font-weight:800}
.lvbar .pri{flex:1}`;
  document.head.appendChild(st);
})();
const _tabT2 = ACT.tab; ACT.tab = function (el) { if (el && el.dataset && el.dataset.t === 'train' && !el.dataset.s) UI.sub.train = 'hoy'; return _tabT2.apply(this, arguments); };
const estMin = d => Math.round(d.items.reduce((a, it) => a + it.sets * (40 + it.rest), 0) / 60 + 4);
function sessSummary(s) { let sets = 0, vol = 0; s.exercises.forEach(e => { const ex = exOf(e.exId); e.sets.forEach(x => { if (x.done !== false && x.type !== 'warm') { sets++; if (ex) vol += setVolume(ex, x, s.bw) || 0; } }); }); return { sets, vol, dur: s.durationSec || 0 }; }
function wkStrip() {
  const ws = weekStart(today()), t = today(); let h = '<div class="wkstrip">';
  for (let i = 0; i < 7; i++) { const d = addDays(ws, i), done = sessionsOn(d).length > 0, plan = plannedFor(d).length > 0; h += `<div class="${d === t ? 'today ' : ''}${done ? 'done' : plan ? 'plan' : 'none'}">${'LMXJVSD'[i]}<b>${+d.slice(8)}</b><i></i></div>`; }
  return h + '</div>';
}
function trainToday() {
  const t = today(), nw = nextWorkout(), done = sessionsOn(t), A = S.active, wk = programWeek(t), ph = phaseFor(wk);
  let h = '';
  if (A) {
    const all = A.exercises.filter(x => !x.skipped).flatMap(x => x.sets), dn = all.filter(s => s.done).length;
    h += `<div class="card hero tday"><div class="lbl">Sesión en curso</div><div class="nm">${esc(A.dayName)}</div><div class="meta"><span class="chip lime">${dn} de ${all.length} series</span><span class="chip">${fmtTime(A.startedAt)} inicio</span></div><button class="btn primary go" data-act="resumeLive">▶ Reanudar</button><button class="btn ghost block" style="margin-top:8px" data-act="dropActive">Descartar sesión</button></div>`;
  } else if (done.length) {
    const s = done[done.length - 1], sm = sessSummary(s);
    h += `<div class="card tday"><div class="lbl">Hoy · ${esc(fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long' }))}</div><div class="nm" style="color:var(--tx2)">Ya has entrenado ✅</div><div class="meta"><span class="chip">${esc(s.dayName)}</span><span class="chip">${sm.sets} series</span><span class="chip">${Math.round(sm.dur / 60)} min</span><span class="chip">${nf(sm.vol / 1000, 1)} t movidas</span></div><button class="btn go" disabled>Entreno completado</button><button class="btn block" style="margin-top:8px" data-act="goPage" data-p="summary" data-id="${s.id}">Ver resumen de la sesión</button><button class="btn ghost block" style="margin-top:4px" data-act="trChoose">Hacer otra sesión</button></div>`;
  } else if (nw && nw.isToday) {
    const d = dayOf(nw.dayId);
    h += `<div class="card hero tday"><div class="lbl">Hoy · ${esc(fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long' }))}</div><div class="nm">${esc(d.name)}</div><div class="muted">${esc(d.focus || '')}</div><div class="meta"><span class="chip lime">${d.items.length} ejercicios</span><span class="chip">≈ ${estMin(d)} min</span><span class="chip">RIR ${ph.rir}</span></div><button class="btn primary go" data-act="startWorkout" data-day="${d.id}">▶ ENTRENAR</button><button class="btn ghost block" style="margin-top:6px" data-act="trChoose">Elegir otra sesión</button></div>`;
  } else {
    h += `<div class="card tday restday"><div class="lbl">Hoy · ${esc(fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long' }))}</div><div class="nm">Día de descanso</div><div class="muted">${nw ? `Próximo: <b>${esc(dayOf(nw.dayId).name)}</b> · ${esc(fmtDate(nw.date, { weekday: 'long', day: 'numeric' }))}` : 'No hay sesiones programadas.'}</div><div class="meta"></div><button class="btn primary go" data-act="trChoose">Entrenar igualmente</button></div>`;
  }
  h += `<div class="card"><div class="ctitle"><h4>Esta semana</h4><span class="small faint">Semana ${wk > 0 ? wk : '—'} de 12 · ${esc(ph.name)}</span></div>${wkStrip()}</div>`;
  const last = S.sessions.length ? S.sessions[S.sessions.length - 1] : null;
  if (last) { const dd = Math.round((parseISO(t) - parseISO(last.date)) / 864e5); h += `<div class="card"><div class="small muted">Última sesión</div><div class="row sb"><b>${esc(last.dayName)}</b><span class="small faint">${dd === 0 ? 'hoy' : dd === 1 ? 'ayer' : 'hace ' + dd + ' días'}</span></div></div>`; }
  h += `<div class="row" style="gap:8px"><button class="btn grow" data-act="sub" data-k="train" data-s="plan">📋 Programa</button><button class="btn grow" data-act="sub" data-k="train" data-s="hist">🕘 Historial</button></div>`;
  return h;
}
ACT.trChoose = () => {
  const m = openSheet(`<h2>¿Qué sesión quieres hacer?</h2><div class="list">${S.plan.map(d => `<button class="li" data-d="${d.id}"><div class="grow"><div class="t">${esc(d.name)}</div><div class="s">${esc(d.focus || '')} · ${d.items.length} ejercicios · ≈ ${estMin(d)} min</div></div></button>`).join('')}</div>`);
  m.el.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) { m.close(); startSession(b.dataset.d); } });
};
/* Programa: cada sesión plegada */
const _trainPlanT2 = trainPlan;
function trainPlanFold() {
  const raw = _trainPlanT2.apply(this, arguments), T = document.createElement('template'); T.innerHTML = raw;
  [...T.content.querySelectorAll('.card')].filter(c => c.querySelector(':scope > .ctitle h3') && c.querySelector('.list')).forEach(c => {
    const h3 = c.querySelector('h3'), sm = c.querySelector('.ctitle .small'), name = h3.textContent, info = sm ? sm.textContent : '';
    const d = document.createElement('div'); d.innerHTML = accHtml('d_' + name, esc(name), esc(info), c.outerHTML, false); c.replaceWith(d.firstElementChild);
  });
  return '<button class="btn block" style="margin-bottom:10px" data-act="sub" data-k="train" data-s="cal">📅 Ver calendario</button>' + T.innerHTML;
}
V.train = function () {
  if (!['hoy', 'plan', 'cal', 'ej', 'hist'].includes(UI.sub.train)) UI.sub.train = 'hoy';
  let h = `<div class="screen"><div class="head"><div><div class="sub">${esc(fmtLong(today()))}</div><h1>Entrenamiento</h1></div></div>`;
  h += subTabs('train', [['hoy', 'Hoy'], ['plan', 'Programa'], ['hist', 'Historial'], ['ej', 'Ejercicios']]);
  const s = UI.sub.train;
  return h + (s === 'hoy' ? trainToday() : s === 'plan' ? trainPlanFold() : s === 'cal' ? '<button class="btn block" style="margin-bottom:10px" data-act="sub" data-k="train" data-s="plan">← Volver al programa</button>' + trainCal() : s === 'ej' ? trainEj() : trainHist()) + '</div>';
};
/* ---------- sesión en vivo ---------- */
ACT.lvGo = el => { const A = S.active; A.cur = +el.dataset.i; _openSet = null; Store.touch('active'); render(true); };
ACT.lvDone = () => {
  const A = S.active, e = A.exercises[A.cur], i = e.sets.findIndex(s => !s.done); if (i < 0) return;
  const row = document.createElement('div'); row.dataset.si = i; const fake = { closest: () => row }; ACT.setDone(fake);
};
V.live = function () {
  const A = S.active; if (!A) return '';
  if (A.cur >= A.exercises.length) A.cur = A.exercises.length - 1;
  const e = A.exercises[A.cur], def = exOf(e.exId), cfg = loadCfg(def), ph = phaseFor(A.week), n = A.exercises.length, last = A.cur === n - 1;
  const all = A.exercises.filter(x => !x.skipped).flatMap(x => x.sets), done = all.filter(s => s.done).length;
  const allDone = e.sets.every(s => s.done) || e.skipped, unit = def.load.uni ? ' por lado' : '';
  const prog = A.exercises.map((x, i) => `<button class="${i === A.cur ? 'c ' : ''}${x.skipped ? 's' : x.sets.every(s => s.done) ? 'd' : x.sets.some(s => s.done) ? 'p' : ''}" data-act="lvGo" data-i="${i}" aria-label="Ejercicio ${i + 1}"></button>`).join('');
  let h = `<div class="screen live lvx"><div class="live-top"><div class="row sb"><button class="ibtn" data-act="exitLive" aria-label="Salir">${icon('chevl')}</button><div style="text-align:center"><div class="time" id="lv-time">${fmtDur(elapsedAt(A, Date.now()) / 1000)}</div><div class="small faint">${esc(A.dayName)} · ${done}/${all.length} series</div></div><button class="ibtn" data-act="lvMenu" aria-label="Más opciones">${icon('gear')}</button></div><div class="lv-prog">${prog}</div></div>`;
  const ss = (() => { const day = dayOf(A.dayId), it = day && day.items.find(x => x.id === e.planId); if (!it) return ''; const idx = day.items.indexOf(it), nx = day.items[idx + 1], pv = day.items[idx - 1]; if (it.ss && nx) return `🔗 Superserie con «${esc((exOf(nx.ex) || {}).n)}»: una serie de cada uno y luego descansas.`; if (pv && pv.ss) return `🔗 Superserie con «${esc((exOf(pv.ex) || {}).n)}»: una serie de cada uno y luego descansas.`; return ''; })();
  if (ss) h += `<div class="hint small" style="margin-bottom:8px">${ss}</div>`;
  h += `<div class="card"><div class="row sb"><span class="small faint">Ejercicio ${A.cur + 1} de ${n} · ${esc((def.p || []).slice(0, 2).map(p => MUSCLES[p]).join(', '))}</span><div class="row" style="gap:6px"><button class="ibtn sm" data-act="lvList" aria-label="Lista de ejercicios">${icon('list', 'sm')}</button><button class="ibtn sm" data-act="exMenu" aria-label="Opciones del ejercicio">${icon('swap', 'sm')}</button></div></div><div class="xt">${esc(def.n)}</div>`;
  if (e.skipped) h += `<span class="chip red">Omitido</span><button class="btn block" style="margin-top:10px" data-act="exSkip">Recuperar ejercicio</button>`;
  else {
    h += `<div class="row wrap" style="margin-bottom:10px"><span class="chip lime">${e.target.sets} × ${e.target.rmin}-${e.target.rmax}${unit}</span><span class="chip">RIR ${ph.rir}</span><span class="chip">${icon('timer', 'sm')} ${e.target.rest} s</span></div>`;
    const sug = e.rec.applied ? e.rec.w : (e.rec.kind === 'increase' ? e.rec.w : e.rec.base), inc = e.rec.kind === 'increase' && !e.rec.applied, cls = { decrease: 'warn', pain: 'alert' }[e.rec.kind] || '';
    h += `<div class="sug"><div class="art">${exAnim(def)}</div><div class="grow"><div class="small faint">Peso sugerido</div><div class="bn">${nf(sug, 2)} <span class="small muted">kg${def.load.uni ? '/lado' : ''}</span></div>${e.last && e.last.length ? `<div class="small muted" style="margin-top:4px">Última vez: ${e.last.slice(0, 3).map(s => nf(s.w, 2) + '×' + s.reps).join(' · ')}</div>` : '<div class="small muted" style="margin-top:4px">Sin historial: empieza ligero.</div>'}${inc ? `<button class="btn sm primary" style="margin-top:6px" data-act="applyRec">Subir a ${nf(e.rec.w, 2)} kg</button>` : ''}</div></div>
    <details style="margin-top:8px"><summary class="small faint" style="cursor:pointer">¿Por qué este peso?</summary><div class="hint ${cls} small" style="margin-top:6px">${esc(e.rec.text || '')}</div></details>`;
    let wn = 0; const firstUndone = e.sets.findIndex(s => !s.done);
    e.sets.forEach((s, i) => { if (s.type !== 'warm' && s.type !== 'drop') wn++; const r = setRow(e, def, s, i, s.type === 'warm' ? 'C' : s.type === 'drop' ? 'D' : s.type === 'fail' ? 'F' : wn, cfg); h += i === firstUndone ? r.replace('class="set ', 'class="set cur ') : r; });
    h += `<div class="row" style="margin-top:10px"><button class="btn grow" data-act="addSet">${icon('plus', 'sm')} Serie</button><button class="btn grow" data-act="addWarm">${icon('plus', 'sm')} Calentamiento</button></div>`;
    if (e.note) h += `<div class="small muted" style="margin-top:10px">📝 ${esc(e.note)}</div>`;
  }
  h += '</div>';
  const idx = e.sets.findIndex(s => !s.done), nxt = A.exercises[A.cur + 1];
  let main;
  if (!e.skipped && idx >= 0) main = `<button class="btn primary pri" data-act="lvDone">✓ Serie ${e.sets.slice(0, idx + 1).filter(s => s.type !== 'warm').length || 'de calentamiento'} hecha</button>`;
  else if (!last) main = `<button class="btn primary pri" data-act="exNext">Siguiente: ${esc((exOf(nxt.exId) || {}).n)} ${icon('chev')}</button>`;
  else main = `<button class="btn primary pri" data-act="finish">${icon('check')} Finalizar entrenamiento</button>`;
  h += `<div class="lvbar"><button class="btn" data-act="exPrev" ${A.cur === 0 ? 'disabled' : ''} aria-label="Anterior" style="width:60px">${icon('chevl')}</button>${main}${!last && idx >= 0 ? `<button class="btn" data-act="exNext" aria-label="Saltar al siguiente" style="width:60px">${icon('chev')}</button>` : ''}</div>`;
  if (!last || idx >= 0) h += `<button class="btn ghost block" style="margin-top:8px" data-act="finish">Terminar aquí y guardar</button>`;
  h += restSheet(A) + '</div>';
  return h;
};
