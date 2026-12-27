/* v-calhub.js — Nutrición > Calendario: menús por mes / semana / día contra tus objetivos, editables;
   lista de la compra generada desde el calendario (descontando la despensa) y exportable; despensa alimentada por las compras. */
(function () {
  if (typeof V === 'undefined' || typeof simpleTabs === 'undefined') return;
  const KEY = 'calh';
  if (!SIMPLE.includes(KEY)) SIMPLE.push(KEY);
  UI.calv = UI.calv || 'sem';

  /* ---- pestañas: Comer · Calendario · Más (Preparar y Comprar pasan a Más y al calendario) ---- */
  simpleTabs = function () {
    const s = UI.sub.nutri, on = k => (k === 'mas' ? !['comer', KEY].includes(s) : s === k) ? 'on' : '';
    return `<div class="seg" role="tablist" style="padding-bottom:12px">${[['comer', '🍽 Comer'], [KEY, '📅 Calendario'], ['mas', 'Más']].map(t => `<button class="${on(t[0])}" data-act="sub" data-k="nutri" data-s="${t[0]}" style="flex:1;justify-content:center;font-size:15px">${t[1]}</button>`).join('')}</div>`;
  };
  try {
    if (!MAS.some(m => m[0] === 'cocina')) MAS.unshift(['cocina', 'Preparar (cocinado por tandas)', 'Qué cocinar y dejar preparado'], ['compra', 'Comprar (por conservación)', 'Compra agrupada por días de conservación'], ['despensa', 'Despensa', 'Lo que tienes en casa']);
  } catch (e) { }

  /* ---- utilidades ---- */
  const T0 = d => dayTarget(d);
  const col = (v, t) => (t > 0 && Math.abs(v - t) / t <= 0.1) ? 'var(--lime)' : 'var(--amber)';
  const plannedItems = d => MEALS.flatMap(([k]) => plannerItems(d, k));
  function sugarTxt(d) {
    try {
      if (typeof Nutrients === 'undefined') return 'desconocido';
      const fm = foodMapNow(), ents = plannedItems(d).filter(i => fm[i.fid]).map(i => ({ grams: i.g, per100g: { sugar: fm[i.fid].mic ? fm[i.fid].mic.sugar : undefined } }));
      if (!ents.length) return '—'; const r = Nutrients.totals(ents).sugar;
      if (!r || r.knownEntries === 0) return 'sin datos en los alimentos';
      return (r.complete ? '' : '≥ ') + nf(r.knownTotal, 0) + ' g' + (r.complete ? '' : ' (parcial)');
    } catch (e) { return 'desconocido'; }
  }
  const objLine = () => `<div class="small muted" style="margin-bottom:10px">Tu objetivo habitual: ${kcalFmt(S.settings.kcal)} kcal · P ${S.settings.p} · C ${S.settings.c} · G ${S.settings.f} <button class="chip" data-act="sub" data-k="train" data-s="obj" style="padding:2px 8px;margin-left:4px">Ver objetivos</button></div>`;
  const viewTabs = () => `<div class="pill-tabs" style="margin-bottom:10px">${[['mes', 'Mes'], ['sem', 'Semana'], ['dia', 'Día']].map(([k, n]) => `<button class="${UI.calv === k ? 'on' : ''}" data-act="calv" data-v="${k}">${n}</button>`).join('')}</div>`;
  ACT.calv = el => {
    const v = el.dataset.v; UI.calv = v;
    if (v === 'mes') { const a = parseISO(today()), b = parseISO(cDay()); UI.mcal = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth(); }
    render();
  };

  /* ---- semana ---- */
  function weekView() {
    const d = cDay(), ws = weekStart(d);
    let h = `<div class="row sb" style="margin-bottom:10px"><button class="ibtn" data-act="cWeek" data-n="-7" aria-label="Semana anterior">${icon('chevl')}</button><b>${fmtDate(ws)} – ${fmtDate(addDays(ws, 6))}</b><button class="ibtn" data-act="cWeek" data-n="7" aria-label="Semana siguiente">${icon('chev')}</button></div>`;
    for (let i = 0; i < 7; i++) {
      const x = addDays(ws, i), T = T0(x), has = planHas(x), tot = has ? itemsTotals(plannedItems(x)) : null;
      h += `<div class="card" style="${x === today() ? 'border-color:var(--lime)' : ''}"><div class="row sb"><b style="text-transform:capitalize">${dName(x)} ${isoDay(x).getDate()}</b><span class="small muted">${esc(T.kind.name)}</span></div>`;
      if (!has) { h += `<div class="small muted" style="margin:6px 0 8px">Sin menú este día.</div><button class="btn sm primary" data-act="cDayGen" data-d="${x}">${icon('bolt', 'sm')} Generar menú</button></div>`; continue; }
      h += `<div class="row sb" style="margin:6px 0 4px"><span class="small muted">Menú · objetivo</span><b class="num" style="color:${col(tot.k, T.k)}">${kcalFmt(tot.k)} / ${kcalFmt(T.k)} kcal</b></div>`
        + `<div class="small muted" style="margin-bottom:6px">P <b style="color:${col(tot.p, T.p)}">${nf(tot.p, 0)}</b>/${T.p} · C <b style="color:${col(tot.c, T.c)}">${nf(tot.c, 0)}</b>/${T.c} · G <b style="color:${col(tot.f, T.f)}">${nf(tot.f, 0)}</b>/${T.f} · azúcares ${sugarTxt(x)}</div>`;
      MEALS.forEach(([k, nm]) => {
        const its = plannerItems(x, k); if (!its.length) return; const r = mealRecipe(k, its, rcVar(x + k)), eaten = (S.settings.eaten || {})[x + k];
        h += `<button class="li" data-act="calDay" data-d="${x}" style="width:100%;text-align:left;${eaten ? 'opacity:.6' : ''}"><div class="grow"><div class="s">${nm}${eaten ? ' ✓' : ''}</div><div class="t" style="font-weight:600">${esc(r.name)}</div></div><span class="small muted">${kcalFmt(r.tot.k)} kcal</span></button>`;
      });
      h += '</div>';
    }
    return h;
  }

  /* ---- día ---- */
  function dayView() {
    const d = cDay(), T = T0(d), has = planHas(d), tot = has ? itemsTotals(plannedItems(d)) : null;
    let h = '';
    if (has) h += `<div class="card hero"><div class="small muted">Menú de ${esc(dName(d))} frente a tu objetivo (${esc(T.kind.name)})</div>
      <div class="row sb" style="margin-top:6px"><span>Calorías</span><b class="num" style="color:${col(tot.k, T.k)}">${kcalFmt(tot.k)} / ${kcalFmt(T.k)}</b></div>
      <div class="row sb"><span>Proteína</span><b style="color:${col(tot.p, T.p)}">${nf(tot.p, 0)} / ${T.p} g</b></div>
      <div class="row sb"><span>Hidratos</span><b style="color:${col(tot.c, T.c)}">${nf(tot.c, 0)} / ${T.c} g</b></div>
      <div class="row sb"><span>Grasas</span><b style="color:${col(tot.f, T.f)}">${nf(tot.f, 0)} / ${T.f} g</b></div>
      <div class="row sb"><span>Azúcares</span><b>${sugarTxt(d)}</b></div>
      <div class="small faint" style="margin-top:6px">Verde = dentro del ±10 % del objetivo. Toca «Cambiar» en una comida para editarla.</div></div>`;
    return h + nComer().replace(/<button[^>]*data-act="platePhoto"[\s\S]*?<\/button>/, '');
  }

  /* ---- lista de la compra desde el calendario ---- */
  const RANGES = [['sem', 'Semana'], ['2sem', '2 semanas'], ['mes', 'Mes'], ['dia', 'Día']];
  function rangeDates(r) {
    if (r === 'dia') return [cDay()];
    if (r === '2sem') return Array.from({ length: 14 }, (_, i) => addDays(today(), i));
    if (r === 'mes') { const b = (() => { const t = parseISO(today()); return new Date(t.getFullYear(), t.getMonth() + (UI.mcal || 0), 1, 12); })(); const n = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(); return Array.from({ length: n }, (_, i) => iso(new Date(b.getFullYear(), b.getMonth(), i + 1, 12))); }
    const ws = weekStart(cDay()); return Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  }
  function shopData(r) {
    const dates = rangeDates(r), fm = foodMapNow(), need = {}, pn = (typeof pan === 'function') ? pan() : {};
    dates.forEach(d => MEALS.forEach(([k]) => plannerItems(d, k).forEach(it => { const f = fm[it.fid]; if (!f || f.home) return; need[it.fid] = (need[it.fid] || 0) + it.g; })));
    const lines = Object.keys(need).map(id => { const have = Math.min(pn[id] || 0, need[id]), net = need[id] - have; return { id, f: fm[id], need: need[id], have, net }; });
    const days = dates.filter(d => planHas(d)).length;
    return { dates, lines, days };
  }
  const ck = (r, id) => 'cal|' + rangeDates(r)[0] + '|' + r + '|' + id;
  const gT = g => g >= 1000 ? nf(g / 1000, 2) + ' kg' : nf(g, 0) + ' g';
  function lineText(l) {
    const L = (typeof shopLine === 'function') ? shopLine(l.id, l.net) : null;
    return `${l.f.n}: ${gT(l.net)}${L ? ` → ${L.n} × ${L.pr.n}${L.pr.t ? ' (' + L.pr.t + ')' : ''}` : ''}`;
  }
  function shopText(r) {
    const { dates, lines } = shopData(r), todo = lines.filter(l => l.net > 0.5);
    const cats = {}; todo.forEach(l => (cats[l.f.cat] = cats[l.f.cat] || []).push(l));
    let t = `Lista de la compra · Entrenix\n${fmtDate(dates[0])} – ${fmtDate(dates[dates.length - 1])} (menús del calendario, descontada la despensa)\n`;
    Object.keys(cats).sort().forEach(c => { t += `\n${c}\n` + cats[c].sort((a, b) => a.f.n.localeCompare(b.f.n, 'es')).map(l => '- ' + lineText(l)).join('\n') + '\n'; });
    if (!todo.length) t += '\nNo hace falta comprar nada.\n';
    return t;
  }
  function shopSheet() {
    const r = UI.calShopR || 'sem', { dates, lines, days } = shopData(r), todo = lines.filter(l => l.net > 0.5), covered = lines.filter(l => l.net <= 0.5);
    const cats = {}; todo.forEach(l => (cats[l.f.cat] = cats[l.f.cat] || []).push(l));
    let total = 0, unknown = 0;
    const body = Object.keys(cats).sort().map(c => `<div class="card flat"><h4>${esc(c)}</h4>${cats[c].sort((a, b) => a.f.n.localeCompare(b.f.n, 'es')).map(l => {
      const L = (typeof shopLine === 'function') ? shopLine(l.id, l.net) : null; if (L) total += L.cost; else unknown++;
      const on = !!S.shop.checked[ck(r, l.id)];
      return `<div class="li" style="align-items:flex-start"><button data-cs="${esc(l.id)}" class="chk-btn ${on ? 'on' : ''}" style="width:36px;height:36px;border-radius:10px;flex:none" aria-label="Marcar">${on ? icon('check', 'sm') : ''}</button><div class="grow"><div class="t">${esc(l.f.n)} · ${gT(l.net)}</div><div class="s">Necesitas ${gT(l.need)}${l.have > 0.5 ? ` · en despensa ${gT(l.have)}` : ''}${L ? `<br>${L.n} × ${esc(L.pr.n)} · ${nf(L.cost, 2)} €` : ''}</div></div></div>`;
    }).join('')}</div>`).join('');
    const m = openSheet(`<h2>🛒 Lista de la compra</h2><div class="pill-tabs" style="margin-bottom:8px">${RANGES.map(([k, n]) => `<button class="${r === k ? 'on' : ''}" data-r="${k}">${n}</button>`).join('')}</div>
      <div class="small muted" style="margin-bottom:8px">${fmtDate(dates[0])}${dates.length > 1 ? ' – ' + fmtDate(dates[dates.length - 1]) : ''} · ${days} día(s) con menú. Sale de los menús del calendario y ya descuenta lo que tienes en la despensa.</div>
      ${todo.length ? body + `<div class="card hero"><div class="small muted">Total estimado</div><div class="num" style="font-size:26px">${nf(total, 2)} €</div>${unknown ? `<div class="small faint">Sin contar ${unknown} producto(s) sin precio.</div>` : ''}</div>` : `<div class="empty"><div>${days ? 'No hace falta comprar nada: lo cubre tu despensa.' : 'No hay menús en estas fechas. Genera menús en el calendario primero.'}</div></div>`}
      ${covered.length ? `<div class="small faint" style="margin:6px 0">Cubierto por la despensa: ${covered.map(l => esc(l.f.n)).join(', ')}.</div>` : ''}
      <div class="col" style="gap:8px;margin-top:10px"><div class="row" style="gap:8px"><button class="btn grow" data-x="copy">${icon('copy', 'sm')} Copiar</button><button class="btn grow" data-x="share">📤 Compartir</button><button class="btn grow" data-x="file">⬇️ Descargar</button></div>
      <button class="btn block primary" data-x="pantry" ${todo.some(l => S.shop.checked[ck(r, l.id)]) ? '' : 'disabled'}>🧺 Lo marcado ya está comprado → a la despensa</button></div>`);
    m.el.addEventListener('click', async ev => {
      const rb = ev.target.closest('[data-r]'); if (rb) { UI.calShopR = rb.dataset.r; m.close(); shopSheet(); return; }
      const cs = ev.target.closest('[data-cs]'); if (cs) { const k = ck(r, cs.dataset.cs); S.shop.checked[k] = !S.shop.checked[k]; Store.touch('core'); m.close(); shopSheet(); return; }
      const x = ev.target.closest('[data-x]'); if (!x) return; const t = shopText(r);
      if (x.dataset.x === 'copy') { try { await navigator.clipboard.writeText(t); toast('Lista copiada', 'ok'); } catch (e) { saveFile('entrenix-lista-compra.txt', t, 'text/plain'); } }
      else if (x.dataset.x === 'share') { try { if (navigator.share) await navigator.share({ title: 'Lista de la compra', text: t }); else { await navigator.clipboard.writeText(t); toast('Lista copiada', 'ok'); } } catch (e) { } }
      else if (x.dataset.x === 'file') { try { await saveFile('entrenix-lista-compra-' + dates[0] + '.txt', t, 'text/plain'); } catch (e) { toast('No se pudo guardar', 'err'); } }
      else if (x.dataset.x === 'pantry') {
        let n = 0; todo.forEach(l => { const k = ck(r, l.id); if (!S.shop.checked[k]) return; const L = (typeof shopLine === 'function') ? shopLine(l.id, l.net) : null; panAdd(l.id, L ? L.n * L.pr.g : l.net); delete S.shop.checked[k]; n++; });
        Store.touch('core'); toast(n + ' producto(s) añadidos a la despensa', 'ok'); m.close(); shopSheet();
      }
    });
  }
  ACT.calShop = () => shopSheet();

  /* ---- acciones inferiores ---- */
  const actions = () => `<div class="card"><div class="row wrap" style="gap:8px"><button class="btn primary grow" data-act="calGen">${icon('bolt', 'sm')} Generar menús (2 semanas)</button><button class="btn grow" data-act="calShop">🛒 Lista de la compra</button><button class="btn grow" data-act="sub" data-k="nutri" data-s="despensa">🧺 Despensa</button></div><div class="small faint" style="margin-top:8px">La lista sale de los menús del calendario menos lo que ya tienes en la despensa. Al marcar lo comprado pasa a la despensa.</div></div>`;

  function hub() {
    const v = UI.calv;
    return objLine() + viewTabs() + (v === 'mes' ? nCal() : v === 'dia' ? dayView() : weekView()) + actions();
  }
  ACT.calDay = el => { UI.cDay = el.dataset.d; UI.calv = 'dia'; UI.sub.nutri = KEY; render(); };

  const prev = V.nutri;
  V.nutri = function () {
    if (UI.sub.nutri !== KEY) return prev.apply(this, arguments);
    const h = `<div class="screen"><div class="head"><div><div class="sub">Objetivo ${nf(S.settings.kcal, 0)} kcal · ${S.settings.p} P · ${S.settings.c} C · ${S.settings.f} G</div><h1>Calendario</h1></div></div>`;
    return h + simpleTabs() + hub() + '</div>';
  };
  window.CalHub = { shopText, shopData };
})();
