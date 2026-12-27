/* data.js — datos iniciales: perfil, material, programa, alimentos, recetas */
const PHASES = [
  { from: 1, to: 2, name: 'Readaptación', sets: 2, rir: '3-4', rirMin: 3, desc: 'Dos series efectivas por ejercicio y RIR 3-4. Recupera técnica y tolerancia al esfuerzo.' },
  { from: 3, to: 4, name: 'Rutina completa', sets: null, rir: '2-3', rirMin: 2, desc: 'Todas las series del programa con RIR 2-3.' },
  { from: 5, to: 8, name: 'Sobrecarga progresiva', sets: null, rir: '1-2', rirMin: 1, desc: 'Busca subir carga o repeticiones cada semana con RIR 1-2.' },
  { from: 9, to: 12, name: 'Consolidación de hipertrofia', sets: null, rir: '1-2', rirMin: 1, desc: 'Mantén el RIR 1-2 y vigila la fatiga; valora una semana de descarga si el rendimiento cae.' }
];
const MEALS = [['desayuno', 'Desayuno'], ['media', 'Media mañana'], ['comida', 'Comida'], ['merienda', 'Merienda'], ['cena', 'Cena']];
/* Franja de comida según la hora (cuando se sube una foto o se añade algo «ahora»):
   08:00–10:59 desayuno · 11:00–12:59 media mañana · 13:00–14:59 comida · 15:00–16:59 merienda · 17:00–22:00 cena.
   Antes de las 8 cuenta como desayuno y después de las 22:00 como cena. */
const mealByHour = (dt = new Date()) => {
  const h = dt.getHours() + dt.getMinutes() / 60;
  let H = { desayuno: 8.5, media: 11.5, comida: 14.5, merienda: 16.5, cena: 20.75 };
  try { if (typeof MEAL_H !== 'undefined' && MEAL_H.desayuno != null) H = MEAL_H; } catch (e) { }
  // la comida actual es la última cuya hora ya ha llegado (con 45 min de margen por delante)
  if (h < 5) return "cena";
  let cur = "desayuno";
  for (const [k] of MEALS) { if (h + 0.75 >= H[k]) cur = k; }
  return cur;
};
const mealNow = () => (typeof UI !== 'undefined' && UI.mealPick && Date.now() - UI.mealPick.t < 300000) ? UI.mealPick.k : mealByHour();
const DIFFS = [['facil', 'Fácil'], ['adecuada', 'Adecuada'], ['dura', 'Dura'], ['limite', 'Al límite']];

function defaultEquipment() {
  return {
    dbMax: 24, dbStep: 2, barWeight: 20, platesTotal: 90, barStep: 2.5, machineStep: 5, bwStep: 2.5, discMax: 20,
    items: { dumbbells: true, discs: true, bar: true, flatBench: true, inclineBench: true, pullupBar: true, machine: true, benchPress: true, wallBars: true, absBench: true, elliptical: true, bikeTrainer: true },
    machineFns: { legExt: true, cableHigh: true, cableLow: true, pecDeck: true, legCurl: true },
  };
}
const EQ_LABELS = { dumbbells: 'Mancuernas ajustables', discs: 'Discos', bar: 'Barra larga', flatBench: 'Banco plano', inclineBench: 'Banco inclinable', pullupBar: 'Barra de dominadas', machine: 'Máquina multifunción', benchPress: 'Press de banca (soporte para barra)', wallBars: 'Espaldera', absBench: 'Banco de abdominales', elliptical: 'Elíptica (cardio)', bikeTrainer: 'Bici de carretera con rodillo (cardio)' };
const MF_LABELS = { legExt: 'Extensión de cuádriceps', cableHigh: 'Polea alta (tríceps, jalón, face pull)', cableLow: 'Polea baja (remo, elevaciones, tobillera)', pecDeck: 'Peck deck / mariposa', legCurl: 'Curl femoral (rodillos de pierna)' };

