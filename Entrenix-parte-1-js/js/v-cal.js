/* ====================================================================
   CALENDARIO · COMPRA POR CONSERVACIÓN · PLAN DE COCINADO · PANEL
   ==================================================================== */
(() => { const st = document.createElement('style'); st.textContent = `
.mcal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.mcal .h{font-size:11px;color:var(--faint);text-align:center;padding:2px 0}
.mcal button.c{aspect-ratio:1/1.12;border-radius:10px;background:var(--card2);border:1px solid var(--line);color:var(--tx);padding:3px 2px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;font-size:12px;min-width:0}
.mcal button.c.off{opacity:.35}.mcal button.c.today{border-color:var(--lime)}.mcal button.c.sel{background:var(--limeSoft)}
.mcal .k{font-size:9.5px;color:var(--muted)}.mcal .dot{width:16px;height:4px;border-radius:3px}
.dbars{display:flex;align-items:flex-end;gap:4px;height:110px;position:relative}
.dbars i{flex:1;border-radius:4px 4px 0 0;background:var(--lime);min-height:2px}
.dbars i.na{background:var(--line)}.dbars i.hi{background:var(--amber)}
.stk{display:flex;height:14px;border-radius:7px;overflow:hidden}.stk i{display:block}
`; document.head.appendChild(st); })();

const isoDay = d => parseISO(d), dName = d => DAYS[(isoDay(d).getDay() + 6) % 7], dShort = d => dName(d).slice(0, 3).toLowerCase();
const KIND_COL = { pierna: 'var(--lime)', fuerza: 'var(--blue, #5aa9ff)', descanso: 'var(--faint)' };

/* ------------------------- calendario ------------------------- */
const monthBase = () => { const t = parseISO(today()); return new Date(t.getFullYear(), t.getMonth() + (UI.mcal || 0), 1, 12); };
function nCal() {
  const b = monthBase(), y = b.getFullYear(), m = b.getMonth(), first = iso(b), start = weekStart(first), last = iso(new Date(y, m + 1, 0, 12));
  const cells = []; for (let d = start; d <= weekStart(last) || cells.length % 7; d = addDays(d, 1)) { cells.push(d); if (cells.length > 42) break; }
  let h = `<div class="row sb" style="margin-bottom:10px"><button class="ibtn" data-act="calM" data-n="-1" aria-label="Mes anterior">${icon('chevl')}</button><b style="text-transform:capitalize;font-size:18px">${MONTHS[m]} ${y}</b><button class="ibtn" data-act="calM" data-n="1" aria-label="Mes siguiente">${icon('chev')}</button></div><div class="mcal">${DAYS3.map(x => `<div class="h">${x}</div>`).join('')}`;
  cells.forEach(d => {
    const pl = S.planner[d], has = pl && MEALS.some(([k]) => (pl[k] || []).length), k = has ? itemsTotals(MEALS.flatMap(([mm]) => plannerItems(d, mm))).k : 0, lg = dayEntries(d).length, kd = dayKind(d).k;
    h += `<button class="c ${isoDay(d).getMonth() !== m ? 'off' : ''} ${d === today() ? 'today' : ''} ${UI.mcalSel === d ? 'sel' : ''}" data-act="calDay" data-d="${d}"><b>${isoDay(d).getDate()}</b><span class="k">${has ? nf(k / 1000, 1) + 'k' : '·'}${lg ? ' ✓' : ''}</span><span class="dot" style="background:${KIND_COL[kd]}"></span></button>`;
  });
  h += `</div><div class="small muted" style="margin-top:8px"><span style="color:var(--lime)">■</span> pierna · <span style="color:var(--blue,#5aa9ff)">■</span> fuerza · <span style="color:var(--faint)">■</span> descanso · «2,8k» kcal planificadas · ✓ comida registrada</div>`;
  const dates = cells.filter(d => isoDay(d).getMonth() === m), nPlan = dates.filter(d => S.planner[d] && MEALS.some(([k]) => (S.planner[d][k] || []).length)).length;
  h += `<div class="card" style="margin-top:12px"><div class="small muted">${nPlan} de ${dates.length} días con menú este mes.</div><div class="row wrap" style="margin-top:8px"><button class="btn sm primary" data-act="calGen">${icon('bolt', 'sm')} Generar menús de las próximas 2 semanas</button><button class="btn sm" data-act="calToday">Hoy</button></div></div>`;
  return h;
}
ACT.calM = el => { UI.mcal = (UI.mcal || 0) + +el.dataset.n; render(); };
ACT.calToday = () => { UI.mcal = 0; UI.mcalSel = today(); calDaySheet(today()); };
ACT.calGen = async () => { if (!(await confirmDlg('Generar menús', 'Genero el menú de esta semana y la próxima en los días que aún no tengan plan (desde hoy). No toco los días ya planificados.'))) return; genApply(0, false); genApply(1, false); toast('Menús generados', 'ok'); render(); };
ACT.calDay = el => { UI.mcalSel = el.dataset.d; calDaySheet(el.dataset.d); };
function calDaySheet(d) {
  const T = dayTarget(d), pl = S.planner[d], has = pl && MEALS.some(([k]) => (pl[k] || []).length), tot = has ? itemsTotals(MEALS.flatMap(([k]) => plannerItems(d, k))) : null, real = dayTotals(d), lg = dayEntries(d).length;
  let h = `<h2 style="text-transform:capitalize">${dName(d)} ${fmtDate(d)}</h2><div class="small muted">${esc(T.kind.name)} · objetivo ${kcalFmt(T.k)} kcal · P ${T.p} · C ${T.c} · G ${T.f}</div>`;
  if (!has) h += `<p class="muted" style="margin:12px 0">No hay menú para este día.</p><div class="col"><button class="btn primary block" data-a="gen">${icon('bolt', 'sm')} Generar menú para este día</button>`;
  else {
    h += `<div class="small" style="margin:6px 0 10px">Plan: <b>${kcalFmt(tot.k)} kcal</b> · P ${nf(tot.p, 0)} · C ${nf(tot.c, 0)} · G ${nf(tot.f, 0)}${lg ? ` <span class="lime">· comido: ${kcalFmt(real.k)} kcal</span>` : ''}</div><div class="list">`;
    MEALS.forEach(([k, name]) => { const its = plannerItems(d, k); if (!its.length) return; const r = mealRecipe(k, its, rcVar(d + k)), t = r.tot; h += `<div class="li" style="align-items:flex-start"><div class="grow"><div class="t">${name} <span class="faint small">${kcalFmt(t.k)} kcal</span></div><div class="s">${esc(r.name)}</div></div><button class="btn sm" data-a="r${k}">📖</button></div>`; });
    h += `</div><div class="col" style="margin-top:12px"><button class="btn block" data-a="diary">Pasar el plan al diario de este día</button><button class="btn block" data-a="gen">Regenerar este día</button>`;
  }
  h += `<button class="btn block ghost" data-a="x">Cerrar</button></div>`;
  const m = openSheet(h);
  m.el.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'x') m.close();
    else if (a[0] === 'r' && a.length > 2) { m.close(); showMealRecipe(d, a.slice(1)); }
    else if (a === 'gen') { m.close(); const r = genDay(d, diffDays(weekStart(d), d)); S.planner[d] = {}; MEALS.forEach(([k]) => { S.planner[d][k] = r.items[k].map(x => ({ fid: x.fid, g: x.g })); }); Store.touch('core'); render(); calDaySheet(d); }
    else if (a === 'diary') { m.close(); UI.nDate = d; ACT.planToDiary({ dataset: { d } }); }
  });
}

