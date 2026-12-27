/* ====================================================================
   RECETAS DETALLADAS PARA CADA COMIDA DEL MENÚ
   Sin gluten, sin lactosa, sin chocolate. Condimentos libres: sal, pimienta,
   especias, ajo, limón, perejil y hierbas (no cuentan calorías).
   ==================================================================== */
const rcAmt = it => {
  const f = foodMapNow()[it.fid], g = Math.round(it.g); if (!f) return g + ' g';
  const u = f.unit; if (u && u.g) { const n = Math.round(it.g / u.g * 2) / 2; if (n > 0) return `${nf(n, 1)} × ${u.n} (${g} g)`; }
  return g + ' g';
};
const rcShort = fid => { const f = foodMapNow()[fid]; return f ? f.n.replace(/ \(.*\)/, '').replace(/,.*/, '') : fid; };
const rcLow = s => s.charAt(0).toLowerCase() + s.slice(1);
const OIL = 'el aceite de la receta';

/* ---- proteínas (plato fuerte de comida y cena) ---- */
const RC_PROT = {
  pollo: [
    ['Pollo a la plancha con ajo y limón', 12, a => [`Filetea ${a} de pechuga en filetes de 1 cm y sécalos con papel de cocina.`, 'Sazona con sal, pimienta, ajo en polvo y unas gotas de limón.', `Calienta una sartén antiadherente a fuego fuerte con unas gotas de ${OIL}.`, 'Cocina 3–4 min por lado hasta que no quede rosa por dentro. Deja reposar 2 min antes de servir.']],
    ['Pollo salteado al pimentón', 15, a => [`Corta ${a} de pechuga en dados de 2 cm.`, 'Mezcla con pimentón dulce, comino, ajo en polvo y sal.', `Saltea en sartén amplia con un poco de ${OIL} a fuego medio-alto, 7–8 min, removiendo.`, 'Añade un chorrito de agua al final y deja 1 min para que quede jugoso.']],
    ['Pollo al horno con hierbas', 25, a => ['Precalienta el horno a 200 °C.', `Sazona ${a} de pechuga con sal, pimienta, orégano, tomillo y ajo en polvo.`, 'Colócala en una bandeja con papel de horno y unas gotas de aceite.', 'Hornea 18–20 min (a mitad, dale la vuelta). Reposa 3 min y corta en láminas.']]
  ],
  pollo_muslo: [
    ['Contramuslos al horno con pimentón', 40, a => ['Precalienta el horno a 200 °C.', `Quita la piel a ${a} de contramuslo y sazona con sal, pimentón, ajo y orégano.`, 'Ponlos en bandeja con un chorrito de aceite y un vaso pequeño de agua en el fondo.', 'Hornea 30–35 min dándoles la vuelta a la mitad, hasta que estén dorados y el jugo salga claro.']],
    ['Contramuslos deshuesados a la plancha', 20, a => [`Deshuesa ${a} de contramuslo y aplánalos con la palma para que tengan grosor parejo.`, 'Sazona con sal, pimienta, ajo y limón.', 'Plancha o sartén bien caliente con unas gotas de aceite: 6–7 min por lado.', 'Reposa 3 min y corta en tiras.']]
  ],
  pavo_fresco: [
    ['Pavo a la plancha con limón', 12, a => [`Filetea ${a} de pechuga de pavo fina (1 cm).`, 'Sazona con sal, pimienta, ajo en polvo y ralladura de limón.', 'Plancha caliente con unas gotas de aceite, 3 min por lado.', 'Termina con zumo de limón y perejil.']],
    ['Tiras de pavo salteadas con especias', 15, a => [`Corta ${a} de pechuga en tiras.`, 'Aliña con curry suave (revisa que sea sin gluten), ajo y sal.', 'Saltea a fuego fuerte 5–6 min.', 'Sirve enseguida para que no se seque.']],
    ['Hamburguesas de pavo', 18, a => [`Pica ${a} de pechuga muy fina (o pide que te la piquen).`, 'Mezcla con sal, pimienta, ajo, perejil y una pizca de pimentón; forma 2 hamburguesas.', 'Plancha 5 min por lado a fuego medio.', 'Comprueba que no quedan rosadas por dentro.']]
  ],
  cerdo_lomo: [
    ['Lomo de cerdo a la plancha con pimienta', 12, a => [`Corta ${a} de lomo en filetes de 1,5 cm; sécalos bien.`, 'Sazona con sal, pimienta negra y ajo en polvo.', 'Sartén o plancha muy caliente con unas gotas de aceite: 3–4 min por lado.', 'Reposa 2 min; debe quedar ligeramente rosado-blanco y jugoso.']],
    ['Lomo al horno con ajo y romero', 35, a => ['Precalienta el horno a 200 °C.', `Frota ${a} de lomo entero con sal, ajo machacado, romero y pimentón.`, 'Hornea 22–25 min (hasta 68–70 °C en el centro, o que el jugo salga claro).', 'Reposa 5 min tapado con papel de aluminio y corta en rodajas finas.']],
    ['Lomo adobado en sartén', 20, a => [`Corta ${a} de lomo en tiras gruesas.`, 'Adoba 10 min con pimentón, orégano, ajo, sal y limón.', 'Saltea a fuego medio-alto 6–7 min hasta que se dore.']]
  ],
  cerdo_solo: [
    ['Medallones de solomillo al ajillo', 15, a => [`Corta ${a} de solomillo en medallones de 3 cm y sazónalos.`, `Dora 2–3 min por lado en sartén caliente con unas gotas de ${OIL}.`, 'Baja el fuego, añade ajo laminado y perejil 1 min.', 'Reposa 3 min antes de servir.']],
    ['Solomillo entero al horno', 25, a => ['Precalienta el horno a 220 °C.', `Sella ${a} de solomillo 1 min por cada lado en sartén caliente con sal y pimienta.`, 'Pásalo a una bandeja y hornea 12–15 min.', 'Reposa 5 min y corta en rodajas.']]
  ],
  ternera: [
    ['Filete de ternera a la plancha', 10, a => [`Saca ${a} de ternera 10 min antes de la nevera y sécala.`, 'Sazona con sal gruesa y pimienta justo antes de cocinar.', 'Plancha muy caliente con unas gotas de aceite: 2–3 min por lado para punto medio (más si lo quieres hecho).', 'Reposa 3 min antes de cortar.']],
    ['Tiras de ternera salteadas con ajo', 12, a => [`Corta ${a} de ternera en tiras finas a contrapelo.`, 'Sazona con sal, pimienta, ajo laminado y pimentón.', 'Saltea a fuego fuerte 2–3 min; no la cocines de más para que no se endurezca.']],
    ['Hamburguesa de ternera casera', 15, a => [`Pide ${a} de ternera picada fresca (sin conservantes ni pan rallado).`, 'Mezcla con sal, pimienta, ajo en polvo y perejil; forma 2 hamburguesas.', 'Plancha 4 min por lado a fuego medio-alto.']]
  ],
  cordero: [
    ['Cordero al horno con romero', 45, a => ['Precalienta el horno a 180 °C.', `Sazona ${a} de pierna de cordero con sal, ajo, romero y limón.`, 'Hornea 35–40 min con un chorrito de agua en la bandeja.', 'Reposa 5 min y corta en lonchas.']],
    ['Dados de cordero salteados con comino', 18, a => [`Corta ${a} de cordero en dados pequeños.`, 'Sazona con comino, pimentón, ajo y sal.', 'Saltea a fuego fuerte 8–10 min hasta que se doren.']]
  ],
  conejo: [
    ['Conejo al ajillo', 35, a => [`Trocea ${a} de conejo y sazónalo con sal y pimienta.`, 'Dora en sartén con unas gotas de aceite 8 min.', 'Añade ajos laminados, perejil y un chorrito de agua; tapa y cocina 20 min a fuego bajo.', 'Destapa al final para que reduzca la salsa.']],
    ['Conejo al horno con hierbas', 45, a => ['Precalienta el horno a 190 °C.', `Sazona ${a} de conejo troceado con sal, ajo, tomillo y romero.`, 'Hornea 35–40 min dando la vuelta a mitad.']]
  ],
  salmon: [
    ['Salmón al horno con limón y eneldo', 18, a => ['Precalienta el horno a 200 °C.', `Coloca ${a} de salmón en bandeja con papel de horno; sal, pimienta, rodajas de limón y eneldo.`, 'Hornea 10–12 min (el centro debe quedar nacarado).']],
    ['Salmón a la plancha', 10, a => [`Seca ${a} de salmón y sazona.`, 'Plancha caliente con unas gotas de aceite: 4 min por el lado de la piel y 2–3 por el otro.', 'Termina con limón.']]
  ],
  merluza: [
    ['Merluza a la plancha con ajo y perejil', 10, a => [`Seca ${a} de merluza con papel de cocina.`, 'Sazona y plancha a fuego medio 3–4 min por lado.', 'Aparte, dora 1 min ajo laminado con unas gotas de aceite y úsalo para cubrir con perejil.']],
    ['Merluza al horno en papillote', 20, a => ['Precalienta el horno a 190 °C.', `Envuelve ${a} de merluza en papel de horno con sal, limón, ajo y perejil, cerrando bien.`, 'Hornea 12–15 min.']]
  ],
  atun: [
    ['Atún con ajo y pimentón', 8, a => [`Escurre muy bien ${a} de atún al natural (peso escurrido).`, 'Caliéntalo 2 min en sartén con ajo laminado y una pizca de pimentón.', 'Sirve con unas gotas de limón.']],
    ['Atún desmenuzado aliñado', 5, a => [`Escurre ${a} de atún y desmenúzalo con tenedor.`, 'Aliña con limón, perejil, pimienta y un poco del aceite.']]
  ],
  tofu: [
    ['Tofu crujiente a la plancha', 15, a => [`Prensa ${a} de tofu 10 min entre papel de cocina y córtalo en dados.`, 'Sazona con ajo en polvo, pimentón y sal (si usas salsa de soja, que sea tamari sin gluten).', 'Dora en sartén con unas gotas de aceite 8 min, girando.']]
  ],
  huevo: [
    ['Tortilla francesa', 6, a => [`Bate ${a} de huevo con sal y pimienta.`, 'Sartén antiadherente con unas gotas de aceite a fuego medio-alto.', 'Vierte, remueve 10 s y deja cuajar 1 min; dobla y sirve jugosa.']],
    ['Huevos revueltos cremosos', 6, a => [`Bate ${a} de huevo con sal.`, 'Sartén a fuego bajo con unas gotas de aceite; vierte y remueve despacio 2–3 min.', 'Retira cuando aún estén brillantes; terminan de cuajar con el calor.']],
    ['Huevos cocidos con pimentón', 12, a => [`Cuece ${a} de huevo en agua hirviendo 10 min.`, 'Enfría en agua con hielo, pela y corta por la mitad.', 'Espolvorea sal, pimentón y pimienta.']],
    ['Huevos a la plancha', 6, a => [`Casca ${a} de huevo en sartén caliente con unas gotas de aceite.`, 'Cocina 2 min tapado hasta cuajar la clara.', 'Sazona.']]
  ],
  pavo: [
    ['Pavo salteado con ajo', 6, a => [`Corta ${a} de fiambre de pavo en tiras (comprueba que sea sin gluten ni lactosa).`, 'Saltea 2 min con ajo laminado y perejil.']]
  ]
};
/* ---- hidratos y legumbres ---- */
const RC_CARB = {
  arroz: [['Arroz blanco hervido', 18, a => [`Lava ${a} de arroz crudo bajo el grifo.`, 'Hierve 2 tazas de agua por cada taza de arroz con sal; cocina 12–14 min tapado a fuego bajo.', 'Apaga y deja reposar 5 min; suelta con tenedor.']], ['Arroz salteado a la sartén', 20, a => [`Cuece ${a} de arroz crudo 12 min y escúrrelo.`, 'Saltéalo 2 min con ajo y perejil en sartén caliente.']]],
  arroz_coc: [['Arroz cocido recalentado', 3, a => [`Calienta ${a} de arroz cocido 1–2 min al microondas con una cucharada de agua, o en sartén con ajo.`]]],
  pasta_sg: [['Pasta sin gluten al dente', 12, a => [`Hierve agua abundante con sal; cuece ${a} de pasta sin gluten crudos 1 min menos de lo que indique el paquete (se pasa enseguida).`, 'Escurre y mezcla con un poco del aceite y ajo.']]],
  quinoa: [['Quinoa suelta', 18, a => [`Lava ${a} de quinoa en colador para quitar la saponina.`, 'Cuece con el doble de agua y sal 12–15 min hasta que abra el anillo.', 'Reposa 5 min tapada y suelta con tenedor.']]],
  patata: [['Patatas cocidas con perejil', 25, a => [`Pela y corta ${a} de patata en dados de 2 cm.`, 'Hierve 15–18 min en agua con sal hasta que se pinchen bien.', 'Escurre y sirve con perejil.']], ['Patatas al horno', 40, a => ['Precalienta el horno a 200 °C.', `Corta ${a} de patata en gajos, sazona con pimentón y sal.`, 'Hornea 30–35 min dando la vuelta a mitad.']], ['Patata al microondas', 10, a => [`Lava ${a} de patata, pínchala con tenedor.`, 'Microondas 7–9 min (según tamaño), girando a mitad; deja reposar 2 min.']]],
  boniato: [['Boniato al horno', 45, a => ['Precalienta el horno a 200 °C.', `Lava ${a} de boniato, pínchalo y hornéalo entero 35–40 min.`, 'Debe quedar blando y caramelizado.']], ['Boniato al microondas', 9, a => [`Pincha ${a} de boniato y cocínalo 6–8 min girando a mitad.`, 'Reposa 2 min.']]],
  lentejas: [['Lentejas estofadas', 12, a => [`Escurre y enjuaga ${a} de lentejas cocidas.`, 'Caliéntalas 5 min en cazo con ajo, pimentón, comino y un poco de agua.']]],
  garbanzos: [['Garbanzos especiados', 10, a => [`Escurre y enjuaga ${a} de garbanzos cocidos.`, 'Saltéalos 5 min con ajo, comino y pimentón.']]],
  pan_sg: [['Pan sin gluten tostado', 3, a => [`Tuesta ${a} de pan sin gluten (comprueba que no lleve leche).`]]]
};
const RC_VEG = {
  verduras: [['Verduras salteadas', 10, a => [`Lava y trocea ${a} de verduras variadas.`, 'Saltea a fuego fuerte 6–8 min con ajo, sal y pimienta; quedan al dente.']], ['Verduras al vapor', 12, a => [`Trocea ${a} de verduras.`, 'Cuece al vapor 8–10 min y aliña con limón.']], ['Verduras al horno', 25, a => ['Precalienta a 200 °C.', `Trocea ${a} de verduras, sazona y hornea 18–20 min.`]]],
  brocoli: [['Brócoli al vapor con ajo', 10, a => [`Separa ${a} de brócoli en ramilletes.`, 'Vapor 5–6 min; pasa por sartén con ajo 1 min.']], ['Brócoli hervido', 8, a => [`Hierve ${a} de brócoli en agua con sal 4–5 min y escurre.`]]]
};