/* programa: [ejercicio, series, repMin, repMax, descanso s] */
function defaultPlan() {
  const mk = rows => rows.map(r => ({ id: uid(), ex: r[0], sets: r[1], rmin: r[2], rmax: r[3], rest: r[4] }));
  return [
    { id: 'torsoA', name: 'Torso A', focus: 'Pecho, espalda y brazos', items: mk([['pbm', 3, 8, 10, 150], ['dpr', 3, 6, 10, 120], ['pin', 3, 10, 12, 120], ['rbr', 3, 8, 12, 120], ['ela', 3, 12, 15, 60], ['cba', 2, 10, 12, 60], ['etl', 2, 10, 15, 60]]) },
    { id: 'piernaA', name: 'Pierna A', focus: 'Cuádriceps y gemelos', items: mk([['sgo', 3, 10, 15, 120], ['pmrb', 3, 8, 12, 150], ['sbu', 3, 10, 12, 120], ['ecu', 2, 12, 15, 60], ['gpi', 3, 15, 20, 60], ['cdi', 3, 15, 20, 45]]) },
    { id: 'torsoB', name: 'Torso B', focus: 'Hombros, espalda y brazos', items: mk([['pmi', 3, 8, 10, 120], ['dsu', 3, 6, 10, 120], ['pin', 3, 8, 12, 120], ['run', 3, 10, 12, 90], ['paj', 2, 12, 15, 60], ['ela', 2, 12, 20, 60], ['cma', 2, 10, 12, 60], ['tpo', 2, 12, 15, 60]]) },
    { id: 'piernaB', name: 'Pierna B', focus: 'Glúteos e isquiosurales', items: mk([['hth', 3, 8, 12, 120], ['zat', 3, 10, 12, 120], ['pmrm', 3, 10, 12, 120], ['ecu', 2, 12, 15, 60], ['gse', 3, 15, 20, 60], ['erb', 3, 10, 15, 60]]) },
  ];
}
const DEFAULT_WEEK = { 0: 'torsoA', 1: 'piernaA', 3: 'torsoB', 4: 'piernaB' }; // 0 = lunes

