/* v-insights.js — calorías adaptativas + revisión semanal, preparación para entrenar y micronutrientes */
const KCAL_KG = 7700;
const goalRate = () => S.settings.rateKg || 0.3;   // kg/semana objetivo
/* ---------- A) calorías adaptativas ---------- */
function adaptive(win = 21) {
  const t = today(), from = addDays(t, -(win - 1)), wl = weightLog().filter(x => x.date >= from && x.date <= t);
  const out = { ok: false, n: wl.length };
  if (wl.length < 4 || diffDays(wl[0].date, wl[wl.length - 1].date) < 7) { out.why = 'Necesito al menos 4 pesajes repartidos en 7 días o más.'; return out; }
  const x0 = isoDay(wl[0].date).getTime() / 864e5, pts = wl.map(w => [isoDay(w.date).getTime() / 864e5 - x0, w.weight]), n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
  const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0), slope = sxx ? pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / sxx : 0; // kg/día
  const first = wl[0].date, days = []; for (let d = first; d <= t; d = addDays(d, 1)) { const k = dayTotals(d).k; if (k >= 800) days.push(k); }
  out.slopeWeek = slope * 7; out.trendNow = my + slope * (pts[n - 1][0] - mx); out.days = days.length;
  if (days.length < 6) { out.why = 'Necesito al menos 6 días con comidas anotadas en ese periodo (tengo ' + days.length + ').'; return out; }
  out.intake = Math.round(days.reduce((a, b) => a + b, 0) / days.length); out.tdee = Math.round(out.intake - slope * KCAL_KG);
  out.target = Math.round((out.tdee + goalRate() / 7 * KCAL_KG) / 50) * 50; out.ok = true; return out;
}
function weekStats(off) { // off=0 últimos 7 días, 1 los 7 anteriores
  const t = today(), ds = Array.from({ length: 7 }, (_, i) => addDays(t, -(off * 7 + 6 - i))), tot = ds.map(d => dayTotals(d)), logged = tot.filter(x => x.k >= 800);
  const avg = f => logged.length ? Math.round(logged.reduce((a, x) => a + x[f], 0) / logged.length) : null;
  return { k: avg('k'), p: avg('p'), logged: logged.length, sess: S.sessions.filter(s => s.date >= ds[0] && s.date <= ds[6]).length, ds };
}
function reviewCard() {
  const A = adaptive(), W0 = weekStats(0), W1 = weekStats(1), st = S.settings, goal = currentGoal(), cur = latestWeight();
  const dl = (a, b, u = '') => a == null || b == null ? '' : ` <span class="faint">(${a - b >= 0 ? '+' : ''}${nf(a - b, 0)}${u} vs semana previa)</span>`;
  let h = `<div class="card"><div class="ctitle"><h4>🧭 Revisión semanal</h4></div>
  <div class="kv"><span>Calorías medias</span><b>${W0.k == null ? '—' : kcalFmt(W0.k)} <span class="faint">/ ${kcalFmt(st.kcal)}</span></b></div>${W0.k != null ? `<div class="small">${dl(W0.k, W1.k)}</div>` : ''}
  <div class="kv"><span>Proteína media</span><b>${W0.p == null ? '—' : W0.p + ' g'} <span class="faint">/ ${st.p} g</span></b></div>
  <div class="kv"><span>Días con comidas anotadas</span><b>${W0.logged} / 7</b></div>
  <div class="kv"><span>Entrenos</span><b>${W0.sess}</b></div>`;
  if (!A.ok) return h + `<div class="hint small" style="margin-top:10px">⚙️ <b>Calorías adaptativas:</b> ${esc(A.why)}</div></div>`;
  const sw = A.slopeWeek, diff = A.target - st.kcal, ok = Math.abs(diff) < 100;
  const eta = sw > 0.05 && goal > cur ? Math.ceil((goal - A.trendNow) / sw) : null;
  h += `<div class="hr"></div><div class="kv"><span>Tendencia de peso</span><b style="color:${sw > 0.05 ? 'var(--lime)' : 'var(--amber)'}">${sw >= 0 ? '+' : ''}${nf(sw, 2)} kg/sem</b></div>
  <div class="small faint">Objetivo: +${nf(goalRate(), 2)} kg/sem${eta ? ` · a este ritmo llegas a ${goal} kg en ≈ ${eta} semana(s)` : ''}</div>
  <div class="kv" style="margin-top:6px"><span>Gasto real estimado</span><b>${kcalFmt(A.tdee)} kcal</b></div>
  <div class="small faint">Calculado con ${A.days} días de comida y tu peso. Orientativo: mejora con constancia.</div>
  <div class="hint ${ok ? '' : 'warn'} small" style="margin-top:10px">${ok ? `✔ Tu objetivo de ${kcalFmt(st.kcal)} kcal encaja con tu ritmo.` : `Para subir ${nf(goalRate(), 2)} kg/sem te iría mejor <b>${kcalFmt(A.target)} kcal</b> (${diff > 0 ? '+' : ''}${diff} respecto a ahora).`}</div>
  ${ok ? '' : `<button class="btn primary block" style="margin-top:8px" data-act="adApply" data-k="${A.target}">Aplicar ${kcalFmt(A.target)} kcal</button>`}
  <div class="row" style="gap:6px;margin-top:8px;align-items:center"><span class="small muted grow">Ritmo objetivo</span>${[0.2, 0.3, 0.4, 0.5].map(r => `<button class="btn sm ${goalRate() === r ? 'primary' : 'ghost'}" data-act="adRate" data-r="${r}">${r}</button>`).join('')}</div>`;
  return h + '</div>';
}
ACT.adRate = el => { S.settings.rateKg = +el.dataset.r; Store.touch('core'); render(); };
ACT.adApply = el => {
  const k = +el.dataset.k, s = S.settings, p = s.p, f = s.f; s.kcal = k; s.c = Math.max(0, Math.round((k - 4 * p - 9 * f) / 4)); Store.touch('core'); toast('Nuevo objetivo: ' + kcalFmt(k) + ' kcal · ' + s.c + ' g de hidratos', 'ok'); render();
};
/* ---------- B) preparación para entrenar ---------- */
function readiness() {
  const t = today(), r = ((S.daily[t] || {}).rec) || ((S.daily[addDays(t, -1)] || {}).rec) || null; if (!r) return null;
  const v = [r.sleepQ, r.energy, r.fatigue != null ? 6 - r.fatigue : null, r.stress != null ? 6 - r.stress : null, r.motivation].filter(x => x != null); if (!v.length) return null;
  let sc = (v.reduce((a, b) => a + b, 0) / v.length - 1) / 4 * 100; if (r.sleep != null) sc += r.sleep >= 7.5 ? 5 : r.sleep < 6 ? -10 : 0;
  const y = S.sessions.filter(s => s.date === addDays(t, -1)).reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.sets.filter(x => x.done).length, 0), 0); if (y > 20) sc -= 8;
  sc = Math.max(0, Math.min(100, Math.round(sc))); const today_ = (S.daily[t] || {}).rec;
  return { sc, fresh: !!today_, y };
}
function readyCard() {
  const R = readiness();
  if (!R) return `<div class="card"><div class="row sb"><b>⚡ ¿Cómo vienes hoy?</b><button class="btn sm primary" data-act="recForm">Check-in 30 s</button></div><div class="small muted" style="margin-top:6px">Sueño, energía y fatiga → te digo cómo conviene entrenar hoy.</div></div>`;
  const [c, tx, tip] = R.sc >= 70 ? ['var(--lime)', 'Listo para apretar', 'Entrena según el plan y busca subir carga o repeticiones.'] : R.sc >= 45 ? ['var(--amber)', 'Normal, sin heroicidades', 'Haz el plan pero deja 1 repetición más en reserva (RIR +1) o quita una serie por ejercicio.'] : ['var(--red,#ff6b6b)', 'Hoy conviene ir suave', 'Reduce el volumen a la mitad o haz movilidad y paseo. Prioriza comer y dormir.'];
  return `<div class="card"><div class="row sb"><b>⚡ Preparación para entrenar</b><button class="btn sm ghost" data-act="recForm">${R.fresh ? 'Editar' : 'Actualizar'}</button></div><div class="row" style="gap:12px;align-items:center;margin-top:8px"><div class="num" style="font-size:34px;color:${c}">${R.sc}</div><div><b>${tx}</b><div class="small muted">${tip}</div></div></div>${R.fresh ? '' : '<div class="small faint" style="margin-top:6px">Basado en tu último check-in (ayer). Actualízalo para afinar.</div>'}</div>`;
}
/* ---------- C) micronutrientes ---------- */
/* por 100 g de alimento tal como se anota: [fibra g, calcio mg, hierro mg, magnesio mg, potasio mg] — valores medios orientativos */
const MICRO = { huevo: [0, 56, 1.8, 12, 138], pollo: [0, 5, .4, 28, 330], pavo: [0, 10, .7, 29, 320], pavo_fresco: [0, 10, .7, 29, 320], salmon: [0, 12, .3, 27, 363], merluza: [0, 14, .3, 26, 340], atun: [0, 10, 1.4, 30, 250], ternera: [0, 5, 2.6, 22, 330], tofu: [1, 350, 2.7, 58, 120], lentejas: [7.9, 19, 3.3, 36, 369], garbanzos: [7.6, 49, 2.9, 48, 291], arroz: [.4, 9, .8, 25, 115], arroz_coc: [.4, 10, .2, 12, 35], arroz_int: [3.5, 23, 1.5, 143, 223], avena: [10, 54, 4.7, 177, 429], pan_sg: [3, 70, 1.2, 25, 150], pasta_sg: [3, 10, 1, 40, 200], quinoa: [7, 47, 4.6, 197, 563], tortitas: [2.2, 10, 1.2, 80, 100], patata: [2.2, 12, .8, 23, 421], boniato: [3, 30, .6, 25, 337], platano: [2.6, 5, .3, 27, 358], manzana: [2.4, 6, .1, 5, 107], naranja: [2.4, 40, .1, 10, 181], datiles: [8, 39, 1, 54, 656], verduras: [3, 30, .8, 18, 250], brocoli: [2.6, 47, .7, 21, 316], aguacate: [6.7, 12, .6, 29, 485], cacahuete: [6, 49, 1.7, 154, 649], almendras: [12.5, 269, 3.7, 270, 733], nueces: [6.7, 98, 2.9, 158, 441], soja_beb: [.6, 120, .4, 15, 120], soja_yog: [1, 120, .4, 20, 120], leche_sl: [0, 120, 0, 11, 150], prot_veg: [4, 100, 7, 60, 300], miel: [0, 6, .4, 2, 52], aceitunas: [3.3, 88, 3.3, 11, 42], o_olivas: [3.3, 88, 3.3, 11, 42], alubias: [6.3, 90, 2.5, 63, 307], sarraceno: [10, 18, 2.2, 231, 460], polenta: [7, 7, 2.7, 127, 287], tortilla_maiz: [5, 80, 1.2, 60, 190], pera: [3.1, 9, .2, 7, 116], uvas: [.9, 10, .4, 7, 191], fresas: [2, 16, .4, 13, 153], kiwi: [3, 34, .3, 17, 312], mandarina: [1.8, 37, .2, 12, 166], pina: [1.4, 13, .3, 12, 109], melon: [.9, 9, .2, 12, 267], mango: [1.6, 11, .2, 10, 168], pasas: [3.7, 50, 1.9, 32, 749], judias_v: [2.7, 37, 1, 25, 211], espinacas: [2.2, 99, 2.7, 79, 558], calabacin: [1, 16, .4, 18, 261], champi: [1, 3, .5, 9, 318], pimiento: [2.1, 7, .4, 12, 211], coliflor: [2, 22, .4, 15, 299], berenjena: [3, 9, .2, 14, 229], tomate: [1.2, 10, .3, 11, 237], lechuga: [1.3, 36, .9, 13, 194], yogur_sl: [0, 120, .1, 12, 155], kefir_sl: [0, 120, .1, 12, 150], queso_sl: [0, 700, .3, 30, 100], anacardos: [3.3, 37, 6.7, 292, 660], pistachos: [10, 105, 3.9, 121, 1025], cacahuetes: [8.5, 92, 4.6, 168, 705], pipas: [8.6, 78, 5.2, 325, 645], bacalao: [0, 16, .4, 32, 413], dorada: [0, 20, .5, 28, 350], gambas: [0, 70, .5, 35, 180], cerdo_lomo: [0, 5, .8, 24, 350], cerdo_solo: [0, 6, 1.2, 28, 380], pollo_muslo: [0, 9, .9, 21, 230], cordero: [0, 10, 1.7, 22, 290], conejo: [0, 11, 1.5, 25, 350], puerro: [1.8, 59, 2.1, 28, 180], calabaza: [.5, 21, .8, 12, 340], cebolla: [1.7, 23, .2, 10, 146], zanahoria: [2.8, 33, .3, 12, 320], carne_cocido: [0, 10, 2.5, 18, 250], verd_cocido: [2, 20, .6, 14, 250] };
const MICRO_N = [['Fibra', 'g', 30, 'tu intestino y la saciedad'], ['Calcio', 'mg', 1000, 'huesos (sin lácteos cuesta llegar)'], ['Hierro', 'mg', 10, 'energía y sangre'], ['Magnesio', 'mg', 400, 'músculo y sueño'], ['Potasio', 'mg', 3500, 'músculo y tensión']];
function microDay(d) {
  const ent = (S.food[d] || []), src = ent.length ? 'comido' : 'plan', items = ent.length ? ent.map(e => ({ fid: e.fid, g: e.g })) : MEALS.flatMap(([k]) => plannerItems(d, k).map(i => ({ fid: i.fid, g: i.g })));
  const fm = foodMapNow(), tot = [0, 0, 0, 0, 0]; let kAll = 0, kCov = 0;
  items.forEach(i => { const f = fm[i.fid]; if (!f) return; const k = f.k * i.g / 100; kAll += k; const m = MICRO[i.fid]; if (m) { kCov += k; m.forEach((v, j) => tot[j] += v * i.g / 100); } });
  return { tot, src, cov: kAll ? kCov / kAll : 0, kAll };
}
function nMicros() {
  const d = UI.microD || today(), D = microDay(d), days = Array.from({ length: 7 }, (_, i) => addDays(today(), -i)).map(microDay).filter(x => x.src === 'comido' && x.kAll > 800);
  const avg = j => days.length ? days.reduce((a, x) => a + x.tot[j], 0) / days.length : null;
  let h = `<div class="small muted" style="margin-bottom:8px">Valores orientativos a partir de datos medios por alimento (${D.src === 'comido' ? 'lo que has comido' : 'tu menú planificado'} de ${d === today() ? 'hoy' : fmtDate(d)}). Cubren el ${Math.round(D.cov * 100)} % de las calorías; el resto no tiene dato.</div><div class="card">`;
  MICRO_N.forEach(([n, u, T], j) => { const v = D.tot[j], p = Math.min(v / T, 1.25), col = p >= .8 ? 'var(--lime)' : p >= .5 ? 'var(--amber)' : 'var(--red,#ff6b6b)', a = avg(j);
    h += `<div style="margin:10px 0"><div class="row sb"><b>${n}</b><span class="small"><b>${nf(v, v < 10 ? 1 : 0)}</b> / ${T} ${u} · ${Math.round(v / T * 100)} %</span></div><div style="height:8px;border-radius:6px;background:var(--card2);overflow:hidden;margin-top:4px"><div style="height:100%;width:${Math.min(100, p * 100 / 1.25 * 1.25)}%;background:${col}"></div></div><div class="small faint">${a == null ? 'Sin media de 7 días todavía' : 'Media 7 días: ' + nf(a, a < 10 ? 1 : 0) + ' ' + u + ' (' + Math.round(a / T * 100) + ' %)'}</div></div>`; });
  h += `</div>`;
  const low = MICRO_N.map((m, j) => ({ j, m, p: D.tot[j] / m[2] })).sort((a, b) => a.p - b.p)[0], fm = foodMapNow();
  if (D.kAll > 300 && low.p < .8) { const best = Object.keys(MICRO).map(id => ({ f: fm[id], v: MICRO[id][low.j] })).filter(x => x.f && fitOk(x.f) && x.f.k > 0 && !/Fuera/.test(x.f.cat)).map(x => ({ ...x, d: x.v / Math.max(x.f.k, 20) })).sort((a, b) => b.d - a.d).slice(0, 4); h += `<div class="card"><h4>Cómo subir ${low.m[0].toLowerCase()}</h4><div class="small muted">Tu punto más flojo hoy (${Math.round(low.p * 100)} %). Opciones sin gluten ni lactosa y a tu gusto:</div><div class="list" style="margin-top:6px">${best.map(b => `<div class="li"><div class="grow"><div class="t">${esc(b.f.n.replace(/ \(.*\)/, ''))}</div><div class="s">${nf(b.v, 0)} ${low.m[1]} por 100 g</div></div></div>`).join('')}</div></div>`; }
  return h + `<div class="small faint">Objetivos de referencia para un adulto (aprox.). No sustituyen el criterio de un profesional. Alimentos sin dato (platos fuera de dieta, suplementos, bebidas) no suman.</div>`;
}
/* ---------- cableado ---------- */
const _pBodyI = pBody;
pBody = function () { let c = ''; try { c = reviewCard(); } catch (e) { console.error(e); } return c + _pBodyI(); };
const _homeI = V.home;
V.home = function () {
  const h = _homeI(), mk = 'Tus indicadores', i = h.indexOf(mk); if (i < 0) return h; const j = h.lastIndexOf('<div class="card', i); if (j < 0) return h;
  let c = ''; try { c = readyCard() + reviewCard(); } catch (e) { console.error(e); } return h.slice(0, j) + c + h.slice(j);
};
const _V10 = V.nutri;
V.nutri = function () { if (UI.sub.nutri === 'micros') return `<div class="screen"><div class="head"><div><div class="sub">Vitaminas y minerales clave</div><h1>Micronutrientes</h1></div></div><button class="btn sm" data-act="sub" data-k="nutri" data-s="mas" style="margin-bottom:12px">${icon('chevl', 'sm')} Volver</button>${nMicros()}</div>`; return _V10(); };
(() => { MAS.unshift(['micros', '🧪 Micronutrientes', 'Fibra, calcio, hierro, magnesio y potasio del día']); })();
