/* v-pantry.js — despensa / inventario: stock, descuento al cocinar, compra neta, previsión */
const pan = () => S.settings.pantry || (S.settings.pantry = {});
const panLog = () => S.settings.panLog || (S.settings.panLog = {});
function panSet(id, g) { const p = pan(); if (!(g > 0.5)) delete p[id]; else p[id] = Math.round(g); Store.touch('core'); }
const panAdd = (id, g) => panSet(id, (pan()[id] || 0) + g);
const panTake = (id, g) => { const have = pan()[id] || 0, t = Math.min(have, g); if (t > 0) panSet(id, have - t); return t; };
const gTxt = g => g >= 1000 ? nf(g / 1000, 2) + ' kg' : nf(g, 0) + ' g';
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function panFind(q) { const fm = foodMapNow(); if (fm[q]) return fm[q]; const n = norm(q); const all = Object.values(fm); return all.find(f => norm(f.n) === n) || all.find(f => norm(f.n).includes(n)) || all.find(f => n.split(/\s+/).every(w => norm(f.n).includes(w))) || null; }
/* necesidad bruta de los próximos H días */
function panNeed(H) {
  const fm = foodMapNow(), dates = Array.from({ length: H }, (_, i) => addDays(today(), i)), need = {};
  dates.forEach((d, i) => MEALS.forEach(([k]) => plannerItems(d, k).forEach(it => { if (!fm[it.fid] || fm[it.fid].home) return; (need[it.fid] = need[it.fid] || Array(H).fill(0))[i] += it.g; })));
  return { dates, need };
}
function panForecast(H = 14) {
  const { dates, need } = panNeed(H), ids = new Set([...Object.keys(pan()), ...Object.keys(need)]), rows = [];
  ids.forEach(id => { const st = pan()[id] || 0, a = need[id] || Array(H).fill(0), tot = a.reduce((x, y) => x + y, 0); let c = 0, run = -1; for (let i = 0; i < H; i++) { c += a[i]; if (c > st + 0.5) { run = i; break; } } rows.push({ id, st, tot, run, date: run >= 0 ? dates[run] : null, short: Math.max(0, tot - st) }); });
  return { rows, dates };
}
/* qué cubre una tanda cocinada (Preparar) para no descontar dos veces al comer */
function prepCover(d, k) {
  const cov = new Set(); try { const { dates, sessions } = cookSessions(); sessions.forEach(se => Object.values(se.rows).forEach(r => r.uses.forEach(u => { if (dates[u.i] === d && u.k === k) { if (r.fid) cov.add(r.fid); else (r.key === 'tortilla' ? ['huevo', 'patata', 'cebolla'] : ['puerro', 'calabaza', 'zanahoria', 'cebolla']).forEach(x => cov.add(x)); } }))); } catch (e) { }
  return cov;
}
/* --- cocinar en Preparar: marcar = descontar --- */
const _tickP = ACT.shopTick;
ACT.shopTick = el => {
  const k = el.dataset.k, was = !!S.shop.checked[k]; _tickP(el);
  if (!k.startsWith('ck|')) return;
  const now = !!S.shop.checked[k], L = panLog();
  if (now === was) return;
  if (!now) { const prev = L[k]; if (prev) { Object.keys(prev).forEach(id => panAdd(id, prev[id])); delete L[k]; toast('Devuelto a la despensa', 'ok'); } return; }
  const [, d0, si, ...rest] = k.split('|'), rkey = rest.join('|'); let row;
  try { const cs = cookSessions(), dates = horizonDates(); if (dates[0] !== d0) return; row = (cs.sessions[+si] || { rows: {} }).rows[rkey]; const take = {};
    if (row) { if (row.fid) { const t = panTake(row.fid, row.g); if (t) take[row.fid] = t; } else { const set = rkey === 'tortilla' ? ['huevo', 'patata', 'cebolla'] : ['puerro', 'calabaza', 'zanahoria', 'cebolla']; row.uses.forEach(u => plannerItems(dates[u.i], u.k).forEach(it => { if (set.includes(it.fid)) { const t = panTake(it.fid, it.g); if (t) take[it.fid] = (take[it.fid] || 0) + t; } })); } }
    if (Object.keys(take).length) { L[k] = take; Store.touch('core'); toast('Descontado de la despensa: ' + Object.keys(take).map(id => rcShort(id)).join(', '), 'ok'); } } catch (e) { console.error(e); }
};
/* --- marcar comida del menú como hecha/comida: descuenta lo que no vino de una tanda --- */
const _eatP = ACT.cEat;
ACT.cEat = el => {
  const d = el.dataset.d, k = el.dataset.m, key = d + k, was = !!(S.settings.eaten || {})[key]; _eatP(el);
  const now = !!(S.settings.eaten || {})[key]; if (now === was) return; const L = panLog(), lk = 'eat|' + key;
  if (!now) { const prev = L[lk]; if (prev) { Object.keys(prev).forEach(id => panAdd(id, prev[id])); delete L[lk]; } return; }
  const cov = prepCover(d, k), take = {}; plannerItems(d, k).forEach(it => { if (cov.has(it.fid)) return; const t = panTake(it.fid, it.g); if (t) take[it.fid] = (take[it.fid] || 0) + t; });
  if (Object.keys(take).length) { L[lk] = take; Store.touch('core'); }
};
/* --- anotar comida suelta: descuenta si hay stock --- */
const _logFoodP = logFood;
logFood = function (date, meal, food, g, off) { _logFoodP.apply(this, arguments); if (!off && food && (pan()[food.id] || 0) > 0) panTake(food.id, g); };
/* --- compra: lo marcado pasa a la despensa --- */
ACT.panBought = () => {
  const { dates, trips } = smartPlan(); let n = 0;
  trips.forEach((tr, ti) => tr.lines.forEach(l => { const key = 'sm|' + dates[0] + '|' + ti + '|' + l.id; if (!S.shop.checked[key]) return; const L = shopLine(l.id, l.g); panAdd(l.id, L ? L.n * L.pr.g : l.g); delete S.shop.checked[key]; n++; }));
  Store.touch('core'); toast(n ? n + ' producto(s) en tu despensa' : 'Marca primero lo que has comprado', n ? 'ok' : undefined); render();
};
const _smartShopP = smartShop;
smartShop = function () {
  const h = _smartShopP(), n = Object.keys(pan()).length; let any = false; try { const { dates, trips } = smartPlan(); any = trips.some((tr, ti) => tr.lines.some(l => S.shop.checked['sm|' + dates[0] + '|' + ti + '|' + l.id])); } catch (e) { }
  const c = `<div class="card"><div class="row sb"><b>📦 Despensa</b><button class="btn sm" data-act="sub" data-k="nutri" data-s="despensa">Abrir</button></div><div class="small muted" style="margin:6px 0">${n ? `Tienes ${n} alimento(s) en casa. La lista ya los descuenta.` : 'Apunta lo que tienes en casa y la lista solo te pedirá lo que falta.'}</div>${any ? `<button class="btn primary block" data-act="panBought">✔ He comprado lo marcado: pasarlo a la despensa</button>` : '<div class="small faint">Marca lo que compras y pulsa el botón para guardarlo en la despensa.</div>'}</div>`;
  const k = h.indexOf('<div class="card'); return k >= 0 ? h.slice(0, k) + c + h.slice(k) : c + h;
};
/* --- pantalla Despensa --- */
function nDespensa() {
  const fm = foodMapNow(), F = panForecast(14), ids = Object.keys(pan()).filter(id => fm[id]);
  const soon = F.rows.filter(r => r.st > 0 && r.run >= 0 && r.run <= 3 && fm[r.id]), buy = F.rows.filter(r => r.short > 30 && fm[r.id]).sort((a, b) => (a.run < 0 ? 99 : a.run) - (b.run < 0 ? 99 : b.run));
  let h = `<div class="row" style="gap:6px;margin-bottom:10px"><button class="btn primary grow" data-act="panAddOne">${icon('plus', 'sm')} Añadir</button><button class="btn grow" data-act="panCook">🍳 Qué puedo cocinar</button></div>`;
  if (soon.length) h += `<div class="hint warn small" style="margin-bottom:10px">⚠️ Se acaba pronto: ${soon.map(r => esc(rcShort(r.id)) + ' (' + (r.run === 0 ? 'hoy' : dShort(r.date) + ' ' + isoDay(r.date).getDate()) + ')').join(', ')}.</div>`;
  h += `<div class="card"><h4>🛒 A comprar (14 días)</h4>${buy.length ? `<div class="list" style="margin-top:6px">${buy.map(r => `<div class="li"><div class="grow"><div class="t">${esc(fm[r.id].n.replace(/ \(.*\)/, ''))}</div><div class="s">${r.st ? 'Tienes ' + gTxt(r.st) + ' · ' : 'Sin stock · '}necesitas ${gTxt(r.tot)}${r.date ? ' · falta desde el ' + dShort(r.date) + ' ' + isoDay(r.date).getDate() : ''}</div></div><b class="num">${gTxt(r.short)}</b></div>`).join('')}</div><button class="btn block" style="margin-top:8px" data-act="sub" data-k="nutri" data-s="compra">Ir a la lista de la compra</button>` : '<div class="small muted" style="margin-top:6px">Con lo que tienes cubres los menús planificados.</div>'}</div>`;
  const cats = {}; ids.forEach(id => (cats[fm[id].cat] = cats[fm[id].cat] || []).push(id));
  h += `<div class="card"><h4>📦 En casa</h4>${ids.length ? Object.keys(cats).sort().map(c => `<div class="small muted" style="margin:10px 0 2px;text-transform:uppercase;letter-spacing:.05em">${esc(c)}</div><div class="list">${cats[c].sort((a, b) => fm[a].n.localeCompare(fm[b].n, 'es')).map(id => { const r = F.rows.find(x => x.id === id), st = pan()[id], last = r && r.run >= 0 ? `<span class="amber">alcanza hasta el ${dShort(r.date)} ${isoDay(r.date).getDate()}</span>` : r && r.tot ? '✔ cubre 14 días' : 'sin uso previsto'; return `<div class="li"><div class="grow"><div class="t">${esc(fm[id].n.replace(/ \(.*\)/, ''))}</div><div class="s">${last}</div></div><b class="num">${gTxt(st)}</b><button class="ibtn" data-act="panEdit" data-id="${id}" aria-label="Editar">✎</button></div>`; }).join('')}</div>`).join('') : '<div class="small muted" style="margin-top:6px">Aún no hay nada. Pulsa «Añadir» o marca la compra como hecha.</div>'}</div>`;
  h += `<div class="small faint">Se descuenta solo al marcar un plato como cocinado en Preparar, al marcar una comida como hecha en Comer y al anotar alimentos sueltos. Si algo no cuadra, corrígelo con ✎. También puedes decírselo al asistente 💬.</div>`;
  return h;
}
ACT.panAddOne = () => pickFood(async f => { const g = await askGrams(f, f.unit ? f.unit.g : 500); if (!g) return; panAdd(f.id, g); toast('En la despensa: ' + gTxt(pan()[f.id]), 'ok'); render(); });
ACT.panEdit = async el => { const id = el.dataset.id, f = foodMapNow()[id]; const r = await formDlg({ title: f ? f.n : id, submit: 'Guardar', note: 'Pon la cantidad que queda en casa (0 = se acabó).', fields: [{ name: 'g', label: 'Cantidad actual', unit: 'g', type: 'number', value: pan()[id] || 0, min: 0, max: 50000, required: true }] }); if (!r) return; panSet(id, r.g); render(); };
ACT.panCook = () => { const ids = Object.keys(pan()); if (!ids.length) { toast('Añade primero lo que tienes en casa'); return; } S.settings.fridge = ids; Store.touch('core'); fitResults(); };
const _V9 = V.nutri;
V.nutri = function () { if (UI.sub.nutri === 'despensa') return `<div class="screen"><div class="head"><div><div class="sub">Lo que tienes en casa</div><h1>Despensa</h1></div></div><button class="btn sm" data-act="sub" data-k="nutri" data-s="compra" style="margin-bottom:12px">${icon('chevl', 'sm')} Volver</button>${nDespensa()}</div>`; return _V9(); };
(() => { MAS.unshift(['despensa', '📦 Despensa', 'Inventario de comida, previsión y qué cocinar con lo que hay']); })();
/* --- asistente --- */
(() => {
  if (!window.__chatTools) return;
  const resolve = it => { const f = panFind(it.food_id || it.name); if (!f) throw new Error('No encuentro el alimento: ' + (it.food_id || it.name)); return f; };
  const tool = { name: 'pantry', description: 'Despensa/inventario de comida del usuario (gramos). action: list (stock + previsión + qué falta), add (ha comprado/guardado: items[{food_id|name, grams}]), use (ha gastado: items), set (cantidad exacta), cook_meal (han hecho/cocinado una comida planificada: meal + date opcional; descuenta sus ingredientes). Úsalo cuando diga que ha comprado, cocinado o gastado comida.', inputSchema: { type: 'object', properties: { action: { type: 'string', enum: ['list', 'add', 'use', 'set', 'cook_meal'] }, items: { type: 'array', items: { type: 'object', properties: { food_id: { type: 'string' }, name: { type: 'string' }, grams: { type: 'number' } } } }, meal: { type: 'string', description: 'desayuno|media|comida|merienda|cena' }, date: { type: 'string', description: 'YYYY-MM-DD, por defecto hoy' } }, required: ['action'] },
    execute: async i => {
      const fm = foodMapNow(), out = [];
      if (i.action === 'list') { const F = panForecast(14); return { stock: Object.keys(pan()).map(id => ({ food_id: id, name: (fm[id] || {}).n, g: pan()[id] })), se_acaba_pronto: F.rows.filter(r => r.st > 0 && r.run >= 0 && r.run <= 3).map(r => ({ name: (fm[r.id] || {}).n, hasta: r.date })), a_comprar_14d: F.rows.filter(r => r.short > 30).map(r => ({ food_id: r.id, name: (fm[r.id] || {}).n, faltan_g: Math.round(r.short) })) }; }
      if (i.action === 'cook_meal') { const d = (!i.date || /hoy/i.test(i.date)) ? today() : i.date; if (!i.meal) throw new Error('Falta meal'); const take = {}; plannerItems(d, i.meal).forEach(it => { const t = panTake(it.fid, it.g); if (t) take[it.fid] = t; }); render(); return { descontado: Object.keys(take).map(id => ({ name: (fm[id] || {}).n, g: Math.round(take[id]) })), nota: 'Solo se descuenta lo que había en la despensa.' }; }
      if (!i.items || !i.items.length) throw new Error('Faltan items');
      i.items.forEach(it => { const f = resolve(it), g = +it.grams; if (!(g >= 0)) throw new Error('Faltan gramos de ' + f.n); if (i.action === 'add') panAdd(f.id, g); else if (i.action === 'use') panTake(f.id, g); else panSet(f.id, g); out.push({ name: f.n, ahora_g: pan()[f.id] || 0 }); });
      render(); return { ok: true, despensa: out };
    } };
  window.__chatTools.push(tool);
  const _pick = window.__chatPick; window.__chatPick = () => _pick().filter(t => t.name !== 'tap').concat([tool]);
  window.__chatExtra = (window.__chatExtra || '') + 'DESPENSA: la app lleva un inventario de comida (herramienta pantry). Cuando el usuario diga que ha comprado, cocinado, gastado o que se le ha acabado algo, actualízalo con pantry (add/use/set; para un plato del menú usa cook_meal). Para "qué tengo / qué me falta / qué puedo cocinar" usa pantry list. La lista de la compra ya descuenta el stock.\n';
})();