/* alimentos: valores aproximados por 100 g (comida cruda salvo indicación). al = alérgenos, warn = aviso de etiqueta */
const F = (id, n, cat, k, p, c, f, o = {}) => Object.assign({ id, n, cat, k, p, c, f, al: [], warn: '', unit: null, flags: { gluten: false, lactose: false, chocolate: false }, approx: true, custom: false }, o);
const FOODS = [
  F('huevo', 'Huevo (peso comestible)', 'Proteínas', 143, 12.6, 0.7, 9.5, { al: ['huevo'], unit: { n: 'huevo mediano', g: 55 } }),
  F('pollo', 'Pechuga de pollo (cruda)', 'Proteínas', 120, 22.5, 0, 2.6),
  F('pavo', 'Pechuga de pavo (fiambre)', 'Proteínas', 105, 18, 1.5, 2.5, { warn: 'Los fiambres pueden llevar gluten, leche o almidones: comprueba la etiqueta.' }),
  F('salmon', 'Salmón (crudo)', 'Proteínas', 208, 20, 0, 13, { al: ['pescado'] }),
  F('merluza', 'Merluza (cruda)', 'Proteínas', 80, 17, 0, 1, { al: ['pescado'] }),
  F('atun', 'Atún al natural (lata)', 'Proteínas', 110, 25, 0, 1, { al: ['pescado'], warn: 'Algunas latas llevan caldos con gluten o soja: revisa la etiqueta.' }),
  F('ternera', 'Ternera magra (cruda)', 'Proteínas', 135, 21, 0, 5),
  F('tofu', 'Tofu firme', 'Proteínas', 120, 13, 2, 7, { al: ['soja'] }),
  F('lentejas', 'Lentejas cocidas', 'Legumbres', 116, 9, 20, 0.4),
  F('garbanzos', 'Garbanzos cocidos', 'Legumbres', 164, 9, 27, 2.6),
  F('arroz', 'Arroz blanco (crudo)', 'Cereales y féculas', 360, 7, 79, 0.6),
  F('arroz_coc', 'Arroz blanco (cocido)', 'Cereales y féculas', 130, 2.7, 28, 0.3),
  F('avena', 'Avena sin gluten certificada', 'Cereales y féculas', 380, 13, 60, 7, { warn: 'Usa solo avena con certificado «sin gluten»: la avena común suele contaminarse con trigo.' }),
  F('pan_sg', 'Pan sin gluten', 'Cereales y féculas', 260, 3, 48, 6, { warn: 'Comprueba que no lleve leche ni lactosa y que sea apto celíaco.' }),
  F('pasta_sg', 'Pasta sin gluten (cruda)', 'Cereales y féculas', 360, 7, 77, 2),
  F('quinoa', 'Quinoa (cruda)', 'Cereales y féculas', 370, 14, 64, 6),
  F('tortitas', 'Tortitas de arroz', 'Cereales y féculas', 385, 8, 81, 3, { warn: 'Verifica «sin gluten» y que no sean de chocolate.' }),
  F('patata', 'Patata', 'Cereales y féculas', 77, 2, 17, 0.1),
  F('boniato', 'Boniato', 'Cereales y féculas', 86, 1.6, 20, 0.1),
  F('platano', 'Plátano (pelado)', 'Frutas', 89, 1.1, 22.8, 0.3, { unit: { n: 'plátano', g: 120 } }),
  F('manzana', 'Manzana', 'Frutas', 52, 0.3, 14, 0.2, { unit: { n: 'manzana', g: 180 } }),
  F('naranja', 'Naranja', 'Frutas', 47, 0.9, 12, 0.1, { unit: { n: 'naranja', g: 150 } }),
  F('datiles', 'Dátiles', 'Frutas', 282, 2.5, 75, 0.4),
  F('verduras', 'Verduras variadas', 'Verduras', 30, 2, 5, 0.3),
  F('brocoli', 'Brócoli', 'Verduras', 34, 2.8, 7, 0.4),
  F('aguacate', 'Aguacate (pulpa)', 'Grasas y frutos secos', 160, 2, 9, 15, { unit: { n: 'medio aguacate', g: 100 } }),
  F('aceite', 'Aceite de oliva', 'Grasas y frutos secos', 884, 0, 0, 100, { unit: { n: 'cucharada', g: 13 } }),
  F('cacahuete', 'Crema de cacahuete (100 %)', 'Grasas y frutos secos', 600, 25, 14, 50, { al: ['cacahuete'], warn: 'Elige una crema 100 % cacahuete, sin cacao ni avellanas con chocolate.' }),
  F('almendras', 'Almendras', 'Grasas y frutos secos', 600, 21, 10, 53, { al: ['frutos secos'] }),
  F('nueces', 'Nueces', 'Grasas y frutos secos', 650, 15, 14, 65, { al: ['frutos secos'] }),
  F('soja_beb', 'Bebida de soja sin azúcar', 'Lácteos y alternativas', 38, 3.3, 1, 1.9, { al: ['soja'], unit: { n: 'vaso (250 ml)', g: 250 }, warn: 'Algunas bebidas vegetales llevan avena o cebada (gluten): lee la etiqueta.' }),
  F('soja_yog', 'Yogur de soja natural', 'Lácteos y alternativas', 50, 4, 2, 2.5, { al: ['soja'], unit: { n: 'yogur', g: 125 } }),
  F('leche_sl', 'Leche sin lactosa', 'Lácteos y alternativas', 46, 3.4, 4.8, 1.6, { al: ['leche (sin lactosa)'], warn: 'Contiene proteína de leche; solo apta si tu intolerancia es a la lactosa.' }),
  F('prot_veg', 'Proteína vegetal sabor vainilla', 'Suplementos', 380, 75, 8, 6, { unit: { n: 'cacito', g: 30 }, warn: 'Valores muy variables por marca: introduce los de tu etiqueta. Comprueba gluten, lactosa y cacao.' }),
  F('miel', 'Miel', 'Otros', 304, 0.3, 82, 0),
];
const FOODMAP = () => Object.fromEntries([...FOODS, ...(typeof S !== 'undefined' && S.customFoods ? S.customFoods : [])].map(f => [f.id, f]));