/* ------------------------- conservación ------------------------- */
/* id: [zona, días que aguanta tras la compra, ¿se congela?, nota] */
const STORE = {
  pollo: ['nevera', 2, 1], pollo_muslo: ['nevera', 2, 1], pavo_fresco: ['nevera', 2, 1], conejo: ['nevera', 2, 1], cerdo_lomo: ['nevera', 3, 1], cerdo_solo: ['nevera', 3, 1], ternera: ['nevera', 3, 1], cordero: ['nevera', 3, 1], salmon: ['nevera', 1, 1], merluza: ['nevera', 1, 1], pavo: ['nevera', 4, 1], tofu: ['nevera', 7, 1],
  atun: ['desp', 999], huevo: ['nevera', 28, 0], soja_yog: ['nevera', 10, 0], soja_beb: ['desp', 180], leche_sl: ['desp', 180], pan_sg: ['nevera', 4, 1],
  patata: ['fresco', 21], boniato: ['fresco', 14], cebolla: ['fresco', 30], calabaza: ['fresco', 30], zanahoria: ['nevera', 14], puerro: ['nevera', 7], verduras: ['nevera', 4], brocoli: ['nevera', 5],
  platano: ['fresco', 5], manzana: ['nevera', 14], naranja: ['fresco', 10], datiles: ['desp', 180], aguacate: ['fresco', 4],
  arroz: ['desp', 999], arroz_coc: ['desp', 180], pasta_sg: ['desp', 999], quinoa: ['desp', 999], avena: ['desp', 999], tortitas: ['desp', 999], lentejas: ['desp', 180], garbanzos: ['desp', 180], aceite: ['desp', 999], miel: ['desp', 999], cacahuete: ['desp', 180], almendras: ['desp', 180], nueces: ['desp', 180], prot_veg: ['desp', 999]
};
const ZONES = { cong: ['❄️ Congelador', 'Congela en raciones de 1 comida. Descongela en la nevera la noche anterior.'], nevera: ['🧊 Nevera', 'Carnes y pescado en la balda de abajo, bien tapados.'], fresco: ['🥔 Despensa fresca y oscura', 'Patata y cebolla separadas; plátano fuera de la nevera.'], desp: ['🥫 Despensa', 'Envases cerrados; una vez abiertos, a la nevera (bebidas vegetales, 4 días).'] };
const stInfo = id => STORE[id] || ['nevera', 7, 0];

