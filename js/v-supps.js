/* v-supps.js — Suplementos: foto de la etiqueta → plan personalizado (cuándo y cómo tomarlos) + avisos de seguridad + registro diario.
   Usa la misma lista que el resto de la app (S.settings.supps) y el mismo check diario (daily.supps[id]). */

const SP_KIND = { proteina: 'Proteína', creatina: 'Creatina', vitamina: 'Vitaminas', mineral: 'Minerales', preentreno: 'Preentreno / cafeína', aminoacidos: 'Aminoácidos', omega3: 'Omega-3', herbal: 'Extractos de plantas', otro: 'Otro' };
const SP_SLOT = { despertar: ['Al despertar', 0], desayuno: ['Con el desayuno', 1], media_manana: ['A media mañana', 2], comida: ['Con la comida', 3], pre: ['Antes de entrenar', 4], post: ['Después de entrenar', 5], merienda: ['En la merienda', 6], cena: ['Con la cena', 7], antes_dormir: ['Antes de dormir', 8] };
const SP_DAYS = { todos: 'Todos los días', entreno: 'Solo días de entreno', descanso: 'Solo días de descanso' };
const spList = () => S.settings.supps || (S.settings.supps = []);
const spN = x => { x = parseFloat(String(x).replace(',', '.')); return isFinite(x) ? x : 0; };
const spClean = (t, n = 200) => String(t == null ? '' : t).replace(/[<>]/g, '').trim().slice(0, n);

/* ---------- datos de la persona para personalizar ---------- */
function spUsualHour() {
  try { const h = (S.sessions || []).filter(s => s.startedAt).slice(-30).map(s => new Date(s.startedAt).getHours()).sort((a, b) => a - b); if (h.length >= 5) return h[Math.floor(h.length / 2)]; } catch (e) { }
  return null;
}
function spTrainDays() {
  const nm = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'], out = [];
  try { for (let i = 0; i < 7; i++) { const d = addDays(today(), i); if (plannedFor(d).length) { const w = (new Date(d + 'T12:00:00').getDay() + 6) % 7; if (!out.includes(nm[w])) out.push(nm[w]); } } } catch (e) { }
  return out;
}
function spIsTrainDay(d) { try { return plannedFor(d || today()).length > 0; } catch (e) { return false; } }
function spProfile() {
  const p = S.profile || {}, su = S.settings.setup || {}, av = (typeof obAvoid === 'function' ? obAvoid() : {}) || {};
  const w = (typeof latestWeight === 'function' && latestWeight()) || p.startWeight || null;
  const goal = { gain: 'ganar músculo', lose: 'perder grasa', maintain: 'mantener' }[su.goal] || 'mejorar su forma física';
  const h = spUsualHour();
  return { sex: p.sex === 'Femenino' ? 'mujer' : 'hombre', age: p.age || null, height: p.height || null, weight: w, goal, goalKey: su.goal || '', level: su.level || '', kcal: S.settings.kcal, prot: S.settings.p,
    avoid: Object.keys(av).filter(k => av[k]).map(k => ({ gluten: 'gluten', lactose: 'lactosa', chocolate: 'chocolate' }[k] || k)), trainDays: spTrainDays(), hour: h };
}
function spSig() { const p = spProfile(); return JSON.stringify([p.goalKey, Math.round((p.weight || 0) / 2), p.trainDays.join(','), p.hour, spList().map(s => [s.id, s.dose, (s.ing || []).length].join(':')).join('|')]); }

