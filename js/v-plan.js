/* Horario, avisos, orden de cocinado y ficha nutricional */
const T2M = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const M2T = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const REM_DEF = { mealT: { desayuno: '08:30', media: '11:30', comida: '14:30', merienda: '16:30', cena: '20:45' }, wake: '08:00', sleep: '23:00', train: '18:00', every: 120, mealOn: true, waterOn: true, trainOn: true, cookOn: true, cookT: '12:00' };
const MEAL_SHARE = { desayuno: .22, media: .10, comida: .30, merienda: .13, cena: .25 };
const mealGoal = (d, k) => { const T = dayTarget(d), sh = MEAL_SHARE[k] || 0; return { k: T.k * sh, p: T.p * sh, c: T.c * sh, f: T.f * sh }; };
const rem = () => { const s = S.settings; s.rem = s.rem || {}; const r = s.rem; Object.keys(REM_DEF).forEach(k => { if (r[k] == null) r[k] = JSON.parse(JSON.stringify(REM_DEF[k])); }); Object.keys(REM_DEF.mealT).forEach(k => { if (!r.mealT[k]) r.mealT[k] = REM_DEF.mealT[k]; }); return r; };
const syncMealH = () => { try { const r = rem(); Object.keys(r.mealT).forEach(k => { MEAL_H[k] = T2M(r.mealT[k]) / 60; }); } catch (e) { } };
syncMealH();
const waterGoal = () => S.settings.water || 3000;
function waterSlots() {
  const r = rem(), a = T2M(r.wake) + 60, b = T2M(r.sleep) - 90, ev = Math.max(60, +r.every || 120), t = [];
  for (let m = a; m <= b; m += ev) t.push(m);
  if (!t.length) t.push(a);
  const ml = Math.max(100, Math.round(waterGoal() / t.length / 50) * 50);
  return { t, ml, total: ml * t.length };
}
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
function nextAvisos() {
  const r = rem(), n = nowMin(), out = [];
  const meals = MEALS.map(([k, nm]) => ({ m: T2M(r.mealT[k]), t: '🍽️ ' + nm })).filter(x => x.m >= n);
  if (meals.length) out.push(meals[0]); else out.push({ m: T2M(r.mealT.desayuno) + 1440, t: '🍽️ Desayuno (mañana)' });
  if (r.waterOn) { const w = waterSlots(), nx = w.t.find(x => x >= n); out.push(nx != null ? { m: nx, t: '💧 Beber ' + w.ml + ' ml' } : { m: w.t[0] + 1440, t: '💧 Beber (mañana)' }); }
  return out.sort((a, b) => a.m - b.m);
}
const rel = m => { const d = m - nowMin(); return d <= 0 ? 'ahora' : d < 60 ? 'en ' + d + ' min' : 'en ' + Math.floor(d / 60) + ' h ' + (d % 60 ? (d % 60) + ' min' : ''); };