function horizonDates() { const n = UI.shopH || 7, s = UI.shopFrom === 'lunes' ? weekStart(addDays(today(), 7)) : today(); return Array.from({ length: n }, (_, i) => addDays(s, i)); }
function smartPlan() {
  const dates = horizonDates(), H = dates.length, gap = UI.shopGap || 4, fm = foodMapNow(), need = {};
  dates.forEach((d, i) => MEALS.forEach(([k]) => plannerItems(d, k).forEach(it => { const f = fm[it.fid]; if (!f || f.home) return; (need[it.fid] = need[it.fid] || Array(H).fill(0))[i] += it.g; })));
  const _pan = S.settings.pantry || {}; Object.keys(need).forEach(id => { let st = _pan[id] || 0, a = need[id]; for (let i = 0; i < H && st > 0; i++) { const t = Math.min(st, a[i]); a[i] -= t; st -= t; } });
  const trips = []; for (let t = 0; t < H; t += gap) trips.push({ s: t, e: Math.min(H, t + gap), lines: [] });
  const done = {}, uncovered = [];
  trips.forEach(tr => {
    Object.keys(need).forEach(id => {
      const [zone, life, fz] = stInfo(id), arr = need[id], dn = done[id] || (done[id] = Array(H).fill(false));
      const E = (fz || life >= H - tr.s) ? H : tr.e; let g = 0, first = -1, last = -1, fresh = 0, frozen = 0, firstFz = -1;
      for (let i = tr.s; i < E; i++) {
        if (dn[i] || !arr[i]) continue;
        const ok = (i - tr.s) < life; if (!ok && !fz) continue;
        dn[i] = true; g += arr[i]; if (first < 0) first = i; last = i;
        if (ok) fresh += arr[i]; else { frozen += arr[i]; if (firstFz < 0) firstFz = i; }
      }
      if (g > 0) tr.lines.push({ id, g, first, last, fresh, frozen, firstFz, zone: frozen > 0 && fresh === 0 ? 'cong' : zone });
    });
  });
  Object.keys(need).forEach(id => need[id].forEach((g, i) => { if (g && !(done[id] || [])[i]) uncovered.push({ id, i }); }));
  return { dates, H, trips, uncovered, need };
}
function smartShop() {
  const { dates, H, trips, uncovered } = smartPlan(), fm = foodMapNow(), anyPlan = trips.some(t => t.lines.length);
  const chip = (act, key, val, label, cur) => `<button class="btn sm ${cur === val ? 'primary' : ''}" data-act="${act}" data-v="${val}">${label}</button>`;
  let h = `<div class="card flat" style="padding:10px"><div class="row wrap" style="gap:6px">${chip('sH', 'h', 7, '7 días', UI.shopH || 7)}${chip('sH', 'h', 14, '14 días', UI.shopH || 7)}<span style="width:8px"></span>${chip('sFrom', 'f', 'hoy', 'Desde hoy', UI.shopFrom || 'hoy')}${chip('sFrom', 'f', 'lunes', 'Desde el lunes', UI.shopFrom || 'hoy')}</div><div class="small faint" style="margin-top:6px">Lo que aguanta se compra de golpe; lo fresco se repone a mitad de semana.</div></div>`;
  if (!anyPlan) return h + `<div class="card"><p class="muted">No hay menú planificado entre ${fmtDate(dates[0])} y ${fmtDate(dates[H - 1])}.</p><button class="btn primary block" data-act="calGen">${icon('bolt', 'sm')} Generar menús</button></div>`;
  let total = 0, unknown = 0;
  trips.forEach((tr, ti) => {
    if (!tr.lines.length) return;
    const dS = dates[tr.s], dE = dates[Math.max(...tr.lines.map(l => l.last))], groups = {};
    tr.lines.forEach(l => (groups[l.zone] = groups[l.zone] || []).push(l));
    let sub = 0;
    let body = ['cong', 'nevera', 'fresco', 'desp'].filter(z => groups[z]).map(z => {
      const rows = groups[z].sort((a, b) => fm[a.id].n.localeCompare(fm[b.id].n, 'es')).map(l => {
        const f = fm[l.id], L = shopLine(l.id, l.g), key = 'sm|' + dates[0] + '|' + ti + '|' + l.id, on = !!S.shop.checked[key];
        if (L) sub += L.cost; else unknown++;
        const fzNote = l.frozen > 0 ? `<div class="small" style="color:var(--blue,#5aa9ff)">❄️ Congela ${nf(l.frozen, 0)} g (lo que toca desde el ${dShort(dates[l.firstFz])} ${isoDay(dates[l.firstFz]).getDate()}) en raciones</div>` : '';
        return `<div class="li" style="align-items:flex-start"><button data-act="shopTick" data-k="${esc(key)}" class="chk-btn ${on ? 'on' : ''}" style="width:36px;height:36px;border-radius:10px;flex:none">${on ? icon('check', 'sm') : ''}</button><div class="grow" style="${on ? 'opacity:.45' : ''}"><div class="t">${esc(f.n.replace(/ \(.*\)/, ''))} · ${nf(l.g, 0)} g</div><div class="s">${L ? `${L.n} × ${esc(L.pr.n)} · ${nf(L.cost, 2)} €` : 'producto al gusto'} · para ${dShort(dates[l.first])} ${isoDay(dates[l.first]).getDate()}–${dShort(dates[l.last])} ${isoDay(dates[l.last]).getDate()}${stInfo(l.id)[1] < 999 && z !== 'desp' ? ` · aguanta ≈${stInfo(l.id)[1]} d` : ''}</div>${fzNote}</div><button class="btn sm ghost" data-act="buyDislike" data-id="${l.id}" aria-label="No me gusta">✕</button></div>`;
      }).join('');
      return `<div style="margin:12px 0 4px"><b>${ZONES[z][0]}</b><div class="small muted">${ZONES[z][1]}</div></div><div class="list">${rows}</div>`;
    }).join('');
    total += sub;
    h += `<div class="card"><div class="ctitle"><div><h3 style="margin:0">Compra ${ti + 1} · ${dName(dS).toLowerCase()} ${isoDay(dS).getDate()}</h3><div class="small muted">Cubre hasta el ${dName(dE).toLowerCase()} ${isoDay(dE).getDate()} · ≈ ${nf(sub, 2)} €</div></div><button class="btn sm" data-act="sRem" data-t="${ti}">📲 Recordatorios</button></div>${body}</div>`;
  });
  if (uncovered.length) h += `<div class="hint warn small">Hay ${uncovered.length} toma(s) que no se pueden cubrir sin que se estropeen (por ejemplo, un alimento fresco muy perecedero). Acorta el intervalo de reposición.</div>`;
  h += `<div class="card"><div class="kv"><span>Total estimado (${H} días)</span><b class="num">${nf(total, 2)} €</b></div>${unknown ? `<div class="small muted">${unknown} producto(s) sin precio en la base.</div>` : ''}<div class="row wrap" style="margin-top:10px"><button class="btn" data-act="sCopy">${icon('copy', 'sm')} Copiar lista</button><button class="btn" data-act="sub" data-k="nutri" data-s="cocina">🍳 Qué preparar →</button></div><div class="small faint" style="margin-top:8px">Precios del súper online de Bonpreu/Esclat; pueden variar en tienda.</div></div>`;
  return h;
}
ACT.sH = el => { UI.shopH = +el.dataset.v; render(); };
ACT.sFrom = el => { UI.shopFrom = el.dataset.v; render(); };
ACT.sGap = el => { UI.shopGap = +el.dataset.v; render(); };
ACT.sCopy = async () => {
  const { dates, trips } = smartPlan(), fm = foodMapNow(); let txt = 'Lista de la compra ' + fmtDate(dates[0]) + ' – ' + fmtDate(dates[dates.length - 1]) + '\n';
  trips.forEach((tr, ti) => { if (!tr.lines.length) return; txt += `\n== Compra ${ti + 1} (${dName(dates[tr.s])} ${isoDay(dates[tr.s]).getDate()}) ==\n`; ['cong', 'nevera', 'fresco', 'desp'].forEach(z => { const ls = tr.lines.filter(l => l.zone === z); if (!ls.length) return; txt += ZONES[z][0] + '\n'; ls.forEach(l => { const L = shopLine(l.id, l.g); txt += `- ${fm[l.id].n}: ${nf(l.g, 0)} g` + (L ? ` → ${L.n} × ${L.pr.n}` : '') + (l.frozen ? ` (congelar ${nf(l.frozen, 0)} g)` : '') + '\n'; }); }); });
  try { await navigator.clipboard.writeText(txt); toast('Lista copiada', 'ok'); } catch (e) { saveFile('lista-compra.txt', txt, 'text/plain'); }
};
const _nShopOld = nShop;
nShop = function () {
  const m = UI.shopMode || 'smart';
  return `<div class="seg" style="padding-bottom:10px"><button class="${m === 'smart' ? 'on' : ''}" data-act="shopMode" data-v="smart">Por viajes y conservación</button><button class="${m === 'week' ? 'on' : ''}" data-act="shopMode" data-v="week">Lista semanal simple</button></div>` + (m === 'smart' ? smartShop() : _nShopOld());
};
ACT.shopMode = el => { UI.shopMode = el.dataset.v; render(); };

