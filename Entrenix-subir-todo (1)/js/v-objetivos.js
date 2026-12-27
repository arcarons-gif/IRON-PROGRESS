/* v-objetivos.js — Entreno > Objetivos: ver y editar lo que se fijó (meta, ritmo, entrenos, números diarios) con historial de cambios */
(function () {
  if (typeof V === 'undefined' || !V.train) return;
  const GOALS = { gain: 'Hipertrofia / ganar peso', lose: 'Adelgazar / perder grasa', recomp: 'Tonificar', maintain: 'Mantener' };
  const PLACES = { home: 'En casa', gym: 'Gimnasio', both: 'Casa y gimnasio' };
  const LEVELS = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado', beginner: 'Principiante', intermediate: 'Intermedio', advanced: 'Avanzado' };
  const su = () => S.settings.setup || (S.settings.setup = {});
  const log = () => S.settings.objLog || (S.settings.objLog = []);
  const goals = () => (S.profile.goals && S.profile.goals.length ? S.profile.goals : []);
  const row = (a, b) => `<div class="row sb" style="padding:8px 0;border-bottom:1px solid var(--line)"><span class="muted">${a}</span><b style="text-align:right">${b}</b></div>`;
  const card = (title, act, inner) => `<div class="card"><div class="ctitle"><h4>${title}</h4><button class="btn sm" data-act="${act}">✏️ Editar</button></div>${inner}</div>`;

  function weightCard() {
    const s = su(), gs = goals(), cur = latestWeight(), st = S.profile.startWeight, last = gs[gs.length - 1];
    let prog = '';
    if (last && st && st !== last) { const pct = Math.max(0, Math.min(100, (cur - st) / (last - st) * 100)); prog = `<div class="bar" style="margin:10px 0 4px"><i style="width:${pct}%"></i></div><div class="small muted">${nf(pct, 0)} % del camino hasta ${nf(last, 1)} kg</div>`; }
    return card('🎯 Tu objetivo', 'objEditGoal',
      row('Qué quieres conseguir', esc(GOALS[s.goal] || 'Sin definir'))
      + (s.goal && s.goal !== 'maintain' && s.goal !== 'recomp' ? row('Ritmo', S.settings.rateKg ? nf(S.settings.rateKg, 2) + ' kg/semana' : '—') : '')
      + row('Peso de partida', st ? nf(st, 1) + ' kg' : '—')
      + row('Peso actual', cur ? nf(cur, 1) + ' kg' : '—')
      + row('Metas de peso', gs.length ? gs.map(g => nf(g, 1) + ' kg').join(' → ') : '—') + prog);
  }
  function trainCard() {
    const s = su();
    return card('🏋️ Tu entrenamiento', 'objEditTrain',
      row('Días por semana', s.days ? s.days : '—') + row('Minutos por sesión', s.mins ? s.mins + ' min' : '—')
      + row('Dónde entrenas', esc(PLACES[s.place] || '—')) + row('Nivel', esc(LEVELS[s.level] || s.level || '—'))
      + row('Lesiones o molestias', esc(s.injuries || 'ninguna indicada')));
  }
  function numbersCard() {
    const st = S.settings;
    return card('🔢 Tus números diarios', 'objEditNums',
      row('Calorías', kcalFmt(st.kcal) + ' kcal') + row('Proteína', st.p + ' g') + row('Hidratos', st.c + ' g') + row('Grasas', st.f + ' g') + row('Agua', st.water ? nf(st.water / 1000, 1) + ' L' : '—')
      + `<div class="small faint" style="margin-top:8px">Son tu <b>media semanal</b>: los días de entreno (sobre todo pierna) comes algo más y los de descanso algo menos, y la media de la semana cuadra con estas calorías. Son tus objetivos habituales. Los modos de vida (viaje, enfermedad…) no los modifican.</div>`);
  }
  function historyCard() {
    const l = log().slice().reverse(); if (!l.length) return `<div class="card flat"><div class="small muted">Aquí irán apareciendo los cambios que hagas en tus objetivos, con su fecha.</div></div>`;
    return `<div class="card"><h4>🕑 Cambios anteriores</h4>${l.slice(0, 15).map(x => `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="small muted">${fmtDate(x.d)}</div><div class="small">${esc(x.t)}</div></div>`).join('')}</div>`;
  }
  function nObj() {
    return `<div class="small muted" style="margin:4px 0 10px">Aquí ves lo que fijaste y puedes cambiarlo cuando quieras.</div>${weightCard()}${trainCard()}${numbersCard()}${historyCard()}<div class="small faint" style="margin-top:8px">Cambiar estos datos no rehace el programa de entrenos ni los menús que ya tienes: se aplican a lo que generes a partir de ahora.</div>`;
  }
  const note = t => { log().push({ d: today(), t }); if (log().length > 60) log().shift(); };
  const chg = (a, b, name, unit = '') => (String(a ?? '') !== String(b ?? '') ? `${name}: ${a == null || a === '' ? '—' : a}${unit} → ${b == null || b === '' ? '—' : b}${unit}` : '');
  const done = parts => { parts = parts.filter(Boolean); if (parts.length) { note(parts.join(' · ')); Store.touch('core'); toast('Objetivos actualizados', 'ok'); } render(); };

  ACT.objEditGoal = async () => {
    const s = su(), gs = goals();
    const r = await formDlg({
      title: 'Tu objetivo', fields: [
        { name: 'goal', label: 'Qué quieres conseguir', type: 'select', value: s.goal || 'gain', options: Object.keys(GOALS).map(k => ({ v: k, l: GOALS[k] })) },
        { name: 'rate', label: 'Ritmo', unit: 'kg por semana', type: 'number', value: S.settings.rateKg || '', min: 0, max: 1, help: 'Lo prudente: 0,2–0,35 kg/sem para ganar músculo; hasta 1 % del peso para perder.' },
        { name: 'goals', label: 'Metas de peso (kg, separadas por comas)', value: gs.join(', '), help: 'Ej. 75, 80 · se usan en orden' }]
    });
    if (!r) return;
    const arr = String(r.goals || '').split(/[,;\s]+/).map(x => num(x)).filter(x => x && x >= 30 && x <= 250);
    const p = [chg(GOALS[s.goal], GOALS[r.goal], 'Objetivo'), chg(S.settings.rateKg, r.rate, 'Ritmo', ' kg/sem'), chg(gs.join(' → '), arr.join(' → '), 'Metas', ' kg')];
    s.goal = r.goal; if (r.rate != null) S.settings.rateKg = r.rate; if (arr.length) S.profile.goals = arr; done(p);
  };
  ACT.objEditTrain = async () => {
    const s = su();
    const r = await formDlg({
      title: 'Tu entrenamiento', fields: [
        { name: 'days', label: 'Días por semana', type: 'number', value: s.days || 4, min: 1, max: 7, required: true },
        { name: 'mins', label: 'Minutos por sesión', type: 'number', value: s.mins || 60, min: 15, max: 180, required: true },
        { name: 'place', label: 'Dónde entrenas', type: 'select', value: s.place || 'gym', options: Object.keys(PLACES).map(k => ({ v: k, l: PLACES[k] })) },
        { name: 'level', label: 'Nivel', type: 'select', value: ['principiante', 'intermedio', 'avanzado'].includes(s.level) ? s.level : (/^beg/.test(s.level || '') ? 'principiante' : /^adv/.test(s.level || '') ? 'avanzado' : 'intermedio'), options: [{ v: 'principiante', l: 'Principiante' }, { v: 'intermedio', l: 'Intermedio' }, { v: 'avanzado', l: 'Avanzado' }] },
        { name: 'injuries', label: 'Lesiones o molestias', type: 'textarea', value: s.injuries || '', placeholder: 'Ej. hombro derecho' }]
    });
    if (!r) return;
    const p = [chg(s.days, r.days, 'Días/semana'), chg(s.mins, r.mins, 'Minutos', ' min'), chg(PLACES[s.place], PLACES[r.place], 'Lugar'), chg(LEVELS[s.level] || s.level, LEVELS[r.level], 'Nivel'), chg(s.injuries || '', r.injuries || '', 'Lesiones')];
    Object.assign(s, { days: r.days, mins: r.mins, place: r.place, level: r.level, injuries: r.injuries || '' }); done(p);
  };
  ACT.objEditNums = async () => {
    const st = S.settings;
    const r = await formDlg({
      title: 'Tus números diarios', fields: [
        { name: 'kcal', label: 'Calorías', unit: 'kcal', type: 'number', value: st.kcal, min: 1200, max: 6000, required: true },
        { name: 'p', label: 'Proteína', unit: 'g', type: 'number', value: st.p, min: 30, max: 400, required: true },
        { name: 'c', label: 'Hidratos', unit: 'g', type: 'number', value: st.c, min: 0, max: 900, required: true },
        { name: 'f', label: 'Grasas', unit: 'g', type: 'number', value: st.f, min: 20, max: 300, required: true },
        { name: 'water', label: 'Agua', unit: 'ml', type: 'number', value: st.water || 3000, min: 500, max: 8000 }],
      note: 'Si cambias las calorías, ajusta también los macros para que cuadren (4 kcal por g de proteína e hidratos, 9 por g de grasa).'
    });
    if (!r) return;
    const sum = 4 * r.p + 4 * r.c + 9 * r.f, off = Math.abs(sum - r.kcal) / r.kcal;
    if (off > 0.08 && !(await confirmDlg('Los macros no cuadran', `Con esos gramos salen ≈ ${Math.round(sum)} kcal y has puesto ${Math.round(r.kcal)}. ¿Guardar igualmente?`, 'Guardar'))) return;
    const p = [chg(st.kcal, r.kcal, 'Calorías', ' kcal'), chg(st.p, r.p, 'Proteína', ' g'), chg(st.c, r.c, 'Hidratos', ' g'), chg(st.f, r.f, 'Grasas', ' g'), r.water != null ? chg(st.water, r.water, 'Agua', ' ml') : ''];
    st.kcal = r.kcal; st.p = r.p; st.c = r.c; st.f = r.f; if (r.water != null) st.water = r.water; done(p);
  };

  const prev = V.train;
  V.train = function () {
    if (UI.sub.train === 'obj') {
      let h = `<div class="screen"><div class="head"><div><div class="sub">${esc(fmtLong(today()))}</div><h1>Objetivos</h1></div></div>`;
      h += `<button class="btn sm" data-act="sub" data-k="train" data-s="hoy" style="margin-bottom:12px">${icon('chevl', 'sm')} Volver a Entreno</button>`;
      return h + nObj() + '</div>';
    }
    let h = prev.apply(this, arguments);
    try {
      const i = h.indexOf('role="tablist"'); if (i < 0) return h; const e = h.indexOf('</div>', i) + 6;
      h = h.slice(0, e) + '<button class="btn block" style="margin:10px 0 0" data-act="sub" data-k="train" data-s="obj">🎯 Objetivos</button>' + h.slice(e);
    } catch (e) { }
    return h;
  };
  window.ObjetivosView = { nObj };
})();