const RC_LIGHT = {
  avena: (a, v) => [v ? `Pon ${a} de avena sin gluten con agua caliente (unos 200 ml) en un cazo y cuece 4–5 min removiendo, hasta que espese.` : `Mezcla ${a} de avena sin gluten con agua (200 ml) y caliéntala 2 min al microondas, removiendo a mitad.`],
  pan_sg: a => [`Tuesta ${a} de pan sin gluten (comprueba que no lleve leche).`],
  tortitas: a => [`Prepara ${a} de tortitas de arroz (verifica que sean sin gluten).`],
  quinoa: a => [`Cuece ${a} de quinoa lavada con doble de agua 12–15 min; deja templar.`],
  soja_yog: a => [`Sirve ${a} de yogur de soja natural en un bol.`],
  soja_beb: a => [`Sirve ${a} de bebida de soja (fría, o templada 1 min).`],
  leche_sl: a => [`Sirve ${a} de leche sin lactosa (fría o templada).`],
  prot_veg: a => [`Disuelve ${a} de proteína vegetal en 250 ml de agua o bebida vegetal con la coctelera.`],
  tofu: a => [`Desmenuza ${a} de tofu y saltéalo 5 min con cúrcuma, sal y pimienta.`],
  platano: a => [`Pela ${a} de plátano y córtalo en rodajas.`],
  manzana: a => [`Lava ${a} de manzana y córtala en cuñas.`],
  naranja: a => [`Pela ${a} de naranja y sepárala en gajos.`],
  datiles: a => [`Deshuesa ${a} de dátiles y trocéalos.`],
  almendras: a => [`Pica ligeramente ${a} de almendras.`],
  nueces: a => [`Trocea ${a} de nueces.`],
  cacahuete: a => [`Ten preparado ${a} de crema de cacahuete 100 %.`],
  aguacate: a => [`Machaca ${a} de aguacate con sal, limón y pimienta.`],
  miel: a => [`Añade ${a} de miel por encima.`],
  aceite: a => [`Úsalo para el aliño o para las gotas de cocinado: ${a}.`]
};