/* ------------------------- plan de cocinado ------------------------- */
const COOK_CARB = ['patata', 'boniato', 'arroz', 'pasta_sg', 'quinoa'];
const COOK_VEG = ['verduras', 'brocoli'];
const FRESH_DAY = ['salmon', 'merluza'];
function nCook() {
  const dates = horizonDates(), H = dates.length, gap = UI.shopGap || 4, fm = foodMapNow();
  let h = `<div class="card hero"><h4>Plan de cocinado</h4><h2 style="margin:6px 0 4px;font-size:24px">Qué cocinar y qué dejar preparado</h2><p class="small muted">Cocinas en ${Math.ceil(H / gap)} sesiones y el resto de la semana solo calientas y montas. Lo cocinado dura 3–4 días en la nevera; lo de más allá se congela en raciones. Ajusta periodo e intervalo en <button class="btn sm ghost" data-act="sub" data-k="nutri" data-s="compra">Compra</button>.</p></div>`;
  const sessions = []; for (let t = 0; t < H; t += gap) sessions.push({ s: t, e: Math.min(H, t + gap), rows: {} });
  let any = false;
  sessions.forEach((se, si) => {
    for (let i = se.s; i < se.e; i++) MEALS.forEach(([k, kn]) => {
      const its = plannerItems(dates[i], k); if (!its.length) return; any = true;
      const r = mealRecipe(k, its, rcVar(dates[i] + k)), has = id => its.find(x => x.fid === id), cremaK = has('puerro') ? 'Crema vichyssoise' : has('calabaza') ? 'Crema de calabaza' : null;
      const push = (key, label, fid, g, how) => { const row = se.rows[key] || (se.rows[key] = { label, fid, how, g: 0, uses: [] }); row.g += g; row.uses.push({ i, k, kn, g }); };
      if (cremaK) push(cremaK, cremaK, null, 1, 'Olla grande: rehoga, cubre con agua, 20 min y tritura (receta en el menú).');
      if (has('huevo') && has('patata') && has('cebolla')) push('tortilla', 'Tortilla de patata', null, 1, 'Cuaja entera y guarda en la nevera tapada; se recalienta 1 min.');
      its.forEach(x => {
        if (cremaK && ['puerro', 'calabaza', 'zanahoria', 'cebolla'].includes(x.fid)) return;
        if (x.fid === 'patata' && has('huevo') && has('cebolla')) return;
        if (COOK_CARB.includes(x.fid)) push(x.fid, rcShort(x.fid), x.fid, x.g, RC_CARB[x.fid] ? RC_CARB[x.fid][0][0] : 'Cocer');
        else if (COOK_VEG.includes(x.fid)) push(x.fid, rcShort(x.fid), x.fid, x.g, RC_VEG[x.fid][0][0] + ' (al dente, para recalentar)');
        else if (RC_PROT[x.fid] && x.fid !== 'huevo' && x.fid !== 'atun') push(x.fid, rcShort(x.fid), x.fid, x.g, RC_PROT[x.fid][0][0]);
      });
    });
  });
  if (!any) return h + `<div class="card"><p class="muted">No hay menú planificado en este periodo.</p><button class="btn primary block" data-act="calGen">${icon('bolt', 'sm')} Generar menús</button></div>`;
  sessions.forEach((se, si) => {
    const rows = Object.values(se.rows); if (!rows.length) return;
    const dS = dates[se.s], mins = 20 + rows.length * 7;
    h += `<div class="card"><div class="ctitle"><div><h3 style="margin:0">Sesión ${si + 1} · ${dName(dS).toLowerCase()} ${isoDay(dS).getDate()}</h3><div class="small muted">≈ ${mins} min · para ${dShort(dS)} ${isoDay(dS).getDate()}–${dShort(dates[se.e - 1])} ${isoDay(dates[se.e - 1]).getDate()}</div></div></div><div class="list">`;
    rows.sort((a, b) => (a.fid ? 1 : 0) - (b.fid ? 1 : 0)).forEach(r => {
      const lastUse = Math.max(...r.uses.map(u => u.i)), span = lastUse - se.s, fresh = FRESH_DAY.includes(r.fid);
      const stor = fresh ? 'Cocínalo el mismo día (no se guarda bien); si no, congélalo crudo en raciones.' : span <= 3 ? `Guárdalo en la nevera en táper, dura hasta ${dShort(addDays(dS, 3))} ${isoDay(addDays(dS, 3)).getDate()}.` : `Nevera los primeros 3 días y congela las raciones de ${r.uses.filter(u => u.i - se.s > 3).map(u => dShort(dates[u.i]) + ' ' + u.kn.toLowerCase()).join(', ')}.`;
      const qty = r.fid ? nf(r.g, 0) + ' g' + (RC_CARB[r.fid] && ['arroz', 'pasta_sg', 'quinoa'].includes(r.fid) ? ' (crudo)' : '') : r.uses.length + ' ración(es)';
      h += `<div class="li" style="align-items:flex-start"><div class="grow"><div class="t">${esc(r.label)} · ${qty}</div><div class="s">${esc(r.how)}</div><div class="s">${esc(stor)}</div><div class="small faint">Se usa: ${r.uses.map(u => dShort(dates[u.i]) + ' ' + isoDay(dates[u.i]).getDate() + ' ' + u.kn.toLowerCase()).join(' · ')}</div></div></div>`;
    });
    h += `</div></div>`;
  });
  h += `<div class="card"><h4>Cada día (5–10 min)</h4><ul class="small muted" style="margin:6px 0 0 18px;line-height:1.6"><li>Desayuno, media mañana y merienda: se montan al momento (porridge, tostadas, yogur con fruta).</li><li>Pescado: el mismo día de comprarlo o congelado.</li><li>Los táperes con fecha: etiqueta con cinta y rotulador.</li><li>Recalentar: microondas 2–3 min, o sartén con un chorrito de agua.</li><li>Descongelar: nevera la noche anterior, nunca a temperatura ambiente.</li></ul></div>`;
  return h;
}