/* ---------- tarjeta "Ahora" en Comer ---------- */
const ahoraCard = () => {
  const av = nextAvisos(), dl = dailyOf(today()), w = dl.water || 0, g = waterGoal(), pct = Math.min(100, Math.round(w / g * 100));
  return `<div class="card hero"><div class="row sb"><b style="font-size:16px">⏰ Lo siguiente</b><button class="btn sm" data-act="sub" data-k="nutri" data-s="horario">Horario y avisos</button></div>
  ${av.map(a => `<div class="row sb" style="padding:6px 0"><span>${esc(a.t)}</span><span class="muted small">${M2T(a.m)} · ${rel(a.m)}</span></div>`).join('')}
  <div style="margin-top:6px"><div class="row sb small"><span>💧 Agua hoy</span><span><b>${nf(w / 1000, 2)}</b> / ${nf(g / 1000, 1)} L</span></div><div style="height:8px;background:var(--line);border-radius:6px;margin:5px 0 8px;overflow:hidden"><div style="width:${pct}%;height:100%;background:var(--accent,#4da3ff)"></div></div>
  <div class="row" style="gap:6px"><button class="btn sm grow" data-act="water" data-ml="250">+250 ml</button><button class="btn sm grow" data-act="water" data-ml="500">+500 ml</button><button class="btn sm" data-act="water" data-ml="-250">−</button></div></div></div>`;
};
const _V5 = V.nutri;
V.nutri = function () {
  const s = UI.sub.nutri;
  if (s === 'horario') return `<div class="screen"><div class="head"><div><div class="sub">Comidas, agua y avisos</div><h1>Horario</h1></div></div><button class="btn sm" data-act="sub" data-k="nutri" data-s="mas" style="margin-bottom:12px">${icon('chevl', 'sm')} Volver</button>${nHorario()}</div>`;
  let h = _V5(); if (s === 'comer') { const c = ahoraCard(), k = h.indexOf('<div class="row sb" style="margin-bottom:8px">'); if (k > 0) h = h.slice(0, k) + c + h.slice(k); } return h;
};
(() => { MAS.unshift(['horario', '⏰ Horario y avisos', 'Horas de comida, agua, avisos y ficha del nutricionista']); })();

/* ---------- pantalla Horario ---------- */
function nHorario() {
  const r = rem(), st = S.settings, d = UI.hDay || today(), T = dayTarget(d), w = waterSlots(), fm = foodMapNow();
  const kg = ((S.body.filter(b => b.weight != null).slice(-1)[0] || {}).weight) || 65;
  let h = '';
  h += `<div class="card"><h4>🕐 Horas de comida</h4><div class="list" style="margin-top:6px">${MEALS.map(([k, nm]) => `<div class="row sb" style="padding:6px 0"><div><b>${nm}</b><div class="small muted">≈ ${nf(st.kcal * MEAL_SHARE[k], 0)} kcal · ${nf(st.p * (k === 'media' ? .12 : k === 'merienda' ? .15 : k === 'desayuno' ? .2 : .27), 0)} g proteína</div></div><input class="inp" type="time" value="${r.mealT[k]}" data-chg="hMeal" data-k="${k}" style="width:112px;min-height:40px"></div>`).join('')}</div>
  <div class="row sb" style="padding-top:8px;border-top:1px solid var(--line)"><div><b>🏋️ Entreno</b><div class="small muted">Merienda 1–1,5 h antes; cena con proteína en las 2 h siguientes</div></div><input class="inp" type="time" value="${r.train}" data-chg="hSet" data-k="train" style="width:112px;min-height:40px"></div>
  <div class="row sb" style="padding-top:8px"><span>Me despierto</span><input class="inp" type="time" value="${r.wake}" data-chg="hSet" data-k="wake" style="width:112px;min-height:40px"></div>
  <div class="row sb" style="padding-top:8px"><span>Me acuesto</span><input class="inp" type="time" value="${r.sleep}" data-chg="hSet" data-k="sleep" style="width:112px;min-height:40px"></div></div>`;
  h += `<div class="card"><h4>💧 Hidratación</h4><div class="row wrap" style="gap:6px;margin:8px 0">${[2500, 3000, 3500].map(v => `<button class="btn sm ${waterGoal() === v ? 'primary' : ''}" data-act="hWater" data-v="${v}">${v / 1000} L</button>`).join('')}<select class="inp" data-chg="hSet" data-k="every" style="min-height:36px;width:auto">${[60, 90, 120, 150].map(v => `<option value="${v}" ${r.every == v ? 'selected' : ''}>cada ${v} min</option>`).join('')}</select></div>
  <p class="small muted" style="margin-bottom:8px">Meta ${nf(waterGoal() / kg, 0)} ml/kg (referencia 35–45 ml/kg, más los días de entreno). Plan: <b>${w.t.length} tomas de ${w.ml} ml</b> = ${nf(w.total / 1000, 1)} L.</p>
  <div class="row wrap" style="gap:6px">${w.t.map(m => `<span class="pill" style="padding:4px 9px;border-radius:12px;background:var(--card2,#22262e);font-size:13px">${M2T(m)}</span>`).join('')}</div>
  <p class="small faint" style="margin-top:8px">Tip: 1 vaso al despertar, 500 ml con cada comida principal y 500–750 ml durante el entreno.</p></div>`;
  h += `<div class="card"><h4>🔔 Avisos</h4><div class="list" style="margin-top:6px">${[['mealOn', 'Hora de cada comida'], ['waterOn', 'Beber agua'], ['trainOn', 'Antes y después del entreno'], ['cookOn', 'Días de cocinar']].map(([k, l]) => `<button class="li" data-act="hTog" data-k="${k}"><div class="grow"><div class="t">${l}</div></div><span class="btn sm ${r[k] ? 'primary' : ''}">${r[k] ? 'Sí' : 'No'}</span></button>`).join('')}</div>
  <button class="btn primary block" style="margin-top:12px" data-act="hIcs">📅 Descargar avisos para Calendario</button>
  <p class="small muted" style="margin-top:8px">Se crea un archivo .ics: al abrirlo en el iPhone/iPad, <b>Calendario</b> añade los eventos repetidos cada día con alarma. Puedes silenciarlos o borrarlos cuando quieras. Si prefieres <b>Recordatorios</b>, dímelo en el chat y te los creo desde aquí.</p></div>`;
  h += nFicha(d);
  return h;
}
CHG.hMeal = el => { rem().mealT[el.dataset.k] = el.value || rem().mealT[el.dataset.k]; syncMealH(); Store.touch('core'); render(); };
CHG.hSet = el => { const k = el.dataset.k; rem()[k] = k === 'every' ? +el.value : (el.value || rem()[k]); Store.touch('core'); render(); };
ACT.hTog = el => { const r = rem(), k = el.dataset.k; r[k] = !r[k]; Store.touch('core'); render(); };
ACT.hWater = el => { S.settings.water = +el.dataset.v; Store.touch('core'); render(); };
ACT.hDay = el => { UI.hDay = addDays(UI.hDay || today(), +el.dataset.n); render(); };