/* ---------- cantidades diarias y avisos de seguridad ---------- */
const SP_UL = { zinc: ['Zinc', 25, 'mg'], vitD: ['Vitamina D', 100, 'µg'], b6: ['Vitamina B6', 12, 'mg'], selenio: ['Selenio', 300, 'µg'], magnesio: ['Magnesio (suplementos)', 250, 'mg'], cafeina: ['Cafeína', 400, 'mg'] };
function spKey(n) {
  n = String(n).toLowerCase();
  if (/zinc/.test(n)) return 'zinc'; if (/vitamina d|vitamin d|colecalciferol|cholecalciferol|\bd3\b/.test(n)) return 'vitD'; if (/b6|piridox|pyridox/.test(n)) return 'b6';
  if (/selen/.test(n)) return 'selenio'; if (/magnes/.test(n)) return 'magnesio'; if (/cafe[ií]na|caffeine/.test(n)) return 'cafeina'; return null;
}
function spToUnit(a, u, want) {
  u = String(u || '').toLowerCase().replace('μ', 'µ').replace('mcg', 'µg').replace('ug', 'µg');
  if (u === 'ui' || u === 'iu') return want === 'µg' ? a / 40 : a; if (u === want) return a;
  if (u === 'g' && want === 'mg') return a * 1000; if (u === 'mg' && want === 'µg') return a * 1000; if (u === 'µg' && want === 'mg') return a / 1000; return a;
}
function spTotals() {
  const t = {}; spList().forEach(s => {
    (s.ing || []).forEach(i => { const k = spKey(i.n); if (!k) return; t[k] = (t[k] || 0) + spToUnit(+i.a || 0, i.u, SP_UL[k][2]); });
    if (+s.caff && !(s.ing || []).some(i => spKey(i.n) === 'cafeina')) t.cafeina = (t.cafeina || 0) + (+s.caff);
  }); return t;
}
function spAlerts() {
  const out = [], t = spTotals(), p = spProfile();
  Object.keys(t).forEach(k => { const [n, ul, u] = SP_UL[k], v = t[k]; if (v > ul) out.push({ lv: 'red', t: `${n}: ${nf(v, 1)} ${u}/día en total, por encima del límite superior de referencia (${ul} ${u})`, d: 'Revisa si tomas más de un producto con lo mismo y habla con tu médico o farmacéutico.' }); else if (v > ul * 0.8) out.push({ lv: 'amber', t: `${n}: ${nf(v, 1)} ${u}/día, cerca del límite (${ul} ${u})`, d: 'Ojo si añades otro producto con lo mismo.' }); });
  const av = (typeof obAvoid === 'function' ? obAvoid() : {}) || {};
  spList().forEach(s => { const f = s.flags || {}; [['gluten', 'gluten'], ['lactose', 'lactosa'], ['chocolate', 'chocolate']].forEach(([k, n]) => { if (av[k] && f[k]) out.push({ lv: 'red', t: `${s.name} contiene ${n}`, d: 'Lo has marcado como algo que evitas.' }); }); });
  if (p.age && p.age < 18) out.push({ lv: 'red', t: 'Eres menor de 18 años', d: 'Creatina, preentrenos y extractos de plantas no se recomiendan sin indicación de un médico.' });
  return out;
}

/* ---------- plan de respaldo por reglas (funciona sin IA) ---------- */
function spRulePlan(s) {
  const nm = (s.name + ' ' + (s.ing || []).map(i => i.n).join(' ')).toLowerCase(), k = s.kind || 'otro', p = spProfile();
  const P = (slot, days, why, tip, caution, ev) => ({ slot, days, dose: s.dose || 'Según la etiqueta', why, tip, caution: caution || '', ev: ev || 'media', rule: true });
  if (k === 'creatina' || /creatina|creatine/.test(nm)) return P('comida', 'todos', 'Aumenta la fuerza y ayuda a ganar masa muscular. Funciona por acumulación, no hace falta tomarla justo antes de entrenar.', 'Una vez al día, mejor con una comida y bebiendo agua. También en días de descanso.', '', 'alta');
  if (k === 'proteina' || /prote[ií]na|protein/.test(nm)) return P('post', 'todos', `Sirve para llegar a tu objetivo de proteína (${p.prot || '—'} g al día). No es obligatoria si ya llegas con la comida.`, 'Después de entrenar o en cualquier comida donde te falte proteína.', '', 'alta');
  if (k === 'preentreno' || /cafe[ií]na|caffeine|pre-?workout|preentreno/.test(nm)) return P('pre', 'entreno', 'La cafeína mejora el rendimiento y la percepción de esfuerzo.', 'De 30 a 45 minutos antes de entrenar. No la tomes después de media tarde, porque empeora el sueño.', 'Máximo 400 mg de cafeína al día entre todo lo que tomes.', 'alta');
  if (k === 'omega3' || /omega|epa|dha/.test(nm)) return P('comida', 'todos', 'Aporta grasas omega-3, útiles si comes poco pescado azul.', 'Con una comida que lleve algo de grasa para absorberlo mejor.', '', 'media');
  if (/vitamina d|vitamin d|colecalciferol/.test(nm) && (s.ing || []).length <= 2) return P('comida', 'todos', 'Útil si tomas poco el sol o un análisis te lo ha indicado.', 'Con la comida más grasa del día.', 'Más de 100 µg/día en total no es recomendable.', 'media');
  if (/magnes/.test(nm) && (s.ing || []).length <= 2) return P('antes_dormir', 'todos', 'Puede ayudar al descanso y a los calambres si estás bajo de magnesio.', 'Por la noche con un poco de agua.', '', 'media');
  if (k === 'mineral' || k === 'vitamina' || /zinc|vitamina|vitamin/.test(nm)) return P('cena', 'todos', 'Cubre posibles carencias de la dieta.', 'Con comida. Si lleva zinc o hierro, aléjalo del café y de los lácteos o suplementos de calcio.', 'Tomar de más no da más beneficio.', 'media');
  if (k === 'herbal' || /extracto|extract|ecdister|fenogre|tribulus|ashwagandha|ginseng|palmetto|ortiga|nettle/.test(nm)) return P('desayuno', 'todos', 'Extractos de plantas con evidencia limitada o desigual en personas sanas.', 'Sigue la forma de tomarlo que pone la etiqueta y no lo des por imprescindible: lo que más cuenta es entreno, comida y sueño.', 'Consulta con tu médico si tomas medicación o tienes alguna condición de salud.', 'baja');
  return P('comida', 'todos', 'Sigue la indicación de la etiqueta.', 'Tómalo con comida si te sienta mejor.', '', 'media');
}
const spPlanOf = s => { const pl = (S.settings.suppPlan || {}).byId || {}; return pl[s.id] || spRulePlan(s); };

