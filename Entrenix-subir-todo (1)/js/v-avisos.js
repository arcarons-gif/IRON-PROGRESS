/* v-avisos.js — Avisos: comidas, suplementos, entreno, agua, sueño y pesarse.
   1) Con la app abierta o en segundo plano: notificaciones del dispositivo (si das permiso).
   2) Con la app cerrada: archivo de calendario con alarmas (iPhone/Android), que sí avisa siempre.
   Todo se configura aquí y se puede desactivar. Nada sale del dispositivo. */
(function () {
  if (typeof V === 'undefined' || typeof rem !== 'function') return;
  const CATS = [['meals', '🍽️', 'Comidas', 'A la hora de cada comida, con lo que toca según tu menú'], ['supps', '💊', 'Suplementos', 'A la hora que elijas para cada uno'], ['train', '🏋️', 'Entreno', 'Los días que entrenas, un rato antes'], ['water', '💧', 'Agua', 'Repartida durante el día'], ['sleep', '😴', 'Dormir', '30 min antes de tu hora de acostarte'], ['weigh', '⚖️', 'Pesarte', 'Un día a la semana, en ayunas']];
  const DOW = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const cfg = () => {
    const s = S.settings; const a = s.avisos = s.avisos || {};
    if (a.master == null) a.master = false;
    a.cats = Object.assign({ meals: true, supps: true, train: true, water: false, sleep: false, weigh: false }, a.cats || {});
    a.leadMeal = a.leadMeal == null ? 0 : a.leadMeal; a.leadTrain = a.leadTrain == null ? 30 : a.leadTrain;
    a.supp = a.supp || {}; a.weighT = a.weighT || '08:00'; a.weighDow = a.weighDow == null ? 1 : a.weighDow;
    return a;
  };
  const supps = () => { try { return spList(); } catch (e) { return S.settings.supps || []; } };

  /* ---- qué avisos hay cada día ---- */
  function build(date) {
    const a = cfg(), r = rem(), ev = [], dow = parseISO(date).getDay();
    const add = (cat, id, m, title, body) => ev.push({ cat, id: cat + '-' + id + '-' + date, m: ((Math.round(m) % 1440) + 1440) % 1440, t: M2T(m), title, body: body || '', date });
    if (a.cats.meals) MEALS.forEach(([k, nm]) => {
      let body = 'Toca ' + nm.toLowerCase() + '.';
      try { const its = plannerItems(date, k); if (its.length) { const rc = mealRecipe(k, its, rcVar(date + k)); body = rc.name + ' · ≈ ' + Math.round(rc.tot.k) + ' kcal'; } } catch (e) { }
      add('meals', k, T2M(r.mealT[k]) - a.leadMeal, '🍽️ ' + nm, body);
    });
    if (a.cats.supps) supps().forEach(s => (a.supp[s.id] || []).forEach((t, i) => add('supps', s.id + '-' + i, T2M(t), '💊 ' + s.name, s.dose || 'Hora de tu suplemento')));
    if (a.cats.train) { let k = 'descanso', nm = ''; try { const dk = dayKind(date); k = dk.k; nm = dk.name; } catch (e) { } if (k !== 'descanso') add('train', 'x', T2M(r.train) - a.leadTrain, '🏋️ Hoy entrenas a las ' + r.train, nm ? 'Hoy: ' + nm : 'Prepárate para entrenar'); }
    if (a.cats.water) { try { const w = waterSlots(); w.t.forEach((m, i) => add('water', i, m, '💧 Bebe ' + w.ml + ' ml', 'Toma ' + (i + 1) + ' de ' + w.t.length)); } catch (e) { } }
    if (a.cats.sleep) add('sleep', 'x', T2M(r.sleep) - 30, '😴 Prepárate para dormir', 'Pantallas fuera y a la cama a las ' + r.sleep);
    if (a.cats.weigh && dow === a.weighDow) add('weigh', 'x', T2M(a.weighT), '⚖️ Pésate', 'En ayunas, mismas condiciones que siempre');
    return ev.sort((x, y) => x.m - y.m);
  }


  /* ---- app nativa (Capacitor): notificaciones locales que suenan con la app cerrada ---- */
  const NL = () => { try { const C = window.Capacitor; return C && C.isNativePlatform && C.isNativePlatform() ? C.Plugins.LocalNotifications : null; } catch (e) { return null; } };
  let _ns = 0;
  async function nativeSync() {
    const N = NL(); if (!N) return; const a = cfg();
    try {
      const pend = await N.getPending(); if (pend.notifications && pend.notifications.length) await N.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
      if (!a.master) return;
      let pm = await N.checkPermissions(); if (pm.display !== 'granted') pm = await N.requestPermissions(); if (pm.display !== 'granted') return;
      const now = Date.now(), all = [];
      for (let i = 0; i < 14; i++) { const d = addDays(today(), i), [y, mo, da] = d.split('-').map(Number); build(d).forEach(e => { const at = new Date(y, mo - 1, da, Math.floor(e.m / 60), e.m % 60, 0); if (at.getTime() > now) all.push({ at, title: e.title, body: e.body }); }); }
      all.sort((x, y) => x.at - y.at);
      /* iOS admite como máximo 64 pendientes: programamos las más próximas y se reponen al abrir la app */
      await N.schedule({ notifications: all.slice(0, 60).map((n, i) => ({ id: i + 1, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true } })) });
    } catch (e) { }
  }
  const nativeSoon = () => { clearTimeout(_ns); _ns = setTimeout(nativeSync, 600); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) nativeSoon(); }); setTimeout(nativeSoon, 3000);

  /* ---- 1) notificaciones del dispositivo ---- */
  const supported = () => 'Notification' in window;
  const perm = () => supported() ? Notification.permission : 'unsupported';
  const fired = () => { const s = S.settings; s.avFired = s.avFired || {}; const t = today(); Object.keys(s.avFired).forEach(k => { if (k < addDays(t, -2)) delete s.avFired[k]; }); return s.avFired[t] = s.avFired[t] || []; };
  async function show(title, body, tag) {
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg && reg.showNotification) { await reg.showNotification(title, { body, tag, icon: 'icon-192.png', badge: 'icon-192.png', vibrate: [120, 60, 120] }); return true; }
      new Notification(title, { body, tag, icon: 'icon-192.png' }); return true;
    } catch (e) { return false; }
  }
  function tick() {
    try {
      const a = cfg(); if (NL() || !a.master || perm() !== 'granted') return;
      const now = new Date(), m = now.getHours() * 60 + now.getMinutes(), f = fired();
      build(today()).forEach(e => { if (e.m <= m && m - e.m <= 15 && !f.includes(e.id)) { f.push(e.id); show(e.title, e.body, e.id); Store.touch('core'); } });
    } catch (e) { }
  }
  setInterval(tick, 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); }); setTimeout(tick, 4000);

  /* ---- 2) archivo de calendario con alarmas (28 días) ---- */
  function icsText(days = 28) {
    const L = [], esc2 = s => String(s).replace(/[\\,;]/g, c => '\\' + c).replace(/\n/g, '\\n'), stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    for (let i = 0; i < days; i++) {
      const d = addDays(today(), i), dd = d.replace(/-/g, '');
      build(d).forEach(e => {
        L.push('BEGIN:VEVENT', 'UID:' + e.id + '@entrenix', 'DTSTAMP:' + stamp, 'DTSTART:' + dd + 'T' + e.t.replace(':', '') + '00', 'DTEND:' + dd + 'T' + M2T(e.m + 10).replace(':', '') + '00', 'SUMMARY:' + esc2(e.title), 'DESCRIPTION:' + esc2(e.body),
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc2(e.title), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
      });
    }
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ENTRENIX//ES', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Entrenix · Avisos', ...L, 'END:VCALENDAR'].join('\r\n');
  }
  ACT.avIcs = async () => {
    const n = Array.from({ length: 28 }, (_, i) => build(addDays(today(), i)).length).reduce((x, y) => x + y, 0);
    if (!n) { toast('Activa algún aviso antes', 'err'); return; }
    try { const res = await saveFile('entrenix-avisos.ics', icsText(), 'text/calendar'); if (res === 'saved') toast('Listo: ábrelo y pulsa «Añadir todo» en Calendario', 'ok'); } catch (e) { toast('No se pudo crear el archivo', 'err'); }
  };

  /* ---- pantalla ---- */
  const tog = (on, act, data = '') => `<button class="chk-btn ${on ? 'on' : ''}" data-act="${act}" ${data} role="switch" aria-checked="${on}" style="width:46px;height:28px;border-radius:14px;flex:none;position:relative;border:1px solid var(--line);background:${on ? 'var(--lime)' : 'var(--card2)'}"><i style="position:absolute;top:2px;${on ? 'right:2px' : 'left:2px'};width:22px;height:22px;border-radius:50%;background:${on ? '#0a0a0b' : 'var(--tx3, #888)'}"></i></button>`;
  function suppRows() {
    const a = cfg(), l = supps(); if (!l.length) return '<div class="small muted">Aún no tienes suplementos. Añádelos en Perfil → Suplementos y vuelve aquí para ponerles hora.</div>';
    return l.map(s => { const ts = a.supp[s.id] || []; return `<div style="padding:8px 0;border-top:1px solid var(--line)"><div class="row sb"><b>${esc(s.name)}</b><button class="btn sm" data-act="avSuppAdd" data-id="${esc(s.id)}">＋ Hora</button></div>${ts.length ? `<div class="row wrap" style="gap:6px;margin-top:6px">${ts.map((t, i) => `<span class="chip lime" style="padding:4px 4px 4px 10px">${t} <button data-act="avSuppDel" data-id="${esc(s.id)}" data-i="${i}" aria-label="Quitar" style="margin-left:4px;background:none;border:0;color:inherit;font-size:16px">×</button></span>`).join('')}</div>` : '<div class="small faint" style="margin-top:4px">Sin hora: no avisa.</div>'}</div>`; }).join('');
  }
  V.avisos = function () {
    const a = cfg(), r = rem(), p = perm();
    const permTxt = NL() ? '<span style="color:var(--lime)">✔ Notificaciones nativas: suenan con la app cerrada</span>' : p === 'granted' ? '<span style="color:var(--lime)">✔ Permiso concedido</span>' : p === 'denied' ? '<span class="amber">Bloqueado: actívalo en Ajustes del iPhone → Notificaciones → Entrenix</span>' : p === 'unsupported' ? '<span class="amber">Este navegador no admite notificaciones. En iPhone, instala la app: Compartir → Añadir a pantalla de inicio.</span>' : 'Falta dar permiso';
    let h = `<div class="screen">${backHead('Avisos', 'Recordatorios del dispositivo')}`;
    h += `<div class="card"><div class="row sb"><div><b>Avisos activados</b><div class="small muted">Interruptor general</div></div>${tog(a.master, 'avMaster')}</div>
      <div class="small" style="margin-top:8px">${permTxt}</div>
      ${!NL() && p !== 'granted' && p !== 'unsupported' && p !== 'denied' ? '<button class="btn primary block" style="margin-top:8px" data-act="avPerm">🔔 Permitir notificaciones</button>' : ''}
      ${!NL() && p === 'granted' ? '<button class="btn block" style="margin-top:8px" data-act="avTest">Probar un aviso ahora</button>' : ''}</div>`;
    h += `<div class="card"><h4>Qué quieres que te avise</h4>${CATS.map(c => `<div class="row sb" style="padding:10px 0;border-top:1px solid var(--line)"><div style="min-width:0"><b>${c[1]} ${c[2]}</b><div class="small muted">${c[3]}</div></div>${tog(a.cats[c[0]], 'avCat', `data-k="${c[0]}"`)}</div>`).join('')}</div>`;
    h += `<div class="card"><h4>Horas</h4>
      ${MEALS.map(([k, nm]) => `<div class="row sb" style="padding:6px 0"><span>${nm}</span><input class="inp" type="time" value="${r.mealT[k]}" data-chg="avMealT" data-k="${k}" style="width:112px;min-height:40px"></div>`).join('')}
      <div class="row sb" style="padding:6px 0"><span>Entreno</span><input class="inp" type="time" value="${r.train}" data-chg="avTime" data-k="train" style="width:112px;min-height:40px"></div>
      <div class="row sb" style="padding:6px 0"><span>Me despierto</span><input class="inp" type="time" value="${r.wake}" data-chg="avTime" data-k="wake" style="width:112px;min-height:40px"></div>
      <div class="row sb" style="padding:6px 0"><span>Me acuesto</span><input class="inp" type="time" value="${r.sleep}" data-chg="avTime" data-k="sleep" style="width:112px;min-height:40px"></div>
      <div class="row sb" style="padding:6px 0"><span>Avisar antes del entreno</span><select class="inp" data-chg="avLead" data-k="leadTrain" style="width:112px;min-height:40px">${[0, 15, 30, 45, 60, 90].map(v => `<option value="${v}" ${a.leadTrain === v ? 'selected' : ''}>${v ? v + ' min' : 'a la hora'}</option>`).join('')}</select></div>
      <div class="row sb" style="padding:6px 0"><span>Avisar antes de comer</span><select class="inp" data-chg="avLead" data-k="leadMeal" style="width:112px;min-height:40px">${[0, 10, 15, 30].map(v => `<option value="${v}" ${a.leadMeal === v ? 'selected' : ''}>${v ? v + ' min' : 'a la hora'}</option>`).join('')}</select></div>
      <div class="row sb" style="padding:6px 0"><span>Pesarte: día</span><select class="inp" data-chg="avWeigh" data-k="weighDow" style="width:112px;min-height:40px">${[1, 2, 3, 4, 5, 6, 0].map(v => `<option value="${v}" ${a.weighDow === v ? 'selected' : ''}>${DOW[v]}</option>`).join('')}</select></div>
      <div class="row sb" style="padding:6px 0"><span>Pesarte: hora</span><input class="inp" type="time" value="${a.weighT}" data-chg="avWeigh" data-k="weighT" style="width:112px;min-height:40px"></div>
      <div class="small faint" style="margin-top:6px">Estas horas son las mismas de tu plan de comidas y recordatorios.</div></div>`;
    h += `<div class="card"><h4>💊 Horas de tus suplementos</h4>${suppRows()}</div>`;
    if (!NL()) h += `<div class="card"><h4>📅 Que avise aunque la app esté cerrada</h4><p class="small muted" style="margin:6px 0 10px">Una web no puede despertar el móvil sola cuando está cerrada. Para eso, añade los avisos de los próximos 28 días a tu Calendario: el iPhone los lanzará siempre. Si cambias algo aquí, vuelve a generar el archivo (se actualizan sin duplicarse).</p><button class="btn primary block" data-act="avIcs">⬇️ Crear archivo para Calendario</button></div>`;
    h += `<p class="small faint">Las notificaciones de arriba funcionan con la app abierta o en segundo plano. Los avisos se calculan en tu dispositivo y no se envían a ningún servidor.</p></div>`;
    return h;
  };
  ACT.avOpen = () => navTo({ name: 'avisos' });
  ACT.avMaster = async () => {
    const a = cfg(); nativeSoon();
    if (!a.master) { if (supported() && perm() === 'default') { try { await Notification.requestPermission(); } catch (e) { } } a.master = true; if (perm() !== 'granted') toast(supported() ? 'Falta el permiso de notificaciones' : 'Este navegador no admite notificaciones; usa el calendario', 'err'); }
    else a.master = false;
    Store.touch('core'); render();
  };
  ACT.avPerm = async () => { try { await Notification.requestPermission(); } catch (e) { } render(); };
  ACT.avTest = async () => { const ok = await show('🔔 Entrenix', 'Así te avisaré. ¡Funciona!', 'test'); if (!ok) toast('No se pudo mostrar el aviso', 'err'); };
  ACT.avCat = el => { const a = cfg(); a.cats[el.dataset.k] = !a.cats[el.dataset.k]; Store.touch('core'); nativeSoon(); render(); };
  CHG.avMealT = el => { nativeSoon(); rem().mealT[el.dataset.k] = el.value || rem().mealT[el.dataset.k]; try { syncMealH(); } catch (e) { } Store.touch('core'); render(); };
  CHG.avTime = el => { nativeSoon(); rem()[el.dataset.k] = el.value || rem()[el.dataset.k]; Store.touch('core'); render(); };
  CHG.avLead = el => { nativeSoon(); cfg()[el.dataset.k] = +el.value; Store.touch('core'); render(); };
  CHG.avWeigh = el => { nativeSoon(); const a = cfg(); a[el.dataset.k] = el.dataset.k === 'weighDow' ? +el.value : (el.value || a.weighT); Store.touch('core'); render(); };
  ACT.avSuppAdd = async el => {
    const r = await formDlg({ title: 'Hora del suplemento', fields: [{ name: 't', label: 'Hora', type: 'time', value: '09:00', required: true }] }); if (!r) return;
    const a = cfg(), id = el.dataset.id; const l = a.supp[id] = a.supp[id] || []; if (!l.includes(r.t)) l.push(r.t); l.sort(); a.cats.supps = true; nativeSoon(); Store.touch('core'); render();
  };
  ACT.avSuppDel = el => { nativeSoon(); const l = cfg().supp[el.dataset.id] || []; l.splice(+el.dataset.i, 1); Store.touch('core'); render(); };

  /* ---- accesos: Perfil y Entreno/Nutrición ---- */
  const _pf = V.profile;
  V.profile = function () {
    const h = _pf.apply(this, arguments), a = cfg();
    const card = `<div class="card"><div class="row sb"><div><h4 style="margin:0">🔔 Avisos y recordatorios</h4><div class="small muted">Comidas, suplementos, entreno, agua… ${a.master ? 'Activados' : 'Desactivados'}</div></div><button class="btn sm primary" data-act="avOpen">Configurar</button></div></div>`;
    const i = h.lastIndexOf('</div>'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i);
  };
  window.Avisos = { build, icsText, nativeSync };
})();