/* ---------- ficha del nutricionista ---------- */
function nFicha(d) {
  const T = dayTarget(d), fm = foodMapNow(), r = rem(), kg = ((S.body.filter(b => b.weight != null).slice(-1)[0] || {}).weight) || 65;
  const has = S.planner[d] && MEALS.some(([k]) => (S.planner[d][k] || []).length);
  let h = `<div class="card"><div class="row sb"><h4>🩺 Ficha del nutricionista</h4><div class="row" style="gap:4px"><button class="btn sm" data-act="hDay" data-n="-1">‹</button><button class="btn sm" data-act="hDay" data-n="1">›</button></div></div><div class="small muted" style="margin-bottom:8px;text-transform:capitalize">${dName(d)} ${isoDay(d).getDate()} · ${esc(T.kind.l || T.kind.k || '')} · objetivo ${nf(T.k, 0)} kcal</div>`;
  if (!has) return h + `<p class="muted small">No hay menú ese día. Genera tu menú desde Comer para ver la ficha.</p></div>`;
  const rows = MEALS.map(([k, nm]) => { const its = plannerItems(d, k), t = itemsTotals(its); return { k, nm, t, its }; });
  const tot = rows.reduce((a, x) => ({ k: a.k + x.t.k, p: a.p + x.t.p, c: a.c + x.t.c, f: a.f + x.t.f }), { k: 0, p: 0, c: 0, f: 0 });
  h += `<div style="overflow-x:auto"><table style="width:100%;font-size:13px;border-collapse:collapse"><tr class="muted"><td></td><td>Hora</td><td align="right">kcal</td><td align="right">P</td><td align="right">C</td><td align="right">G</td><td align="right">%</td></tr>${rows.map(x => `<tr style="border-top:1px solid var(--line)"><td style="padding:6px 0">${x.nm}</td><td>${r.mealT[x.k]}</td><td align="right">${nf(x.t.k, 0)}</td><td align="right" style="${x.t.p < 0.3 * kg ? 'color:#ffb84d' : ''}">${nf(x.t.p, 0)}</td><td align="right">${nf(x.t.c, 0)}</td><td align="right">${nf(x.t.f, 0)}</td><td align="right">${tot.k ? Math.round(x.t.k / tot.k * 100) : 0}</td></tr>`).join('')}<tr style="border-top:2px solid var(--line);font-weight:700"><td style="padding:6px 0">Total</td><td></td><td align="right">${nf(tot.k, 0)}</td><td align="right">${nf(tot.p, 0)}</td><td align="right">${nf(tot.c, 0)}</td><td align="right">${nf(tot.f, 0)}</td><td></td></tr><tr class="muted"><td>Objetivo</td><td></td><td align="right">${nf(T.k, 0)}</td><td align="right">${nf(T.p, 0)}</td><td align="right">${nf(T.c, 0)}</td><td align="right">${nf(T.f, 0)}</td><td></td></tr></table></div>`;
  const all = rows.flatMap(x => x.its), cat = c => all.filter(i => (fm[i.fid] || {}).cat === c).reduce((a, i) => a + i.g, 0), veg = cat('Verduras'), fruit = cat('Frutas'), leg = cat('Legumbres');
  const fatPct = tot.k ? tot.f * 9 / tot.k * 100 : 0, cPct = tot.k ? tot.c * 4 / tot.k * 100 : 0, pPct = tot.k ? tot.p * 4 / tot.k * 100 : 0;
  const mark = (ok, a, b) => `<div class="row sb small" style="padding:5px 0;border-top:1px solid var(--line)"><span>${a}</span><span>${b} ${ok ? '✅' : '⚠️'}</span></div>`;
  const minP = Math.min(...rows.filter(x => x.t.k > 0).map(x => x.t.p));
  h += `<div style="margin-top:10px">`
    + mark(tot.k >= T.k * .95 && tot.k <= T.k * 1.05, 'Energía vs objetivo', Math.round(tot.k / T.k * 100) + ' % · ' + nf(tot.k / kg, 0) + ' kcal/kg')
    + mark(tot.p / kg >= 1.6 && tot.p / kg <= 2.4, 'Proteína (ref. 1,6–2,2 g/kg)', nf(tot.p / kg, 1) + ' g/kg')
    + mark(minP >= .3 * kg, 'Mínimo proteína por comida (≥ 0,3 g/kg ≈ ' + nf(.3 * kg, 0) + ' g)', nf(minP, 0) + ' g')
    + mark(cPct >= 45 && cPct <= 65, 'Hidratos: ' + nf(tot.c / kg, 1) + ' g/kg (ref. 4–7)', nf(cPct, 0) + ' % kcal')
    + mark(fatPct >= 20 && fatPct <= 35, 'Grasa (ref. 20–35 % kcal)', nf(fatPct, 0) + ' %')
    + mark(veg + fruit >= 400, 'Verdura + fruta (ref. ≥ 400 g)', nf(veg + fruit, 0) + ' g')
    + `<div class="row sb small" style="padding:5px 0;border-top:1px solid var(--line)"><span>Reparto proteico/hidratos/grasa</span><span>${nf(pPct, 0)} / ${nf(cPct, 0)} / ${nf(fatPct, 0)} %</span></div>`
    + (leg ? `<div class="row sb small" style="padding:5px 0;border-top:1px solid var(--line)"><span>Legumbres</span><span>${nf(leg, 0)} g</span></div>` : '')
    + `<div class="row sb small" style="padding:5px 0;border-top:1px solid var(--line)"><span>Agua recomendada</span><span>${nf(waterGoal() / 1000, 1)} L (${nf(waterGoal() / kg, 0)} ml/kg)</span></div></div>`
    + `<p class="small faint" style="margin-top:8px">Referencias orientativas para ganar volumen (superávit moderado, proteína repartida en 4–5 tomas). No sustituyen a un dietista.</p></div>`;
  return h;
}

