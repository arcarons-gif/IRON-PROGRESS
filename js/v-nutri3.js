/* v-nutri3.js — Nutrición > Comer simplificada: 1) indicador del día, 2) botón «¿Qué estoy comiendo?», 3) lo comido; el resto, plegado */
(function () {
  if (typeof V === 'undefined' || !V.nutri) return;
  const prev = V.nutri;
  const MR = { desayuno: '08:00–10:59', media: '11:00–12:59', comida: '13:00–14:59', merienda: '15:00–16:59', cena: '17:00–22:00' };
  const DN = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function indicator(d) {
    const tot = dayTotals(d), st = dayTarget(d), over = tot.k > st.k, rem = Math.max(0, st.k - tot.k);
    const k = (st.kind && (st.kind.n || st.kind.k)) || '';
    return `<div class="card" id="nu-ind"><div class="row" style="gap:16px;margin-bottom:12px">${ring(st.k ? tot.k / st.k * 100 : 0, 104, 10, `<div class="num" style="font-size:24px;line-height:1">${nf(tot.k, 0)}</div><div class="small faint">kcal</div>`)}
    <div class="grow col" style="gap:2px"><div class="stat"><div class="v ${over ? 'amber' : ''}">${nf(over ? tot.k - st.k : rem, 0)}<small>kcal</small></div><div class="l">${over ? 'por encima' : 'te quedan'} · objetivo ${nf(st.k, 0)}</div></div>${k ? `<div class="small faint">${esc(String(k))}</div>` : ''}</div></div>
    <div class="col" style="gap:8px">${macroBar('Proteínas', tot.p, st.p, 'blue')}${macroBar('Carbohidratos', tot.c, st.c, 'amber')}${macroBar('Grasas', tot.f, st.f, 'red')}</div></div>`;
  }
  function dayNav(d) {
    const t = today(), x = parseISO(d), lbl = (d === t ? 'Hoy' : d === addDays(t, -1) ? 'Ayer' : d === addDays(t, 1) ? 'Mañana' : '') ;
    return `<div class="row sb" style="margin:2px 0 10px"><button class="ibtn" data-act="cWeek" data-n="-1" aria-label="Día anterior">${icon('chevl')}</button><b>${lbl ? lbl + ' · ' : ''}${DN[x.getDay()]} ${x.getDate()}</b><button class="ibtn" data-act="cWeek" data-n="1" aria-label="Día siguiente">${icon('chev')}</button></div>`;
  }
  const bigBtn = `<button class="btn primary block" data-act="eatNow" style="font-size:18px;padding:16px;margin:0 0 12px">🍽 ¿Qué estoy comiendo?</button>`;
  V.nutri = function () {
    const h = prev.apply(this, arguments);
    try {
      if ((UI.sub.nutri || 'comer') !== 'comer') return h;
      const doc = new DOMParser().parseFromString(h, 'text/html'), scr = doc.body.firstElementChild;
      if (!scr || !scr.classList.contains('screen')) return h;
      const kids = [...scr.children], d = cDay();
      const head = kids.filter(c => c.classList.contains('head') || c.classList.contains('seg'));
      const acc = kids.filter(c => c.tagName === 'DETAILS' && c.classList.contains('acc'));
      let logged = '', quick = '', menu = [];
      kids.forEach(c => {
        if (head.includes(c) || acc.includes(c)) return;
        const tx = c.textContent;
        if (c.matches('button[data-act="platePhoto"]')) return;
        if (c.matches('button[data-act="sub"]') && /Anotar lo que he comido/.test(tx)) return;
        if (c.classList.contains('card') && /Lo que he comido/.test(tx)) { logged = c.outerHTML; return; }
        if (c.classList.contains('card') && /Añadir rápido/.test(tx)) { quick = c.outerHTML; return; }
        if (c.querySelector('[data-act="cWeek"],[data-act="cPick"]') || c.tagName === 'H2') return;
        menu.push(c.outerHTML);
      });
      const A = (k, t, hint, inner) => inner ? accHtml(k, t, hint, inner, false) : '';
      const out = head.map(c => c.outerHTML).join('') + dayNav(d) + indicator(d) + bigBtn + logged
        + A('n3menu', '📋 Menú del día', 'Tu propuesta según el entrenamiento', menu.join(''))
        + A('n3quick', '⚡ Completar el día', 'Sugerencias para llegar a tus macros', quick)
        + acc.map(c => c.outerHTML).join('');
      return `<div class="screen">${out}</div>`;
    } catch (e) { console.error('nutri3', e); return h; }
  };
  ACT.eatNow = () => {
    const cur = mealNow(), auto = mealByHour();
    const chips = MEALS.map(([k, n]) => `<button class="chip ${k === cur ? 'lime' : ''}" data-meal="${k}" style="padding:8px 10px">${n}</button>`).join('');
    const b = (a, ic, t, s) => `<button class="btn block" data-a="${a}" style="justify-content:flex-start;gap:12px;text-align:left"><span style="font-size:22px">${ic}</span><span><b>${t}</b><span class="small faint" style="display:block;font-weight:400">${s}</span></span></button>`;
    const m = openSheet(`<h2>¿Qué estás comiendo?</h2>
    <div class="small muted" style="margin-bottom:6px">Se anota en <b id="nu-mn" style="color:var(--tx)">${mealName(cur)}</b> (${MR[cur]}) según la hora. Cámbialo si quieres:</div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">${chips}</div>
    <div class="col" style="gap:8px">${b('plate', '📷', 'Foto de mi plato', 'Calculo calorías y macros')}${b('off', '🔎', 'Buscar o escanear código', 'Alimentos, productos, código de barras')}${b('voice', '🎤', 'Decirlo hablando', '«Dos huevos y una tostada»')}${b('fridge', '🧊', 'De mi frigorífico', 'Lo que tienes en casa')}${b('manual', '✍️', 'A mano en el diario', 'Elegir alimento y gramos')}${b('alc', '🍺', 'Bebida alcohólica', 'Cantidad y graduación')}</div>`);
    const root = m.el;
    root.addEventListener('click', ev => {
      const c = ev.target.closest('[data-meal]');
      if (c) { UI.mealPick = { k: c.dataset.meal, t: Date.now() }; root.querySelectorAll('[data-meal]').forEach(x => x.classList.toggle('lime', x === c)); const n = root.querySelector('#nu-mn'); if (n) n.textContent = mealName(c.dataset.meal); return; }
      const bt = ev.target.closest('[data-a]'); if (!bt) return; m.close();
      const a = bt.dataset.a;
      if (a === 'plate') ACT.platePhoto(); else if (a === 'off') ACT.fitOff(); else if (a === 'voice') ACT.fitVoice(); else if (a === 'fridge') ACT.fitFridge();
      else if (a === 'alc') ACT.drinkAdd(); else if (a === 'manual') { UI.nDate = cDay(); ACT.addFood({ dataset: { meal: mealNow() } }); }
    });
  };
})();
