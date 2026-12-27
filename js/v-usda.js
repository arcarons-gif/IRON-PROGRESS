/* v-usda.js — alimentos genéricos y micronutrientes de USDA FoodData Central (Foundation y SR Legacy, valores por 100 g).
   Clave: «DEMO_KEY» pública de pruebas (límite bajo) o la tuya propia y gratuita. NO verificado contra la API real desde el entorno de desarrollo. */
(() => {
  const BASE = 'https://api.nal.usda.gov/fdc/v1/foods/search';
  const ID = { 1008: 'k', 1003: 'p', 1004: 'f', 1005: 'c', 1079: 'fiber', 2000: 'sugar', 1087: 'calcium', 1089: 'iron', 1090: 'magnesium', 1092: 'potassium', 1093: 'sodium', 1162: 'vitaminC', 1114: 'vitaminD', 1258: 'saturatedFat', 1253: 'cholesterol' };
  const NUM = { '208': 'k', '203': 'p', '204': 'f', '205': 'c', '291': 'fiber', '269': 'sugar', '301': 'calcium', '303': 'iron', '304': 'magnesium', '306': 'potassium', '307': 'sodium', '401': 'vitaminC', '328': 'vitaminD', '606': 'saturatedFat', '601': 'cholesterol' };
  const TARGET_UNIT = { fiber: 'g', sugar: 'g', saturatedFat: 'g', cholesterol: 'mg', sodium: 'mg', potassium: 'mg', calcium: 'mg', iron: 'mg', magnesium: 'mg', vitaminC: 'mg', vitaminD: 'µg' };
  const ES = { pollo: 'chicken', pavo: 'turkey', ternera: 'beef', cerdo: 'pork', cordero: 'lamb', conejo: 'rabbit', huevo: 'egg', huevos: 'egg', arroz: 'rice', pasta: 'pasta', patata: 'potato', boniato: 'sweet potato', avena: 'oats', pan: 'bread', plátano: 'banana', platano: 'banana', manzana: 'apple', naranja: 'orange', pera: 'pear', fresa: 'strawberry', fresas: 'strawberries', uvas: 'grapes', kiwi: 'kiwi', piña: 'pineapple', mango: 'mango', aguacate: 'avocado', tomate: 'tomato', cebolla: 'onion', zanahoria: 'carrot', brócoli: 'broccoli', brocoli: 'broccoli', espinacas: 'spinach', lechuga: 'lettuce', pimiento: 'pepper', calabacín: 'zucchini', calabacin: 'zucchini', champiñones: 'mushrooms', garbanzos: 'chickpeas', lentejas: 'lentils', alubias: 'beans', judías: 'green beans', salmón: 'salmon', salmon: 'salmon', atún: 'tuna', atun: 'tuna', merluza: 'hake', bacalao: 'cod', gambas: 'shrimp', leche: 'milk', yogur: 'yogurt', queso: 'cheese', almendras: 'almonds', nueces: 'walnuts', anacardos: 'cashews', cacahuetes: 'peanuts', pistachos: 'pistachios', aceite: 'oil', oliva: 'olive', miel: 'honey', tofu: 'tofu', quinoa: 'quinoa', soja: 'soy', maíz: 'corn', maiz: 'corn', cocido: 'cooked', cocida: 'cooked', cocidos: 'cooked', asado: 'roasted', asada: 'roasted', frito: 'fried', frita: 'fried', plancha: 'grilled', natural: 'plain', integral: 'whole grain', blanco: 'white', blanca: 'white', semidesnatada: 'low fat', desnatada: 'nonfat', entera: 'whole', lomo: 'loin', muslo: 'thigh', solomillo: 'tenderloin', pescado: 'fish', verdura: 'vegetables', fruta: 'fruit', crudo: 'raw', cruda: 'raw', hervido: 'boiled', pechuga: 'breast' };
  const STOP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'con', 'sin', 'al', 'a', 'y', 'en']);
  const toEn = q => q.toLowerCase().split(/\s+/).filter(w => w && !STOP.has(w)).map(w => ES[w] || w).join(' ');
  const key = () => (S.settings.fdcKey && /^[A-Za-z0-9]{20,60}$/.test(S.settings.fdcKey)) ? S.settings.fdcKey : 'DEMO_KEY';
  const conv = (v, u, to) => { u = String(u || '').toUpperCase(); const f = { G: 1e6, MG: 1e3, UG: 1 }, t = { g: 1e6, mg: 1e3, 'µg': 1 }[to]; return f[u] && t ? v * f[u] / t : null; };
  function toFood(h) {
    const per = {}, mic = {};
    (h.foodNutrients || []).forEach(n => {
      const k = ID[n.nutrientId] || NUM[String(n.nutrientNumber || '')]; if (!k || n.value == null) return;
      const val = Number(n.value); if (!isFinite(val)) return;
      if (k === 'k') { if (String(n.unitName || '').toUpperCase() === 'KCAL' && per.k == null) per.k = val; return; }
      if (k === 'p' || k === 'c' || k === 'f') { const g = conv(val, n.unitName, 'g'); if (g != null && per[k] == null) per[k] = Math.round(g * 10) / 10; return; }
      const c = conv(val, n.unitName, TARGET_UNIT[k]); if (c != null && mic[k] == null) mic[k] = Math.round(c * 100) / 100;
    });
    if (per.k == null || per.p == null || per.c == null || per.f == null) return null;
    return { id: 'fdc' + h.fdcId, n: String(h.description || '').slice(0, 90), cat: 'USDA', k: per.k, p: per.p, c: per.c, f: per.f, mic, approx: false };
  }
  async function search(q) {
    const url = `${BASE}?query=${encodeURIComponent(toEn(q))}&dataType=${encodeURIComponent('Foundation,SR Legacy')}&pageSize=15&api_key=${key()}`;
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000);
    try {
      const r = await fetch(url, { signal: ctl.signal }); if (r.status === 429) throw new Error('límite de consultas de la clave de pruebas alcanzado');
      if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); return (j.foods || []).map(toFood).filter(Boolean);
    } finally { clearTimeout(to); }
  }
  ACT.usdaOpen = () => {
    let res = [];
    const m = openSheet(`<h2>🌿 Alimentos genéricos (USDA)</h2><p class="small muted">Base pública de EE. UU. con valores por 100 g y micronutrientes. Los nombres salen en inglés; busca en español o inglés.</p>
    <div class="field"><input id="uq" placeholder="Ej. pechuga de pollo cocida, banana" autocomplete="off" inputmode="search"></div><button class="btn primary block" data-go style="margin:8px 0">Buscar</button><div id="ur"></div>
    <details style="margin-top:10px"><summary class="small muted">Clave propia (opcional)</summary><div class="field" style="margin-top:6px"><input id="uk" placeholder="DEMO_KEY (por defecto)" value="${esc(S.settings.fdcKey || '')}"></div><div class="small faint">Gratis en fdc.nal.usda.gov. Se guarda solo en este dispositivo.</div><button class="btn sm" data-key style="margin-top:6px">Guardar clave</button></details>`);
    const box = m.el.querySelector('#ur'), q = m.el.querySelector('#uq');
    const go = async () => {
      const t = q.value.trim(); if (t.length < 2) return; try { q.blur(); } catch (e) { } box.innerHTML = '<div class="small muted" style="padding:10px">Buscando…</div>';
      try { res = await search(t); } catch (e) { box.innerHTML = `<div class="small muted" style="padding:10px">No he podido consultar USDA (${esc(e.message || e)}). ${key() === 'DEMO_KEY' ? 'La clave de pruebas tiene un límite muy bajo: puedes poner la tuya, gratuita, más abajo.' : ''}</div>`; return; }
      box.innerHTML = res.length ? res.map((f, i) => `<button class="li" data-i="${i}"><div class="grow"><div class="t">${esc(f.n)}</div><div class="s">${nf(f.k, 0)} kcal · P ${nf(f.p, 1)} · C ${nf(f.c, 1)} · G ${nf(f.f, 1)} /100 g · ${Object.keys(f.mic).length} micronutrientes</div></div></button>`).join('') : '<div class="small muted" style="padding:10px">Sin resultados.</div>';
      setTimeout(() => { try { box.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { } }, 120);
    };
    m.el.querySelector('[data-go]').onclick = go; q.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    m.el.querySelector('[data-key]').onclick = () => { const v = m.el.querySelector('#uk').value.trim(); if (v && !/^[A-Za-z0-9]{20,60}$/.test(v)) return toast('Esa clave no tiene el formato esperado', 'err'); S.settings.fdcKey = v || ''; Store.touch('core'); toast(v ? 'Clave guardada' : 'Usando la clave de pruebas', 'ok'); };
    box.addEventListener('click', async e => {
      const b = e.target.closest('[data-i]'); if (!b) return; const f = res[+b.dataset.i]; if (!(await flagCheck(f))) return; const g = await askGrams(f); if (!g) return;
      S.customFoods.push(f); Store.touch('core'); const d = cDay(), meal = fitMeal(d); logFood(d, meal, f, g, false); m.close(); toast('Añadido a ' + mealName(meal).toLowerCase(), 'ok'); render();
    });
  };
  window.UsdaFdc = { toFood, toEn };
  const _en = ACT.eatNow;
  ACT.eatNow = function () {
    const r = _en.apply(this, arguments);
    try {
      const sh = [...document.querySelectorAll('.sheet')].pop(), col = sh && sh.querySelector('.col'); if (!col) return r;
      const b = document.createElement('button'); b.className = 'btn block'; b.style.cssText = 'justify-content:flex-start;gap:12px;text-align:left';
      b.innerHTML = '<span style="font-size:22px">🌿</span><span><b>Alimentos genéricos (USDA)</b><span class="small faint" style="display:block;font-weight:400">Con micronutrientes</span></span>';
      b.addEventListener('click', e => { e.stopPropagation(); closeAllSheets(); ACT.usdaOpen(); }); col.appendChild(b);
    } catch (e) { }
    return r;
  };
})();