/* ---------- .ics para Calendario ---------- */
ACT.hIcs = async () => {
  const r = rem(), td = today().replace(/-/g, ''), w = waterSlots(), L = [];
  const ics = s => String(s).replace(/[\\,;]/g, c => '\\' + c).replace(/\n/g, '\\n');
  let n = 0;
  const ev = (m, title, desc, opt = {}) => {
    const st = td + 'T' + M2T(m).replace(':', '') + '00', en = td + 'T' + M2T(m + (opt.dur || 10)).replace(':', '') + '00';
    L.push('BEGIN:VEVENT', 'UID:iron-' + (++n) + '-' + td + '@ironprogress', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART:' + st, 'DTEND:' + en, 'SUMMARY:' + ics(title), 'DESCRIPTION:' + ics(desc || ''));
    if (opt.once) { /* sin repetición */ } else L.push('RRULE:FREQ=DAILY;COUNT=' + (opt.count || 60));
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ics(title), 'TRIGGER:-PT' + (opt.before || 0) + 'M', 'END:VALARM', 'END:VEVENT');
  };
  if (r.mealOn) MEALS.forEach(([k, nm]) => ev(T2M(r.mealT[k]), '🍽️ ' + nm, '≈ ' + Math.round(S.settings.kcal * MEAL_SHARE[k]) + ' kcal. Mira el menú en ENTRENIX.', { dur: 30 }));
  if (r.waterOn) w.t.forEach((m, i) => ev(m, '💧 Bebe ' + w.ml + ' ml', 'Toma ' + (i + 1) + ' de ' + w.t.length + ' · meta ' + (waterGoal() / 1000) + ' L', { dur: 5 }));
  if (r.trainOn) { const t = T2M(r.train); ev(t - 90, '⚡ Merienda pre-entreno', 'Hidratos + algo de proteína, poca grasa y fibra. Entreno a las ' + r.train, { dur: 15 }); ev(t + 75, '🥩 Proteína post-entreno', 'Come con 25–40 g de proteína y hidratos en las 2 h siguientes.', { dur: 15 }); }
  if (r.cookOn) { try { const { dates, sessions } = cookSessions(); sessions.forEach((se, i) => { if (!Object.keys(se.rows).length) return; const d = dates[se.s].replace(/-/g, ''), m = T2M(r.cookT), st = d + 'T' + M2T(m).replace(':', '') + '00', en = d + 'T' + M2T(m + 90).replace(':', '') + '00'; L.push('BEGIN:VEVENT', 'UID:iron-cook-' + i + '-' + d + '@ironprogress', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART:' + st, 'DTEND:' + en, 'SUMMARY:' + ics('🍳 Toca cocinar para ' + (se.e - se.s) + ' días'), 'DESCRIPTION:' + ics('Sigue el orden de Nutrición → Preparar.'), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Toca cocinar', 'TRIGGER:-PT30M', 'END:VALARM', 'END:VEVENT'); }); } catch (e) { } }
  if (!n && !L.length) { toast('Activa al menos un aviso', 'err'); return; }
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ENTRENIX//ES', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Entrenix · Comidas y agua', ...L, 'END:VCALENDAR'].join('\r\n');
  const res = await saveFile('iron-avisos.ics', txt, 'text/calendar');
  if (res === 'saved') toast('Archivo guardado: ábrelo para añadirlo a Calendario', 'ok');
};