/* ---------- plan con IA ---------- */
async function spAiPlan() {
  const list = spList(); if (!list.length) throw new Error('Añade primero algún suplemento');
  const sample = await aiSample(); if (!sample) throw new Error((typeof sbOk === 'function' && sbOk()) ? 'Entra en tu cuenta para usar la IA' : 'La IA solo está disponible con cuenta');
  const p = spProfile();
  const who = `${p.sex}${p.age ? ', ' + p.age + ' años' : ''}${p.height ? ', ' + p.height + ' cm' : ''}${p.weight ? ', ' + p.weight + ' kg' : ''}, objetivo: ${p.goal}${p.level ? ', nivel ' + p.level : ''}`;
  const items = list.map(s => ({ id: s.id, nombre: s.name, tipo: s.kind || 'otro', como_lo_indica_la_etiqueta: s.dose || '', por_dia: (s.ing || []).map(i => `${i.n} ${i.a} ${i.u}`).join('; ') }));
  const prompt = `Eres un nutricionista deportivo prudente y honesto. Persona: ${who}. Objetivo diario: ${p.kcal} kcal y ${p.prot} g de proteína. Evita: ${p.avoid.join(', ') || 'nada'}. Entrena ${p.trainDays.length ? p.trainDays.join(', ') : 'sin días fijos'}${p.hour != null ? ' y suele hacerlo sobre las ' + p.hour + ':00' : ''}.
Suplementos que tiene (cantidades por día según la etiqueta): ${JSON.stringify(items)}.
Decide CUÁNDO y CÓMO tomar cada uno. Devuelve SOLO este JSON: {"summary":"2 frases con la idea general","items":[{"id":"…","slot":"…","days":"todos|entreno|descanso","dose":"cantidad concreta","why":"1 frase ligada a SU objetivo","tip":"cómo tomarlo","caution":"aviso o vacío","evidence":"alta|media|baja"}],"warnings":["avisos de solapes o interacciones"]}.
Reglas: slot ∈ [${Object.keys(SP_SLOT).join(', ')}]; usa SOLO los ids dados; no superes la dosis de la etiqueta; evidence según la evidencia científica real (creatina, proteína y cafeína = alta; extractos de plantas como ecdisterona, fenogreco, saw palmetto, ortiga, ginseng, tribulus = baja, y dilo con claridad sin prometer efectos); si hay zinc, vitamina D, B6, magnesio o cafeína repetidos en varios productos, avísalo en warnings; no diagnostiques; ante medicación, embarazo, lesión o enfermedad, recomienda consultar a un médico. Textos cortos y en español.`;
  const o = await sample.json(prompt, { modelTier: 'default', cache: false });
  const ids = new Set(list.map(s => s.id)), byId = {};
  (Array.isArray(o.items) ? o.items : []).forEach(x => { if (!x || !ids.has(x.id)) return; byId[x.id] = { slot: SP_SLOT[x.slot] ? x.slot : 'comida', days: SP_DAYS[x.days] ? x.days : 'todos', dose: spClean(x.dose, 120), why: spClean(x.why, 240), tip: spClean(x.tip, 240), caution: spClean(x.caution, 240), ev: ['alta', 'media', 'baja'].includes(x.evidence) ? x.evidence : 'media' }; });
  if (!Object.keys(byId).length) throw new Error('La IA no devolvió un plan válido');
  S.settings.suppPlan = { at: Date.now(), sig: spSig(), byId, summary: spClean(o.summary, 400), warnings: (Array.isArray(o.warnings) ? o.warnings : []).slice(0, 6).map(w => spClean(w, 260)).filter(Boolean) };
  Store.touch('core'); return S.settings.suppPlan;
}

