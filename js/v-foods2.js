/* ====================================================================
   MÁS ALIMENTOS PARA ELEGIR (todos sin gluten, sin lactosa, sin chocolate)
   ==================================================================== */
[
  /* id, nombre, cat, kcal, P, C, G (por 100 g), opciones */
  ['bacalao', 'Bacalao fresco (crudo)', 'Proteínas', 82, 18, 0, 0.7, { al: ['pescado'] }],
  ['dorada', 'Dorada (cruda)', 'Proteínas', 96, 19, 0, 2, { al: ['pescado'] }],
  ['gambas', 'Gambas peladas (crudas)', 'Proteínas', 85, 18, 0.2, 1, { al: ['crustáceos'] }],
  ['alubias', 'Alubias blancas cocidas', 'Legumbres', 91, 6.5, 14, 0.5],
  ['arroz_int', 'Arroz integral (crudo)', 'Cereales y féculas', 360, 7.5, 76, 2.7],
  ['sarraceno', 'Trigo sarraceno (crudo)', 'Cereales y féculas', 343, 13, 72, 3.4, { warn: 'Sin gluten por naturaleza, pero comprueba la etiqueta (contaminación cruzada).' }],
  ['polenta', 'Polenta / harina de maíz (cruda)', 'Cereales y féculas', 360, 8, 77, 1.7],
  ['tortilla_maiz', 'Tortillas de maíz', 'Cereales y féculas', 218, 5.7, 44, 2.9, { warn: 'Comprueba que sean 100 % maíz, sin trigo.' }],
  ['pera', 'Pera', 'Frutas', 57, 0.4, 15, 0.1, { unit: { n: 'pera', g: 170 } }],
  ['uvas', 'Uvas', 'Frutas', 69, 0.7, 18, 0.2],
  ['fresas', 'Fresas', 'Frutas', 32, 0.7, 7.7, 0.3],
  ['kiwi', 'Kiwi', 'Frutas', 61, 1.1, 15, 0.5, { unit: { n: 'kiwi', g: 75 } }],
  ['mandarina', 'Mandarina', 'Frutas', 53, 0.8, 13, 0.3, { unit: { n: 'mandarina', g: 80 } }],
  ['pina', 'Piña', 'Frutas', 50, 0.5, 13, 0.1],
  ['melon', 'Melón', 'Frutas', 34, 0.8, 8, 0.2],
  ['mango', 'Mango', 'Frutas', 60, 0.8, 15, 0.4],
  ['pasas', 'Pasas', 'Frutas', 299, 3, 79, 0.5],
  ['judias_v', 'Judías verdes', 'Verduras', 31, 1.8, 7, 0.1],
  ['espinacas', 'Espinacas', 'Verduras', 23, 2.9, 3.6, 0.4],
  ['calabacin', 'Calabacín', 'Verduras', 17, 1.2, 3.1, 0.3],
  ['champi', 'Champiñones', 'Verduras', 22, 3.1, 3.3, 0.3],
  ['pimiento', 'Pimiento', 'Verduras', 31, 1, 6, 0.3],
  ['coliflor', 'Coliflor', 'Verduras', 25, 1.9, 5, 0.3],
  ['berenjena', 'Berenjena', 'Verduras', 25, 1, 6, 0.2],
  ['tomate', 'Tomate', 'Verduras', 18, 0.9, 3.9, 0.2],
  ['lechuga', 'Lechuga / ensalada', 'Verduras', 15, 1.4, 2.9, 0.2],
  ['yogur_sl', 'Yogur sin lactosa natural', 'Lácteos y alternativas', 61, 4, 5, 3, { al: ['leche (sin lactosa)'], unit: { n: 'yogur', g: 125 } }],
  ['kefir_sl', 'Kéfir sin lactosa', 'Lácteos y alternativas', 60, 3.5, 4.5, 3, { al: ['leche (sin lactosa)'] }],
  ['queso_sl', 'Queso sin lactosa (semicurado)', 'Lácteos y alternativas', 350, 25, 0.5, 28, { al: ['leche (sin lactosa)'] }],
  ['anacardos', 'Anacardos', 'Grasas y frutos secos', 570, 18, 30, 44, { al: ['frutos secos'] }],
  ['pistachos', 'Pistachos', 'Grasas y frutos secos', 560, 20, 28, 45, { al: ['frutos secos'] }],
  ['cacahuetes', 'Cacahuetes', 'Grasas y frutos secos', 567, 26, 16, 49, { al: ['cacahuete'] }],
  ['pipas', 'Pipas de girasol', 'Grasas y frutos secos', 584, 21, 20, 51],
  ['aceitunas', 'Aceitunas', 'Grasas y frutos secos', 145, 1, 4, 15],
  ['mermelada', 'Mermelada de fruta', 'Otros', 250, 0.4, 62, 0.1, { warn: 'Comprueba que no lleve cacao ni aditivos con gluten.' }]
].forEach(d => { if (!FOODS.some(f => f.id === d[0])) FOODS.push(F(d[0], d[1], d[2], d[3], d[4], d[5], d[6], d[7] || {})); });