/* ------------------------- panel de control ------------------------- */
function nPanel() {
  const N = UI.panelN || 14, st = S.settings, days = Array.from({ length: N }, (_, i) => addDays(today(), i - N + 1)), tz = z => (z * 100).toFixed(0);
  const logged = days.filter(d => dayEntries(d).length), tot = d => dayTotals(d), n = logged.length;
  const chip = v => `<button class="btn sm ${N === v ? 'primary' : ''}" data-act="panelN" data-v="${v}">${v} días</button>`;
  let h = `<div class="row wrap" style="margin-bottom:10px">${chip(7)}${chip(14)}${chip(30)}</div>`;
  if (!n) return h + `<div class="card"><h3>Aún no hay ingestas en este periodo</h3><p class="muted small">Registra lo que comes en «Diario» y aquí verás medias, adherencia, reparto de macros y curiosidades.</p></div>`;
  const sum = logged.reduce((a, d) => { const t = tot(d); return { k: a.k + t.k, p: a.p + t.p, c: a.c + t.c, f: a.f + t.f }; }, { k: 0, p: 0, c: 0, f: 0 }), avg = { k: sum.k / n, p: sum.p / n, c: sum.c / n, f: sum.f / n };
  const w = (S.body.filter(b => b.weight != null).slice(-1)[0] || {}).weight || 65, adh = nutritionAdherence(N), water = days.reduce((a, d) => a + ((S.daily[d] || {}).water || 0), 0) / Math.max(1, n) / 1000;
  const pk = avg.p * 4, ck = avg.c * 4, fk = avg.f * 9, tk = pk + ck + fk || 1;
  let off = 0, byMeal = {}, foods = {}, bestP = null, maxK = null;
  logged.forEach(d => { dayEntries(d).forEach(e => { const m = entryM(e); if (e.off) off += m.k; byMeal[e.meal] = (byMeal[e.meal] || 0) + m.k; const o = foods[e.fid] || (foods[e.fid] = { n: e.name, g: 0, k: 0, c: 0 }); o.g += e.g; o.k += m.k; o.c++; }); const t = tot(d); if (!bestP || t.p > bestP.p) bestP = { d, p: t.p }; if (!maxK || t.k > maxK.k) maxK = { d, k: t.k }; });
  /* tarjetas resumen */
  const tile = (l, v, s, c) => `<div class="card flat" style="padding:12px"><div class="small muted">${l}</div><div class="num" style="font-size:24px;${c ? 'color:' + c : ''}">${v}</div><div class="small faint">${s}</div></div>`;
  h += `<div class="grid2" style="gap:8px">${tile('Energía media', kcalFmt(avg.k) + ' kcal', `objetivo ${kcalFmt(st.kcal)} (${avg.k >= st.kcal ? '+' : '−'}${kcalFmt(Math.abs(avg.k - st.kcal))})`, Math.abs(avg.k - st.kcal) < st.kcal * 0.08 ? 'var(--lime)' : 'var(--amber)')}${tile('Proteína media', nf(avg.p, 0) + ' g', nf(avg.p / w, 1) + ' g/kg · objetivo ' + st.p + ' g', avg.p >= st.p * 0.9 ? 'var(--lime)' : 'var(--amber)')}${tile('Adherencia', adh.pct == null ? '—' : adh.pct + ' %', adh.logged ? `${adh.onTarget}/${adh.logged} días en ±10 % del objetivo` : 'sin datos')}${tile('Registro', n + '/' + N, 'días con comidas anotadas')}</div>`;
  /* barras kcal */
  const mx = Math.max(st.kcal * 1.25, ...days.map(d => tot(d).k)), ty = (st.kcal / mx * 100).toFixed(1);
  h += `<div class="card"><div class="ctitle"><h4>Calorías por día</h4><span class="small muted">línea = objetivo</span></div><div class="dbars">${days.map(d => { const k = tot(d).k; return `<i class="${k ? (k > st.kcal * 1.1 ? 'hi' : '') : 'na'}" style="height:${k ? (k / mx * 100).toFixed(1) : 2}%" title="${fmtDate(d)} ${kcalFmt(k)}"></i>`; }).join('')}<div style="position:absolute;left:0;right:0;bottom:${ty}%;border-top:1px dashed var(--muted);pointer-events:none"></div></div><div class="row sb small faint" style="margin-top:4px"><span>${fmtDate(days[0])}</span><span>${fmtDate(days[N - 1])}</span></div></div>`;
  /* macros */
  h += `<div class="card"><h4>Reparto de macros (media)</h4><div class="stk" style="margin:10px 0 6px"><i style="width:${tz(pk / tk)}%;background:var(--lime)"></i><i style="width:${tz(ck / tk)}%;background:var(--blue,#5aa9ff)"></i><i style="width:${tz(fk / tk)}%;background:var(--amber)"></i></div><div class="row sb small"><span style="color:var(--lime)">Proteína ${tz(pk / tk)} %</span><span style="color:var(--blue,#5aa9ff)">Hidratos ${tz(ck / tk)} %</span><span style="color:var(--amber)">Grasa ${tz(fk / tk)} %</span></div><div class="small muted" style="margin-top:6px">${nf(avg.p, 0)} P · ${nf(avg.c, 0)} C · ${nf(avg.f, 0)} G de media al día · objetivo ${st.p} / ${st.c} / ${st.f}.</div></div>`;
  /* reparto por comida */
  const mk = Object.values(byMeal).reduce((a, b) => a + b, 0) || 1;
  h += `<div class="card"><h4>Cómo reparto las calorías</h4>${MEALS.map(([k, nm]) => `<div style="margin-top:8px"><div class="row sb small"><span>${nm}</span><b>${tz((byMeal[k] || 0) / mk)} %</b></div><div class="bar"><i style="width:${tz((byMeal[k] || 0) / mk)}%"></i></div></div>`).join('')}</div>`;
  /* alimentos estrella */
  const top = Object.values(foods).sort((a, b) => b.k - a.k).slice(0, 6);
  h += `<div class="card"><h4>Tus alimentos más frecuentes</h4><div class="list" style="margin-top:6px">${top.map((f, i) => `<div class="li"><div class="grow"><div class="t">${i + 1}. ${esc(f.n.replace(/ \(.*\)/, ''))}</div><div class="s">${f.c} veces · ${nf(f.g, 0)} g · ${kcalFmt(f.k)} kcal</div></div></div>`).join('')}</div></div>`;
  /* curiosidades */
  const bw = S.body.filter(b => b.weight != null).filter(b => b.date >= days[0]), wTxt = bw.length > 1 ? `Peso: ${nf(bw[0].weight, 1)} → ${nf(bw[bw.length - 1].weight, 1)} kg (${bw[bw.length - 1].weight - bw[0].weight >= 0 ? '+' : ''}${nf(bw[bw.length - 1].weight - bw[0].weight, 1)} kg).` : 'Registra tu peso para ver cómo evoluciona junto a la ingesta.';
  const act = days.filter(d => dayKind(d).k !== 'descanso' && dayEntries(d).length), rest = days.filter(d => dayKind(d).k === 'descanso' && dayEntries(d).length);
  const aK = act.length ? act.reduce((a, d) => a + tot(d).k, 0) / act.length : null, rK = rest.length ? rest.reduce((a, d) => a + tot(d).k, 0) / rest.length : null;
  const facts = [
    `Día de más proteína: ${dName(bestP.d).toLowerCase()} ${fmtDate(bestP.d)} con ${nf(bestP.p, 0)} g.`,
    `Día más calórico: ${dName(maxK.d).toLowerCase()} ${fmtDate(maxK.d)} con ${kcalFmt(maxK.k)} kcal.`,
    aK != null && rK != null ? `Comes ${kcalFmt(aK - rK)} kcal ${aK >= rK ? 'más' : 'menos'} en días de entreno que de descanso.` : null,
    `Fuera de dieta: ${kcalFmt(off)} kcal (${tz(off / (sum.k || 1))} % de lo que comes).`,
    `Variedad: ${Object.keys(foods).length} alimentos distintos en ${n} días.`,
    `Agua media: ${nf(water, 1)} L/día (objetivo ${nf(st.water / 1000, 1)} L).`,
    wTxt
  ].filter(Boolean);
  h += `<div class="card"><h4>Datos interesantes</h4><ul class="small" style="margin:8px 0 0 18px;line-height:1.7">${facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>`;
  /* plan próximo */
  const fut = Array.from({ length: 7 }, (_, i) => addDays(today(), i)), planned = fut.filter(d => S.planner[d] && MEALS.some(([k]) => (S.planner[d][k] || []).length)).length;
  h += `<div class="card"><h4>Próximos 7 días</h4><p class="small muted" style="margin-top:6px">${planned} de 7 con menú planificado.</p><div class="row wrap" style="margin-top:8px"><button class="btn sm" data-act="sub" data-k="nutri" data-s="cal">Calendario</button><button class="btn sm" data-act="sub" data-k="nutri" data-s="cocina">Cocinar</button><button class="btn sm" data-act="sub" data-k="nutri" data-s="compra">Compra</button></div></div>`;
  return h;
}
ACT.panelN = el => { UI.panelN = +el.dataset.v; render(); };

