/* v-photo.js — foto de un envase o de lo que comes → calorías y macros (Claude analiza la foto) */
async function photoSample() {
  try { return await aiSample(); } catch (e) { return null; }
}
async function prepImage(file) {
  const draw = (w, h, src) => { const k = Math.min(1, 1600 / Math.max(w, h)), cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height); return new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85)); };
  try { const bmp = await createImageBitmap(file), b = await draw(bmp.width, bmp.height, bmp); if (b) return b; } catch (e) { }
  const url = URL.createObjectURL(file);
  try { const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img')); i.src = url; }), b = await draw(img.naturalWidth, img.naturalHeight, img); if (b) return b; } catch (e) { } finally { URL.revokeObjectURL(url); }
  return /^image\/(jpeg|png|webp|gif)$/.test(file.type) ? file : null;
}
function photoPrompt(txt, prev, corr, ref) {
  return `Eres el nutricionista de una app de fitness en español. Analiza la(s) foto(s): lo que la persona ha comido o bebido (puede ser el envase o la etiqueta nutricional, y/o la comida servida).
Reglas:
1. Identifica cada alimento o bebida distinto.
2. Si ves una etiqueta nutricional o un envase reconocible, usa sus valores por 100 g/ml y el peso del envase. Si no, usa valores medios de un alimento equivalente.
3. Cantidad consumida: si la persona la indica (texto abajo: "la mitad", "30 g", "2 latas"…), úsala. Si no, estima la ración que se ve (envase abierto, plato, vaso…) y di "estimación visual".
4. kcal, p, c y f son el TOTAL de lo consumido (no por 100 g). grams = gramos o ml consumidos. Redondea sin decimales.
5. Si falta un dato clave que cambia mucho el resultado (cuánto ha comido), ponlo en "question" como pregunta corta; aun así da tu mejor estimación.
MEDIDAS (tú mismo estimas el tamaño, la persona NO te lo va a decir): busca en la foto objetos de referencia y úsalos como regla: mechero (≈ 8 cm de largo), cubiertos (cuchillo de mesa ≈ 22 cm, tenedor ≈ 19 cm), vaso (≈ 8 cm de ancho), móvil (≈ 15 cm), mano, teclado o portátil. Si no hay ninguno, supón un plato llano de 24–26 cm, un plato de postre/pequeño de 18–20 cm y un bol de 14–16 cm. Calcula el área que ocupa cada alimento y su altura aproximada, pasa a volumen y a gramos con la densidad típica.
Si hay varios platos o recipientes, cada alimento es un item distinto. Referencias de ración: loncha de jamón serrano 10–15 g (un plato pequeño con unas 8–12 lonchas ≈ 90–150 g); rebanada de pan de barra o hogaza 30–45 g; pan con tomate o aceite: suma el aceite (≈ 5–10 g por rebanada); huevo mediano 55 g; filete de pollo 120–180 g; ración de arroz o pasta cocida 150–250 g.
Cuenta el aceite, la mantequilla y las salsas que probablemente lleve la preparación (dilo en note). Da un rango realista (kcalMin y kcalMax) y tu confianza. Nunca devuelvas items vacíos si ves comida: da siempre tu mejor estimación.
Responde SOLO con JSON: {"items":[{"name":"","grams":0,"kcal":0,"kcalMin":0,"kcalMax":0,"confidence":"alta|media|baja","p":0,"c":0,"f":0,"gluten":false,"lactose":false,"chocolate":false,"basis":"etiqueta|estimación visual|dato del usuario","note":"una frase con la suposición clave"}],"question":""}
Si las fotos no muestran comida ni bebida: items [] y explícalo en question.
${txt ? `Lo que dice la persona sobre la cantidad o el contexto: "${txt}"\n` : ''}${prev ? `Tu análisis anterior fue: ${JSON.stringify(prev)}\nLa persona lo corrige así: "${corr}". Recalcula teniendo en cuenta la corrección.\n` : ''}`;
}
const PH = { files: [], res: null, meal: null, off: true, plate: false, ref: 'plato llano de unos 26 cm' };
const PH_REFS = [['plato llano de unos 26 cm', 'Plato llano'], ['plato hondo de unos 22 cm', 'Plato hondo'], ['plato de postre de unos 20 cm', 'Plato pequeño'], ['bol de unos 15 cm', 'Bol'], ['tupper rectangular de unos 18 cm de largo', 'Tupper'], ['', 'No lo sé']];
ACT.offPhoto = async () => {
  const sample = await photoSample();
  if (!sample) { toast((typeof sbOk === 'function' && sbOk()) ? 'Entra en tu cuenta para analizar fotos con IA' : 'Para analizar fotos fuera de Claude, pega tu clave de API en Perfil → IA fuera de Claude', 'err'); return; }
  const lim = await sample.limits().catch(() => null);
  if (!lim || !lim.images) { toast('El envío de fotos no está disponible en esta vista', 'err'); return; }
  PH.files = []; PH.res = null; PH.meal = typeof offMeal === 'function' ? offMeal() : 'merienda'; const plate = PH.plate; PH.plate = false; PH.off = !plate; PH.isPlate = plate;
  const m = openSheet('', { sticky: true }); let busy = false, ctl = null, thumbs = [], txt = '';
  const draw = () => {
    const r = PH.res;
    m.el.innerHTML = `<div class="grab"></div><div class="row sb"><h2 style="margin:0">Foto de lo que comes</h2><button class="ibtn sm" data-k="x" aria-label="Cerrar">${icon('x', 'sm')}</button></div>
    <div class="small muted" style="margin:6px 0 10px">${PH.isPlate ? 'Haz la foto desde arriba, con el plato entero y bien iluminado. Si hay algo al lado (mechero, cubiertos, vaso, móvil) lo uso de medida: no hace falta que me digas el tamaño del plato.' : 'Haz una foto del envase (mejor con la etiqueta) o de la comida. Dime cuánto te has comido y calculo las calorías.'}</div>
    <input type="file" id="phf" accept="image/*" multiple hidden>
    <div class="row wrap" style="margin-bottom:8px"><button class="btn primary" data-k="pick">${icon('plus', 'sm')} ${PH.files.length ? 'Añadir otra foto' : 'Hacer o elegir foto'}</button>${PH.files.length ? `<button class="btn ghost" data-k="clear">Quitar fotos</button>` : ''}</div>
    ${thumbs.length ? `<div class="row wrap" style="gap:8px;margin-bottom:8px">${thumbs.map(u => `<img src="${u}" style="width:78px;height:78px;object-fit:cover;border-radius:12px" alt="foto">`).join('')}</div>` : ''}
    <div class="field"><label>${PH.isPlate ? '¿Algo que deba saber? (opcional)' : '¿Cuánto has comido? (opcional)'}</label><input id="pht" placeholder="${PH.isPlate ? 'Ej.: con aceite de oliva · sin pan · me he comido la mitad' : 'Ej.: la mitad de la bolsa · 30 g · 2 latas'}" value="${esc(txt)}" autocomplete="off"></div>
    <div class="seg" style="margin:8px 0">${MEALS.map(([k, n]) => `<button class="${PH.meal === k ? 'on' : ''}" data-meal="${k}">${n}</button>`).join('')}</div>
    <label class="row small" style="gap:8px;margin-bottom:10px;${PH.isPlate ? 'display:none' : ''}"><input type="checkbox" id="pho" ${PH.off ? 'checked' : ''}> Marcar como fuera de dieta</label>
    <button class="btn primary big block" data-k="go" ${PH.files.length && !busy ? '' : 'disabled'}>${busy ? 'Analizando…' : icon('bolt', 'sm') + ' Calcular'}</button>
    ${busy ? `<button class="btn block" style="margin-top:8px" data-k="stop">Parar</button>` : ''}
    <div id="phr">${r ? resHtml(r) : ''}</div>`;
    const f = m.el.querySelector('#phf'); f.addEventListener('change', async () => {
      try {
        const arr = [...f.files].slice(0, Math.max(1, (lim.images.maxCount || 4) - PH.files.length)); let bad = 0;
        for (const x of arr) { const b = await prepImage(x); if (!b) { bad++; continue; } PH.files.push(b); thumbs.push(URL.createObjectURL(b)); }
        if (bad) toast('No he podido leer ' + (bad > 1 ? 'esas fotos' : 'esa foto') + ' (formato no compatible). Prueba con otra o haz una captura de pantalla.', 'err');
      } catch (err) { toast('Error al cargar la foto: ' + ((err && err.message) || err), 'err'); }
      PH.res = null; draw();
    });
    const t = m.el.querySelector('#pht'); t.addEventListener('input', e => { txt = e.target.value; });
    m.el.querySelector('#pho').addEventListener('change', e => { PH.off = e.target.checked; });
  };
  const resHtml = r => {
    if (r.error) return `<div class="card flat" style="margin-top:10px"><div class="small amber">${esc(r.error)}</div>${r.raw ? `<div class="small faint" style="margin-top:6px">La IA respondió: «${esc(String(r.raw).slice(0, 200))}»</div>` : ''}</div>`;
    const its = r.items || [];
    return `<div style="margin-top:12px">${r.question ? `<div class="hint small" style="margin-bottom:8px">${esc(r.question)}</div>` : ''}${its.length ? its.map((it, i) => `<div class="card" data-i="${i}"><label class="row" style="gap:8px"><input type="checkbox" data-in="${i}" checked><b class="grow">${esc(it.name)}</b></label>${typeof photoMatchHtml === 'function' ? photoMatchHtml(it, i) : ''}<div class="small muted" style="margin:2px 0 8px">${esc(it.basis || '')}${it.note ? ' · ' + esc(it.note) : ''}</div>
      <div class="fgrid"><div class="field"><label>Cantidad (g/ml)</label><input inputmode="decimal" data-f="g" value="${nf(it.grams, 0)}"></div><div class="field"><label>kcal</label><input inputmode="decimal" data-f="k" value="${nf(it.kcal, 0)}"></div><div class="field"><label>Prot. (g)</label><input inputmode="decimal" data-f="p" value="${nf(it.p, 0)}"></div><div class="field"><label>Hidr. (g)</label><input inputmode="decimal" data-f="c" value="${nf(it.c, 0)}"></div><div class="field"><label>Grasa (g)</label><input inputmode="decimal" data-f="f" value="${nf(it.f, 0)}"></div></div>${(it.gluten || it.lactose || it.chocolate) ? `<div class="small"><span class="tag-al">⚠ ${[it.gluten ? 'gluten' : '', it.lactose ? 'lactosa' : '', it.chocolate ? 'chocolate' : ''].filter(Boolean).join(', ')}</span></div>` : ''}</div>`).join('') + `<button class="btn primary block" data-k="add">${icon('check', 'sm')} Añadir al diario</button>` : ''}
      <div class="field" style="margin-top:10px"><label>¿Algo está mal? Corrígeme</label><input id="phc" placeholder="Ej.: eran 40 g · era sin azúcar" autocomplete="off"></div><button class="btn block" data-k="fix">Recalcular con la corrección</button></div>`;
  };
  const run = async (corr) => {
    busy = true; ctl = new AbortController(); draw();
    try {
      const ask = pr => sample.json(pr, { images: PH.files, modelTier: 'default', signal: ctl.signal, cache: false, kind: 'photo' });
      const P0 = photoPrompt(txt.trim(), corr ? PH.res : null, corr, '');
      let out; try { out = await ask(P0); } catch (e1) { if (e1 && /datos válidos/.test(String(e1.message))) { out = await ask(P0 + '\nIMPORTANTE: tu respuesta debe ser ÚNICAMENTE el objeto JSON, empezando por { y acabando por }, sin texto ni explicaciones.'); } else throw e1; }
      if (!out || !Array.isArray(out.items)) throw { code: 'invalid_json' };
      out.items = out.items.map(x => ({ name: String(x.name || 'Alimento'), grams: +x.grams || 100, kcal: +x.kcal || 0, p: +x.p || 0, c: +x.c || 0, f: +x.f || 0, gluten: !!x.gluten, lactose: !!x.lactose, chocolate: !!x.chocolate, basis: String(x.basis || ''), note: String(x.note || '') + ((+x.kcalMin > 0 && +x.kcalMax > 0 && PH.isPlate) ? ` · Rango aprox. ${Math.round(x.kcalMin)}–${Math.round(x.kcalMax)} kcal` : '') + (PH.isPlate && x.confidence ? ` · Confianza ${String(x.confidence)}` : '') }));
      out.question = String(out.question || ''); PH.res = out;
    } catch (e) {
      const c = e && e.code; if (c === 'cancelled') PH.res = null;
      else PH.res = { raw: e && e.raw, error: c === 'not_granted' ? 'Necesito tu permiso para que la IA analice la foto.' : c === 'rate_limited' ? 'Demasiadas peticiones o límite de uso: prueba dentro de un rato.' : c === 'images_unavailable' ? 'Esta vista no permite enviar fotos a la IA. Abre la app dentro de Claude (no desde un enlace suelto).' : c === 'session_expired' ? 'Tu sesión de Claude ha caducado: vuelve a abrir la app.' : c === 'sampling_disabled' ? 'La IA no está disponible para tu cuenta ahora mismo.' : c === 'image_rejected' ? 'No he podido leer esa foto. Prueba con otra.' : 'No he conseguido calcularlo (' + (c || (e && e.message) || 'error') + '). Prueba otra foto o escríbelo a mano.' };
    }
    busy = false; ctl = null; draw();
  };
  m.el.addEventListener('click', e => {
    const mb = e.target.closest('[data-meal]'); if (mb) { PH.meal = mb.dataset.meal; draw(); return; }
    const rb = e.target.closest('[data-ref]'); if (rb) { PH.ref = rb.dataset.ref; draw(); return; }
    const k = (e.target.closest('[data-k]') || {}).dataset && e.target.closest('[data-k]').dataset.k; if (!k) return;
    if (k === 'x') { if (ctl) ctl.abort(); thumbs.forEach(u => URL.revokeObjectURL(u)); m.close(); render(); }
    else if (k === 'pick') m.el.querySelector('#phf').click();
    else if (k === 'clear') { PH.files = []; thumbs = []; PH.res = null; draw(); }
    else if (k === 'go') run(null);
    else if (k === 'stop') { if (ctl) ctl.abort(); }
    else if (k === 'fix') { const c = (m.el.querySelector('#phc') || {}).value || ''; if (!c.trim()) { toast('Escribe qué hay que corregir', 'err'); return; } run(c.trim()); }
    else if (k === 'add') {
      const cards = [...m.el.querySelectorAll('[data-i]')]; let n = 0, kc = 0;
      cards.forEach(cd => {
        if (!cd.querySelector('[data-in]').checked) return; const i = +cd.dataset.i, it = PH.res.items[i], v = {};
        cd.querySelectorAll('[data-f]').forEach(x => { v[x.dataset.f] = parseFloat(String(x.value).replace(',', '.')) || 0; });
        if (!(v.g > 0)) return; const per = x => x / v.g * 100;
        const food = { id: 'c_' + uid(), n: it.name, cat: PH.off ? 'Fuera de dieta' : 'Platos', k: per(v.k), p: per(v.p), c: per(v.c), f: per(v.f), al: [], warn: '', unit: null, flags: { gluten: it.gluten, lactose: it.lactose, chocolate: it.chocolate }, approx: true, custom: true, off: PH.off };
        { const dbm = cd.querySelector('[data-db]'), mf = dbm && dbm.checked && typeof photoMatch === 'function' ? photoMatch(it.name) : null; if (mf) logFood(nDate(), PH.meal, mf, v.g, PH.off); else { S.customFoods.push(food); logFood(nDate(), PH.meal, food, v.g, PH.off); } } n++; kc += v.k;
      });
      if (!n) { toast('Marca al menos un alimento', 'err'); return; }
      Store.touch('core'); toast(`${n} añadido(s) · ${kcalFmt(kc)} kcal`, 'ok'); thumbs.forEach(u => URL.revokeObjectURL(u)); m.close(); render();
    }
  });
  draw();
};

ACT.platePhoto = () => { PH.plate = true; return ACT.offPhoto(); };