/* ---------- pantalla ---------- */
const spSlotTxt = (pl, h) => { const base = (SP_SLOT[pl.slot] || SP_SLOT.comida)[0]; if (pl.slot === 'pre' && h != null) return `${base} (sobre las ${h - 1}:15)`; if (pl.slot === 'post' && h != null) return `${base} (sobre las ${h + 1}:15)`; return base; };
const spEv = e => ({ alta: ['🟢', 'Evidencia sólida'], media: ['🟡', 'Evidencia moderada'], baja: ['🔴', 'Evidencia limitada'] }[e] || ['🟡', '']);

function spBody() {
  const list = spList(), p = spProfile(), plan = S.settings.suppPlan || {}, hasAi = !!plan.at, stale = hasAi && plan.sig !== spSig();
  const t = today(), dl = dailyOf(t), tr = spIsTrainDay(t);
  let h = '';
  if (!list.length) h += `<div class="card"><h4>Tus suplementos</h4><p class="small muted">Haz una foto de la etiqueta de cada suplemento que tengas. Leo los ingredientes y, con tu objetivo, tus entrenos y tu dieta, te digo cuándo y cómo tomarlo.</p></div>`;
  h += `<div class="row wrap" style="gap:8px;margin-bottom:12px"><button class="btn primary" data-act="suppAdd">📷 Añadir con foto</button><button class="btn" data-act="suppDb">🔎 Buscar en base de datos</button><button class="btn" data-act="suppManual">✍️ A mano</button>${list.length ? `<button class="btn ${stale || !hasAi ? 'primary' : ''}" data-act="suppPlanRun">🧠 ${hasAi ? 'Recalcular plan' : 'Calcular mi plan'}</button>` : ''}</div>`;
  if (stale) h += `<div class="hint small" style="margin-bottom:10px">Tus datos o tus suplementos han cambiado desde el último plan: conviene recalcularlo.</div>`;
  const al = spAlerts(); if (al.length) h += al.map(a => `<div class="hint ${a.lv === 'red' ? 'warn' : ''}" style="margin-bottom:8px"><b>${a.lv === 'red' ? '⚠️' : '👀'} ${esc(a.t)}</b><div class="small">${esc(a.d)}</div></div>`).join('');
  if (plan.warnings && plan.warnings.length) h += `<div class="hint small" style="margin-bottom:10px">${plan.warnings.map(w => '• ' + esc(w)).join('<br>')}</div>`;
  if (list.length) {
    const today_ = list.filter(s => { const d = spPlanOf(s).days; return d === 'todos' || (d === 'entreno' && tr) || (d === 'descanso' && !tr); }).sort((a, b) => ((SP_SLOT[spPlanOf(a).slot] || [0, 3])[1]) - ((SP_SLOT[spPlanOf(b).slot] || [0, 3])[1]));
    h += `<div class="card"><div class="ctitle"><h4>${icon('pill', 'sm')} Hoy · ${tr ? 'día de entreno' : 'día de descanso'}</h4></div>${plan.summary ? `<p class="small muted" style="margin:0 0 8px">${esc(plan.summary)}</p>` : ''}${today_.length ? today_.map(s => { const pl = spPlanOf(s), on = !!(dl.supps && dl.supps[s.id]); return `<button class="li" style="width:100%;text-align:left" data-act="supp" data-id="${esc(s.id)}" data-date="${t}"><div class="grow"><div class="t">${on ? '✅' : '⬜'} ${esc(s.name)}</div><div class="s">${esc(spSlotTxt(pl, p.hour))} · ${esc(pl.dose || s.dose || '')}</div></div></button>`; }).join('') : '<p class="small muted">Hoy no toca ninguno.</p>'}</div>`;
    h += `<div class="card"><div class="ctitle"><h4>Mis suplementos (${list.length})</h4></div>${list.map((s, i) => { const pl = spPlanOf(s), [ei, et] = spEv(pl.ev); return `<div style="padding:12px 0;${i ? 'border-top:1px solid var(--line)' : ''}">
      <div class="row sb"><div><b>${esc(s.name)}</b>${s.brand ? ` <span class="muted small">· ${esc(s.brand)}</span>` : ''}</div><div class="row" style="gap:4px"><button class="ibtn sm" data-act="suppEdit" data-i="${i}" aria-label="Editar">${icon('edit', 'sm')}</button><button class="ibtn sm" data-act="suppDel" data-i="${i}" aria-label="Quitar">${icon('trash', 'sm')}</button></div></div>
      <div class="small muted" style="margin:2px 0 6px">${esc(SP_KIND[s.kind] || 'Suplemento')}${s.dose ? ' · Etiqueta: ' + esc(s.dose) : ''}</div>
      <div class="small" style="line-height:1.55"><b>Cuándo:</b> ${esc(spSlotTxt(pl, p.hour))} · ${esc(SP_DAYS[pl.days] || SP_DAYS.todos)}<br><b>Cuánto:</b> ${esc(pl.dose || s.dose || 'Según la etiqueta')}<br>${pl.why ? `<b>Para qué:</b> ${esc(pl.why)}<br>` : ''}${pl.tip ? `<b>Cómo:</b> ${esc(pl.tip)}<br>` : ''}${pl.caution ? `<span class="amber"><b>Ojo:</b> ${esc(pl.caution)}</span><br>` : ''}<span class="muted">${ei} ${et}${pl.rule ? ' · plan básico (pulsa «Calcular mi plan» para personalizarlo)' : ''}</span></div>
      ${(s.ing || []).length ? `<details style="margin-top:6px"><summary class="small muted">Ingredientes por día</summary><div class="small muted" style="margin-top:4px">${s.ing.map(x => `${esc(x.n)}: ${esc(String(x.a))} ${esc(x.u)}`).join('<br>')}</div></details>` : ''}</div>`; }).join('')}</div>`;
  }
  h += `<p class="small faint" style="margin-top:12px">Esto es orientación general, no un consejo médico. Los suplementos complementan una buena dieta, un buen entreno y un buen sueño; no los sustituyen. Si estás embarazada, tomas medicación o tienes alguna enfermedad, consulta antes con tu médico o farmacéutico.</p>`;
  return h;
}