/* ------------------------- pestañas de Nutrición ------------------------- */
V.nutri = function () {
  let h = `<div class="screen"><div class="head"><div><div class="sub">Objetivo ${nf(S.settings.kcal, 0)} kcal · ${S.settings.p} P · ${S.settings.c} C · ${S.settings.f} G</div><h1>Nutrición</h1></div></div>`;
  h += subTabs('nutri', [['diario', 'Diario'], ['panel', 'Panel'], ['cal', 'Calendario'], ['nutri', 'Nutricionista'], ['cocina', 'Cocinar'], ['compra', 'Compra'], ['menus', 'Menús'], ['alimentos', 'Alimentos'], ['recetas', 'Comidas y recetas'], ['plan', 'Plan semanal']]);
  const s = UI.sub.nutri;
  return h + (s === 'diario' ? nDiary() : s === 'panel' ? nPanel() : s === 'cal' ? nCal() : s === 'cocina' ? nCook() : s === 'nutri' ? nNutritionist() : s === 'menus' ? nMenus() : s === 'alimentos' ? nFoods() : s === 'recetas' ? nRecipes() : s === 'plan' ? nPlan() : nShop()) + '</div>';
};

/* ------------------------- inicio: alimentación ------------------------- */
const MEAL_H = { desayuno: 9, media: 11.5, comida: 14.5, merienda: 17, cena: 21.5 };
function homeFood() {
  const t = today(), now = new Date(), hh = now.getHours() + now.getMinutes() / 60, st = S.settings;
  const go = (s, inner, style = '') => `<button class="card flat" data-act="tab" data-t="nutri" data-s="${s}" style="text-align:left;padding:12px;margin:0;color:var(--tx);${style}">${inner}</button>`;
  /* próxima comida */
  let nd = t, nk = null; for (const [k] of MEALS) if (MEAL_H[k] >= hh && plannerItems(t, k).length) { nk = k; break; }
  if (!nk) { nd = addDays(t, 1); nk = (MEALS.find(([k]) => plannerItems(nd, k).length) || [])[0] || null; }
  let next = '';
  if (nk) { const its = plannerItems(nd, nk), r = mealRecipe(nk, its, rcVar(nd + nk)); next = `<button class="card flat" data-act="mealRecipe" data-d="${nd}" data-m="${nk}" style="text-align:left;padding:12px;margin:0 0 8px;color:var(--tx);width:100%"><div class="small muted">${nd === t ? 'Ahora toca' : 'Mañana'} · ${mealName(nk).toLowerCase()} · ⏱ ${r.min} min</div><div style="font-weight:600;margin:3px 0">${esc(r.name)}</div><div class="small lime">${kcalFmt(r.tot.k)} kcal · P ${nf(r.tot.p, 0)} · 📖 ver receta</div></button>`; }
  else next = `<button class="card flat" data-act="tab" data-t="nutri" data-s="cal" style="text-align:left;padding:12px;margin:0 0 8px;color:var(--tx);width:100%"><b>Sin menú planificado</b><div class="small muted">Toca para generar tus próximas comidas en el calendario.</div></button>`;
  /* últimos 7 días */
  const d7 = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6)), ks = d7.map(d => dayTotals(d)), n7 = ks.filter(x => x.k > 0), mx = Math.max(st.kcal * 1.2, ...ks.map(x => x.k));
  const bars = `<div style="display:flex;align-items:flex-end;gap:3px;height:34px;margin-top:6px">${ks.map((x, i) => `<i style="flex:1;border-radius:3px 3px 0 0;background:${x.k ? (x.k > st.kcal * 1.1 ? 'var(--amber)' : 'var(--lime)') : 'var(--line)'};height:${x.k ? Math.max(8, x.k / mx * 100) : 6}%"></i>`).join('')}</div>`;
  const pAvg = n7.length ? n7.reduce((a, x) => a + x.p, 0) / n7.length : 0, adh = nutritionAdherence(14);
  /* compra */
  let shop = '—', shopS = 'sin menú';
  try { const sp = smartPlan(), tr = sp.trips[0]; if (tr && tr.lines.length) { let c = 0; tr.lines.forEach(l => { const L = shopLine(l.id, l.g); if (L) c += L.cost; }); shop = nf(c, 0) + ' €'; shopS = tr.lines.length + ' productos · cubre ' + (Math.max(...tr.lines.map(l => l.last)) + 1) + ' días'; } } catch (e) { }
  const planned = Array.from({ length: 14 }, (_, i) => addDays(t, i)).filter(d => S.planner[d] && MEALS.some(([k]) => (S.planner[d][k] || []).length)).length;
  /* datos interesantes (cada uno viaja a su sección) */
  const tot = dayTotals(t), facts = [], fm = foodMapNow(), cnt = {};
  d7.forEach(d => dayEntries(d).forEach(e => { cnt[e.fid] = (cnt[e.fid] || 0) + 1; }));
  const topId = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  const remP = st.p - tot.p;
  if (dayEntries(t).length && remP > 5) facts.push(['diario', `Te faltan ${nf(remP, 0)} g de proteína hoy: ≈ ${nf(remP / 0.225, 0)} g de pechuga o ${nf(remP / 0.75, 0)} g de proteína vegetal.`]);
  if (topId) facts.push(['panel', `Tu alimento estrella esta semana: ${(cnt[topId] && (fm[topId] ? fm[topId].n : topId)).replace(/ \(.*\)/, '')} (${cnt[topId]} veces).`]);
  if (n7.length) facts.push(['panel', `Llevas ${n7.length} de 7 días registrados; media ${kcalFmt(n7.reduce((a, x) => a + x.k, 0) / n7.length)} kcal.`]);
  const tk = dayTarget(t); facts.push(['nutri', `Hoy es ${tk.kind.k === 'descanso' ? 'descanso' : tk.kind.k}: objetivo ${kcalFmt(tk.k)} kcal y ${tk.c} g de hidratos.`]);
  if (planned < 4) facts.push(['cal', `Solo ${planned} de los próximos 14 días tienen menú. Genéralos en un toque.`]);
  facts.push(['cocina', 'Mira qué cocinar y qué dejar preparado para los próximos días.']);
  const sel = facts.slice(0, 2);
  return `<div class="card"><div class="ctitle"><h4>${icon('food', 'sm')} Tu alimentación</h4><button class="btn sm ghost" data-act="tab" data-t="nutri" data-s="panel">Panel ${icon('chev', 'sm')}</button></div>${next}
  <div class="grid2" style="gap:8px">${go('comer', `<div class="small muted">🍽 Comer hoy</div><div class="num" style="font-size:22px">${kcalFmt(tot.k)} kcal</div><div class="small faint">comidos de ${kcalFmt(st.kcal)}</div>`)}${go('cocina', `<div class="small muted">🍳 Preparar</div><div style="font-size:15px;font-weight:600;margin-top:4px">Qué cocinar</div><div class="small faint">y cuándo</div>`)}${go('compra', `<div class="small muted">🛒 Comprar</div><div class="num" style="font-size:22px">${shop}</div><div class="small faint">${shopS}</div>`)}${go('panel', `<div class="small muted">📊 Estadísticas</div><div class="num" style="font-size:22px">${adh.pct == null ? '—' : adh.pct + ' %'}</div><div class="small faint">adherencia 14 d</div>`)}</div>
  <div class="small muted" style="margin:12px 0 4px">Para ti hoy</div>${sel.map(f => `<button data-act="tab" data-t="nutri" data-s="${f[0]}" style="display:block;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);color:var(--tx);padding:9px 0;font-size:13.5px;line-height:1.4">${esc(f[1])} <span class="lime">›</span></button>`).join('')}</div>`;
}
const _homeV = V.home;
V.home = function () {
  const h = _homeV(), mk = 'Resumen de evolución', i = h.indexOf(mk); if (i < 0) return h;
  const j = h.lastIndexOf('<div class="card" style="margin-top:12px">', i); if (j < 0) return h;
  let card = ''; try { card = homeFood(); } catch (e) { console.error(e); }
  return h.slice(0, j) + card + h.slice(j);
};