/* comidas guardadas y recetas iniciales (todas sin gluten, sin lactosa y sin chocolate) */
function defaultRecipes() {
  const R = (id, name, kind, meal, items, steps = '', servings = 1) => ({ id, name, kind, meal, items: items.map(i => ({ fid: i[0], g: i[1] })), steps, servings });
  return [
    R('m_des', 'Desayuno inicial', 'comida', 'desayuno', [['huevo', 165], ['avena', 80], ['platano', 120]]),
    R('m_med', 'Media mañana inicial', 'comida', 'media', [['pan_sg', 100], ['pavo', 80], ['aguacate', 100]]),
    R('m_com', 'Comida inicial', 'comida', 'comida', [['arroz', 120], ['pollo', 150], ['verduras', 200], ['aceite', 15]]),
    R('m_mer', 'Merienda inicial', 'comida', 'merienda', [['soja_beb', 300], ['platano', 120], ['avena', 50], ['cacahuete', 25], ['prot_veg', 30]]),
    R('m_cen', 'Cena inicial', 'comida', 'cena', [['salmon', 180], ['patata', 300], ['verduras', 200]]),
    R('r_arroz', 'Arroz con pollo y verduras', 'receta', 'comida', [['arroz', 100], ['pollo', 150], ['verduras', 200], ['aceite', 10]], 'Dora el pollo troceado con parte del aceite.\nAñade las verduras y rehoga 5 min.\nIncorpora el arroz, cúbrelo con agua (el doble de volumen) y cuece 15-18 min.\nReposa 3 min y sirve.'),
    R('r_salmon', 'Salmón al horno con patata', 'receta', 'cena', [['salmon', 180], ['patata', 250], ['verduras', 150], ['aceite', 10]], 'Precalienta el horno a 200 °C.\nCorta la patata en rodajas y hornéala 15 min con aceite y sal.\nAñade el salmón y las verduras y hornea 12-15 min más.'),
    R('r_bowl', 'Bowl de avena y plátano', 'receta', 'desayuno', [['avena', 70], ['soja_beb', 250], ['platano', 120], ['cacahuete', 15]], 'Calienta la bebida de soja con la avena 3-4 min removiendo.\nAñade el plátano en rodajas y la crema de cacahuete por encima.'),
    R('r_tortilla', 'Tortilla de patata con ensalada', 'receta', 'comida', [['huevo', 220], ['patata', 250], ['aceite', 15], ['verduras', 150]], 'Fríe o pocha la patata en láminas en el aceite hasta que esté tierna.\nBate los huevos, mezcla con la patata escurrida y cuaja en la sartén por ambos lados.\nSirve con las verduras.'),
    R('r_lentejas', 'Lentejas con arroz', 'receta', 'comida', [['lentejas', 250], ['arroz_coc', 150], ['verduras', 100], ['aceite', 8]], 'Rehoga las verduras con el aceite.\nAñade las lentejas cocidas y calienta 5 min.\nSirve con el arroz cocido.'),
    R('r_pasta', 'Pasta sin gluten con ternera', 'receta', 'cena', [['pasta_sg', 100], ['ternera', 150], ['verduras', 200], ['aceite', 10]], 'Cuece la pasta según el fabricante.\nSella la ternera troceada y añade las verduras.\nMezcla con la pasta y sirve.'),
  ];
}

function defaultState() {
  return {
    v: 1,
    profile: { name: '', sex: 'Masculino', age: 30, height: 182, startWeight: 65, goals: [72, 75, 80], fatPct: null, theme: 'dark', programStart: null },
    equipment: defaultEquipment(),
    plan: defaultPlan(),
    schedule: { weekly: Object.assign({}, DEFAULT_WEEK), moves: [] },
    settings: { kcal: 2800, p: 140, c: 380, f: 80, water: 3000, creatine: 5, supps: [{ id: 'creatina', name: 'Creatina monohidrato', dose: '3-5 g' }, { id: 'proteina', name: 'Proteína vegetal / sin lactosa', dose: '1 cacito si hace falta' }], sound: true, vibrate: true, progOverrides: {} },
    customFoods: [], customEx: [], exOver: {}, menuBase: null, foodPref: {}, recipes: defaultRecipes(), planner: {}, shop: { checked: {} },
    body: [], sessions: [], food: {}, daily: {}, photosMeta: [], active: null,
  };
}