const rcFruit = (a, v, i) => [`Lava ${a} de ${rcLow(rcShort(i.fid))} y córtala o pélala según toque.`], rcNut = (a, v, i) => [`Ten preparado ${a} de ${rcLow(rcShort(i.fid))}.`];
function rcHash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function rcVar(key) { const m = S.settings.recVar || (S.settings.recVar = {}); return m[key] != null ? m[key] : (m[key] = rcHash(key) % 7); }
const rcPick = (arr, v, off) => arr[(v + off) % arr.length];

function mealRecipe(meal, items, v = 0) {
  const fm = foodMapNow(), its = items.filter(i => fm[i.fid]), has = id => its.find(i => i.fid === id), steps = [], tips = [], ings = its.map(i => ({ n: fm[i.fid].n, a: rcAmt(i), g: i.g, fid: i.fid }));
  const tot = itemsTotals(its); let name = '', min = 0, used = new Set();
  const A = i => rcAmt(i).replace(/^(.*?) \((.+)\)$/, '$1 ($2)');
  const all = id => { const i = has(id); used.add(id); return i; };
  const add = (list, ix) => { list.forEach(s => steps.push(s)); };
  const warn = () => {
    if (its.some(i => ['pan_sg', 'avena', 'tortitas', 'pasta_sg'].includes(i.fid))) tips.push('Sin gluten: comprueba en la etiqueta «sin gluten» (avena, pan, tortitas y pasta).');
    if (its.some(i => i.fid === 'pan_sg' || i.fid === 'soja_yog')) tips.push('Sin lactosa: revisa que el pan y el yogur no lleven leche ni trazas.');
    tips.push('Condimentos libres (no cuentan): sal, pimienta, especias, ajo, limón, perejil y hierbas.');
  };
  const cremaK = its.some(i => i.fid === 'puerro') ? 'vichy' : its.some(i => i.fid === 'calabaza') ? 'calabaza' : null;
  const tortilla = has('huevo') && has('patata') && has('cebolla');
  const protIds = Object.keys(RC_PROT);
  const carbIds = Object.keys(RC_CARB), vegIds = Object.keys(RC_VEG);
  const hot = meal === 'comida' || meal === 'cena';

  if (hot && tortilla) {
    ['huevo', 'patata', 'cebolla', 'aceite'].forEach(id => used.add(id));
    const hv = v % 2, e = has('huevo'), p = has('patata'), c = has('cebolla'), o = has('aceite');
    name = 'Tortilla de patata jugosa' + (hv ? ' con cebolla pochada' : '');
    min = 40;
    steps.push(`Pela ${A(p)} de patata y córtala en láminas finas (3 mm); pica ${A(c)} de cebolla en juliana fina.`, `Pon en sartén antiadherente de 22–24 cm el aceite (${A(o)}) a fuego medio-bajo; pocha la patata y la cebolla con sal 15–18 min, removiendo, hasta que la patata esté blanda sin dorarse.`, `Bate ${A(e)} de huevo con una pizca de sal; mezcla con la patata escurrida y deja reposar 5 min.`, 'Cuaja en la misma sartén a fuego medio 3 min; ayúdate de un plato para darle la vuelta y 2 min por el otro lado (más corto si la quieres jugosa).', 'Deja reposar 2 min antes de cortar.');
    tips.push('El aceite está medido: si pones más, cuéntalo en el diario. Sirve con la verdura que acompaña.');
  } else if (hot && cremaK) {
    const c = cremaK === 'vichy';
    const mainV = has(c ? 'puerro' : 'calabaza'), pat = has('patata'), soy = has('soja_beb'), oil = has('aceite'), zan = has('zanahoria'), ceb = has('cebolla');
    ['puerro', 'calabaza', 'patata', 'soja_beb', 'aceite', 'zanahoria', 'cebolla'].forEach(id => used.add(id));
    name = c ? 'Crema vichyssoise (puerro y patata, sin lácteos)' : 'Crema de calabaza y zanahoria';
    min = 35;
    steps.push(c ? `Lava bien ${A(mainV)} de puerro (solo la parte blanca y verde claro) y córtalo en rodajas; pela y trocea ${A(pat)} de patata.` : `Pela y trocea ${A(mainV)} de calabaza, ${A(zan)} de zanahoria${ceb ? ', ' + A(ceb) + ' de cebolla' : ''} y ${A(pat)} de patata.`,
      `En una olla, calienta ${A(oil)} de aceite y rehoga ${c ? 'el puerro' : 'la cebolla y la zanahoria'} 5 min a fuego medio sin que se dore.`,
      `Añade el resto de verduras y cubre justo con agua (≈400 ml) con sal. Cuece tapado 20 min hasta que todo esté blando.`,
      c ? `Tritura con batidora hasta dejarla fina y añade ${A(soy)} de bebida de soja sin azúcar en lugar de nata. Calienta 2 min sin hervir.` : 'Tritura con batidora hasta obtener una crema fina; ajusta de agua y de sal.',
      c ? 'Sirve caliente o fría (vichyssoise clásica), con pimienta blanca y cebollino.' : 'Sirve con pimienta, una pizca de nuez moscada y semillas si quieres (cuéntalas).');
    tips.push('Si la batidora queda gruesa, pásala por el chino. Se conserva 3 días en nevera y se congela.');
  }

  /* plato fuerte */
  const lead = name; const RS = its.filter(i => !used.has(i.fid));
  if (hot && RS.length && RS.some(i => protIds.includes(i.fid) || carbIds.includes(i.fid) || vegIds.includes(i.fid))) {
    const pr = RS.find(i => protIds.includes(i.fid) && i.fid !== 'huevo') || RS.find(i => i.fid === 'huevo');
    const cb = RS.filter(i => carbIds.includes(i.fid)), vg = RS.filter(i => vegIds.includes(i.fid));
    const pm = pr && RC_PROT[pr.fid] ? rcPick(RC_PROT[pr.fid], v, 0) : null;
    const cm = cb.map((i, k) => RC_CARB[i.fid] ? rcPick(RC_CARB[i.fid], v, k + 1) : null);
    const vm = vg.map((i, k) => RC_VEG[i.fid] ? rcPick(RC_VEG[i.fid], v, k + 2) : null);
    const side = [cb.map(i => rcLow(rcShort(i.fid))), vg.map(i => rcLow(rcShort(i.fid)))].flat();
    const main = pm ? pm[0] + (side.length ? (/ con /.test(pm[0]) ? ', con ' : ' con ') + side.join(' y ') : '') : (vm[0] ? vm[0][0] : cm[0] ? cm[0][0] : 'Plato de ' + RS.map(i => rcShort(i.fid)).slice(0, 3).join(', '));
    name = lead ? lead.replace(/ \(.*\)/, '') + ' + ' + rcLow(main) : main;
    const order = [];
    cb.forEach((i, k) => { if (cm[k]) order.push([cm[k], i]); });
    vg.forEach((i, k) => { if (vm[k]) order.push([vm[k], i]); });
    if (pm) order.push([pm, pr]);
    steps.push(lead ? 'Segundo plato — preparación: mientras se hace la base, saca todo y pon agua a hervir si hay arroz, pasta o quinoa.' : 'Preparación: saca todo, lava las verduras y pon agua a hervir si hay arroz, pasta o quinoa.');
    order.forEach(([m, i]) => { steps.push(`${m[0]}:`); m[2](A(i)).forEach(s => steps.push('· ' + s)); used.add(i.fid); min = Math.max(min, m[1]); });
    min += 5;
    const oi = has('aceite'); if (oi) { steps.push(`Emplata: reparte las verduras y el hidrato en el plato, coloca la proteína y termina con el aceite crudo (${A(oi)}) y limón o hierbas.`); used.add('aceite'); } else steps.push('Emplata y sirve caliente.');
  }

  if (!hot) {
    const fruit = its.filter(i => fm[i.fid].cat === 'Frutas'), nuts = its.filter(i => fm[i.fid].cat === 'Grasas y frutos secos' && i.fid !== 'aceite');
    const base = ['avena', 'pan_sg', 'tortitas', 'quinoa'].map(id => has(id)).find(Boolean), pr = ['huevo', 'tofu', 'soja_yog', 'yogur_sl', 'kefir_sl', 'prot_veg'].map(id => has(id)).find(Boolean), dairy = its.find(i => fm[i.fid].cat === 'Lácteos y alternativas');
    if (meal === 'desayuno') {
      const bn = base ? ({ avena: 'Porridge de avena', pan_sg: 'Tostadas sin gluten', tortitas: 'Tortitas de arroz', quinoa: 'Bowl de quinoa templada' })[base.fid] : 'Desayuno';
      const eg = has('huevo') ? rcPick(RC_PROT.huevo, v, 0) : null;
      name = bn + (eg ? ' con ' + rcLow(eg[0].replace('Huevos', 'huevos')) : pr ? ' con ' + (({ tofu: 'revuelto de tofu', soja_yog: 'yogur de soja', prot_veg: 'batido de proteína' })[pr.fid] || rcLow(rcShort(pr.fid))) : '') + (fruit.length ? ' y ' + rcLow(rcShort(fruit[0].fid)) : '');
      min = 10;
      if (base) { used.add(base.fid); (RC_LIGHT[base.fid] || (a => [a]))(A(base), v % 2).forEach(s => steps.push(s)); }
      if (eg) { used.add('huevo'); eg[2](A(has('huevo'))).forEach(s => steps.push(s)); min = Math.max(min, eg[1] + 4); }
      else if (pr) { used.add(pr.fid); (RC_LIGHT[pr.fid] || (a => [a]))(A(pr)).forEach(s => steps.push(s)); }
      fruit.forEach(i => { used.add(i.fid); steps.push(...(RC_LIGHT[i.fid] || rcFruit)(A(i), 0, i)); });
      nuts.forEach(i => { used.add(i.fid); steps.push(...(RC_LIGHT[i.fid] || rcNut)(A(i), 0, i)); });
      steps.push(base && base.fid === 'avena' ? 'Monta: pon la fruta y los frutos secos encima del porridge y sirve templado.' : 'Monta todo en el plato y sirve; acompaña con café o té sin azúcar si quieres (bebida sin calorías).');
    } else {
      const head = dairy ? rcShort(dairy.fid) : base ? ({ avena: 'Bol de avena', pan_sg: 'Tostada sin gluten', tortitas: 'Tortitas de arroz', quinoa: 'Bol de quinoa' })[base.fid] : fruit.length ? 'Fruta' : 'Snack';
      const parts = [...fruit, ...nuts].map(i => rcLow(rcShort(i.fid)));
      name = head + (parts.length ? ' con ' + parts.slice(0, 2).join(' y ') : '') + (meal === 'merienda' && its.length ? ' (pre-entreno)' : '');
      min = 5;
      its.forEach(i => { used.add(i.fid); const fn = RC_LIGHT[i.fid]; if (fn) steps.push(...fn(A(i), v % 2)); else steps.push(`Añade ${A(i)} de ${rcLow(rcShort(i.fid))}.`); });
      steps.push(meal === 'merienda' ? 'Tómalo unos 60–75 min antes de entrenar (≈16:45): hidratos y poca grasa para no ir pesado.' : 'Mezcla o combina todo y listo; llévatelo en tartera si no estás en casa.');
    }
  }
  /* ingredientes sin método propio */
  its.filter(i => !used.has(i.fid)).forEach(i => steps.push(`Añade ${A(i)} de ${rcLow(rcShort(i.fid))}${fm[i.fid].home ? ' (casero)' : ''} tal cual.`));
  warn();
  return { name: name || mealName(meal), min: min || 10, ings, steps, tips, tot };
}

