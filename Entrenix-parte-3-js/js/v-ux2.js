/* v-ux2.js — Inicio más claro: "Hoy" arriba, lo demás en secciones plegables */
UI.acc = UI.acc || {};
(() => {
  const st = document.createElement('style');
  st.textContent = `details.acc{background:var(--card);border:1px solid var(--line);border-radius:var(--r);margin-bottom:12px;overflow:hidden}
details.acc>summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px;cursor:pointer;min-height:52px}
details.acc>summary::-webkit-details-marker{display:none}
details.acc>summary b{font-size:15px}
details.acc>summary::after{content:'';width:9px;height:9px;border-right:2px solid var(--muted,#999);border-bottom:2px solid var(--muted,#999);transform:rotate(45deg);transition:transform .2s;margin-left:6px;flex:none}
details.acc[open]>summary::after{transform:rotate(-135deg)}
details.acc>.acc-b{padding:0 10px 2px}
details.acc>.acc-b>.card{background:transparent;border-color:transparent;padding:10px 4px;border-top:1px solid var(--line);border-radius:0;margin-bottom:0}
details.acc>.acc-b>.card:first-child{border-top:0}
.today .big-n{font-size:30px;font-weight:800;letter-spacing:-.02em;line-height:1.05}
.today .mbar{height:8px;background:rgba(255,255,255,.1);border-radius:8px;overflow:hidden;margin:4px 0 10px}
.today .mbar>i{display:block;height:100%;border-radius:8px;background:var(--lime)}
.today .qrow{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px}
.today .qrow button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px;font-size:12px;min-height:60px}
.today .qrow button span{font-size:20px;line-height:1}
.today .todo{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:10px 0;border:0;border-top:1px solid var(--line);background:none;color:inherit;font:inherit;min-height:44px}
.today .todo::after{content:'›';margin-left:auto;color:var(--muted,#999);font-size:20px}`;
  document.head.appendChild(st);
  document.addEventListener('toggle', e => { const d = e.target; if (d && d.matches && d.matches('details.acc')) UI.acc[d.dataset.k] = d.open; }, true);
})();
const accHtml = (k, title, hint, inner, openDefault) => inner ? `<details class="acc" data-k="${k}" ${UI.acc[k] ?? openDefault ? 'open' : ''}><summary><span><b>${title}</b>${hint ? `<span class="small faint" style="display:block;font-weight:400">${hint}</span>` : ''}</span></summary><div class="acc-b">${inner}</div></details>` : '';
const cardKey = el => { const h = el.querySelector && el.querySelector('h4, h2, h3'); return ((h ? h.textContent : el.textContent.slice(0, 50)) || '').trim().toLowerCase(); };
const fmtK = n => nf(Math.round(n), 0);
function uxHero() {
  const t = today(), h = new Date().getHours(), tot = dayTotals(t), s = (() => { const x = Object.assign({}, S.settings); try { x.kcal = dayTarget(t).k; } catch (e) {} return x; })(), nw = nextWorkout(), name = (window.dispName ? window.dispName(true) : S.profile.name);
  const hi = (h < 7 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches') + (name ? ', ' + esc(name) : '');
  const kRest = Math.round(s.kcal - tot.k), pRest = Math.round(s.p - tot.p);
  const doneToday = S.sessions.some(x => x.date === t), trainToday = !doneToday && nw && nw.isToday;
  const meals = S.food[t] || [];
  let title, sub = '', cta = '';
  if (S.active) { title = 'Tienes un entreno en curso'; cta = `<button class="btn primary big block" data-act="resumeLive">▶ Reanudar entrenamiento</button>`; }
  else if (trainToday) { const d = dayOf(nw.dayId); title = 'Hoy toca ' + esc(d.name); sub = d.items.length + ' ejercicios · ' + esc(d.focus || ''); cta = `<button class="btn primary big block" data-act="startWorkout" data-day="${d.id}">▶ Empezar entrenamiento</button>`; }
  else if (doneToday) { title = 'Entreno de hoy hecho ✅'; sub = 'Ahora toca comer bien y descansar.'; }
  else { title = 'Hoy es día de descanso'; sub = nw ? 'Próximo entreno: ' + esc(dayOf(nw.dayId).name) + ' · ' + esc(fmtDate(nw.date, { weekday: 'long' })) : ''; }
  if (!cta) { const need = [['desayuno', 9, 'el desayuno'], ['comida', 15, 'la comida'], ['cena', 22, 'la cena']].find(([m, hh]) => h >= hh - 2 && !meals.some(e => e.meal === m)); if (need) cta = `<button class="btn primary big block" data-act="tab" data-t="nutri" data-s="comer">🍽️ Registrar ${need[2]}</button>`; }
  const bar = (lbl, v, goal, unit, rest) => `<div class="row sb small"><span>${lbl}</span><b>${fmtK(v)} de ${fmtK(goal)} ${unit}</b></div><div class="mbar"><i style="width:${Math.min(100, goal ? v / goal * 100 : 0)}%;${v > goal * 1.1 ? 'background:var(--warn,#f5a623)' : ''}"></i></div>`;
  const todo = [];
  if (kRest > 0 && h >= 12) todo.push(['🍽️', 'Te faltan ' + fmtK(kRest) + ' kcal por comer', 'tab', 'nutri', 'comer']);
  if (pRest > 20 && h >= 12) todo.push(['🥩', 'Te faltan ' + pRest + ' g de proteína', 'tab', 'nutri', 'comer']);
  const w = (s.water || 3000), dw = ((S.daily[t] || {}).water || 0); if (h >= 14 && dw < w * 0.5) todo.push(['💧', 'Agua: ' + nf(dw / 1000, 1) + ' de ' + nf(w / 1000, 1) + ' L', 'water', 250]);
  const rows = todo.slice(0, 3).map(x => x[2] === 'water' ? `<button class="todo" data-act="water" data-ml="250"><span>${x[0]}</span><span>${x[1]} · pulsa para +250 ml</span></button>` : `<button class="todo" data-act="tab" data-t="${x[3]}" data-s="${x[4]}"><span>${x[0]}</span><span>${x[1]}</span></button>`).join('');
  return `<div class="card hero today"><div class="small muted">${hi}</div><div class="big-n" style="margin:4px 0 2px">${title}</div>${sub ? `<div class="muted small" style="margin-bottom:10px">${sub}</div>` : '<div style="height:8px"></div>'}
  ${bar('Calorías', tot.k, s.kcal, 'kcal')}${bar('Proteína', tot.p, s.p, 'g')}
  ${cta}
  <div class="qrow"><button class="btn" data-act="tab" data-t="nutri" data-s="comer"><span>🍽️</span>Comida</button><button class="btn" data-act="water" data-ml="250"><span>💧</span>+250 ml</button><button class="btn" data-act="addBody" data-date="${t}"><span>⚖️</span>Peso</button><button class="btn" data-act="uxMore"><span>⚡</span>Más</button></div>
  ${rows ? `<div style="margin-top:10px">${rows}</div>` : ''}</div>`;
}
let _uxPool = '';
ACT.uxMore = () => { const m = openSheet(`<h2>⚡ Añadir y herramientas</h2><div id="uxM">${_uxPool}</div>`); m.el.addEventListener('click', e => { if (e.target.closest('[data-act]')) setTimeout(() => m.close(), 0); }); };
const _vHomeUX = V.home;
V.home = function () {
  const raw = _vHomeUX.apply(this, arguments), T = document.createElement('template'); T.innerHTML = raw;
  const root = T.content.querySelector('.screen'); if (!root) return raw;
  const kids = [...root.children], head = kids.find(k => k.classList.contains('head')), chips = kids.find(k => k.classList.contains('row') && k.querySelector('.chip'));
  const G = { evo: [], menu: [], tools: [], tips: [], core: [] }; let seenPeso = 0, seenEvo = false;
  kids.forEach(el => {
    if (el === head || el === chips) return;
    const k = cardKey(el);
    if (/pendiente hoy|entrenamiento de hoy|próximo entrenamiento|sesión en curso/.test(k)) return;
    if (/revisión semanal|tus indicadores|evolución y cambios|calorías · 14|proteína · 14|volumen semanal|resumen de evolución/.test(k)) { G.evo.push(el); if (/evolución y cambios/.test(k)) seenEvo = true; return; }
    if (/^peso corporal/.test(k)) { if (seenEvo && !seenPeso) { seenPeso = 1; G.evo.push(el); return; } G.core.push(el); return; }
    if (/extras|cardio y pasos|añadir rápido/.test(k)) { G.tools.push(el); return; }
    if (/tu alimentación/.test(k)) { G.menu.push(el); return; }
    if (/recomendaciones/.test(k)) { G.tips.push(el); return; }
    G.core.push(el);
  });
  _uxPool = G.tools.map(e => e.outerHTML).join('');
  const toolsHtml = G.tools.map(e => e.outerHTML).join(''), core = G.core.map(e => e.outerHTML).join('');
  return `<div class="screen">${head ? head.outerHTML : ''}${chips ? chips.outerHTML : ''}${uxHero()}${core}
  ${accHtml('evo', '📈 Tu evolución', 'Gráficos, cambios y revisión semanal', G.evo.map(e => e.outerHTML).join(''), false)}
  ${accHtml('menu', '🍽️ Menú, cocina y compra', 'Planificación de comidas', G.menu.map(e => e.outerHTML).join(''), false)}
  ${accHtml('tools', '🧰 Más herramientas', 'Cardio, pasos, comer fuera, importar…', toolsHtml, false)}
  ${accHtml('tips', '💡 Consejos del entrenador', 'Según tus datos', G.tips.map(e => e.outerHTML).join(''), false)}</div>`;
};
/* Entreno → Programa: las herramientas pasan al final */
const _trainPlanUX = trainPlan;
trainPlan = function () {
  const raw = _trainPlanUX.apply(this, arguments), T = document.createElement('template'); T.innerHTML = raw;
  const els = [...T.content.querySelectorAll('.card')].filter(c => /programas y herramientas|lesiones y molestias/.test(cardKey(c)));
  if (!els.length) return raw; const html = els.map(e => e.outerHTML).join(''); els.forEach(e => e.remove());
  const root = T.content.querySelector('.screen'); const acc = accHtml('prog', '📚 Programas, discos y lesiones', 'Crear programa, calculadora de discos, molestias', html, false);
  if (root) { root.insertAdjacentHTML('beforeend', acc); return T.innerHTML; } return T.innerHTML + acc;
};
/* Progreso: peso y composición primero; logros y revisión plegados */
const _vProgUX = V.prog;
V.prog = function () {
  const raw = _vProgUX.apply(this, arguments), T = document.createElement('template'); T.innerHTML = raw;
  const els = [...T.content.querySelectorAll('.card')].filter(c => /logros y rachas|revisión semanal/.test(cardKey(c)));
  if (!els.length) return raw; const html = els.map(e => e.outerHTML).join(''); els.forEach(e => e.remove());
  const root = T.content.querySelector('.screen') || T.content.firstElementChild; const acc = accHtml('progx', '🏆 Logros y revisión semanal', 'Rachas, retos y calorías adaptativas', html, false);
  if (root && root.querySelector) { root.insertAdjacentHTML('beforeend', acc); return T.innerHTML; } return T.innerHTML + acc;
};
/* Nutrición → Comer: lo importante (el día y sus comidas) primero; recordatorios y gustos al final */
const _vNutriUX = V.nutri;
V.nutri = function () {
  const raw = _vNutriUX.apply(this, arguments); if (UI.sub.nutri !== 'comer') return raw;
  const T = document.createElement('template'); T.innerHTML = raw; const root = T.content.querySelector('.screen'); if (!root) return raw;
  const els = [...root.children].filter(c => c.classList.contains('card') && /dime qué alimentos|lo siguiente/.test(cardKey(c)));
  if (!els.length) return raw; const html = els.map(e => e.outerHTML).join(''); els.forEach(e => e.remove());
  root.insertAdjacentHTML('beforeend', accHtml('nutx', '⏰ Recordatorios y gustos', 'Próximas comidas, agua y tus preferencias', html, false)); return T.innerHTML;
};
/* Perfil agrupado */
const _vProfUX = V.profile;
V.profile = function () {
  const raw = _vProfUX.apply(this, arguments), T = document.createElement('template'); T.innerHTML = raw; const root = T.content.querySelector('.screen'); if (!root) return raw;
  const G = { tr: [], as: [], da: [] }, take = (re, g) => [...root.children].filter(c => c.classList.contains('card') && re.test(cardKey(c))).forEach(c => { G[g].push(c.outerHTML); c.remove(); });
  take(/material disponible|^programa|avisos del temporizador/, 'tr'); take(/asistente de configuración|mis sitios|ia fuera de claude/, 'as'); take(/datos y copia|estado del almacenamiento/, 'da');
  const foot = [...root.children].find(c => c.tagName === 'SMALL' || c.classList.contains('small')), acc = accHtml('p_tr', '🏋️ Entrenamiento y material', 'Material, programa y avisos', G.tr.join(''), false) + accHtml('p_as', '🧭 Asistentes y sitios', 'Configuración guiada, mis sitios, IA externa', G.as.join(''), false) + accHtml('p_da', '💾 Datos y copia de seguridad', 'Exportar, restaurar, almacenamiento', G.da.join(''), false);
  if (foot) foot.insertAdjacentHTML('beforebegin', acc); else root.insertAdjacentHTML('beforeend', acc); return T.innerHTML;
};
