/* v-fit.js — Añadir rápido, completar el día, frigorífico, voz y Open Food Facts (en Comer) */
const fitMeal = d => mealNow();
const fitOk = f => !foodFlags(f).length && foodPref(f.id) !== 'dislike' && f.cat !== 'Fuera de dieta';
function fitRemain(d) { const T = dayTarget(d), t = dayTotals(d); return { k: T.k - t.k, p: T.p - t.p, c: T.c - t.c, f: T.f - t.f, T, t }; }
function fitSuggest(d) {
  const R = fitRemain(d); if (R.k < 80) return { R, list: [] };
  const per = {};
  const cands = allFoods().filter(fitOk).map(f => {
    const g = f.unit ? f.unit.g : (/aceite/i.test(f.n) ? 10 : /Grasas/.test(f.cat) ? 30 : 100), m = scaleF(f, g);
    if (m.k < 40 || m.k > Math.max(R.k, 120) * 1.05) return null;
    const sc = Math.min(m.p, Math.max(R.p, 0)) * 2 + (foodPref(f.id) === 'like' ? 6 : 0) - Math.abs(m.k - R.k / 3) / 40 + (R.c > 20 ? Math.min(m.c, R.c) / 6 : 0);
    return { f, g, m, sc };
  }).filter(Boolean).sort((a, b) => b.sc - a.sc);
  const list = []; for (const c of cands) { if ((per[c.f.cat] = (per[c.f.cat] || 0) + 1) > 2) continue; list.push(c); if (list.length >= 6) break; }
  return { R, list };
}
function fitRecent() {
  const seen = new Set(), out = [], fm = foodMapNow();
  Object.keys(S.food).sort().reverse().forEach(d => (S.food[d] || []).slice().reverse().forEach(e => { if (out.length < 8 && e.fid && fm[e.fid] && !seen.has(e.fid)) { seen.add(e.fid); out.push({ f: fm[e.fid], g: e.g }); } }));
  return out;
}
function fitCard(d) {
  const { R, list } = fitSuggest(d), rec = fitRecent();
  const btn = (act, ic, t) => `<button class="btn sm grow" data-act="${act}" style="flex-direction:column;gap:2px;padding:10px 4px;line-height:1.2"><span style="font-size:18px">${ic}</span><span style="font-size:12px">${t}</span></button>`;
  const chip = (c, act) => `<button data-act="${act}" data-id="${c.f.id}" data-g="${Math.round(c.g)}" style="background:var(--card2);border:1px solid var(--line);border-radius:12px;padding:8px 10px;color:var(--tx);text-align:left;font-size:13px;min-width:0"><b>${esc(c.f.n.replace(/ \(.*\)/, '').replace(/,.*/, ''))}</b><div class="small faint">${Math.round(c.g)} g · ${kcalFmt(c.m ? c.m.k : scaleF(c.f, c.g).k)} kcal · P ${nf(c.m ? c.m.p : scaleF(c.f, c.g).p, 0)}</div></button>`;
  const rem = R.k < 80 ? `<div class="small" style="color:var(--lime)">✔ Objetivo del día cubierto (${kcalFmt(R.t.k)} de ${kcalFmt(R.T.k)} kcal).</div>` : `<div class="small muted" style="margin-bottom:8px">Te faltan <b style="color:var(--tx)">${kcalFmt(R.k)} kcal</b>${R.p > 5 ? ` · <b style="color:var(--tx)">${nf(R.p, 0)} g</b> de proteína` : ''}</div>`;
  return `<div class="card"><div class="ctitle"><h4>⚡ Añadir rápido</h4></div>
  <div class="row" style="gap:6px">${btn('fitVoice', '🎤', 'Hablar')}${btn('fitOff', '🔎', 'Buscar / código')}${btn('fitFridge', '🧊', 'Frigorífico')}${btn('fitAsk', '💬', 'Asistente')}</div>
  <div class="small muted" style="margin:14px 0 4px;letter-spacing:.05em;text-transform:uppercase">Completar el día</div>${rem}
  ${list.length ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${list.map(c => chip(c, 'fitAdd')).join('')}</div><button class="btn sm ghost block" style="margin-top:8px" data-act="fitComplete">🤖 Que el asistente me complete el día</button>` : ''}
  ${rec.length ? `<div class="small muted" style="margin:14px 0 6px;letter-spacing:.05em;text-transform:uppercase">Recientes</div><div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:4px">${rec.map(c => `<div style="flex:0 0 auto">${chip(c, 'fitAdd')}</div>`).join('')}</div>` : ''}</div>`;
}
const _nComerFit = nComer;
nComer = function () { const h = _nComerFit(); let c = ''; try { c = fitCard(cDay()); } catch (e) { console.error(e); } const m = h.indexOf('<h2 style="margin:0 0 2px'), e = m < 0 ? -1 : h.indexOf('</div>', m), k = e < 0 ? -1 : e + 6; return k > 0 ? h.slice(0, k) + c + h.slice(k) : h + c; };
const _homeFit = V.home;
V.home = function () {
  const h = _homeFit(), mk = 'Tus indicadores', i = h.indexOf(mk); if (i < 0) return h; const j = h.lastIndexOf('<div class="card', i); if (j < 0) return h;
  const b = (a, ic, t) => `<button class="btn sm grow" data-act="${a}" style="flex-direction:column;gap:2px;padding:10px 4px;line-height:1.2"><span style="font-size:18px">${ic}</span><span style="font-size:12px">${t}</span></button>`;
  return h.slice(0, j) + `<div class="card"><div class="ctitle"><h4>⚡ Añadir rápido</h4></div><div class="row" style="gap:6px">${b('fitVoice', '🎤', 'Hablar')}${b('fitOff', '🔎', 'Buscar / código')}${b('fitFridge', '🧊', 'Frigorífico')}${b('fitComplete', '🎯', 'Completar día')}</div></div>` + h.slice(j);
};
ACT.fitAdd = async el => {
  const d = cDay(), f = foodMapNow()[el.dataset.id]; if (!f) return; const g = await askGrams(f, +el.dataset.g || undefined); if (!g) return;
  const meal = fitMeal(d); logFood(d, meal, f, g); toast('Añadido a ' + mealName(meal).toLowerCase(), 'ok'); render();
};
ACT.fitAsk = () => { if (window.__chatAsk) window.__chatAsk(''); };
ACT.fitComplete = () => { const R = fitRemain(cDay()); if (window.__chatAsk) window.__chatAsk(`Complétame el día de hoy: me faltan ${Math.round(R.k)} kcal y ${Math.round(R.p)} g de proteína. Propón 2 opciones realistas sin gluten ni lactosa y, si te digo que sí, anótalas.`); };
/* ---- voz ---- */
ACT.fitVoice = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast('Tu navegador no tiene dictado integrado: usa el micrófono del teclado en el chat'); window.__chatAsk && window.__chatAsk(''); return; }
  const rec = new SR(); rec.lang = 'es-ES'; rec.interimResults = false; rec.maxAlternatives = 1; let got = false;
  rec.onresult = e => { got = true; const t = e.results[0][0].transcript; toast('Entendido: ' + t, 'ok'); window.__chatAsk && window.__chatAsk('He comido (dictado): ' + t + '. Anótalo en mi diario de hoy, estimando si hace falta.'); };
  rec.onerror = e => { toast(e.error === 'not-allowed' ? 'Sin permiso de micrófono. Usa el micrófono del teclado en el chat.' : 'No he podido escuchar (' + e.error + ')', 'err'); if (e.error === 'not-allowed' && window.__chatAsk) window.__chatAsk(''); };
  rec.onend = () => { if (!got) toast('No te he oído, inténtalo otra vez'); };
  try { rec.start(); toast('🎤 Te escucho… di qué has comido'); } catch (e) { toast('No se pudo iniciar el micrófono', 'err'); }
};
/* ---- frigorífico ---- */
const fridge = () => S.settings.fridge || (S.settings.fridge = []);
function fitCands() {
  const seen = new Set(), out = []; const add = (name, meal, items) => { const its = items.filter(i => i.fid && foodMapNow()[i.fid]); if (its.length < 2) return; const key = its.map(i => i.fid).sort().join(); if (seen.has(key)) return; seen.add(key); out.push({ name, meal, items: its.map(i => ({ fid: i.fid, g: i.g })) }); };
  (S.recipes || []).forEach(r => add(r.name, r.meal, recipeItems(r)));
  Object.keys(S.planner).forEach(d => MEALS.forEach(([k]) => { const a = plannerItems(d, k); if (a && a.length) add(mealRecipe(k, a, 0).name, k, a); }));
  return out;
}
ACT.fitFridge = () => {
  let q = '', m;
  const draw = () => {
    const fm = foodMapNow(), have = fridge(), L = allFoods().filter(f => fitOk(f) && (!q || f.n.toLowerCase().includes(q.toLowerCase()))).slice(0, 60);
    m.el.querySelector('#frSel').innerHTML = have.length ? have.map(id => fm[id] ? `<button class="chip on" data-rm="${id}">${esc(rcShort(id))} ✕</button>` : '').join(' ') : '<span class="small muted">Marca lo que tienes en casa.</span>';
    m.el.querySelector('#frList').innerHTML = L.map(f => `<button class="li" data-id="${f.id}"><div class="grow"><div class="t">${have.includes(f.id) ? '✔ ' : ''}${esc(f.n)}</div></div></button>`).join('');
  };
  m = openSheet(`<h2>🧊 Frigorífico</h2><div class="small muted" style="margin-bottom:8px">Dime qué tienes y te propongo comidas que puedes hacer.</div><div id="frSel" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px"></div><div class="field"><input id="frq" placeholder="Buscar alimento" autocomplete="off"></div><button class="btn primary block" data-go style="margin:8px 0">Ver qué puedo cocinar</button><div class="list" id="frList" style="max-height:38vh;overflow:auto"></div>`);
  draw();
  m.el.querySelector('#frq').oninput = e => { q = e.target.value; draw(); };
  m.el.addEventListener('click', e => {
    const a = e.target.closest('[data-id]'), r = e.target.closest('[data-rm]');
    if (a) { const i = fridge().indexOf(a.dataset.id); if (i >= 0) fridge().splice(i, 1); else fridge().push(a.dataset.id); Store.touch('core'); draw(); }
    else if (r) { S.settings.fridge = fridge().filter(x => x !== r.dataset.rm); Store.touch('core'); draw(); }
    else if (e.target.closest('[data-go]')) { if (!fridge().length) { toast('Marca algún alimento primero'); return; } m.close(); fitResults(); }
  });
};
function fitResults() {
  const have = new Set(fridge()), skip = id => /aceite|sal$/.test(id), fm = foodMapNow();
  const res = fitCands().map(c => { const core = c.items.filter(i => !skip(i.fid)), cov = core.filter(i => have.has(i.fid)), miss = core.filter(i => !have.has(i.fid)); return { c, cov: cov.length, tot: core.length, miss, score: core.length ? cov.length / core.length : 0, t: itemsTotals(c.items) }; })
    .filter(r => r.cov > 0).sort((a, b) => b.score - a.score || b.cov - a.cov).slice(0, 8);
  UI._fr = res;
  const m = openSheet(`<h2>Puedes cocinar</h2>${res.length ? `<div class="list">${res.map((r, i) => `<button class="li" data-i="${i}"><div class="grow"><div class="t">${esc(r.c.name)}</div><div class="s">${r.miss.length ? 'Te falta: ' + esc(r.miss.map(x => rcShort(x.fid)).join(', ')) : '✔ Tienes todo'} · ${kcalFmt(r.t.k)} kcal · P ${nf(r.t.p, 0)}</div></div><span class="chip ${r.score === 1 ? 'on' : ''}">${Math.round(r.score * 100)} %</span></button>`).join('')}</div>` : '<div class="empty">Ninguna comida de tu menú usa esos alimentos. Prueba a marcar más.</div>'}<button class="btn block" data-a="x" style="margin-top:10px" onclick="this.closest('.modal-wrap').remove()">Cerrar</button>`);
  m.el.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const r = UI._fr[+b.dataset.i]; m.close(); fitRecipe(r.c); });
}
function fitRecipe(c) {
  const r = mealRecipe(c.meal || 'comida', c.items, 0), d = cDay();
  const m = openSheet(`<h2>${esc(r.name)}</h2><div class="small muted">⏱ ${r.min} min · ${kcalFmt(r.tot.k)} kcal · P ${nf(r.tot.p, 0)} · C ${nf(r.tot.c, 0)} · G ${nf(r.tot.f, 0)}</div><h4 style="margin:12px 0 4px">Ingredientes</h4><ul class="small" style="padding-left:18px;line-height:1.6;margin:0">${r.ings.map(i => `<li>${esc(i.n)} — ${esc(i.a)}</li>`).join('')}</ul><h4 style="margin:12px 0 4px">Cómo se hace</h4><ol class="small" style="padding-left:18px;line-height:1.6;margin:0">${r.steps.map(s => `<li>${typeof s === 'string' ? s : esc(s.t || s.text || '')}</li>`).join('')}</ol><button class="btn primary block" data-eat style="margin-top:12px">Anotar como comido (${esc(mealName(fitMeal(d)).toLowerCase())})</button><button class="btn block ghost" style="margin-top:6px" onclick="this.closest('.modal-wrap').remove()">Cerrar</button>`);
  m.el.querySelector('[data-eat]').onclick = () => { const fm = foodMapNow(), meal = fitMeal(d); c.items.forEach(i => { if (fm[i.fid]) logFood(d, meal, fm[i.fid], i.g); }); m.close(); toast('Anotado en tu diario', 'ok'); render(); };
}
/* ---- Open Food Facts ---- */
const OFF_CACHE = {};
async function offGet(url, ms) { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms || 9000); try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(to); } }
async function offFetch(q) {
  q = q.trim(); const isCode = /^\d{8,14}$/.test(q), F = 'code,product_name,brands,nutriments,allergens_tags,serving_quantity';
  const ck = q.toLowerCase(), hit = OFF_CACHE[ck]; if (hit && Date.now() - hit.t < 600000) return hit.v;
  let out = null;
  if (isCode) { const j = await offGet(`https://world.openfoodfacts.org/api/v2/product/${q}.json?fields=${F}`); out = j.product ? [j.product] : []; }
  else {
    // 1) buscador de texto de Open Food Facts (Search-a-licious); 2) si falla o no da nada, la búsqueda clásica
    try {
      const j = await offGet(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=es&page_size=12&fields=${F}`, 8000);
      const L = (j.hits || []).map(h => ({ ...h, brands: Array.isArray(h.brands) ? h.brands.join(', ') : h.brands, product_name: h.product_name || (h.product_name_es) || '' })).filter(h => h && h.nutriments && typeof h.nutriments === 'object');
      if (L.length) out = L;
    } catch (e) { /* se usa la búsqueda clásica */ }
    if (!out) { const j = await offGet(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=12&lc=es&fields=${F}`); out = j.products || []; }
  }
  if (out.length) OFF_CACHE[ck] = { t: Date.now(), v: out };
  return out;
}
/* micronutrientes de Open Food Facts por 100 g; solo los que vienen informados (los que faltan quedan como desconocidos) */
function offMic(n) {
  const o = {}, g = (k, mul, key) => { const v = n[k]; if (typeof v === 'number' && isFinite(v) && v >= 0) o[key] = +(v * mul).toFixed(3); };
  g('fiber_100g', 1, 'fiber'); g('sugars_100g', 1, 'sugar'); g('saturated-fat_100g', 1, 'saturatedFat'); g('cholesterol_100g', 1000, 'cholesterol');
  g('sodium_100g', 1000, 'sodium'); g('potassium_100g', 1000, 'potassium'); g('calcium_100g', 1000, 'calcium'); g('iron_100g', 1000, 'iron');
  g('magnesium_100g', 1000, 'magnesium'); g('vitamin-c_100g', 1000, 'vitaminC'); g('vitamin-d_100g', 1e6, 'vitaminD');
  return Object.keys(o).length ? o : undefined;
}
function offToFood(p) {
  const n = p.nutriments || {}, k = n['energy-kcal_100g'] ?? (n['energy_100g'] != null ? n['energy_100g'] / 4.184 : null); if (k == null || !p.product_name) return null;
  const al = p.allergens_tags || [], gl = al.some(a => /gluten/.test(a)), la = al.some(a => /milk|lactose/.test(a));
  return { id: 'c_' + uid(), n: p.product_name + (p.brands ? ' (' + p.brands.split(',')[0] + ')' : ''), cat: 'Otros', k: Math.round(k), p: +(n.proteins_100g || 0), c: +(n.carbohydrates_100g || 0), f: +(n.fat_100g || 0), al: [], warn: 'Datos de Open Food Facts: comprueba la etiqueta.', unit: p.serving_quantity > 0 ? { n: 'ración', g: +p.serving_quantity } : null, flags: { gluten: gl, lactose: la, chocolate: false }, approx: true, custom: true, mic: offMic(n) };
}
ACT.fitOff = () => {
  let res = [], m;
  const m_ = openSheet(`<h2>🔎 Buscar producto</h2><div class="small muted" style="margin-bottom:8px">Nombre o código de barras (los números bajo las rayas). Base de datos Open Food Facts.</div><div class="field"><input id="offq" placeholder="Ej. 8410000123456 o «yogur soja»" autocomplete="off" inputmode="search"></div><button class="btn primary block" data-go style="margin:8px 0">Buscar</button><div id="offr" class="list" style="max-height:42vh;overflow:auto"></div>`); m = m_;
  const box = m.el.querySelector('#offr'), go = async () => {
    const q = m.el.querySelector('#offq').value; if (q.trim().length < 2) return; try { m.el.querySelector('#offq').blur(); } catch (e) { } box.innerHTML = '<div class="small muted" style="padding:10px">Buscando…</div>';
    try { res = (await offFetch(q)).map(offToFood).filter(Boolean); } catch (e) { box.innerHTML = `<div class="small muted" style="padding:10px">No he podido conectar con Open Food Facts desde esta vista (${esc(e.message || e)}). En la versión de GitHub suele funcionar. Mientras tanto, usa «Añadir un alimento nuevo» o la foto de etiqueta.</div>`; return; }
    box.innerHTML = res.length ? res.map((f, i) => `<button class="li" data-i="${i}"><div class="grow"><div class="t">${esc(f.n)}</div><div class="s">${kcalFmt(f.k)} kcal · P ${nf(f.p, 1)} · C ${nf(f.c, 1)} · G ${nf(f.f, 1)} /100 g${foodFlags(f).length ? ' · ⚠ ' + foodFlags(f).join(', ') : ''}</div></div></button>`).join('') : '<div class="small muted" style="padding:10px">Sin resultados.</div>';
    setTimeout(() => { try { box.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { } }, 120);
  };
  m.el.querySelector('[data-go]').onclick = go; m.el.querySelector('#offq').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  box.addEventListener('click', async e => { const b = e.target.closest('[data-i]'); if (!b) return; const f = res[+b.dataset.i]; if (!(await flagCheck(f))) return; const g = await askGrams(f); if (!g) return; S.customFoods.push(f); Store.touch('core'); const d = cDay(), meal = fitMeal(d); logFood(d, meal, f, g, false); m.close(); toast('Añadido a ' + mealName(meal).toLowerCase(), 'ok'); render(); });
};
