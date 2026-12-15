/* v-newfood.js — bebidas habituales y alta rápida de alimentos (estimación automática con Claude) */
[['b_cafe', 'Café solo (sin azúcar)', 2, 0.1, 0, 0, { n: 'taza (60 ml)', g: 60 }],
 ['b_cafe_largo', 'Café americano / largo (sin azúcar)', 1, 0.1, 0, 0, { n: 'taza (200 ml)', g: 200 }],
 ['b_cafe_soja', 'Café con leche de soja (sin azúcar)', 19, 1.6, 0.5, 1, { n: 'taza (200 ml)', g: 200 }],
 ['b_cafe_leche', 'Café con leche sin lactosa', 24, 1.7, 2.4, 0.8, { n: 'taza (200 ml)', g: 200 }],
 ['b_azucar', 'Azúcar', 400, 0, 100, 0, { n: 'sobre / cucharadita (5 g)', g: 5 }],
 ['b_zumo_nat', 'Zumo de naranja natural', 45, 0.7, 10, 0.2, { n: 'vaso (200 ml)', g: 200 }],
 ['b_zumo_env', 'Zumo de naranja envasado', 46, 0.6, 10.5, 0.1, { n: 'vaso (200 ml)', g: 200 }],
 ['b_zumo_pina', 'Zumo de piña o manzana', 48, 0.3, 11.5, 0.1, { n: 'vaso (200 ml)', g: 200 }],
 ['b_te', 'Té o infusión (sin azúcar)', 1, 0, 0.2, 0, { n: 'taza (200 ml)', g: 200 }],
 ['b_agua', 'Agua', 0, 0, 0, 0, { n: 'vaso (250 ml)', g: 250 }]
].forEach(d => { if (!FOODS.some(f => f.id === d[0])) FOODS.push(F(d[0], d[1], 'Bebidas', d[2], d[3], d[4], d[5], { unit: d[6] })); });

/* nuevo alimento: Claude lo estima por el nombre, o se rellena a mano */
async function newFoodFlow(name) {
  const sample = await photoSample();
  if (!sample) return foodForm(null, { n: name });
  return new Promise(res => {
    const m = openSheet('', { sticky: true }); let busy = false, done = false;
    const finish = v => { if (done) return; done = true; m.close(); res(v); };
    const draw = (msg) => {
      m.el.innerHTML = `<div class="grab"></div><h2>Alimento nuevo</h2><div class="field"><label>¿Qué es?</label><input id="nfn" value="${esc(name)}" placeholder="Ej.: café con leche, zumo de piña, albóndigas…" autocomplete="off"></div>
      <button class="btn primary big block" data-k="est" ${busy ? 'disabled' : ''}>${busy ? 'Calculando…' : icon('bolt', 'sm') + ' Que lo estime Claude'}</button>
      ${msg ? `<div class="small amber" style="margin-top:8px">${esc(msg)}</div>` : ''}<button class="btn block" data-k="manual" style="margin-top:8px">Rellenarlo a mano</button><button class="btn ghost block" data-k="x" style="margin-top:8px">Cancelar</button>
      <div class="small faint" style="margin-top:8px">Te enseño los valores antes de guardar para que los revises.</div>`;
      m.el.querySelector('#nfn').addEventListener('input', e => { name = e.target.value; });
    };
    m.el.addEventListener('click', async e => {
      const k = (e.target.closest('[data-k]') || { dataset: {} }).dataset.k; if (!k || busy) return;
      if (k === 'x') finish(null);
      else if (k === 'manual') { m.close(); done = true; res(await foodForm(null, { n: name })); }
      else if (k === 'est') {
        if (!name.trim()) { draw('Escribe primero qué alimento es.'); return; }
        busy = true; draw();
        try {
          const o = await sample.json(`Estima los valores nutricionales medios por 100 g (sólidos) o por 100 ml (líquidos) de este alimento o bebida, tal como se vende o se consume en España: "${name.trim()}". Si es un producto de una marca concreta, usa lo que sepas de él o un valor medio de su categoría. Responde SOLO con JSON: {"n":"nombre claro en español","cat":"Proteínas|Legumbres|Cereales y féculas|Frutas|Verduras|Grasas y frutos secos|Lácteos y alternativas|Bebidas|Otros","k":0,"p":0,"c":0,"f":0,"unit":{"n":"ración habitual con su cantidad, p. ej. vaso (200 ml)","g":0},"gluten":false,"lactose":false,"chocolate":false,"note":"una frase sobre la suposición"}`, { modelTier: 'quick' });
          if (!o || !(+o.k >= 0) || !o.n) throw new Error('respuesta sin valores');
          const cats = [...new Set([...FOODS.map(x => x.cat), 'Otros'])];
          const pre = { n: String(o.n), cat: cats.includes(o.cat) ? o.cat : 'Otros', k: Math.round(+o.k), p: +(+o.p || 0).toFixed(1), c: +(+o.c || 0).toFixed(1), f: +(+o.f || 0).toFixed(1), unit: o.unit && +o.unit.g > 0 ? { n: String(o.unit.n || 'unidad'), g: +o.unit.g } : null, flags: { gluten: !!o.gluten, lactose: !!o.lactose, chocolate: !!o.chocolate }, approx: true, note: String(o.note || '') };
          m.close(); done = true; res(await foodForm(null, pre));
        } catch (er) {
          /* respaldo: si la IA no responde, busca el alimento en Open Food Facts (datos reales por 100 g) */
          try { const L = (await offFetch(name.trim())).map(offToFood).filter(Boolean); if (L.length) { const f = L[0]; m.close(); done = true; res(await foodForm(null, { n: name.trim(), cat: 'Otros', k: f.k, p: f.p, c: f.c, f: f.f, unit: f.unit, flags: f.flags, approx: true, note: 'La IA no ha respondido. Valores de «' + f.n + '» en Open Food Facts: revísalos.' })); return; } } catch (e2) { }
          busy = false; draw('No he podido estimarlo' + (er && er.message ? ' (' + String(er.message).slice(0, 140) + ')' : '') + '. Rellénalo a mano.'); }
      }
    });
    draw();
  });
}
