/* v-onboard.js — alta guiada, objetivos calculados y restricciones alimentarias configurables */
const OB_GR = {
  nuts: ['almendras', 'nueces', 'anacardos', 'pistachos', 'cacahuete', 'cacahuetes', 'o_cacahuete_s'], egg: ['huevo', 'o_tortilla'], fish: ['salmon', 'merluza', 'atun', 'bacalao', 'dorada'], shellfish: ['gambas'], soy: ['tofu', 'soja_beb', 'soja_yog'],
  meat: ['pollo', 'pavo', 'pavo_fresco', 'ternera', 'cerdo_lomo', 'cerdo_solo', 'pollo_muslo', 'cordero', 'conejo', 'carne_cocido', 'bp_pilota_caldo', 'bp_contracuixa_pebre', 'caldo_cocido', 'o_jamon', 'o_chorizo', 'o_longaniza', 'o_hamburguesa'],
  animal: ['huevo', 'leche_sl', 'yogur_sl', 'kefir_sl', 'queso_sl', 'o_queso', 'miel', 'isopure_zero', 'o_tortilla', 'o_helado']
};
const OB_AVOID = [['gluten', 'Gluten'], ['lactose', 'Lactosa'], ['nuts', 'Frutos secos'], ['egg', 'Huevo'], ['fish', 'Pescado'], ['shellfish', 'Marisco'], ['soy', 'Soja'], ['chocolate', 'Chocolate']];
const obAvoid = () => S.settings.avoid || { gluten: 1, lactose: 1, chocolate: 1 };
function obBlocked(id) { const av = obAvoid(), d = S.settings.diet || 'omni'; const g = k => OB_GR[k].includes(id); return (av.nuts && g('nuts')) || (av.egg && g('egg')) || (av.fish && g('fish')) || (av.shellfish && g('shellfish')) || (av.soy && g('soy')) || ((d === 'veg' || d === 'vegan') && (g('meat') || g('fish') || g('shellfish'))) || (d === 'vegan' && g('animal')); }
const _ffOB = foodFlags;
foodFlags = function (f) {
  const av = obAvoid(), fl = f.flags || {}, o = [];
  if (av.gluten && fl.gluten) o.push('gluten'); if (av.lactose && fl.lactose) o.push('lactosa'); if (av.chocolate && fl.chocolate) o.push('chocolate');
  [['nuts', 'frutos secos'], ['egg', 'huevo'], ['fish', 'pescado'], ['shellfish', 'marisco'], ['soy', 'soja']].forEach(([k, n]) => { if (av[k] && (fl[k] || OB_GR[k].includes(f.id))) o.push(n); });
  const d = S.settings.diet || 'omni'; if ((d === 'veg' || d === 'vegan') && (OB_GR.meat.includes(f.id) || OB_GR.fish.includes(f.id) || OB_GR.shellfish.includes(f.id))) o.push('no vegetariano'); if (d === 'vegan' && OB_GR.animal.includes(f.id)) o.push('no vegano');
  return o;
};
/* cálculo de objetivos (Mifflin-St Jeor) */
function obCalc(w) {
  const male = w.sex === 'M', bmr = 10 * w.weight + 6.25 * w.height - 5 * w.age + (male ? 5 : -161), act = Math.min(1.725, 1.2 + 0.075 * w.days), tdee = bmr * act, warn = [];
  let goal = w.goal, rate = w.rate;
  const bmi = w.weight / (w.height / 100) ** 2;
  if (w.age < 18 && goal === 'lose') { goal = 'maintain'; warn.push('Siendo menor de 18 años no propongo déficit calórico: dejo mantenimiento. Habla con tu pediatra o médico.'); }
  if (goal === 'lose' && bmi < 20) { goal = 'maintain'; warn.push('Con tu IMC (' + nf(bmi, 1) + ') perder peso no es recomendable: dejo mantenimiento.'); }
  if (goal === 'lose') rate = Math.min(rate, w.weight * 0.01); if (goal === 'gain') rate = Math.min(rate, 0.5);
  let kcal = tdee + (goal === 'gain' ? rate * 7700 / 7 : goal === 'lose' ? -rate * 7700 / 7 : 0);
  const floor = male ? 1500 : 1200; if (kcal < floor) { kcal = floor; warn.push('He puesto un mínimo de ' + floor + ' kcal por seguridad.'); }
  kcal = Math.round(kcal / 50) * 50;
  const p = Math.round(w.weight * (goal === 'lose' ? 2.2 : goal === 'gain' ? 1.8 : 1.6)), f = Math.round(w.weight * (goal === 'lose' ? 0.8 : 1.0)), c = Math.max(0, Math.round((kcal - 4 * p - 9 * f) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), goal, rate, kcal, p, f, c, water: Math.round(w.weight * 35 / 100) * 100, warn, bmi };
}
function obApply(w) {
  const r = obCalc(w), s = S.settings, p = S.profile;
  if (w.name != null && String(w.name).trim()) p.name = String(w.name).trim(); if (w.nick != null && String(w.nick).trim()) p.nick = String(w.nick).trim(); p.sex = w.sex === 'M' ? 'Masculino' : 'Femenino'; p.age = w.age; p.height = w.height; p.startWeight = w.weight; p.goals = [w.target];
  { const mm = {}; Object.entries(w.m || {}).forEach(([k, v]) => { if (v != null && v > 0) mm[k] = v; }); const ex = S.body.find(b => b.date === today()); if (ex) Object.assign(ex, { weight: w.weight }, mm); else if (!weightLog().length || latestWeight() !== w.weight || Object.keys(mm).length) S.body.push({ id: uid(), date: today(), weight: w.weight, ...mm }); Store.touch('body'); }
  s.kcal = r.kcal; s.p = r.p; s.c = r.c; s.f = r.f; s.water = r.water; s.rateKg = r.rate; s.avoid = { ...w.avoid }; s.diet = w.diet;
  s.setup = { goal: r.goal, days: w.days, mins: w.mins, place: w.place, level: w.level, injuries: w.injuries || '' }; s.setupDone = true;
  const m = prefMap(), prev = s.autoDis || []; prev.forEach(id => { if (m[id] === 'dislike') delete m[id]; });
  const now = []; allFoods().forEach(f => { if (obBlocked(f.id)) { if (m[f.id] !== 'like') { m[f.id] = 'dislike'; now.push(f.id); } } }); s.autoDis = now;
  Store.touch('core'); return r;
}
const obDefault = () => { const p = S.profile, s = S.settings, su = s.setup || {}; return { step: 0, name: p.name || '', nick: p.nick || '', sex: p.sex === 'Femenino' ? 'F' : 'M', age: p.age || 30, height: p.height || 175, weight: latestWeight() || p.startWeight || 70, goal: su.goal || 'gain', target: (p.goals && p.goals[0]) || 75, rate: s.rateKg || 0.25, days: su.days || 4, mins: su.mins || 60, place: su.place || 'home', level: su.level || 'inter', diet: s.diet || 'omni', avoid: { ...obAvoid() }, injuries: su.injuries || '' }; };
function obOpen(force) {
  if (document.querySelector("#obBody")) return;
  const W = obDefault(), steps = ['Tú', 'Medidas', 'Objetivo', 'Entreno', 'Comida', 'Resumen'];
  const chip = (on, k, v, t) => `<button class="chip ${on ? 'on' : ''}" data-ob="${k}" data-v="${v}">${t}</button>`;
  const num = (k, l, u, min, max, step = 1) => `<div class="field" style="flex:1;min-width:90px"><label>${l}</label><input type="number" inputmode="decimal" data-obn="${k}" value="${W[k]}" min="${min}" max="${max}" step="${step}"><span class="small faint">${u}</span></div>`;
  const body = () => {
    const s = W.step; let h = `<div style="margin-bottom:10px">${typeof brandLogo === 'function' ? brandLogo(34) : ''}</div><div class="small faint" style="margin-bottom:6px">Paso ${s + 1} de ${steps.length} · ${steps[s]}</div><div style="height:4px;background:var(--card2);border-radius:4px;margin-bottom:12px"><div style="height:100%;width:${(s + 1) / steps.length * 100}%;background:var(--lime);border-radius:4px"></div></div>`;
    if (s === 0) h += `<h3>Cuéntame sobre ti</h3><div class="row wrap" style="gap:8px;margin-top:6px"><div class="field" style="flex:1;min-width:130px"><label>Nombre</label><input data-obt="name" value="${esc(W.name || '')}" maxlength="40" autocomplete="given-name"></div><div class="field" style="flex:1;min-width:130px"><label>Apodo (opcional)</label><input data-obt="nick" value="${esc(W.nick || '')}" maxlength="24"></div></div><div class="row wrap" style="gap:6px;margin:8px 0">${chip(W.sex === 'M', 'sex', 'M', 'Hombre')}${chip(W.sex === 'F', 'sex', 'F', 'Mujer')}</div><div class="row wrap" style="gap:8px">${num('age', 'Edad', 'años', 14, 90)}${num('height', 'Altura', 'cm', 120, 230)}${num('weight', 'Peso', 'kg', 30, 250, 0.1)}</div>`;
    if (s === 1) h += `<h3>Tus medidas</h3><p class="muted small" style="margin:6px 0">Opcionales, pero me ayudan a seguir tu evolución (músculo y grasa). Cintura y pecho en cm; las demás puedes dejarlas en blanco.</p><div class="row wrap" style="gap:8px">${[['waist', 'Cintura'], ['chest', 'Pecho'], ['hips', 'Cadera'], ['bicepR', 'Brazo'], ['thigh', 'Muslo'], ['fat', 'Grasa corporal %']].map(([k, l]) => `<div class="field" style="flex:1;min-width:90px"><label>${l}</label><input type="number" inputmode="decimal" data-obm="${k}" value="${W.m && W.m[k] != null ? W.m[k] : ''}" min="1" max="250" step="0.1"></div>`).join('')}</div>`;
    if (s === 2) h += `<h3>¿Qué quieres conseguir?</h3><div class="row wrap" style="gap:6px;margin:8px 0">${chip(W.goal === 'gain', 'goal', 'gain', 'Ganar músculo')}${chip(W.goal === 'lose', 'goal', 'lose', 'Perder grasa')}${chip(W.goal === 'maintain', 'goal', 'maintain', 'Mantener')}</div>${W.goal !== 'maintain' ? `<div class="row wrap" style="gap:8px">${num('target', 'Peso objetivo', 'kg', 30, 250, 0.5)}</div><div class="small muted" style="margin:8px 0 4px">Ritmo (kg por semana)</div><div class="row wrap" style="gap:6px">${[0.2, 0.25, 0.35, 0.5].map(r => chip(W.rate === r, 'rate', r, r)).join('')}</div><div class="small faint" style="margin-top:6px">Lo prudente es 0,2–0,35 kg/sem ganando y hasta el 1 % de tu peso perdiendo.</div>` : ''}`;
    if (s === 3) h += `<h3>Tu entrenamiento</h3><div class="small muted" style="margin:8px 0 4px">Días por semana</div><div class="row wrap" style="gap:6px">${[2, 3, 4, 5, 6].map(d => chip(W.days === d, 'days', d, d)).join('')}</div><div class="small muted" style="margin:10px 0 4px">Minutos por sesión</div><div class="row wrap" style="gap:6px">${[30, 45, 60, 90].map(d => chip(W.mins === d, 'mins', d, d)).join('')}</div><div class="small muted" style="margin:10px 0 4px">Dónde entrenas</div><div class="row wrap" style="gap:6px">${chip(W.place === 'home', 'place', 'home', 'En casa')}${chip(W.place === 'gym', 'place', 'gym', 'Gimnasio')}${chip(W.place === 'both', 'place', 'both', 'Ambos')}</div><div class="small muted" style="margin:10px 0 4px">Nivel</div><div class="row wrap" style="gap:6px">${chip(W.level === 'ini', 'level', 'ini', 'Principiante')}${chip(W.level === 'inter', 'level', 'inter', 'Intermedio')}${chip(W.level === 'adv', 'level', 'adv', 'Avanzado')}</div><div class="field" style="margin-top:10px"><label>Lesiones o molestias (opcional)</label><input data-obt="injuries" value="${esc(W.injuries)}" placeholder="Ej. rodilla derecha, hombro"></div>`;
    if (s === 4) h += `<h3>Tu alimentación</h3><div class="small muted" style="margin:8px 0 4px">Tipo de dieta</div><div class="row wrap" style="gap:6px">${chip(W.diet === 'omni', 'diet', 'omni', 'De todo')}${chip(W.diet === 'veg', 'diet', 'veg', 'Vegetariana')}${chip(W.diet === 'vegan', 'diet', 'vegan', 'Vegana')}</div><div class="small muted" style="margin:10px 0 4px">Evitar (alergias, intolerancias o no te gusta)</div><div class="row wrap" style="gap:6px">${OB_AVOID.map(([k, n]) => chip(!!W.avoid[k], 'av', k, n)).join('')}</div><div class="small faint" style="margin-top:8px">Esos alimentos no saldrán en tus menús ni sugerencias. Puedes cambiarlo cuando quieras.</div>`;
    if (s === 5) { const r = obCalc(W); h += `<h3>Tu plan inicial</h3><div class="card" style="margin:8px 0"><div class="num" style="font-size:32px">${kcalFmt(r.kcal)} <span class="small muted">kcal/día</span></div><div class="small muted">Proteína ${r.p} g · Hidratos ${r.c} g · Grasa ${r.f} g · Agua ${nf(r.water / 1000, 1)} L</div><div class="small faint" style="margin-top:6px">Gasto estimado ${kcalFmt(r.tdee)} kcal (metabolismo basal ${kcalFmt(r.bmr)}). ${r.goal === 'gain' ? 'Superávit de ' : r.goal === 'lose' ? 'Déficit de ' : 'Mantenimiento · '}${r.goal === 'maintain' ? '' : kcalFmt(Math.round(r.rate * 7700 / 7)) + ' kcal para ' + nf(r.rate, 2) + ' kg/sem'}.</div></div>${r.warn.map(x => `<div class="hint warn small">${esc(x)}</div>`).join('')}<div class="small faint">Son cálculos estándar orientativos. La app los ajustará sola con tu peso y tus comidas. No sustituyen a un médico o dietista.</div>`; }
    h += `<div class="row" style="gap:8px;margin-top:14px">${s > 0 ? '<button class="btn grow" data-obnav="-1">Atrás</button>' : ''}<button class="btn primary grow" data-obnav="1">${s === steps.length - 1 ? 'Aplicar y crear menús' : 'Siguiente'}</button></div>`; return h;
  };
  const m = openSheet('<div id="obBody"></div>', force ? { sticky: true, onClose: () => document.body.classList.remove('obf') } : {}), box = m.el.querySelector('#obBody'), draw = () => { box.innerHTML = body(); };
  if (force) { document.body.classList.add('obf'); const g = m.el.querySelector('.grab'); if (g) g.remove(); m.el.dataset.force = '1'; }
  draw();
  m.el.addEventListener('input', e => { const k = e.target.dataset.obn, t = e.target.dataset.obt, mk = e.target.dataset.obm; if (mk) { W.m = W.m || {}; W.m[mk] = e.target.value === '' ? null : +e.target.value; } if (k) W[k] = +e.target.value; if (t) W[t] = e.target.value; });
  m.el.addEventListener('click', async e => {
    const c = e.target.closest('[data-ob]'), n = e.target.closest('[data-obnav]');
    if (c) { const k = c.dataset.ob, v = c.dataset.v; if (k === 'av') W.avoid[v] = !W.avoid[v]; else W[k] = isNaN(+v) || k === 'sex' || k === 'goal' || k === 'diet' || k === 'place' || k === 'level' ? v : +v; draw(); }
    if (n) { const d = +n.dataset.obnav; if (d > 0 && W.step === 0 && !(W.age >= 14 && W.height >= 120 && W.weight >= 30)) { toast('Revisa edad, altura y peso', 'err'); return; } if (d > 0 && W.step === 5) { obApply(W); m.close(); toast('Plan guardado', 'ok'); render(); try { if (window.ACT.calGen) await ACT.calGen(); } catch (x) { } return; } W.step = Math.max(0, Math.min(5, W.step + d)); draw(); }
  });
}
ACT.obOpen = () => obOpen();
const _vProfOB = V.profile;
V.profile = function () { let h = _vProfOB.apply(this, arguments); const card = `<div class="card"><div class="ctitle"><h4>🧭 Asistente de configuración</h4></div><p class="muted small" style="margin-bottom:8px">Datos, objetivo, entreno y alimentación: recalcula tus calorías y macros y evita lo que no puedes comer.</p><button class="btn primary block" data-act="obOpen">${S.settings.setupDone ? 'Revisar mi configuración' : 'Empezar'}</button></div>`; const i = h.indexOf('<div class="card'); return i >= 0 ? h.slice(0, i) + card + h.slice(i) : h + card; };
/* alta automática solo para cuentas vacías */
const _renderOB = render; let _obShown = false;
render = function () { const r = _renderOB.apply(this, arguments); if (!_obShown && S && !(typeof sbOk === 'function' && sbOk()) && !S.settings.setupDone && !S.sessions.length && !Object.keys(S.food).length && !Object.keys(S.planner).length && !S.settings.gustosDone) { _obShown = true; setTimeout(obOpen, 400); } return r; };

{ const st = document.createElement('style'); st.textContent = 'body.obf > *:not(#overlay):not(script):not(style){visibility:hidden!important}body.obf .modal-wrap .back{background:var(--bg,#0b0b0c)!important;opacity:1!important;backdrop-filter:none!important}body.obf .sheet{padding-top:max(28px,env(safe-area-inset-top));max-height:100dvh;height:100dvh;border-radius:0;overflow:auto}'; document.head.appendChild(st); }
