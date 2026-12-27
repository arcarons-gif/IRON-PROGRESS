/* v-home.js — pantalla de inicio */
function cardT(title, ic, body, right = '') { return `<div class="card"><div class="ctitle"><h4>${ic ? icon(ic, 'sm') : ''}${title}</h4>${right}</div>${body}</div>`; }

V.home = function () {
  const t = today(), wk = programWeek(t), ph = phaseFor(wk), gp = goalProgress(), nw = nextWorkout();
  const tot = dayTotals(t), st = (() => { const x = Object.assign({}, S.settings); try { x.kcal = dayTarget(t).k; } catch (e) {} return x; })(), daily = S.daily[t] || {};
  const ws = weekStart(t), wsess = weekSessions(ws), planned = plannedInWeek(ws);
  const streak = trainingStreak();
  let h = `<div class="screen"><div class="head"><div><div class="sub">${esc(fmtLong(t))}</div><h1>${S.profile.name ? 'Hola, ' + esc(S.profile.name) : 'Entrenix'}</h1></div><button class="ibtn" data-act="goPage" data-p="coach" aria-label="Mi entrenador">${icon('brain')}</button></div>`;
  h += `<div class="row wrap" style="margin:-4px 0 12px"><span class="chip lime">${icon('cal', 'sm')} Semana ${wk > 0 ? wk : '—'}${wk > 12 ? ' (ciclo completado)' : ' de 12'}</span><span class="chip">${esc(ph.name)} · RIR ${ph.rir}</span></div>`;
  // sesión en curso / próximo entrenamiento
  if (S.active) {
    h += `<div class="card hero"><h4>Sesión en curso</h4><h2 style="margin:6px 0 4px">${esc(S.active.dayName)}</h2><p class="muted">Iniciada a las ${fmtTime(S.active.startedAt)}. Tu progreso se ha guardado automáticamente.</p><button class="btn primary big block" data-act="resumeLive">${icon('play')} Reanudar entrenamiento</button><button class="btn block" style="margin-top:8px" data-act="dropActive">Descartar esta sesión</button></div>`;
  } else if (nw) {
    const d = dayOf(nw.dayId), isT = nw.isToday;
    h += `<div class="card hero"><h4>${isT ? 'Entrenamiento de hoy' : 'Próximo entrenamiento'}</h4><h2 style="margin:6px 0 2px;font-size:34px">${esc(d.name)}</h2><p class="muted">${isT ? 'Hoy' : esc(fmtDate(nw.date, { weekday: 'long', day: 'numeric', month: 'long' }))} · ${d.items.length} ejercicios · ${esc(d.focus || '')}</p><button class="btn primary big block" data-act="startWorkout" data-day="${d.id}">${icon('play')} Comenzar entrenamiento</button>${!isT ? '' : ''}</div>`;
  } else h += `<div class="card hero"><h4>Entrenamiento</h4><p class="muted" style="margin-top:6px">No hay sesiones programadas. Configura tus días en Entrenamiento → Programa.</p><button class="btn block" data-act="tab" data-t="train">Ver programa</button></div>`;
  // peso y objetivo
  h += `<div class="card"><div class="ctitle"><h4>${icon('scale', 'sm')} Peso corporal</h4><button class="btn sm ghost" data-act="addBody" data-date="${t}">${icon('plus', 'sm')} Registrar</button></div>
  <div class="grid3" style="margin-bottom:12px"><div class="stat"><div class="v">${nf(gp.cur, 1)}<small>kg</small></div><div class="l">Actual</div></div><div class="stat"><div class="v">${nf(gp.goal, 0)}<small>kg</small></div><div class="l">Objetivo</div></div><div class="stat"><div class="v ${gp.gained > 0 ? 'lime' : ''}">${gp.gained >= 0 ? '+' : ''}${nf(gp.gained, 1)}<small>kg</small></div><div class="l">Ganados</div></div></div>
  <div class="row sb small muted" style="margin-bottom:5px"><span>${nf(gp.start, 0)} kg</span><b class="lime">${nf(gp.pct, 0)} % hacia ${nf(gp.goal, 0)} kg</b><span>${nf(gp.goal, 0)} kg</span></div><div class="bar"><i style="width:${gp.pct}%"></i></div>
  <div class="small faint" style="margin-top:8px">Metas: ${S.profile.goals.map(g => `<span class="${gp.cur >= g ? 'lime' : ''}">${g} kg${gp.cur >= g ? ' ✓' : ''}</span>`).join(' · ')}</div></div>`;
  // semana
  const strip = []; for (let i = 0; i < 7; i++) { const d = addDays(ws, i); const done = sessionsOn(d).length, pl = plannedFor(d).length; strip.push(`<div class="${done ? 'done' : ''} ${d === t ? 'today' : ''}">${DAYS3[i]}<b>${parseISO(d).getDate()}</b>${done ? icon('check', 'sm') : pl ? '<span class="lime">●</span>' : '<span class="faint">·</span>'}</div>`); }
  h += `<div class="card"><div class="ctitle"><h4>${icon('dumbbell', 'sm')} Esta semana</h4><span class="chip ${wsess.length >= planned && planned ? 'lime' : ''}">${wsess.length} / ${planned} entrenos</span></div><div class="wk-strip">${strip.join('')}</div>
  <div class="row sb" style="margin-top:12px"><span class="muted">${icon('flame', 'sm')} Racha</span><b class="num" style="font-size:20px">${streak.n} ${streak.n === 1 ? 'sesión' : 'sesiones'}</b></div>${streak.n === 0 ? '<div class="small faint">La racha cuenta sesiones previstas cumplidas de forma consecutiva (±3 días). Empieza con tu primer entrenamiento.</div>' : '<div class="small faint">Sesiones previstas cumplidas de forma consecutiva (±3 días).</div>'}</div>`;
  // calorías y macros
  const rem = Math.max(0, st.kcal - tot.k), over = tot.k > st.kcal;
  h += `<div class="card"><div class="ctitle"><h4>${icon('food', 'sm')} Nutrición de hoy</h4><button class="btn sm ghost" data-act="tab" data-t="nutri">Diario ${icon('chev', 'sm')}</button></div>
  <div class="row" style="gap:16px;margin-bottom:14px">${ring(st.kcal ? tot.k / st.kcal * 100 : 0, 112, 11, `<div class="num" style="font-size:26px;line-height:1">${nf(tot.k, 0)}</div><div class="small faint">kcal</div>`)}<div class="grow col" style="gap:4px"><div class="stat"><div class="v ${over ? 'amber' : ''}">${nf(over ? tot.k - st.kcal : rem, 0)}<small>kcal</small></div><div class="l">${over ? 'por encima del objetivo' : 'pendientes'} · objetivo ${nf(st.kcal, 0)}</div></div></div></div>
  <div class="col" style="gap:10px">${macroBar('Proteínas', tot.p, st.p, 'blue')}${macroBar('Carbohidratos', tot.c, st.c, 'amber')}${macroBar('Grasas', tot.f, st.f, 'red')}</div>${!dayEntries(t).length ? '<div class="small faint" style="margin-top:10px">Aún no has registrado comidas hoy.</div>' : ''}</div>`;
  // agua, creatina, sueño
  const water = daily.water || 0, cre = !!(daily.supps && daily.supps.creatina), rec = daily.rec;
  h += `<div class="grid2"><div class="card"><div class="ctitle"><h4>${icon('drop', 'sm')} Agua</h4></div><div class="stat"><div class="v">${nf(water / 1000, 2)}<small>/ ${nf(st.water / 1000, 1)} L</small></div></div><div class="bar blue" style="margin:10px 0"><i style="width:${clamp(water / st.water * 100, 0, 100)}%"></i></div><div class="row"><button class="btn sm grow" data-act="water" data-ml="250">+250</button><button class="btn sm grow" data-act="water" data-ml="500">+500</button><button class="ibtn sm" data-act="water" data-ml="-250" aria-label="Quitar 250 ml">${icon('minus', 'sm')}</button></div></div>
  <div class="col" style="gap:12px"><div class="card" style="margin:0"><div class="ctitle"><h4>${icon('pill', 'sm')} Creatina</h4></div><button class="btn block ${cre ? 'primary' : ''}" data-act="supp" data-id="creatina">${cre ? icon('check') + ' Tomada' : 'Marcar ' + S.settings.creatine + ' g'}</button></div>
  <div class="card" style="margin:0"><div class="ctitle"><h4>${icon('moon', 'sm')} Sueño</h4></div><button class="btn block" data-act="recForm" data-date="${t}">${rec && rec.sleep != null ? `<b class="num" style="font-size:20px">${nf(rec.sleep, 1)} h</b>` : 'Registrar'}</button></div></div></div>`;
  // resumen de evolución
  const wl = weightLog(), ww = weeklyWeights(); const vol = s => sum(s.map(x => sessionStats(x).vol));
  const last7 = S.sessions.filter(s => s.date > addDays(t, -7)), prev7 = S.sessions.filter(s => s.date <= addDays(t, -7) && s.date > addDays(t, -14));
  h += `<div class="card" style="margin-top:12px"><div class="ctitle"><h4>${icon('chart', 'sm')} Resumen de evolución</h4><button class="btn sm ghost" data-act="tab" data-t="prog">Progreso ${icon('chev', 'sm')}</button></div>`;
  if (!S.sessions.length && wl.length < 2) h += `<div class="empty" style="margin:0">${icon('chart')}<div>Aún no hay evolución que mostrar. Parte de ${nf(S.profile.startWeight, 0)} kg; registra entrenamientos y pesajes para ver tu progreso.</div></div>`;
  else {
    h += `<div class="grid2" style="gap:14px"><div class="stat"><div class="v">${S.sessions.length}</div><div class="l">Sesiones totales</div></div><div class="stat"><div class="v">${nfg(vol(last7), 0)}<small>kg</small></div><div class="l">Volumen últimos 7 días${prev7.length ? ` (${vol(prev7) ? (vol(last7) >= vol(prev7) ? '+' : '') + nf((vol(last7) / vol(prev7) - 1) * 100, 0) + ' %' : ''})` : ''}</div></div>`;
    h += `<div class="stat"><div class="v">${ww.length >= 2 ? (ww[ww.length - 1].avg - ww[ww.length - 2].avg >= 0 ? '+' : '') + nf((ww[ww.length - 1].avg - ww[ww.length - 2].avg) * 1000, 0) : '—'}<small>g</small></div><div class="l">Media semanal vs. anterior</div></div><div class="stat"><div class="v">${nf(sum(S.sessions.map(s => s.durationSec || 0)) / 3600, 1)}<small>h</small></div><div class="l">Tiempo entrenado</div></div></div>`;
  }
  h += '</div>';
  // recomendaciones
  const ins = coachInsights().filter(i => i.level !== 'info' || i.icon !== 'cal').slice(0, 3);
  h += `<div class="card"><div class="ctitle"><h4>${icon('brain', 'sm')} Recomendaciones</h4><button class="btn sm ghost" data-act="goPage" data-p="coach">Mi entrenador ${icon('chev', 'sm')}</button></div>${ins.map(coachRow).join('')}<div class="small faint" style="margin-top:8px">Basadas en reglas transparentes sobre tus datos; no es una IA conversacional.</div></div>`;
  return h + '</div>';
};
function coachRow(i) { return `<div class="coach-item ${i.level}"><div class="ic">${icon(i.icon)}</div><div><div class="t">${esc(i.title)}</div><div class="d">${esc(i.text)}</div></div></div>`; }

ACT.tab = el => { UI.page = null; UI.tab = el.dataset.t; if (el.dataset.s) UI.sub[el.dataset.t] = el.dataset.s; render(true); };
ACT.water = el => { const d = dailyOf(today()); d.water = Math.max(0, (d.water || 0) + Number(el.dataset.ml)); Store.touch('daily', today()); render(); };
ACT.supp = el => { const date = el.dataset.date || today(); const d = dailyOf(date); d.supps = d.supps || {}; d.supps[el.dataset.id] = !d.supps[el.dataset.id]; Store.touch('daily', date); render(); };
ACT.goPage = el => { navTo({ name: el.dataset.p, id: el.dataset.id }); };
