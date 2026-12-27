/* v-nutux.js — Nutrición: contenido personal solo para cuentas antiguas, orden más claro y menú "Más" sin duplicados */
const nuGen = () => !!(S.settings && S.settings.setupDone);       // cuentas creadas con el asistente = versión genérica
const nuAvoidTxt = () => { const av = (typeof obAvoid === 'function' ? obAvoid() : {}), n = (typeof OB_AVOID !== 'undefined' ? OB_AVOID : []).filter(([k]) => av[k]).map(([, v]) => v.toLowerCase()); return n.length ? 'sin ' + n.join(', ') : 'según tus preferencias'; };
/* 1) la tarjeta "pendiente de anotar" era una nota puntual de un usuario: solo si hay historial anterior a esa fecha */

/* 2) tiendas fijas de una zona concreta: solo en cuentas antiguas */
const _nShopNU = nShop;
nShop = function () { if (!nuGen()) return _nShopNU.apply(this, arguments); const saved = SHOP_STORES.splice(0); try { return _nShopNU.apply(this, arguments).replace(/<div class="card"><h4>On compres<\/h4><\/div>/, ''); } finally { SHOP_STORES.push(...saved); } };
/* 3) textos y orden de «Comer» */
const _vNutNU = V.nutri;
V.nutri = function () {
  /* la nota «pendiente de anotar» era de un usuario concreto: solo si hay historial anterior a esa fecha */
  const pend = PENDING.slice(), hide = pend.length && !Object.keys(S.food).some(d => d < pend[0].date); if (hide) PENDING.splice(0);
  let h; try { h = _vNutNU.apply(this, arguments); } finally { if (hide) PENDING.push(...pend); } if (nuGen()) h = h.replace(/entrenas ≈18:00/g, 'día de entreno').replace(/Entreno ≈18:00 · merienda ≈16:45 \(hidratos, poca grasa\) · cena después con proteína e hidratos/g, 'Antes de entrenar: hidratos y poca grasa · después: proteína e hidratos');
  h = h.replace(/según tu entrenamiento, sin gluten ni lactosa y sin lo que no te gusta\./, 'según tu entrenamiento, ' + nuAvoidTxt() + ' y sin lo que no te gusta.');
  if (UI.sub.nutri === 'comer') { /* si no hay menú, lo primero es crearlo */
    const a = h.indexOf('<div class="card"><h3 style="margin:0 0 6px">Sin menú este día'); if (a >= 0) { const sin = h.slice(a), end = sin.indexOf('</div>', sin.indexOf('</button></div>') >= 0 ? 0 : 0); let depth = 0, j = 0; const re = /<div\b|<\/div>/g; let m; while ((m = re.exec(sin))) { depth += m[0] === '</div>' ? -1 : 1; if (depth === 0) { j = m.index + 6; break; } } const card = sin.slice(0, j), rest = h.slice(0, a) + sin.slice(j), q = rest.indexOf('<div class="card"><div class="ctitle"><h4>⚡'), q2 = q >= 0 ? q : rest.indexOf('Añadir rápido'); if (q >= 0) h = rest.slice(0, q) + card + rest.slice(q); }
  }
  return h;
};
/* 4) menú «Más»: sin duplicados y por grupos */
(() => {
  const by = {}; MAS.forEach(m => by[m[0]] = m); const lab = (k, t, s) => { if (by[k]) { by[k][1] = t; if (s != null) by[k][2] = s; } };
  lab('alimentos', 'Base de alimentos', 'Buscar, añadir y editar alimentos'); lab('gustos', '👍 Mis gustos', 'Marca Sí / No en los alimentos'); lab('compra2', 'Lista de la compra detallada', 'Por semana y por tienda');
  lab('plan', 'Plan semanal (editar)', 'Cambiar alimento a alimento'); lab('recetas', 'Comidas y recetas guardadas', 'Tus platos y recetas');
  const order = ['diario', 'panel', 'micros', 'cal', 'plan', 'menus', 'recetas', 'gustos', 'alimentos', 'horario', 'nutri', 'despensa', 'compra2'];
  const rank = k => { const i = order.indexOf(k); return i < 0 ? 50 : i; }; MAS.sort((a, b) => rank(a[0]) - rank(b[0]));
})();