function mealItemsOf(d, k) { return d === 'base' ? (menuBase()[k] || []).flatMap(entryItems) : plannerItems(d, k); }
function showMealRecipe(d, k) {
  const its = mealItemsOf(d, k); if (!its.length) { toast('Esta comida está vacía', 'err'); return; }
  const key = d + k, v = rcVar(key), r = mealRecipe(k, its, v), t = r.tot;
  let n = 0;
  const m = openSheet(`<h2>${esc(r.name)}</h2><div class="small muted">${mealName(k)}${d === 'base' ? '' : ' · ' + fmtDate(d)} · ⏱ ${r.min} min · ${kcalFmt(t.k)} kcal · P ${nf(t.p, 0)} · C ${nf(t.c, 0)} · G ${nf(t.f, 0)}</div>
  <h4 style="margin:12px 0 6px">Ingredientes (1 ración)</h4><div class="list">${r.ings.map(i => `<div class="li"><div class="grow"><div class="t">${esc(i.n)}</div></div><div class="s">${esc(i.a)}</div></div>`).join('')}</div>
  <h4 style="margin:12px 0 6px">Cómo se hace</h4><div style="line-height:1.5;font-size:14px">${r.steps.map(s => /^· /.test(s) ? `<div style="padding-left:18px" class="muted">${esc(s.slice(2))}</div>` : /:$/.test(s) ? `<div style="margin-top:8px"><b>${esc(s)}</b></div>` : `<div style="margin-top:6px"><span class="lime"><b>${++n}.</b></span> ${esc(s)}</div>`).join('')}</div>
  <div class="small muted" style="margin-top:10px">${r.tips.map(x => '• ' + esc(x)).join('<br>')}</div>
  <div class="col" style="margin-top:12px"><button class="btn block" data-a="var">Otra versión</button><button class="btn block" data-a="save">Guardar como receta</button><button class="btn block ghost" data-a="x">Cerrar</button></div>`);
  m.el.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; m.close();
    if (a === 'var') { S.settings.recVar[key] = v + 1; Store.touch('core'); showMealRecipe(d, k); }
    else if (a === 'save') { S.recipes.push({ id: uid(), name: r.name, kind: 'comida', meal: k, items: its.map(i => ({ fid: i.fid, g: i.g })), steps: r.steps.map(s => /^· /.test(s) ? '   ' + s.slice(2) : s).join('\n'), servings: 1 }); Store.touch('core'); toast('Guardada en «Comidas y recetas»', 'ok'); }
  });
}
ACT.mealRecipe = el => showMealRecipe(el.dataset.d, el.dataset.m);