const _vNutSp = V.nutri;
V.nutri = function () {
  if (UI.sub.nutri !== 'supps') return _vNutSp.apply(this, arguments);
  return `<div class="screen"><div class="head"><div><div class="sub">Cuándo y cómo tomarlos</div><h1>Suplementos</h1></div></div><button class="btn sm" data-act="sub" data-k="nutri" data-s="mas" style="margin-bottom:12px">${icon('chevl', 'sm')} Volver</button>${spBody()}</div>`;
};
if (typeof MAS !== 'undefined' && !MAS.some(m => m[0] === 'supps')) MAS.splice(Math.min(3, MAS.length), 0, ['supps', 'Suplementos', 'Haz foto a la etiqueta y te digo cuándo y cómo tomarlos']);
ACT.suppsOpen = () => ACT.tab({ dataset: { t: 'nutri', s: 'supps' } });

/* ---------- añadir / editar ---------- */
const spIngTxt = ing => (ing || []).map(i => `${i.n} ${i.a} ${i.u}`).join('\n');
function spParseIng(txt) {
  return String(txt || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^(.+?)\s+([\d.,]+)\s*(mg|µg|μg|ug|mcg|g|UI|IU)\s*$/i); return m ? { n: spClean(m[1], 60), a: spN(m[2]), u: m[3].replace('μ', 'µ').replace(/^(ug|mcg)$/i, 'µg') } : null; }).filter(Boolean).slice(0, 30);
}
function spEditor(s, isNew, after) {
  const m = openSheet('', { sticky: true });
  const kinds = Object.entries(SP_KIND).map(([k, n]) => `<option value="${k}" ${s.kind === k ? 'selected' : ''}>${n}</option>`).join(''), f = s.flags || {};
  m.el.innerHTML = `<div class="grab"></div><h2>${isNew ? 'Nuevo suplemento' : 'Editar suplemento'}</h2>
  <div class="field"><label>Nombre</label><input id="spn" value="${esc(s.name || '')}" autocomplete="off"></div>
  <div class="field"><label>Marca (opcional)</label><input id="spb" value="${esc(s.brand || '')}" autocomplete="off"></div>
  <div class="field"><label>Tipo</label><select id="spk">${kinds}</select></div>
  <div class="field"><label>Cómo lo indica la etiqueta</label><input id="spd" placeholder="Ej.: 1 cápsula 2 veces al día" value="${esc(s.dose || '')}" autocomplete="off"></div>
  <div class="field"><label>Ingredientes activos POR DÍA (una línea cada uno)</label><textarea id="spi" rows="5" placeholder="Zinc 10 mg&#10;Vitamina B6 5 mg">${esc(spIngTxt(s.ing))}</textarea></div>
  <div class="small muted" style="margin-bottom:6px">Contiene:</div>
  <div class="row wrap" style="gap:12px;margin-bottom:12px"><label class="row small" style="gap:6px"><input type="checkbox" id="spg" ${f.gluten ? 'checked' : ''}> gluten</label><label class="row small" style="gap:6px"><input type="checkbox" id="spl" ${f.lactose ? 'checked' : ''}> lactosa</label><label class="row small" style="gap:6px"><input type="checkbox" id="spc" ${f.chocolate ? 'checked' : ''}> chocolate</label></div>
  <button class="btn primary big block" data-k="ok">Guardar</button><button class="btn block" data-k="x" style="margin-top:8px">Cancelar</button>`;
  m.el.addEventListener('click', ev => {
    const k = ev.target.closest('[data-k]'); if (!k) return;
    if (k.dataset.k === 'x') return m.close();
    const name = spClean(m.el.querySelector('#spn').value, 80); if (!name) { toast('Pon un nombre', 'err'); return; }
    s.name = name; s.brand = spClean(m.el.querySelector('#spb').value, 60); s.kind = m.el.querySelector('#spk').value; s.dose = spClean(m.el.querySelector('#spd').value, 120);
    s.ing = spParseIng(m.el.querySelector('#spi').value); s.flags = { gluten: m.el.querySelector('#spg').checked, lactose: m.el.querySelector('#spl').checked, chocolate: m.el.querySelector('#spc').checked };
    if (!s.id) s.id = 's_' + uid();
    if (isNew) spList().push(s);
    Store.touch('core'); m.close(); render(); toast('Guardado', 'ok'); if (after) after(s);
  });
}
ACT.suppManual = () => spEditor({ kind: 'otro', ing: [], flags: {} }, true, () => { });
ACT.suppEdit = el => { const s = spList()[+el.dataset.i]; if (s) spEditor(s, false); };
ACT.suppDel = async el => { const i = +el.dataset.i, s = spList()[i]; if (!s) return; if (!(await confirmDlg('Quitar suplemento', `¿Quitar «${s.name}» de tu lista?`, 'Quitar', true))) return; spList().splice(i, 1); if (S.settings.suppPlan && S.settings.suppPlan.byId) delete S.settings.suppPlan.byId[s.id]; Store.touch('core'); render(); };

