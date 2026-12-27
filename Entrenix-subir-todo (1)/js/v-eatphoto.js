/* v-eatphoto.js — UN solo botón de foto para comer: código de barras → Open Food Facts; plato, bebida o etiqueta → IA,
   contrastando el resultado con tu base de alimentos; si no existe, se crea con la estimación. */
(function () {
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ');
  const STOP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'con', 'sin', 'al', 'en', 'y', 'a', 'un', 'una', 'cruda', 'crudo', 'cocido', 'cocida']);
  const toks = s => norm(s).split(/\s+/).filter(t => t.length >= 3 && !STOP.has(t));
  /* alimento de tu base cuyo nombre coincide con lo que la IA ha visto */
  window.photoMatch = function (name) {
    try {
      const t = toks(name); if (!t.length) return null; let best = null, bs = 0;
      allFoods().forEach(f => { const ft = new Set(toks(f.n)); if (!ft.size) return; const hit = t.filter(x => ft.has(x) || [...ft].some(y => y.startsWith(x) || x.startsWith(y))).length, sc = hit / Math.max(t.length, 1) * (hit / Math.max(ft.size, 1) * 0.5 + 0.5); if (hit >= 1 && hit === t.length && sc > bs) { best = f; bs = sc; } });
      return bs >= 0.5 ? best : null;
    } catch (e) { return null; }
  };
  window.photoMatchHtml = function (it, i) {
    const m = window.photoMatch(it.name); if (!m) return '';
    return `<label class="row small" style="gap:8px;margin:0 0 6px"><input type="checkbox" data-db="${i}" checked><span>Usar «${esc(m.n)}» de tu base de datos (${kcalFmt(m.k)} kcal/100 g) en vez de la estimación</span></label>`;
  };

  async function barcodeFrom(file) {
    try {
      if (!('BarcodeDetector' in window)) return null;
      const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }), bmp = await createImageBitmap(file), r = await det.detect(bmp);
      return r && r[0] && r[0].rawValue ? r[0].rawValue : null;
    } catch (e) { return null; }
  }
  async function viaBarcode(code) {
    const L = (await offFetch(code)).map(offToFood).filter(Boolean); if (!L.length) return false;
    const f = L[0]; if (!(await flagCheck(f))) return true;
    const g = await askGrams(f); if (!g) return true;
    S.customFoods.push(f); Store.touch('core'); const meal = mealNow(); logFood(cDay(), meal, f, g, false);
    toast('Añadido a ' + mealName(meal).toLowerCase() + ': ' + f.n.replace(/ \(.*\)/, ''), 'ok'); render(); return true;
  }
  async function viaAI(file) {
    const before = document.querySelectorAll('.sheet').length;
    PH.plate = true;   /* no es «fuera de dieta» */
    ACT.offPhoto && await ACT.offPhoto();
    const sh = [...document.querySelectorAll('.sheet')].pop();
    if (!sh || document.querySelectorAll('.sheet').length <= before) { try { ACT.fitOff(); } catch (e) { } return; }   // sin IA disponible: queda la búsqueda escrita
    const inp = sh.querySelector('#phf'); if (!inp) return;
    try { const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; inp.dispatchEvent(new Event('change')); } catch (e) { return; }
    setTimeout(() => { const go = sh.querySelector('[data-k="go"]'); if (go && !go.disabled) go.click(); }, 900);
  }
  ACT.eatPhoto = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.addEventListener('change', async () => {
      const file = inp.files && inp.files[0]; inp.remove(); if (!file) return;
      toast('Mirando la foto…');
      try {
        const code = await barcodeFrom(file);
        if (code) { try { if (await viaBarcode(code)) return; toast('Ese código no está en Open Food Facts: lo estimo con la foto'); } catch (e) { toast('Sin conexión con Open Food Facts: lo estimo con la foto'); } }
        await viaAI(file);
      } catch (e) { toast('No se pudo procesar la foto', 'err'); }
    });
    inp.click();
  };
})();