const addRole = (meal, role, ids) => ids.forEach(id => { const a = GEN.roles[meal][role]; if (a && !a.includes(id)) a.push(id); });
const NEWFRUIT = ['pera', 'uvas', 'fresas', 'kiwi', 'mandarina', 'pina', 'melon', 'mango'], NEWVEG = ['judias_v', 'espinacas', 'calabacin', 'champi', 'pimiento', 'coliflor', 'berenjena', 'tomate', 'lechuga'], NEWNUT = ['anacardos', 'pistachos', 'cacahuetes'];
addRole('desayuno', 'fruit', NEWFRUIT); addRole('desayuno', 'nuts', NEWNUT); addRole('desayuno', 'prot', ['yogur_sl', 'kefir_sl']);
addRole('media', 'fruit', [...NEWFRUIT, 'pasas']); addRole('media', 'nuts', [...NEWNUT, 'pipas']); addRole('media', 'prot', ['yogur_sl', 'kefir_sl']);
['comida', 'cena'].forEach(m => { addRole(m, 'prot', ['bacalao', 'dorada', 'gambas']); addRole(m, 'carb', ['arroz_int', 'sarraceno']); addRole(m, 'veg', NEWVEG); });
addRole('comida', 'leg', ['alubias']);
addRole('merienda', 'dairy', ['yogur_sl', 'kefir_sl']); addRole('merienda', 'fruit', [...NEWFRUIT, 'pasas']); addRole('merienda', 'nuts', NEWNUT);
Object.assign(GEN.cap, { bacalao: 250, dorada: 250, gambas: 220, alubias: 400, arroz_int: 130, sarraceno: 110, pera: 300, uvas: 250, fresas: 300, kiwi: 225, mandarina: 320, pina: 300, melon: 350, mango: 250, pasas: 40, judias_v: 300, espinacas: 250, calabacin: 300, champi: 250, pimiento: 250, coliflor: 300, berenjena: 300, tomate: 300, lechuga: 150, yogur_sl: 375, kefir_sl: 400, queso_sl: 60, anacardos: 35, pistachos: 35, cacahuetes: 35, pipas: 30 });

/* producto de Bonpreu fotografiado (etiqueta: 366 g · 3,93 € · 10,75 €/kg) */
if (!FOODS.some(f => f.id === 'bp_contracuixa_pebre')) FOODS.push(F('bp_contracuixa_pebre', 'Contramuslo de pollo deshuesado con pimienta (Bonpreu)', 'Proteínas', 125, 19.5, 0, 5, { warn: 'Valores estimados de contramuslo sin piel (la etiqueta no trae información nutricional). Si lleva piel, sube a ≈200 kcal y 16 g de grasa por 100 g.' }));
if (typeof SHOP_CAT !== 'undefined') SHOP_CAT.bp_contracuixa_pebre = [{ n: 'Bonpreu Contracuixa desossada de pollastre amb pebre', g: 366, p: 3.93, t: 'fresc' }];
['comida', 'cena'].forEach(m => { if (!GEN.roles[m].prot.includes('bp_contracuixa_pebre')) GEN.roles[m].prot.push('bp_contracuixa_pebre'); });
GEN.cap.bp_contracuixa_pebre = 230;

if (!FOODS.some(f => f.id === 'isopure_zero')) FOODS.push(F('isopure_zero', 'Isopure Zero Carb proteína whey aislada (sin sabor)', 'Proteínas', 345, 86, 0, 0, { unit: { n: 'cacito (29 g)', g: 29 }, warn: 'Etiqueta: 1 cacito de 29 g = 100 kcal, 25 g de proteína, 0 g de hidratos y 0 g de grasa. El fabricante la anuncia sin gluten y sin lactosa; es whey aislada (derivada de leche), con trazas mínimas.' }));