function spReadPrompt() {
  return `Estas fotos son de la etiqueta de UN suplemento alimenticio (puede haber varias caras del envase). Lee SOLO lo que se ve; si algo no se lee con claridad, pon null. No inventes cantidades.
Devuelve SOLO este JSON: {"name":"nombre del producto","brand":"marca","kind":"proteina|creatina|vitamina|mineral|preentreno|aminoacidos|omega3|herbal|otro","directions":"cómo lo indica la etiqueta (ej. 1 cápsula 2 veces al día)","servingsPerDay":número de tomas al día que recomienda la etiqueta,"basis":"serving|day","ingredients":[{"n":"nombre del ingrediente activo","a":número,"u":"mg|µg|g|UI"}],"caffeineMg":número o null,"gluten":true|false|null,"lactose":true|false|null,"chocolate":true|false|null,"warnings":"advertencias de la etiqueta"}.
"basis" indica si las cantidades de la tabla son por toma (serving) o por dosis diaria recomendada (day). Incluye solo ingredientes activos (vitaminas, minerales, extractos, aminoácidos, proteína por toma si es proteína), no excipientes. Si es proteína en polvo, pon como ingrediente "Proteína" con los gramos por toma.`;
}
ACT.suppAdd = async () => {
  const sample = await photoSample();
  if (!sample) { toast((typeof sbOk === 'function' && sbOk()) ? 'Entra en tu cuenta para leer fotos con IA' : 'Leer fotos necesita cuenta (o añádelo a mano)', 'err'); return ACT.suppManual(); }
  const lim = await sample.limits().catch(() => null);
  if (!lim || !lim.images) { toast('Enviar fotos no está disponible aquí: añádelo a mano', 'err'); return ACT.suppManual(); }
  const files = [], thumbs = []; let busy = false;
  const m = openSheet('', { sticky: true });
  const draw = () => {
    m.el.innerHTML = `<div class="grab"></div><div class="row sb"><h2 style="margin:0">Foto de la etiqueta</h2><button class="ibtn sm" data-k="x" aria-label="Cerrar">${icon('x', 'sm')}</button></div>
    <p class="small muted" style="margin:6px 0 10px">Haz una foto de la parte de atrás, donde está la tabla de ingredientes y cómo tomarlo. Si la etiqueta es larga, puedes añadir hasta 3 fotos. Endereza el bote y evita reflejos.</p>
    <input type="file" id="spf" accept="image/*" multiple hidden>
    <div class="row wrap" style="gap:8px;margin-bottom:8px"><button class="btn primary" data-k="pick">${icon('plus', 'sm')} ${files.length ? 'Añadir otra foto' : 'Hacer o elegir foto'}</button>${files.length ? '<button class="btn ghost" data-k="clear">Quitar fotos</button>' : ''}</div>
    ${thumbs.length ? `<div class="row wrap" style="gap:8px;margin-bottom:10px">${thumbs.map(u => `<img src="${u}" alt="foto" style="width:78px;height:78px;object-fit:cover;border-radius:12px">`).join('')}</div>` : ''}
    <button class="btn primary big block" data-k="go" ${files.length && !busy ? '' : 'disabled'}>${busy ? 'Leyendo la etiqueta…' : icon('bolt', 'sm') + ' Leer etiqueta'}</button>
    <button class="btn block" data-k="man" style="margin-top:8px">Mejor lo escribo a mano</button><div id="spmsg" class="small amber" style="margin-top:8px"></div>`;
    const f = m.el.querySelector('#spf'); f.addEventListener('change', async () => {
      const arr = [...f.files].slice(0, Math.max(1, 3 - files.length)); let bad = 0;
      for (const x of arr) { try { const b = await prepImage(x); if (!b) { bad++; continue; } files.push(b); thumbs.push(URL.createObjectURL(b)); } catch (e) { bad++; } }
      if (bad) toast('No he podido leer ' + (bad > 1 ? 'esas fotos' : 'esa foto'), 'err'); draw();
    });
  };
  draw();
  m.el.addEventListener('click', async ev => {
    const k = ev.target.closest('[data-k]'); if (!k) return; const a = k.dataset.k;
    if (a === 'x') return m.close();
    if (a === 'pick') return m.el.querySelector('#spf').click();
    if (a === 'clear') { files.length = 0; thumbs.length = 0; return draw(); }
    if (a === 'man') { m.close(); return ACT.suppManual(); }
    if (a === 'go' && !busy) {
      busy = true; draw();
      try {
        const o = await sample.json(spReadPrompt(), { images: files, modelTier: 'default', cache: false });
        const spd = Math.max(1, Math.min(6, spN(o.servingsPerDay) || 1)), mul = o.basis === 'day' ? 1 : spd;
        const ing = (Array.isArray(o.ingredients) ? o.ingredients : []).filter(i => i && i.n && spN(i.a) > 0).slice(0, 30).map(i => ({ n: spClean(i.n, 60), a: +(spN(i.a) * mul).toFixed(2), u: spClean(i.u, 6) || 'mg' }));
        const s = { name: spClean(o.name, 80), brand: spClean(o.brand, 60), kind: SP_KIND[o.kind] ? o.kind : 'otro', dose: spClean(o.directions, 120), ing, caff: spN(o.caffeineMg) || 0, flags: { gluten: o.gluten === true, lactose: o.lactose === true, chocolate: o.chocolate === true } };
        if (!s.name && !ing.length) throw new Error('No he podido leer la etiqueta: prueba con otra foto más recta y con más luz');
        m.close(); toast('Revisa lo que he leído antes de guardar', 'ok'); spEditor(s, true, () => { if (spList().length) setTimeout(() => ACT.suppPlanRun(), 300); });
      } catch (e) { busy = false; draw(); const mm = m.el.querySelector('#spmsg'); if (mm) mm.textContent = (e && e.message) || 'No he podido leer la etiqueta'; }
    }
  });
};