ACT.buyDislike = async el => {
  const id = el.dataset.id, f = foodMapNow()[id]; if (!f) return;
  if (!(await confirmDlg('No me gusta', `Marco «${f.n.replace(/ \(.*\)/, '')}» como no me gusta y lo cambio en tu menú por otra opción con las mismas calorías y proteína.`, 'Cambiar'))) return;
  if (foodPref(id) !== 'dislike') setPref(id, 'dislike');
  const b = menuBase(); let n = 0;
  Object.keys(S.planner).forEach(d => { if (d < today()) return; MEALS.forEach(([k]) => { const a = (S.planner[d] || {})[k]; if (a && a.length && plannerItems(d, k).some(i => i.fid === id)) { const r = swapEntries(a); S.planner[d][k] = r.out; n += r.n; } }); });
  Store.touch('core'); toast(n + ' cambio(s) en tu menú', 'ok'); render();
};

/* ------------------------- inicio: indicadores generales ------------------------- */
function homeKpis() {
  const t = today(), st = S.settings, ws = weekStart(t), wsess = weekSessions(ws), planned = plannedInWeek(ws), streak = trainingStreak(), gp = goalProgress();
  const vol = s => s.reduce((a, x) => a + sessionStats(x).vol, 0), l7 = S.sessions.filter(s => s.date > addDays(t, -7)), p7 = S.sessions.filter(s => s.date <= addDays(t, -7) && s.date > addDays(t, -14));
  const v1 = vol(l7), v0 = vol(p7), dv = v0 ? Math.round((v1 - v0) / v0 * 100) : null, tot = dayTotals(t), daily = S.daily[t] || {}, adh = nutritionAdherence(14);
  const eaten = Object.keys(S.settings.eaten || {}).filter(k => k.startsWith(t)).length, plannedMeals = MEALS.filter(([k]) => plannerItems(t, k).length).length;
  const tile = (tab, sub, l, v, s, col) => `<button data-act="tab" data-t="${tab}" data-s="${sub}" style="background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:10px 8px;text-align:left;color:var(--tx);min-width:0"><div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${l}</div><div class="num" style="font-size:22px;line-height:1.15;${col ? 'color:' + col : ''}">${v}</div><div class="small faint" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${s}</div></button>`;
  const row = (title, tiles) => `<div class="small muted" style="margin:10px 0 6px;letter-spacing:.06em;text-transform:uppercase">${title}</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${tiles.join('')}</div>`;
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  return `<div class="card"><div class="ctitle"><h4>${icon('chart', 'sm')} Tus indicadores</h4></div>
  ${row('Entrenamiento', [tile('train', 'plan', 'Esta semana', `${wsess.length}/${planned}`, 'entrenos', wsess.length >= planned && planned ? 'var(--lime)' : ''), tile('prog', 'cuerpo', 'Racha', streak.n, streak.n === 1 ? 'sesión' : 'sesiones'), tile('prog', 'cuerpo', 'Volumen 7 d', nf(v1 / 1000, 1) + 'k', dv == null ? 'kg movidos' : (dv >= 0 ? '+' : '') + dv + ' % vs previa', dv != null && dv > 0 ? 'var(--lime)' : '')])}
  ${row('Nutrición', [tile('nutri', 'comer', 'Calorías hoy', kcalFmt(tot.k), pct(tot.k, st.kcal) + ' % de ' + nf(st.kcal / 1000, 1) + 'k', tot.k > st.kcal * 1.1 ? 'var(--amber)' : ''), tile('nutri', 'comer', 'Proteína hoy', nf(tot.p, 0) + ' g', pct(tot.p, st.p) + ' % de ' + st.p, tot.p >= st.p * 0.9 ? 'var(--lime)' : ''), tile('nutri', 'panel', 'Adherencia', adh.pct == null ? '—' : adh.pct + ' %', '14 días')])}
  ${row('Cuerpo y hábitos', [tile('prog', 'cuerpo', 'Peso', nf(gp.cur, 1), 'objetivo ' + nf(gp.goal, 0) + ' kg'), tile('nutri', 'comer', 'Comidas', eaten + '/' + plannedMeals, 'hechas hoy'), tile('home', '', 'Agua hoy', nf((daily.water || 0) / 1000, 1) + ' L', 'de ' + nf(st.water / 1000, 1) + ' L', (daily.water || 0) >= st.water ? 'var(--lime)' : '')])}</div>`;
}
const _homeV2 = V.home;
V.home = function () {
  const h = _homeV2(), i = h.indexOf('<div class="card hero">'), j = i >= 0 ? i : h.indexOf('<div class="card');
  let k = ''; try { k = homeKpis(); } catch (e) { console.error(e); }
  return j < 0 ? h : h.slice(0, j) + k + h.slice(j);
};

