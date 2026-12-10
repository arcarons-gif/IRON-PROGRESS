/* ====================================================================
   MÁS CARNES, CREMAS DE VERDURAS Y TORTILLA DE PATATA EN LOS MENÚS
   ==================================================================== */
[
  /* id, nombre, cat, kcal, P, C, G (por 100 g), unidad */
  ['cerdo_lomo', 'Lomo de cerdo (crudo)', 'Proteínas', 143, 21, 0, 6.5],
  ['cerdo_solo', 'Solomillo de cerdo (crudo)', 'Proteínas', 120, 21, 0, 4],
  ['pollo_muslo', 'Contramuslo de pollo sin piel (crudo)', 'Proteínas', 125, 19.5, 0, 5],
  ['pavo_fresco', 'Pechuga de pavo fresca (cruda)', 'Proteínas', 105, 23, 0, 1.2],
  ['cordero', 'Cordero, pierna (crudo)', 'Proteínas', 175, 19, 0, 11],
  ['conejo', 'Conejo (crudo)', 'Proteínas', 136, 21, 0, 5.5],
  ['puerro', 'Puerro', 'Verduras', 61, 1.5, 14, 0.3],
  ['calabaza', 'Calabaza', 'Verduras', 26, 1, 6.5, 0.1],
  ['cebolla', 'Cebolla', 'Verduras', 40, 1.1, 9.3, 0.1],
  ['zanahoria', 'Zanahoria', 'Verduras', 41, 0.9, 9.6, 0.2]
].forEach(d => { if (!FOODS.some(f => f.id === d[0])) FOODS.push(F(d[0], d[1], d[2], d[3], d[4], d[5], d[6], {})); });

['cerdo_lomo', 'cerdo_solo', 'pollo_muslo', 'pavo_fresco', 'cordero', 'conejo'].forEach(id => {
  ['comida', 'cena'].forEach(m => { if (!GEN.roles[m].prot.includes(id)) GEN.roles[m].prot.push(id); });
  GEN.cap[id] = 230;
});
Object.assign(GEN.cap, { puerro: 300, calabaza: 350, cebolla: 100, zanahoria: 150, cordero: 200 });

const CREMAS = [
  { k: 'vichy', veg: ['puerro'], items: [['puerro', 200], ['patata', 110], ['soja_beb', 100], ['aceite', 6]] },
  { k: 'calabaza', veg: ['calabaza'], items: [['calabaza', 260], ['patata', 60], ['zanahoria', 50], ['cebolla', 40], ['aceite', 6]] }
];
const TORTILLA = [['huevo', 220], ['patata', 250], ['cebolla', 50], ['aceite', 15]];

function cremaTortilla(r, date, dIdx) {
  const fm = foodMapNow(), ok = ids => ids.every((id, ix) => fm[id] && !foodFlags(fm[id]).length && foodPref(id) !== 'dislike' && (!S.settings.gustosDone || ix > 1 || foodPref(id) === 'like'));
  const kc = its => itemsTotals(its.map(x => ({ fid: x.fid, g: x.g }))).k;
  const carbIds = [...GEN.roles.cena.carb, ...GEN.roles.comida.carb];
  /* crema de verduras en la cena: lunes (vichyssoise) y jueves (calabaza) */
  const ci = dIdx === 0 ? 0 : dIdx === 3 ? 1 : -1;
  const ns = S.settings.noSpecial || {};
  if (ci >= 0 && !ns[date + 'cena'] && r.items.cena && r.items.cena.length) {
    const c = CREMAS[ci], need = c.items.map(x => x[0]);
    if (ok(need)) {
      const cena = r.items.cena, vi = cena.findIndex(x => x.fid === 'verduras' || x.fid === 'brocoli');
      if (vi >= 0) {
        const before = kc(cena), ox = cena.findIndex(x => x.fid === 'aceite');
        const base = cena.filter((x, i) => i !== vi && !(x.fid === 'aceite' && i === ox));
        const cr = c.items.map(x => ({ fid: x[0], g: x[1] }));
        /* mantiene la energía: ajusta el hidrato principal */
        let cand = [...base, ...cr], diff = before - kc(cand);
        const cb = base.find(x => carbIds.includes(x.fid)), f = cb && fm[cb.fid];
        if (cb && f && f.k) { cb.g = Math.max(f.unit ? 10 : 20, Math.round((cb.g + diff / (f.k / 100)) / 5) * 5); }
        r.items.cena = [...base, ...cr];
      }
    }
  }
  /* tortilla de patata: miércoles cena y sábado comida */
  const tm = dIdx === 2 ? 'cena' : dIdx === 5 ? 'comida' : null, other = tm === 'cena' ? 'comida' : 'cena';
  if (tm && !ns[date + tm] && r.items[tm] && ok(TORTILLA.map(x => x[0])) && !(r.items[other] || []).some(x => x.fid === 'huevo')) {
    const keep = r.items[tm].filter(x => ['verduras', 'brocoli'].includes(x.fid));
    r.items[tm] = [...TORTILLA.map(x => ({ fid: x[0], g: x[1] })), ...keep];
  }
  /* ajuste final a objetivo de volumen: ni por debajo del 97 % ni por encima del 104 % */
  const T = r.target, all = () => MEALS.flatMap(([m]) => r.items[m] || []);
  for (let n = 0; n < 3; n++) {
    const dp = T.p * 0.95 - itemsTotals(all()).p; if (dp <= 0) break;
    const el = all().filter(x => fm[x.fid] && fm[x.fid].p >= 8 && fm[x.fid].cat !== 'Cereales y féculas' && fm[x.fid].cat !== 'Grasas y frutos secos' && x.fid !== 'huevo' && x.fid !== 'pavo');
    if (!el.length) break;
    el.forEach(x => { const f = fm[x.fid], cap = (GEN.cap[x.fid] || 300) * 1.4; let ng = Math.min(cap, x.g + dp / el.length / (f.p / 100)); x.g = f.unit ? Math.max(1, Math.round(ng / (f.unit.g / 2)) * (f.unit.g / 2)) : Math.round(ng / 5) * 5; });
  }
  for (let n = 0; n < 5; n++) {
    const diff = T.k - itemsTotals(all()).k; if (diff > -T.k * 0.04 && diff < T.k * 0.03) break;
    const el = all().filter(x => fm[x.fid] && (['Cereales y féculas', 'Legumbres', 'Frutas'].includes(fm[x.fid].cat) || (fm[x.fid].cat === 'Grasas y frutos secos' && x.fid !== 'aceite') || x.fid === 'aceite') && !(x.fid === 'patata' && r.items.cena.some(y => y.fid === 'huevo') && r.items.cena.some(y => y.fid === 'cebolla')));
    if (!el.length) break;
    el.forEach(x => { const f = fm[x.fid], cap = (GEN.cap[x.fid] || 300) * 1.7, dg = diff / el.length / (f.k / 100); let ng = Math.max(f.unit ? 5 : 10, Math.min(cap, x.g + dg)); x.g = f.unit ? Math.max(1, Math.round(ng / (f.unit.g / 2)) * (f.unit.g / 2)) : Math.round(ng / 5) * 5; });
  }
  r.total = itemsTotals(all());
}
const _genDay2 = genDay;
genDay = function (date, dIdx) { const r = _genDay2(date, dIdx); try { cremaTortilla(r, date, dIdx); } catch (e) { console.error(e); } return r; };