let _spBusy = false;
ACT.suppPlanRun = async () => {
  if (_spBusy) return; _spBusy = true; toast('Calculando tu plan…', 'ok');
  try { await spAiPlan(); toast('Plan listo', 'ok'); }
  catch (e) { toast((e && e.message) || 'No se pudo calcular con IA', 'err'); }
  finally { _spBusy = false; render(); }
};

/* ---------- el entrenador lo conoce: lista para el asistente ---------- */
window.suppPrompt = () => { const l = spList().filter(s => (s.ing || []).length || s.kind); return l.length ? `Suplementos que toma: ${l.map(s => `${s.name}${s.dose ? ' (' + s.dose + ')' : ''}`).join('; ')}.` : ''; };
if (typeof window.memPrompt === 'function') { const _mpS = window.memPrompt; window.memPrompt = function () { return (_mpS.apply(this, arguments) || '') + (window.suppPrompt() ? '\n' + window.suppPrompt() : ''); }; }

/* botón visible de «Foto de mi plato» arriba de la pestaña Comer de Nutrición (v-simple se carga después de v-photo, por eso se enlaza aquí) */
if (typeof nComer === 'function') { const _nCp = nComer; nComer = function () { return `<button class="btn primary block" data-act="platePhoto" style="margin-bottom:12px">📷 Foto de mi plato · calculo calorías y macros</button>` + _nCp.apply(this, arguments); }; }