/* ---------- Preparar: orden, cantidades y duración ---------- */
// [minutos totales, minutos activos, fuego, crudo→cocinado, días en nevera]
const PT = {
  patata: [30, 5, 'fuego', .95, 4], boniato: [40, 5, 'horno', .9, 4], arroz: [20, 3, 'fuego', 2.5, 4], arroz_int: [38, 3, 'fuego', 2.5, 4], arroz_coc: [20, 3, 'fuego', 2.5, 4], pasta_sg: [12, 2, 'fuego', 2.2, 4], quinoa: [17, 3, 'fuego', 2.8, 4], sarraceno: [20, 3, 'fuego', 2.5, 4], polenta: [10, 5, 'fuego', 3, 3],
  verduras: [15, 8, 'sarten', .8, 4], brocoli: [8, 3, 'fuego', .9, 4],
  pollo: [18, 8, 'sarten', .75, 3], pollo_muslo: [35, 5, 'horno', .72, 3], pavo_fresco: [15, 8, 'sarten', .75, 3], conejo: [40, 8, 'horno', .7, 3], cerdo_lomo: [20, 8, 'sarten', .75, 3], cerdo_solo: [20, 8, 'sarten', .75, 3], ternera: [15, 8, 'sarten', .72, 3], cordero: [25, 8, 'sarten', .7, 3], bp_contracuixa_pebre: [30, 5, 'horno', .72, 3],
  salmon: [15, 5, 'sarten', .8, 1], merluza: [12, 5, 'sarten', .8, 1], bacalao: [15, 5, 'sarten', .8, 2], dorada: [20, 5, 'horno', .6, 1], gambas: [5, 5, 'sarten', .8, 1], tofu: [15, 8, 'sarten', .9, 4],
  crema: [35, 15, 'fuego', 1, 4], tortilla: [30, 20, 'sarten', 1, 3]
};
const ptOf = r => {
  const b = (PT[r.fid || (/tortilla/i.test(r.key) ? 'tortilla' : 'crema')] || [20, 8, 'fuego', .85, 3]).slice(), hw = String(r.how || '').toLowerCase();
  if (r.fid) { if (/horno|asad/.test(hw)) { b[2] = 'horno'; b[0] = Math.max(b[0], 35); } else if (/herv|cocid|cocer|vapor/.test(hw)) b[2] = 'fuego'; else if (/plancha|salte|sart|ajillo|medallon|filete/.test(hw)) b[2] = 'sarten'; }
  return b;
};
const LANE_ICO = { horno: '♨️ Horno', fuego: '🔥 Fuego', sarten: '🍳 Sartén' };
function planSession(rows) {
  // 2 fuegos, 1 sartén, 1 horno: se empieza por lo más largo
  const lanes = { horno: [0], fuego: [0, 0], sarten: [0] }, out = [];
  rows.slice().sort((a, b) => ptOf(b)[0] - ptOf(a)[0]).forEach(r => {
    const [tot, act, ln] = ptOf(r), ls = lanes[ln], i = ls.indexOf(Math.min(...ls)), st = ls[i]; ls[i] = st + tot; out.push({ r, st, tot, act, ln });
  });
  out.sort((a, b) => a.st - b.st || b.tot - a.tot);
  return { steps: out, total: Math.max(...out.map(x => x.st + x.tot)), active: out.reduce((a, x) => a + x.act, 0) };
}
nPrep = function () {
  const { dates, sessions } = cookSessions(), r = rem(), any = sessions.some(s => Object.keys(s.rows).length);
  let h = `<button class="card" data-act="sub" data-k="nutri" data-s="horario" style="width:100%;text-align:left;color:var(--tx);margin-bottom:10px"><div class="row sb"><span>⏰ Horario de comidas, agua y avisos</span>${icon('chev', 'sm')}</div></button>`;
  if (!any) return h + `<div class="card"><p class="muted">No hay menú planificado.</p><button class="btn primary block" data-act="calGen">${icon('bolt', 'sm')} Crear mi menú</button></div>`;
  sessions.forEach((se, si) => {
    const rows = Object.values(se.rows); if (!rows.length) return; const dS = dates[se.s], P = planSession(rows), nd = se.e - se.s;
    h += `<div class="card"><div style="font-size:18px;font-weight:700;text-transform:capitalize">🍳 ${dName(dS)} ${isoDay(dS).getDate()}${dS === today() ? ' (hoy)' : ''} · ${r.cookT}</div><div class="small muted" style="margin-bottom:8px">≈ <b>${P.total} min</b> en total (${P.active} min con las manos ocupadas) · cubre ${nd} día(s) hasta el ${dName(dates[se.e - 1]).toLowerCase()} ${isoDay(dates[se.e - 1]).getDate()}</div>`;
    h += `<div class="hint small" style="margin-bottom:8px">Antes de empezar: enciende el horno a 200 °C si hay ♨️, pon agua a hervir y lava/corta todo.</div><div class="list">`;
    P.steps.forEach((x, n) => {
      const rw = x.r, key = 'ck|' + dates[0] + '|' + si + '|' + rw.key, on = !!S.shop.checked[key], pt = ptOf(rw), raw = rw.fid ? rw.g : 0, cooked = raw * pt[3], shelf = pt[4], last = Math.max(...rw.uses.map(u => u.i)), lim = se.s + shelf;
      const keep = rw.uses.filter(u => u.i < lim), fz = rw.uses.filter(u => u.i >= lim), porc = rw.fid ? rw.uses.map(u => dShort(dates[u.i]) + ' ' + u.kn.toLowerCase() + ' ' + nf(u.g * pt[3], 0) + ' g').join(' · ') : rw.uses.map(u => dShort(dates[u.i]) + ' ' + u.kn.toLowerCase()).join(' · ');
      const qty = rw.fid ? `${nf(raw, 0)} g ${['arroz', 'arroz_int', 'pasta_sg', 'quinoa', 'sarraceno', 'polenta'].includes(rw.fid) ? 'en seco' : 'crudo'} → ≈ ${nf(cooked, 0)} g cocinado` : `${rw.uses.length} ración(es)`;
      const dura = FRESH_DAY.includes(rw.fid) || shelf <= 1 ? 'Mejor el mismo día (si no, congela crudo en raciones)' : `Dura ${shelf} días en nevera (hasta ${dShort(addDays(dS, shelf))} ${isoDay(addDays(dS, shelf)).getDate()})${fz.length ? ' · <b>congela</b> lo de ' + fz.map(u => dShort(dates[u.i])).join(', ') : ''}`;
      h += `<div class="li" style="align-items:flex-start"><button data-act="shopTick" data-k="${esc(key)}" class="chk-btn ${on ? 'on' : ''}" style="width:36px;height:36px;border-radius:10px;flex:none">${on ? icon('check', 'sm') : '<b>' + (n + 1) + '</b>'}</button><div class="grow" style="${on ? 'opacity:.45' : ''}"><div class="t">Min ${x.st} · ${LANE_ICO[x.ln]} · ${esc(rw.label)}</div><div class="s"><b>${qty}</b> · ${x.tot} min</div><div class="s">${esc(rw.how.replace(/\.$/, ''))}.</div><div class="s">${dura}</div><div class="small faint">🥡 ${esc(porc)}</div></div></div>`;
    });
    h += `</div><div class="hint small" style="margin-top:8px">Orden: empieza por lo que más tarda (horno y olla) y haz mientras tanto lo de la sartén. Al terminar, deja enfriar 30 min antes de tapar y guarda en tápers de una ración con la fecha.</div></div>`;
  });
  return h + `<div class="small faint">Desayunos y meriendas se montan al momento. Los tiempos son aproximados.</div>`;
};
