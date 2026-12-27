/* v-modes.js — Modos de vida visibles en Hoy y Nutrición, y activación rápida (sin culpas; no toca tus objetivos habituales) */
(function () {
  if (typeof Lifestyle === 'undefined' || typeof V === 'undefined') return;
  const NAME = { routine: 'Rutina habitual', vacation: 'Vacaciones', leisure: 'Ocio', travel: 'Viaje', work: 'Trabajo intensivo', recovery: 'Recuperación' };
  const ICON = { routine: '🏠', vacation: '🌴', leisure: '🎉', travel: '✈️', work: '💼', recovery: '🛌', back: '↩️' };
  const TIP = {
    vacation: 'Entrena si te apetece: con 1–2 sesiones cortas basta. Come con calma y anota solo lo que quieras.',
    leisure: 'Día flexible: intenta cubrir la proteína y moverte un poco. No pasa nada si hoy no cuadra todo.',
    travel: 'Entrenamiento mínimo o con peso corporal. Primero hidratación y sueño.',
    work: 'Semana exigente: sesiones cortas (30–40 min) y comidas fáciles. Cuida el descanso.',
    recovery: 'Prioriza sueño, movilidad y descanso. Reduce la carga y vuelve a subir poco a poco.',
    back: 'Vuelta progresiva: empieza las primeras sesiones con algo menos de carga, sin intentar recuperar lo perdido.',
  };
  const W = () => S.wellness || (S.wellness = { diary: [], periods: [], health: [], labs: [] });
  const fmt = d => { const x = parseISO(d); return x.getDate() + '/' + (x.getMonth() + 1); };
  function info(d) {
    const ps = W().periods || [];
    const p = ps.find(q => q.start <= d && d <= q.end);
    if (p) return { kind: p.mode, p };
    // los 3 días siguientes a un periodo: vuelta progresiva
    const last = ps.filter(q => q.end < d && d <= addDays(q.end, 3) && q.mode !== 'routine').sort((a, b) => b.end.localeCompare(a.end))[0];
    return last ? { kind: 'back', p: last } : null;
  }
  const SHORT = { vacation: [3, 2, 1], leisure: [4, 2, 1], travel: [3, 2, 1], work: [4, 2, 1], recovery: [3, 2, 0.9], back: [5, 2, 0.9] };
  function shortBtn(d, k) {
    try {
      if (d !== today() || S.active || !SHORT[k] || !plannedFor(d).length || sessionsOn(d).length) return '';
      const pl = plannedFor(d)[0]; return `<button class="btn sm primary block" data-act="startShort" data-day="${pl.dayId}" style="margin-top:10px">⚡ Sesión corta de hoy (${SHORT[k][0]} ejercicios × ${SHORT[k][1]} series)</button>`;
    } catch (e) { return ''; }
  }
  function banner(d) {
    const i = info(d);
    if (!i) return `<button class="modechip" data-act="modeStart">🧭 Rutina habitual <span>· cambiar modo</span></button>`;
    const k = i.kind, p = i.p;
    const title = k === 'back' ? 'Vuelta progresiva a tu rutina' : `${NAME[k]} · hasta el ${fmt(p.end)}`;
    const kc = k !== 'back' && p.targetKcal ? `<div class="small" style="margin-top:6px">Objetivo temporal: <b>${nf(p.targetKcal, 0)} kcal</b>. Tu objetivo habitual no cambia.</div>` : (k === 'back' ? '' : `<div class="small faint" style="margin-top:6px">Tus objetivos habituales no se modifican.</div>`);
    return `<div class="card" style="border-color:var(--lime);margin-bottom:10px"><div class="ctitle"><h4>${ICON[k]} ${title}</h4></div><div class="small muted">${TIP[k]}</div>${kc}
    ${shortBtn(d, k)}<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm grow" data-act="modeStart">Cambiar</button>${k !== 'back' ? `<button class="btn sm grow ghost" data-act="modeEnd" data-id="${p.start}|${p.end}">Terminar ya</button>` : ''}</div></div>`;
  }
  const inject = (h, mk, html, before) => { const i = h.indexOf(mk); return i < 0 ? null : (before ? h.slice(0, i) + html + h.slice(i) : h.slice(0, i) + html + h.slice(i)); };
  const _home = V.home;
  V.home = function () {
    const h = _home.apply(this, arguments);
    try { const i = h.indexOf('<div class="card'); if (i < 0) return h; return h.slice(0, i) + banner(today()) + h.slice(i); } catch (e) { return h; }
  };
  const _nut = V.nutri;
  V.nutri = function () {
    const h = _nut.apply(this, arguments);
    try { const r = inject(h, '<div class="card" id="nu-ind">', banner(cDay()), true); return r || h; } catch (e) { return h; }
  };
  ACT.startShort = el => {
    const i = info(today()), k = i ? i.kind : null, cfg = SHORT[k]; if (!cfg) return;
    startSession(el.dataset.day, today());
    if (!S.active) return;
    const A = S.active; A.exercises = A.exercises.slice(0, cfg[0]);
    A.exercises.forEach(e => { e.sets = e.sets.slice(0, cfg[1]); e.target.sets = e.sets.length; if (cfg[2] < 1) e.sets.forEach(x => { if (x.w > 0) x.w = Math.round(x.w * cfg[2] * 2) / 2; }); });
    A.short = true; A.cur = 0; Store.touch('active'); render(true); toast('Sesión corta: lo que hagas hoy suma', 'ok');
  };
  async function persist() { Store.touch('wellness'); await Store.flushNow(); if (Store.lastError || !idb.ok) throw Error('No se ha confirmado el guardado. Exporta una copia.'); render(); }
  ACT.modeStart = () => {
    const t = today(), opts = ['vacation', 'leisure', 'travel', 'work', 'recovery'];
    const m = openSheet(`<h2>Modo de vida</h2><p class="muted small">Ajusta las recomendaciones durante un periodo. Al terminar, vuelves a tu rutina de forma progresiva y tus objetivos habituales siguen intactos.</p>
    <div class="col" style="gap:8px">${opts.map(k => `<button class="btn block" data-m="${k}" style="justify-content:flex-start;gap:10px"><span style="font-size:20px">${ICON[k]}</span>${NAME[k]}</button>`).join('')}</div>
    <div class="field" style="margin-top:12px"><label>Hasta</label><input type="date" id="md-end" value="${addDays(t, 6)}" min="${t}"></div>
    <div class="field"><label>Objetivo de kcal en este periodo (opcional)</label><input type="number" id="md-kcal" inputmode="numeric" placeholder="Vacío = sin cambios"></div>
    <div class="small faint">Pulsa un modo para activarlo desde hoy.</div>`);
    m.el.addEventListener('click', async ev => {
      const b = ev.target.closest('[data-m]'); if (!b) return;
      try {
        const end = m.el.querySelector('#md-end').value, kc = m.el.querySelector('#md-kcal').value;
        const p = Lifestyle.period({ mode: b.dataset.m, start: t, end, targetKcal: kc ? Number(kc) : null });
        if (W().periods.some(x => x.start <= p.end && p.start <= x.end)) throw Error('Ya hay un modo activo en esas fechas. Termínalo primero.');
        W().periods.push(p); await persist(); m.close(); toast(NAME[p.mode] + ' activado', 'ok');
      } catch (e) { toast(e.message || 'No se pudo activar', 'err'); }
    });
  };
  ACT.modeEnd = async el => {
    const [s, e] = el.dataset.id.split('|'), t = today();
    if (!(await confirmDlg('Terminar el modo', 'Volverás a tu rutina habitual con una vuelta progresiva.', 'Terminar', false))) return;
    const p = W().periods.find(x => x.start === s && x.end === e); if (!p) return;
    const ne = addDays(t, -1);
    if (ne < p.start) W().periods = W().periods.filter(x => x !== p); else p.end = ne;
    try { await persist(); toast('Modo terminado', 'ok'); } catch (er) { toast(er.message, 'err'); }
  };
  const _tr = V.train;
  V.train = function () {
    const h = _tr.apply(this, arguments);
    try { if (UI.sub.train && UI.sub.train !== 'hoy') return h; const i = h.indexOf('<div class="card hero tday"'); return i < 0 ? h : h.slice(0, i) + banner(today()) + h.slice(i); } catch (e) { return h; }
  };
})();
