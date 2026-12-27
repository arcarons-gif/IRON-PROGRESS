/* v-alergias.js — Nutrición > Más > Alergias e intolerancias (claro, editable) + aviso en Comer si aún no se han indicado */
(function () {
  if (typeof V === 'undefined' || !V.nutri || typeof OB_AVOID === 'undefined') return;
  const KEY = 'alerg';
  if (!SIMPLE.includes(KEY)) SIMPLE.push(KEY);
  try { if (!MAS.some(m => m[0] === KEY)) MAS.unshift([KEY, '🚫 Alergias e intolerancias', 'Qué no puedes o no quieres comer: gluten, lactosa, frutos secos…']); } catch (e) { }
  const av = () => S.settings.avoid || (S.settings.avoid = {});
  const names = () => OB_AVOID.filter(([k]) => av()[k]).map(([, n]) => n);
  function apply() {   /* recalcula qué alimentos se evitan solos (los que el usuario marcó como «me gusta» se respetan) */
    const s = S.settings, m = prefMap(), prev = s.autoDis || [];
    prev.forEach(id => { if (m[id] === 'dislike') delete m[id]; });
    const now = []; allFoods().forEach(f => { if (obBlocked(f.id)) { if (m[f.id] !== 'like') { m[f.id] = 'dislike'; now.push(f.id); } } });
    s.autoDis = now; s.avoidAsked = true; Store.touch('core');
  }
  const DIETS = [['omni', 'De todo'], ['veg', 'Vegetariana'], ['vegan', 'Vegana']];
  function screen() {
    const a = av(), d = S.settings.diet || 'omni';
    const chip = (on, act, k, t) => `<button class="chip ${on ? 'on' : ''}" data-act="${act}" data-k="${k}">${t}</button>`;
    return `<div class="screen"><div class="head"><div><div class="sub">Nutrición</div><h1>Alergias</h1></div></div>
<button class="btn sm" data-act="sub" data-k="nutri" data-s="mas" style="margin-bottom:12px">${icon('chevl', 'sm')} Volver</button>
<div class="card"><h4>🚫 Alergias e intolerancias</h4><p class="small muted" style="margin:6px 0 10px">Marca lo que no puedes o no quieres comer. Esos alimentos no saldrán en tus menús ni en tus sugerencias y te avisaré si intentas anotarlos.</p>
<div class="row wrap" style="gap:8px">${OB_AVOID.map(([k, n]) => chip(!!a[k], 'alToggle', k, (a[k] ? '✓ ' : '') + n)).join('')}</div>
<div class="small faint" style="margin-top:10px">${names().length ? 'Evitas: <b>' + esc(names().join(', ')) + '</b>.' : 'Ahora mismo no has marcado ninguna: no se evita nada.'}</div>
<button class="btn ghost sm" data-act="alNone" style="margin-top:10px">No tengo ninguna</button></div>
<div class="card"><h4>🥗 Tipo de dieta</h4><div class="row wrap" style="gap:8px;margin-top:8px">${DIETS.map(([k, n]) => chip(d === k, 'alDiet', k, n)).join('')}</div></div>
<div class="card"><h4>👍 Alimento por alimento</h4><p class="small muted" style="margin:6px 0 10px">Si hay algo concreto que no quieres (o que te encanta), márcalo en «Mis gustos».</p><button class="btn block" data-act="sub" data-k="nutri" data-s="gustos">Abrir Mis gustos</button></div>
<div class="small faint" style="margin:8px 0">Esta lista es una ayuda: en alergias graves revisa siempre las etiquetas y consulta a tu médico. La app puede equivocarse al clasificar un alimento.</div></div>`;
  }
  ACT.alToggle = el => { const k = el.dataset.k; av()[k] = !av()[k]; if (!av()[k]) delete av()[k]; apply(); render(); };
  ACT.alNone = () => { S.settings.avoid = {}; apply(); toast('Sin alergias ni intolerancias', 'ok'); render(); };
  ACT.alDiet = el => { S.settings.diet = el.dataset.k; apply(); render(); };
  const prev = V.nutri;
  V.nutri = function () {
    if (UI.sub.nutri === KEY) return screen();
    let h = prev.apply(this, arguments);
    if (UI.sub.nutri !== 'comer') return h;
    try {
      const i = h.indexOf('role="tablist"'); if (i < 0) return h; const e = h.indexOf('</div>', i) + 6, asked = S.settings.avoidAsked || Object.keys(av()).length;
      const b = asked
        ? `<button class="card flat" data-act="sub" data-k="nutri" data-s="${KEY}" style="text-align:left;width:100%;color:var(--tx);margin:0 0 10px;padding:10px 12px"><span class="small">🚫 Alergias: <b>${names().length ? esc(names().join(', ')) : 'ninguna'}</b></span> <span class="small" style="float:right;color:var(--lime)">Editar</span></button>`
        : `<button class="card hero" data-act="sub" data-k="nutri" data-s="${KEY}" style="text-align:left;width:100%;color:var(--tx);margin:0 0 10px"><b>🚫 ¿Tienes alergias o intolerancias?</b><div class="small muted" style="margin-top:4px">Indícalas para que no te proponga nada que no puedas comer.</div></button>`;
      h = h.slice(0, e) + b + h.slice(e);
    } catch (x) { }
    return h;
  };
  /* usuarios que ya existían (con datos y sin lista de alergias): se conserva lo que tenían, una sola vez */
  const _r = render; let mig = false;
  render = function () {
    if (!mig && S && S.settings) {
      mig = true;
      if (!S.settings.avoidMig) { S.settings.avoidMig = true; if (S.settings.avoid === undefined && typeof hasLocalData === 'function' && hasLocalData()) { S.settings.avoid = { gluten: 1, lactose: 1, chocolate: 1 }; S.settings.avoidAsked = true; } Store.touch('core'); }
    }
    return _r.apply(this, arguments);
  };
})();