/* ---- exportar a Recordatorios de iOS: una línea por producto ---- */
ACT.sRem = async el => {
  const ti = +el.dataset.t, { dates, trips } = smartPlan(), tr = trips[ti], fm = foodMapNow(); if (!tr) return;
  const lines = tr.lines.filter(l => !S.shop.checked['sm|' + dates[0] + '|' + ti + '|' + l.id]).sort((a, b) => ['cong', 'nevera', 'fresco', 'desp'].indexOf(a.zone) - ['cong', 'nevera', 'fresco', 'desp'].indexOf(b.zone)).map(l => { const L = shopLine(l.id, l.g), nm = fm[l.id].n.replace(/ \(.*\)/, ''); return L ? `${L.n} × ${L.pr.n.replace(/^Bonpreu |^Esclat /, '')} (${nf(L.pr.g, 0)} g)` : `${nm} ${nf(l.g, 0)} g`; });
  if (!lines.length) { toast('No queda nada por comprar en esta compra', 'ok'); return; }
  const txt = lines.join('\n'), title = 'Compra ' + (ti + 1) + ' · ' + dName(dates[tr.s]).toLowerCase() + ' ' + isoDay(dates[tr.s]).getDate();
  try { if (navigator.share) { await navigator.share({ title, text: txt }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(txt); } catch (e) { saveFile('compra.txt', txt, 'text/plain'); }
  openSheet(`<h2>Lista copiada (${lines.length} productos)</h2><ol class="small" style="line-height:1.7;padding-left:20px;margin:8px 0">
  <li>Abre <b>Recordatorios</b> y crea una lista nueva («${esc(title)}»).</li><li>Toca un recordatorio vacío y <b>pega</b>.</li><li>Si iOS pregunta, elige crear <b>un recordatorio por línea</b>.</li></ol><button class="btn block primary" data-a="x" onclick="this.closest('.modal-wrap').remove()">Entendido</button>`);
};
