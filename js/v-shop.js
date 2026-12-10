/* v-shop.js — lista de la compra adaptada a Bonpreu Centelles (08540) y Esclat Malla (zona 08553 Seva) */
const SHOP_DATE = '3 dic 2026';
const SHOP_STORES = [
  { id: 'cent', n: 'Bonpreu Centelles', addr: 'C. Sant Josep, 44 · 08540 Centelles', tel: '938 268 716', hours: 'Dill.–dis. 9–21 h · dg. 9–14:30 h · 8 dic. tancat' },
  { id: 'mall', n: 'Esclat Malla (hipermercat)', addr: 'Ctra. C-17, km 55 · 08522 Malla', tel: '938 268 824', hours: 'Dill.–dis. 9–21 h · oberts dg. 6, 13 i 20 dic. i 8 dic. (9–21 h)', note: 'Té carnisseria, peixateria, fruiteria i fleca de mostrador.' }
];
/* productos reales de la botiga en línia de BonpreuEsclat (consultados el 3-12-2026). g = contenido del envase en gramos */
const SHOP_CAT = {
  huevo: [{ n: 'Ous frescos M gallines soltes (12 u.)', g: 660, p: 2.85 }, { n: 'Ous frescos L gallines soltes (12 u.)', g: 720, p: 3.05 }, { n: 'Ous frescos M aire lliure (6 u.)', g: 330, p: 1.99 }],
  pollo: [{ n: 'Bonpreu Pit de pollastre', g: 450, p: 4.39, t: 'fresc' }, { n: 'Bonpreu Pit de pollastre filetejat', g: 700, p: 6.45, t: 'fresc' }, { n: 'Bonpreu Pit de pollastre al buit', g: 1000, p: 8.25, t: 'fresc' }],
  pavo: [{ n: 'Bonpreu Pit filetejat d’indiot tall prim', g: 500, p: 5.59, t: 'fresc' }, { n: 'Bonpreu Pit d’indiot filetejat extra fi', g: 375, p: 5.39, t: 'fresc' }],
  salmon: [{ n: 'Escalopins de salmó', g: 300, p: 8.59, t: 'fresc' }, { n: 'Supremes de salmó vermell salvatge', g: 200, p: 8.39, t: 'fresc' }, { n: 'Suprema de salmó', g: 500, p: 14.99, t: 'fresc' }],
  merluza: [{ n: 'Filets de lluç Argentí sense pell', g: 400, p: 3.99, t: 'congelat' }, { n: 'Filets de lluç del Cap sense pell', g: 800, p: 8.95, t: 'congelat' }, { n: 'Filet de lluç del cap', g: 320, p: 8.79, t: 'fresc' }],
  atun: [{ n: 'Bonpreu Tonyina clara al natural (6 × 56 g)', g: 336, p: 4.20 }, { n: 'Calvo Tonyina clara super natural (3 × 56 g)', g: 168, p: 3.65 }],
  bp_pilota_caldo: [{ n: 'Bonpreu Pilota pel caldo (4 u.)', g: 500, p: 5.35 }, { n: 'Bonpreu Pilota pel caldo', g: 300, p: 3.59 }],
  tofu: [{ n: 'Bonpreu Tofu ecològic', g: 300, p: 2.45 }, { n: 'Natursoy Tofu fresc ecològic', g: 250, p: 2.99 }],
  lentejas: [{ n: 'Bonpreu Llenties cuites', g: 400, p: 0.89 }, { n: 'Luengo Llenties cuites', g: 400, p: 1.30 }],
  garbanzos: [{ n: 'Bonpreu Cigrons cuits extra', g: 400, p: 0.85 }, { n: 'Luengo Cigrons cuits', g: 400, p: 1.30 }],
  arroz: [{ n: 'Bonpreu Arròs llarg', g: 1000, p: 1.19 }, { n: 'Nomen Arròs llarg', g: 1000, p: 1.55 }],
  avena: [{ n: 'Ecocesta Flocs de civada sense gluten eco', g: 500, p: 3.39, gf: 1 }, { n: 'Bonpreu Flocs de civada integral', g: 500, p: 1.99, gf: 2 }],
  pan_sg: [{ n: 'Bonpreu Pa de motlle amb llavors sense gluten', g: 280, p: 2.35, gf: 1 }, { n: 'Schär Pa de motlle clàssic sense gluten', g: 300, p: 2.69, gf: 1 }, { n: 'Bimbo Pa de motlle sense gluten', g: 375, p: 2.99, gf: 1 }],
  pasta_sg: [{ n: 'Gallo Macarrons sense gluten', g: 450, p: 2.49, gf: 1 }, { n: 'Berruto Fusilli sense gluten', g: 400, p: 1.65, gf: 1 }, { n: 'Garofalo Macarrons sense gluten', g: 400, p: 2.75, gf: 1 }],
  quinoa: [{ n: 'Bonpreu Quinoa blanca', g: 500, p: 2.65 }, { n: 'Brillante Quinoa integral (2 × 125 g)', g: 250, p: 1.50 }],
  tortitas: [{ n: 'Ecocesta Coquetes d’arròs ecològiques', g: 115, p: 1.89, gf: 1 }, { n: 'Bonpreu Coquetes d’arròs', g: 130, p: 1.15, gf: 3 }],
  patata: [{ n: 'La Collita Patata per bullir (2 kg)', g: 2000, p: 3.39 }, { n: 'La Collita Patata blanca (800 g)', g: 800, p: 1.59 }],
  boniato: [{ n: 'Moniato (unitat, ≈300 g)', g: 300, p: 1.29 }],
  platano: [{ n: 'Banana en manat (800 g)', g: 800, p: 1.49 }, { n: 'La Collita Plàtan de Canàries IGP (800 g)', g: 800, p: 2.79 }],
  manzana: [{ n: 'La Collita Poma golden de Girona Km0 (1,5 kg)', g: 1500, p: 3.29 }, { n: 'Poma Golden Km0 (unitat ≈180 g)', g: 180, p: 0.39 }],
  brocoli: [{ n: 'La Collita Floretes de bròcoli (400 g)', g: 400, p: 1.99, t: 'fresc' }, { n: 'IFA Bròcoli (1 kg)', g: 1000, p: 2.29, t: 'congelat' }, { n: 'La Collita Bròcoli al vapor (230 g)', g: 230, p: 1.69, t: 'fresc' }],
  verduras: [{ n: 'Bonpreu Barreja bròquil, coliflor i pastanaga', g: 750, p: 1.49, t: 'congelat' }],
  aceite: [{ n: 'Bonpreu Oli d’oliva verge extra (1 L)', g: 916, p: 4.35 }, { n: 'Carbonell Oli d’oliva verge extra (0,75 L)', g: 687, p: 6.45 }],
  almendras: [{ n: 'Bonpreu Ametlles crues amb pell Km0', g: 200, p: 2.40 }, { n: 'Bonpreu Ametlles crues repelades Km0', g: 200, p: 3.79 }],
  nueces: [{ n: 'Mans Nous en gra ecològiques', g: 120, p: 2.25 }],
  soja_yog: [{ n: 'Alpro Soja natural (4 × 125 g)', g: 500, p: 2.60 }],
  prot_veg: [{ n: 'Natruly Proteïna vegana sense gluten (350 g)', g: 350, p: 17.19, gf: 1 }]
};
const SHOP_NOFIND = 'No he trobat producte fiable a la botiga en línia: busca’l a la botiga (carnisseria/fruiteria).';
const shopPick = () => (S.shop.pick = S.shop.pick || {});
function shopWeekAgg() {
  const ws = addDays(weekStart(today()), 7 * (UI.shopW || 0)), agg = {};
  for (let i = 0; i < 7; i++) MEALS.forEach(([k]) => plannerItems(addDays(ws, i), k).forEach(it => { agg[it.fid] = (agg[it.fid] || 0) + it.g; }));
  return { ws, agg };
}
function shopLine(id, g) {
  const cat = SHOP_CAT[id]; if (!cat) return null;
  const ix = Math.min(shopPick()[id] || 0, cat.length - 1), pr = cat[ix], n = Math.max(1, Math.ceil(g / pr.g - 0.08));
  return { pr, ix, n, cost: n * pr.p, left: n * pr.g - g };
}
function nShop() {
  UI.shopW = UI.shopW || 0; const { ws, agg } = shopWeekAgg(); const fm = foodMapNow(), ids = Object.keys(agg).filter(id => fm[id] && !fm[id].home);
  let h = `<div class="pill-tabs"><button class="${UI.shopW === 0 ? 'on' : ''}" data-act="shopW" data-w="0">Esta semana</button><button class="${UI.shopW === 1 ? 'on' : ''}" data-act="shopW" data-w="1">Próxima semana</button></div>`;
  h += `<div class="card"><h4>On compres</h4>${SHOP_STORES.map(s => `<div style="margin-top:8px"><b>${s.n}</b><div class="small muted">${s.addr} · ${s.tel}</div><div class="small faint">${s.hours}</div>${s.note ? `<div class="small faint">${s.note}</div>` : ''}</div>`).join('')}<div class="small faint" style="margin-top:8px">Productos y precios de la tienda en línea de BonpreuEsclat (${SHOP_DATE}). Los precios y el stock pueden variar por tienda. En Seva (08553) no he encontrado ningún Bonpreu/Esclat: por eso uso Centelles y Malla.</div></div>`;
  if (!ids.length) return h + `<div class="empty">${icon('cart')}<div>La lista se genera sola a partir de tu plan semanal (${fmtDate(ws)} – ${fmtDate(addDays(ws, 6))}). Aún no hay comidas planificadas.</div><div class="row wrap" style="margin-top:10px;justify-content:center"><button class="btn sm primary" data-act="sub" data-k="nutri" data-s="nutri">Generar con el nutricionista</button><button class="btn sm" data-act="sub" data-k="nutri" data-s="plan">Plan semanal</button></div></div>`;
  const cats = {}; ids.forEach(id => (cats[fm[id].cat] = cats[fm[id].cat] || []).push(id));
  let total = 0, unknown = 0;
  Object.keys(cats).sort().forEach(c => {
    h += `<div class="card"><h4>${esc(c)}</h4><div class="list" style="margin-top:6px">${cats[c].sort((a, b) => fm[a].n.localeCompare(fm[b].n, 'es')).map(id => {
      const f = fm[id], key = ws + '|' + id, on = !!S.shop.checked[key], L = shopLine(id, agg[id]); if (L) total += L.cost; else unknown++;
      const need = agg[id] >= 1000 ? nf(agg[id] / 1000, 2) + ' kg' : nf(agg[id], 0) + ' g';
      const prod = L ? `<div class="s">${L.n} × <b>${L.pr.n}</b>${L.pr.t ? ' · ' + L.pr.t : ''} · ${nf(L.cost, 2)} €${L.pr.gf === 2 ? ' · <span class="amber">revisa «sense gluten» a l’etiqueta</span>' : ''}${L.pr.gf === 3 ? ' · <span class="amber">comprova que sigui sense gluten</span>' : ''}</div>` : `<div class="s faint">${SHOP_NOFIND}</div>`;
      return `<div class="li" style="align-items:flex-start"><button data-act="shopTick" data-k="${esc(key)}" class="chk-btn ${on ? 'on' : ''}" style="width:36px;height:36px;border-radius:10px;flex:none" aria-label="Marcar">${on ? icon('check', 'sm') : ''}</button><div class="grow" style="${on ? 'opacity:.45;text-decoration:line-through' : ''}"><div class="t">${esc(f.n)} <span class="muted">· ${need}</span></div>${f.unit ? `<div class="s">≈ ${nf(agg[id] / f.unit.g, 1)} × ${esc(f.unit.n)}</div>` : ''}${prod}</div>${L && SHOP_CAT[id].length > 1 ? `<button class="btn sm ghost" data-act="shopProd" data-id="${id}">Canviar</button>` : ''}</div>`;
    }).join('')}</div></div>`;
  });
  h += `<div class="card hero"><h4>Total estimado</h4><div class="num" style="font-size:30px">${nf(total, 2)} €</div><div class="small muted">${unknown ? `Sin contar ${unknown} producto(s) sin precio. ` : ''}Compra por envases enteros; lo que sobra sirve para la semana siguiente.</div></div>`;
  h += `<div class="row"><button class="btn grow" data-act="shopCopy">${icon('copy', 'sm')} Copiar lista</button><button class="btn grow" data-act="shopClear">Limpiar marcas</button></div><p class="small faint" style="margin-top:8px">Cantidades en crudo/peso del alimento según tu plan. Comprueba en la etiqueta «sin gluten» y «sin lactosa».</p>`;
  return h;
}
ACT.shopProd = el => {
  const id = el.dataset.id, cat = SHOP_CAT[id], { agg } = shopWeekAgg(); if (!cat) return;
  const m = openSheet(`<h2>${esc(foodMapNow()[id].n)}</h2><div class="list">${cat.map((p, i) => { const n = Math.max(1, Math.ceil(agg[id] / p.g - 0.08)); return `<button class="li" data-i="${i}"><div class="grow"><div class="t">${p.n}${p.t ? ' · ' + p.t : ''}</div><div class="s">${nf(p.p, 2)} € · ${p.g} g · necesitarás ${n} → ${nf(n * p.p, 2)} €</div></div>${(shopPick()[id] || 0) === i ? icon('check', 'sm') : ''}</button>`; }).join('')}</div>`);
  m.el.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; shopPick()[id] = +b.dataset.i; Store.touch('core'); m.close(); render(); });
};
ACT.shopCopy = async () => {
  const { ws, agg } = shopWeekAgg(), fm = foodMapNow(); let tot = 0;
  const lines = Object.keys(agg).filter(id => fm[id] && !fm[id].home).sort((a, b) => fm[a].cat.localeCompare(fm[b].cat, 'es') || fm[a].n.localeCompare(fm[b].n, 'es')).map(id => { const L = shopLine(id, agg[id]); if (L) tot += L.cost; return `- ${fm[id].n}: ${nf(agg[id], 0)} g` + (L ? ` → ${L.n} × ${L.pr.n} (${nf(L.cost, 2)} €)` : ' → buscar a la botiga'); });
  const txt = 'Lista de la compra (' + fmtDate(ws) + ' – ' + fmtDate(addDays(ws, 6)) + ')\nBonpreu Centelles (C. Sant Josep 44) / Esclat Malla (C-17 km 55)\n' + lines.join('\n') + `\nTotal estimado: ${nf(tot, 2)} €`;
  try { await navigator.clipboard.writeText(txt); toast('Lista copiada', 'ok'); } catch (e) { saveFile('lista-compra.txt', txt, 'text/plain'); }
};