/* ---- Buscar suplemento en la base de datos pública NIH DSLD (CC0, sin clave) ---- */
const DSLD = 'https://api.ods.od.nih.gov/dsld/v9';
const dsldGet = async (path, params) => {
  const u = DSLD + path + (params ? '?' + new URLSearchParams(params) : '');
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); }
};
function dsldToSupp(L) {
  const rows = Array.isArray(L.ingredientRows) ? L.ingredientRows : [];
  const ing = [];
  rows.forEach(r => {
    const q = Array.isArray(r.quantity) ? r.quantity.find(x => x && Number(x.quantity) > 0) : null;
    if (!r || !r.name || !q) return;
    let a = Number(q.quantity), u = String(q.unit || '').toLowerCase();
    // la API de NIH escribe «Gram(s)», «Milligram(s)», «Microgram(s)», «mcg», «mg», «IU»…
    if (/^microgram|^mcg|^µg|^ug/.test(u)) u = 'µg'; else if (/^milligram|^mg/.test(u)) u = 'mg'; else if (/^gram|^g\b/.test(u)) u = 'g'; else if (/^iu|^ui|^international/.test(u)) u = 'UI';
    else return; // unidades raras (NP, kcal, Billion CFU…): se descartan en vez de inventar
    ing.push({ n: spClean(r.name, 60), a: +a.toFixed(2), u });
  });
  const ss = Array.isArray(L.servingSizes) && L.servingSizes[0] ? L.servingSizes[0] : null;
  const dose = ss ? `Ración: ${ss.minQuantity ?? ''}${ss.maxQuantity && ss.maxQuantity !== ss.minQuantity ? '–' + ss.maxQuantity : ''} ${ss.unit || ''}`.trim() : '';
  return { name: spClean(L.fullName, 80), brand: spClean(L.brandName, 60), kind: 'otro', dose: spClean(dose + ' (cantidades por ración: ajusta a lo que tomas al día)', 120), ing: ing.slice(0, 30), caff: 0, flags: {} };
}
ACT.suppDb = () => {
  const m = openSheet(`<h2>Buscar suplemento</h2><p class="small muted">Base de datos pública de etiquetas de EE. UU. (NIH). Hay muchos productos, pero no todos los de España. Revisa siempre los datos con tu etiqueta.</p>
  <div class="field"><input id="dq" placeholder="Nombre o marca (ej.: creatine monohydrate)" autocomplete="off"></div><button class="btn primary block" data-k="go">Buscar</button><div id="dr" class="col" style="gap:8px;margin-top:10px"></div>`);
  const box = m.el.querySelector('#dr');
  const go = async () => {
    const q = m.el.querySelector('#dq').value.trim(); if (q.length < 3) return toast('Escribe al menos 3 letras', 'err');
    box.innerHTML = '<div class="small muted">Buscando…</div>';
    try {
      const o = await dsldGet('/search-filter', { q, size: 15 }); const hits = (o.hits || []).filter(h => h && h._source);
      if (!hits.length) { box.innerHTML = '<div class="small muted">Sin resultados. Prueba en inglés o añádelo con foto o a mano.</div>'; return; }
      box.innerHTML = hits.map(h => `<button class="btn block" data-id="${esc(String(h._id))}" style="text-align:left;justify-content:flex-start"><span><b>${esc(h._source.fullName || '')}</b><span class="small faint" style="display:block;font-weight:400">${esc(h._source.brandName || '')}${h._source.offMarket ? ' · retirado del mercado' : ''}</span></span></button>`).join('');
    } catch (e) { box.innerHTML = '<div class="small amber">No he podido consultar la base de datos aquí (' + esc(e.message || 'sin conexión') + '). Usa la foto o añádelo a mano.</div>'; }
  };
  m.el.addEventListener('click', async ev => {
    if (ev.target.closest('[data-k="go"]')) return go();
    const b = ev.target.closest('[data-id]'); if (!b) return;
    b.disabled = true;
    try {
      const L = await dsldGet('/label/' + encodeURIComponent(b.dataset.id)); const s = dsldToSupp(L);
      if (!s.name) throw new Error('etiqueta vacía');
      m.close(); toast('Revisa los datos antes de guardar', 'ok'); spEditor(s, true, () => { if (spList().length) setTimeout(() => ACT.suppPlanRun(), 300); });
    } catch (e) { b.disabled = false; toast('No he podido cargar esa etiqueta', 'err'); }
  });
  m.el.querySelector('#dq').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
};
