/* v-alcohol.js — Control del alcohol: registro rápido, gramos/UBE/kcal, resumen semanal y alerta configurable.
   Sin gamificación y sin niveles «seguros»: solo datos y recomendación general. */
(function () {
  if (typeof PersonalDiary === 'undefined' || typeof V === 'undefined') return;
  const W = () => S.wellness || (S.wellness = { diary: [], periods: [], health: [], labs: [] });
  const PRE = [
    ['🍺 Caña', 200, 5], ['🍺 Cerveza (botellín)', 330, 5], ['🍺 Pinta', 500, 5], ['🍷 Vino (copa)', 150, 12.5],
    ['🥃 Copa / combinado', 50, 40], ['🥂 Cava / sidra', 150, 11], ['🍸 Cóctel', 120, 15],
  ];
  const drinksOn = d => (W().diary || []).filter(e => e.kind === 'drink' && e.at && localISO(new Date(e.at)) === d);
  function localISO(x) { return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
  const sum = es => es.reduce((a, e) => ({ g: a.g + (e.grams || 0), k: a.k + (e.ethanolKcal || 0), n: a.n + 1 }), { g: 0, k: 0, n: 0 });
  const alcDay = d => sum(drinksOn(d));
  function alcWeek(d) { const ws = weekStart(d); let t = { g: 0, k: 0, n: 0 }; for (let i = 0; i < 7; i++) { const x = alcDay(addDays(ws, i)); t.g += x.g; t.k += x.k; t.n += x.n; } return t; }
  window.alcDay = alcDay; window.alcWeek = alcWeek;
  // el alcohol aporta energía: se suma a las kcal del día (macros sin cambios)
  if (typeof dayTotals === 'function') { const _dt = dayTotals; dayTotals = function (date) { const t = _dt.apply(this, arguments); try { const a = alcDay(date); if (a.k) t.k += a.k; } catch (e) { } return t; }; }
  const ube = g => Math.round(g / 10 * 10) / 10; // 1 UBE (España) = 10 g de alcohol puro
  function card(d) {
    const a = alcDay(d), wk = alcWeek(d), lim = S.settings.alcoholWeekG;
    if (!a.n && !wk.n) return '';
    const over = lim && wk.g > lim;
    return `<div class="card"><div class="ctitle"><h4>🍺 Alcohol</h4><button class="btn sm ghost" data-act="alcOpen">Ver</button></div>
    <div class="small muted">Hoy: <b style="color:var(--tx)">${nf(a.g, 0)} g</b> de alcohol puro (${nf(ube(a.g), 1)} UBE) · ${nf(a.k, 0)} kcal</div>
    <div class="small muted">Esta semana: <b style="color:var(--tx)">${nf(wk.g, 0)} g</b> (${nf(ube(wk.g), 1)} UBE) en ${wk.n} bebida${wk.n === 1 ? '' : 's'}</div>
    ${over ? `<div class="hint warn small" style="margin-top:8px">Has superado el límite semanal que tú te marcaste (${nf(lim, 0)} g).</div>` : ''}</div>`;
  }
  const _nut = V.nutri;
  V.nutri = function () { const h = _nut.apply(this, arguments); try { if ((UI.sub.nutri || 'comer') !== 'comer') return h; const c = card(cDay()); if (!c) return h; const i = h.indexOf('<details class="acc"'); return i < 0 ? h.replace(/<\/div>\s*$/, c + '</div>') : h.slice(0, i) + c + h.slice(i); } catch (e) { return h; } };
  async function persist() { Store.touch('wellness'); await Store.flushNow(); if (Store.lastError || !idb.ok) throw Error('No se ha confirmado el guardado. Exporta una copia.'); render(); }
  ACT.drinkAdd = () => {
    const m = openSheet(`<h2>Anotar bebida</h2><div class="row wrap" style="gap:6px;margin-bottom:10px">${PRE.map((p, i) => `<button class="chip" data-p="${i}" style="padding:9px 11px">${p[0]}</button>`).join('')}</div>
    <div class="field"><label>Nombre (opcional)</label><input id="dn" autocomplete="off"></div>
    <div class="row" style="gap:8px"><div class="field grow"><label>Volumen (ml)</label><input id="dv" type="number" inputmode="numeric"></div><div class="field grow"><label>Graduación (%)</label><input id="da" type="number" inputmode="decimal" step="0.1"></div><div class="field" style="width:76px"><label>Uds.</label><input id="dc" type="number" inputmode="numeric" value="1" min="1"></div></div>
    <div id="dp" class="small muted" style="margin:6px 0"></div><button class="btn primary block" data-k="ok">Guardar</button>
    <div class="small faint" style="margin-top:10px">El alcohol no es seguro a ningún nivel de consumo. Esto es solo un registro; no calcula si puedes conducir.</div>`);
    const q = s => m.el.querySelector(s), prev = () => { const v = +q('#dv').value, a = +q('#da').value, c = Math.max(1, +q('#dc').value || 1); if (v > 0 && a >= 0) { const r = PersonalDiary.alcohol(v, a); q('#dp').textContent = `≈ ${nf(r.grams * c, 0)} g de alcohol puro · ${nf(ube(r.grams * c), 1)} UBE · ${nf(r.ethanolKcal * c, 0)} kcal`; } else q('#dp').textContent = ''; };
    m.el.addEventListener('input', prev);
    m.el.addEventListener('click', async ev => {
      const p = ev.target.closest('[data-p]'); if (p) { const x = PRE[+p.dataset.p]; q('#dn').value = x[0].replace(/^\S+\s/, ''); q('#dv').value = x[1]; q('#da').value = x[2]; return prev(); }
      if (!ev.target.closest('[data-k="ok"]')) return;
      try {
        const v = +q('#dv').value, a = +q('#da').value, c = Math.max(1, Math.min(20, Math.round(+q('#dc').value || 1)));
        if (!(v > 0) || !(a >= 0)) throw Error('Indica volumen y graduación');
        const base = Date.now();
        for (let i = 0; i < c; i++) W().diary = PersonalDiary.append(W().diary, { id: uid(), kind: 'drink', at: new Date(base + i).toISOString(), note: q('#dn').value.trim(), volumeMl: v, abv: a });
        await persist(); m.close(); toast('Bebida anotada', 'ok');
      } catch (e) { toast(e.message || 'No se pudo guardar', 'err'); }
    });
  };
  function sleepLink() {
    const H = (W().health || []).filter(x => x.metric === 'sleep'), by = {}; H.forEach(x => { by[x.start.slice(0, 10)] = x.value / 60; });
    const a = [], b = []; Object.keys(by).forEach(d => { (alcDay(addDays(d, -1)).g > 0 ? a : b).push(by[d]); });
    const avg = l => l.reduce((x, y) => x + y, 0) / l.length;
    if (a.length < 3 || b.length < 3) return `<div class="small faint">Sueño y alcohol: aún faltan datos (necesito al menos 3 noches con bebida y 3 sin, importadas desde Apple Salud). Son comparaciones orientativas, no un diagnóstico.</div>`;
    const da = avg(a), db = avg(b), df = da - db;
    return `<div class="small muted">Sueño la noche siguiente: <b style="color:var(--tx)">${nf(da, 1)} h</b> tras beber (${a.length} noches) vs <b style="color:var(--tx)">${nf(db, 1)} h</b> sin beber (${b.length}). ${Math.abs(df) < 0.25 ? 'Sin diferencia clara.' : (df < 0 ? 'Duermes ' + nf(-df * 60, 0) + ' min menos de media.' : 'Duermes ' + nf(df * 60, 0) + ' min más de media.')}</div><div class="small faint" style="margin-top:4px">Es una comparación con pocos datos: no prueba causa y efecto.</div>`;
  }
  window.alcSleepLink = sleepLink;
  ACT.alcOpen = () => {
    const d = cDay(), es = (W().diary || []).filter(e => e.kind === 'drink').sort((a, b) => b.at.localeCompare(a.at)).slice(0, 25), wk = alcWeek(d), lim = S.settings.alcoholWeekG;
    const m = openSheet(`<h2>Alcohol</h2><div class="card"><div class="small muted">Semana: <b style="color:var(--tx)">${nf(wk.g, 0)} g</b> · ${nf(ube(wk.g), 1)} UBE · ${nf(wk.k, 0)} kcal · ${wk.n} bebidas</div>
    <div class="small faint" style="margin-top:6px">1 UBE = 10 g de alcohol puro. Las autoridades sanitarias indican que ningún nivel de consumo es completamente seguro.</div></div>
    <div class="card">${sleepLink()}</div>
    <div class="field"><label>Mi límite semanal para avisarme (g, opcional)</label><input id="al" type="number" inputmode="numeric" value="${lim || ''}" placeholder="Sin aviso"></div><button class="btn block" data-k="lim">Guardar límite</button>
    <h4 style="margin:14px 0 6px">Últimos registros</h4>${es.length ? es.map(e => `<div class="row sb" style="padding:6px 0;border-bottom:1px solid var(--line)"><div><div>${esc(e.note || 'Bebida')} · ${e.volumeMl} ml · ${e.abv}%</div><div class="small faint">${new Date(e.at).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${nf(e.grams, 0)} g</div></div><button class="ibtn sm" data-del="${esc(e.id)}" aria-label="Borrar">${icon('x', 'sm')}</button></div>`).join('') : '<div class="small muted">Aún no hay registros.</div>'}
    <button class="btn primary block" data-k="add" style="margin-top:12px">🍺 Anotar bebida</button>`);
    m.el.addEventListener('click', async ev => {
      try {
        if (ev.target.closest('[data-k="add"]')) { m.close(); return ACT.drinkAdd(); }
        if (ev.target.closest('[data-k="lim"]')) { const v = +m.el.querySelector('#al').value; S.settings.alcoholWeekG = v > 0 ? v : null; Store.touch('core'); toast('Guardado', 'ok'); return render(); }
        const b = ev.target.closest('[data-del]'); if (b) { W().diary = W().diary.filter(e => e.id !== b.dataset.del); await persist(); m.close(); ACT.alcOpen(); }
      } catch (e) { toast(e.message || 'Error', 'err'); }
    });
  };
})();
