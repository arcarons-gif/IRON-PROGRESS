/* v-brand.js — logo, cuenta de usuario, personalización (colores, disposición, indicadores) y botón del Entrenador */
/* ---------- logo ---------- */
function brandMark(sz = 34) { return `<img class="bmark" src="logo.png" width="${sz}" height="${sz}" alt="IRON PROGRESS" style="border-radius:${Math.round(sz * .23)}px;display:block">`; }
function brandLogo(sz = 44, word = true) {
  return `<span class="blogo">${brandMark(sz)}${word ? `<span class="bword"><b>IRON</b><i>PROGRESS</i></span>` : ''}</span>`;
}
/* ---------- ajustes de aspecto ---------- */
const UIDEF = { zoom: 1, mode: 'dark', accent: '#c6ff1a', dense: false, home: { order: ['coach', 'kpis', 'semana', 'nutri', 'grid', 'peso', 'evo', 'menu', 'tools', 'tips'], hide: [] }, kpis: ['peso', 'kcal', 'racha'] };
const uiS = () => { const u = (S.settings.ui = S.settings.ui || {}); if (!u.home) u.home = JSON.parse(JSON.stringify(UIDEF.home)); UIDEF.home.order.forEach(k => { if (!u.home.order.includes(k)) u.home.order.push(k); }); if (!u.kpis) u.kpis = UIDEF.kpis.slice(); if (!u.mode) u.mode = S.profile.theme === 'light' ? 'light' : 'dark'; if (!u.accent) u.accent = UIDEF.accent; return u; };
const hex2rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
const shade = ([r, g, b], k) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
const ACCENTS = [['#c6ff1a', 'Lima'], ['#3ddc97', 'Menta'], ['#38bdf8', 'Azul'], ['#8b7bff', 'Violeta'], ['#ff6bb5', 'Rosa'], ['#ff9f43', 'Naranja'], ['#ff5c5c', 'Rojo'], ['#f5d90a', 'Amarillo']];
function applyUI() {
  if (typeof S === 'undefined' || !S) return; const u = uiS(), root = document.documentElement;
  let th = u.mode === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : u.mode; root.dataset.theme = th; S.profile.theme = th === 'light' ? 'light' : 'dark';
  const rgb = hex2rgb(u.accent), a = th === 'light' ? shade(rgb, .78) : u.accent, a2 = th === 'light' ? shade(rgb, .64) : shade(rgb, .85), L = lum(hex2rgb(a)), [r, g, b] = hex2rgb(a);
  root.style.setProperty('--lime', a); root.style.setProperty('--lime2', a2); root.style.setProperty('--limeInk', L > .35 ? '#0a0a0b' : '#ffffff'); root.style.setProperty('--limeSoft', `rgba(${r},${g},${b},.14)`);
  root.classList.toggle('dense', !!u.dense); document.body.style.zoom = u.zoom && u.zoom !== 1 ? u.zoom : '';
  const mc = document.querySelector('meta[name=theme-color]'); if (mc) mc.content = th === 'light' ? '#f3f4f2' : '#0a0a0b';
}
const _atB = applyTheme; applyTheme = function () { _atB.apply(this, arguments); applyUI(); };
const _ttB = ACT.toggleTheme; ACT.toggleTheme = function () { uiS().mode = S.profile.theme === 'light' ? 'dark' : 'light'; return _ttB.apply(this, arguments); };
{
  const st = document.createElement('style'); st.textContent = `
.blogo{display:inline-flex;align-items:center;gap:10px}.bword{display:flex;flex-direction:column;line-height:1;text-align:left}.bword b{font-family:var(--fd);font-weight:800;font-size:19px;letter-spacing:.14em}.bword i{font-style:normal;font-size:10.5px;letter-spacing:.42em;color:var(--lime);font-weight:700;margin-top:3px}
.brandbar{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px}.brandbar .bword b{font-size:15px}.brandbar .bword i{font-size:8.5px}
.avbtn{width:40px;height:40px;border-radius:50%;border:2px solid var(--line);background:var(--card2);color:var(--tx);font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center;position:relative}.avbtn.on{border-color:var(--lime)}.unbtn{display:flex;align-items:center;gap:10px;background:none;border:0;padding:0;color:var(--tx);min-width:0;max-width:62%}.unbtn .un{font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.avw{position:relative;display:block;flex:none}.dot2{position:absolute;right:-1px;bottom:-1px;width:11px;height:11px;border-radius:50%;background:var(--lime);border:2px solid var(--bg)}.dot2.off{background:var(--tx3)}.avbtn .dot{position:absolute;right:-1px;bottom:-1px;width:11px;height:11px;border-radius:50%;background:var(--lime);border:2px solid var(--bg)}.avbtn.off .dot{background:var(--tx3)}
html.dense .card{padding:12px}html.dense .screen{gap:8px}
#chatFab{width:auto!important;height:54px!important;padding:0 18px 0 8px!important;gap:9px;border-radius:27px!important;font-size:15px!important;font-weight:800;letter-spacing:.02em;right:12px!important;bottom:calc(86px + var(--sab,0px))!important}
#chatFab .fa{width:38px;height:38px;border-radius:50%;background:var(--limeInk);color:var(--lime);display:flex;align-items:center;justify-content:center;font-size:20px}#chatFab .fb{position:absolute;top:-3px;right:-2px;min-width:20px;height:20px;border-radius:10px;background:var(--red,#ff5c5c);color:#fff;font-size:12px;display:flex;align-items:center;justify-content:center;padding:0 5px;border:2px solid var(--bg)}
.kp{display:grid;grid-template-columns:repeat(var(--n,3),1fr);gap:8px}.kp>div{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px 8px;text-align:center}.kp b{display:block;font-family:var(--fd);font-size:22px;line-height:1.1}.kp small{display:block;color:var(--tx3);font-size:11px;margin-top:3px}.kp i{font-style:normal;font-size:11px;color:var(--tx2)}
.cohome{display:flex;gap:12px;align-items:center;padding:14px}.cohome .av{width:46px;height:46px;border-radius:50%;background:var(--lime);color:var(--limeInk);display:flex;align-items:center;justify-content:center;font-size:24px;flex:none}
.sw{display:flex;flex-wrap:wrap;gap:10px;margin:8px 0}.sw button{width:38px;height:38px;border-radius:50%;border:3px solid transparent;outline:1px solid var(--line)}.sw button.on{border-color:var(--tx)}
.hrow{display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px dashed var(--line)}.hrow .t{flex:1}.hrow .ibtn{width:36px;height:36px}
.cst{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px dashed var(--line)}.cst:last-child{border:0}.cst .s{font-size:20px;line-height:1.2}.cst .t{font-weight:700}.cst .d{color:var(--tx2);font-size:14px}`;
  document.head.appendChild(st);
}
/* ---------- cuenta ---------- */
const dispName = greet => { const p = S.profile, u = uiS(), em = (((typeof sbSess === 'function' && sbSess()) || {}).user || {}).email || '', nm = (p.name || '').trim(), nk = (p.nick || '').trim(), m = u.nameShow || 'auto'; if (m === 'none') return ''; if (m === 'nick') return nk || nm; if (m === 'name') return nm || nk; return nm || nk || (greet ? '' : em.split('@')[0]); };
window.dispName = dispName;
const accName = () => dispName() || ((((typeof sbSess === 'function' && sbSess()) || {}).user || {}).email) || '';
const accInit = () => (accName().trim()[0] || '?').toUpperCase();
const avatarHtml = (sz, cls = '') => S.profile.avatar ? `<span class="avbtn ${cls}" style="width:${sz}px;height:${sz}px;padding:0;overflow:hidden"><img src="${S.profile.avatar}" alt="" style="width:100%;height:100%;object-fit:cover;display:block"></span>` : `<span class="avbtn ${cls}" style="width:${sz}px;height:${sz}px;font-size:${Math.round(sz * .42)}px">${esc(accInit())}</span>`;
const coachName = () => ((uiS().coachName || '').trim() || 'Entrenador');
window.coachName = coachName;
window.coachPrompt = () => uiS().coachName ? `Los usuarios te llaman «${uiS().coachName.trim()}»: ese es tu nombre, úsalo con naturalidad si te preguntan quién eres.\n` : '';
const avResize = file => new Promise((res, rej) => { const img = new Image(), url = URL.createObjectURL(file); img.onload = () => { const s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .85)); }; img.onerror = () => rej(new Error('No se pudo leer la imagen')); img.src = url; });
ACT.profEdit = () => {
  const m = openSheet('<div id="peBody"></div>'), box = m.el.querySelector('#peBody');
  const draw = () => { box.innerHTML = `<h2>✏️ Mi perfil y mi entrenador</h2><div style="text-align:center;margin:6px 0 14px">${avatarHtml(96, 'on')}<div class="row" style="gap:8px;justify-content:center;margin-top:10px"><button class="btn sm" data-ph>📷 Cambiar foto</button>${S.profile.avatar ? '<button class="btn sm ghost" data-rm>Quitar</button>' : ''}</div><input type="file" id="peF" accept="image/*" style="display:none"></div>
    <div class="field"><label>Nombre</label><input id="peN" value="${esc(S.profile.name || '')}" maxlength="40" autocomplete="given-name"></div>
    <div class="field"><label>Apodo (opcional)</label><input id="peK" value="${esc(S.profile.nick || '')}" maxlength="24" placeholder="Ej. Alex, Coach…"></div>
    <div class="field"><label>Nombre de tu entrenador</label><input id="peC" value="${esc(uiS().coachName || '')}" maxlength="20" placeholder="Entrenador"></div><div class="small muted">Qué mostrar en la app</div><div class="row wrap" style="gap:6px;margin:6px 0 12px">${[['auto', 'Automático'], ['name', 'Nombre'], ['nick', 'Apodo'], ['none', 'Ninguno']].map(([k, n]) => `<button class="chip ${(uiS().nameShow || 'auto') === k ? 'on' : ''}" data-nm="${k}">${n}</button>`).join('')}</div>
    <div class="small faint" style="margin-bottom:10px">La foto se reduce y se guarda en tu cuenta para verla en todos tus dispositivos.</div><button class="btn primary block" data-ok>Guardar</button>`; };
  const keep = () => { S.profile.name = box.querySelector('#peN').value.trim(); S.profile.nick = box.querySelector('#peK').value.trim(); uiS().coachName = box.querySelector('#peC').value.trim(); };
  draw();
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('ph' in d) return box.querySelector('#peF').click();
    if ('rm' in d) { keep(); delete S.profile.avatar; Store.touch('core'); draw(); return render(); }
    if (d.nm) { keep(); uiS().nameShow = d.nm; Store.touch('core'); draw(); return render(); }
    if ('ok' in d) { keep(); Store.touch('core'); m.close(); render(); toast('Perfil guardado', 'ok'); } });
  box.addEventListener('change', async e => { if (e.target.id !== 'peF' || !e.target.files[0]) return; keep(); try { S.profile.avatar = await avResize(e.target.files[0]); Store.touch('core'); draw(); render(); } catch (x) { toast(x.message, 'err'); } });
};
function acctRows(s) { return `<div class="kv"><span>Correo</span><b>${esc((s.user || {}).email || '')}</b></div><div class="kv"><span>Estado</span><span>${Cloud.backend === 'sb' && Cloud.state === 'ok' ? '✅ Sincronizado ' + sbWhen(Cloud.last) : '⚠️ ' + esc(Cloud.msg || 'Sin conexión')}</span></div>${(s.user || {}).created_at ? `<div class="kv"><span>Cuenta creada</span><b>${esc(fmtDate((s.user.created_at || '').slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' }))}</b></div>` : ''}`; }
ACT.acct = () => {
  const s = typeof sbSess === 'function' ? sbSess() : null;
  const body = s ? `<div style="text-align:center;margin:4px 0 14px">${avatarHtml(72, 'on')}<div style="margin-top:8px"><b style="font-size:18px">${esc(dispName() || 'Mi cuenta')}</b></div><button class="btn sm ghost" style="margin-top:6px" data-a="prof">✏️ Editar perfil</button></div>${acctRows(s)}
    <div class="row wrap" style="gap:8px;margin-top:12px"><button class="btn grow" data-a="sync">🔄 Sincronizar</button><button class="btn grow" data-a="exp">💾 Exportar datos</button></div>
    <div class="row wrap" style="gap:8px;margin-top:8px"><button class="btn grow" data-a="pw">🔑 Cambiar contraseña</button><button class="btn grow" data-a="em">✉️ Cambiar correo</button></div>
    <button class="btn block" style="margin-top:12px" data-a="out">Cerrar sesión</button><button class="btn ghost block" style="margin-top:6px;color:var(--red)" data-a="del">Eliminar mi cuenta y mis datos</button>`
    : `<div style="text-align:center;margin:4px 0 14px">${avatarHtml(72, 'off')}<div style="margin-top:8px"><b style="font-size:18px">${esc(dispName() || 'Sin cuenta')}</b></div><button class="btn sm ghost" style="margin-top:6px" data-a="prof">✏️ Editar perfil</button></div><p class="muted small">Tus datos solo están en este dispositivo. Con una cuenta se guardan en la nube y los tienes en todos tus dispositivos.</p><button class="btn primary block" data-a="in">Entrar o crear cuenta</button>`;
  const m = openSheet(`<h2>Mi cuenta</h2><div id="acBody">${body}</div><div id="acMsg"></div>`); const say = (t, bad) => { m.el.querySelector('#acMsg').innerHTML = `<div class="hint ${bad ? 'warn' : ''}" style="margin-top:10px">${esc(t)}</div>`; };
  const ask = (title, label, type, ok) => { const m2 = openSheet(`<h2>${title}</h2><div class="field"><label>${label}</label><input id="aiv" type="${type}" ${type === 'password' ? 'autocomplete="new-password"' : 'autocomplete="email"'}></div><div id="aim"></div><div class="row" style="gap:8px;margin-top:10px"><button class="btn grow" data-x>Cancelar</button><button class="btn primary grow" data-ok>Guardar</button></div>`); m2.el.querySelector('[data-x]').onclick = () => m2.close(); m2.el.querySelector('[data-ok]').onclick = async () => { const v = m2.el.querySelector('#aiv').value.trim(); const bad = t => { m2.el.querySelector('#aim').innerHTML = `<div class="hint warn">${esc(t)}</div>`; }; try { const r = await ok(v); if (r) return bad(r); m2.close(); } catch (e) { bad(e.message || 'No se pudo completar'); } }; };
  m.el.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a;
    if (k === 'prof') { m.close(); ACT.profEdit(); }
    if (k === 'in') { m.close(); ACT.sbAuth(); }
    if (k === 'sync') { await ACT.sbNow(); m.close(); ACT.acct(); }
    if (k === 'exp') { m.close(); ACT.exportJSON(); }
    if (k === 'out') { m.close(); ACT.sbOut(); }
    if (k === 'del') { m.close(); ACT.sbDel(); }
    if (k === 'pw') ask('Nueva contraseña', 'Mínimo 8 caracteres', 'password', async v => { if (v.length < 8) return 'Debe tener al menos 8 caracteres'; await sbReq('/auth/v1/user', { method: 'PUT', body: { password: v } }); toast('Contraseña cambiada', 'ok'); });
    if (k === 'em') ask('Nuevo correo', 'Te enviaremos un enlace de confirmación', 'email', async v => { if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return 'Correo no válido'; await sbReq('/auth/v1/user' + sbRedir(), { method: 'PUT', body: { email: v } }); say('Revisa tu nuevo correo y confirma el cambio.'); });
  });
};
const _sbCardB = sbCard; sbCard = function () { return _sbCardB().replace('<div class="kv"><span>Cuenta</span>', '<button class="btn primary block" data-act="acct" style="margin-bottom:10px">👤 Gestionar mi cuenta</button><div class="kv"><span>Cuenta</span>'); };
/* ---------- indicadores ---------- */
const streakDays = () => { let n = 0, d = today(); if (dayTotals(d).k < 800) d = addDays(d, -1); while (dayTotals(d).k >= 800 && n < 400) { n++; d = addDays(d, -1); } return n; };
const KPIS = {
  peso: ['⚖️ Peso', () => { const w = latestWeight(); return w ? nf(w, 1) + ' kg' : '—'; }], kcal: ['🔥 Kcal restantes', () => { const r = Math.round(S.settings.kcal - dayTotals(today()).k); return nf(r, 0); }],
  prot: ['🥩 Proteína hoy', () => Math.round(dayTotals(today()).p) + ' / ' + S.settings.p + ' g'], agua: ['💧 Agua', () => nf(((S.daily[today()] || {}).water || 0) / 1000, 1) + ' L'],
  pasos: ['👣 Pasos', () => nf((S.daily[today()] || {}).steps || 0, 0)], entrenos: ['🏋️ Entrenos semana', () => { const w = weekStart(today()); return S.sessions.filter(s => s.date >= w).length + ''; }],
  racha: ['🔥 Racha', () => streakDays() + ' d'], objetivo: ['🎯 Para tu objetivo', () => { const g = (S.profile.goals || []).slice(-1)[0], c = latestWeight(); return g && c ? nf(Math.abs(g - c), 1) + ' kg' : '—'; }]
};
function kpiStrip() { const u = uiS(), ks = u.kpis.filter(k => KPIS[k]).slice(0, 4); if (!ks.length) return ''; return `<div class="kp" style="--n:${ks.length}">${ks.map(k => `<div><b>${esc(KPIS[k][1]())}</b><small>${KPIS[k][0]}</small></div>`).join('')}</div>`; }
/* ---------- entrenador ---------- */
function coachState() {
  const t = today(), rows = [], tot = dayTotals(t), s = S.settings, hr = new Date().getHours(), ws = weekStart(t);
  let plan = 0, did = 0; for (let d = ws; d <= t; d = addDays(d, 1)) { if (plannedFor(d).length) { plan++; if (sessionsOn(d).length) did++; } }
  const miss = plan - did - (plannedFor(t).length && !sessionsOn(t).length ? 1 : 0);
  rows.push({ s: plan === 0 ? '⚪' : miss > 0 ? '🟠' : '🟢', t: 'Entrenos de la semana', d: plan === 0 ? 'Aún no hay sesiones previstas hasta hoy.' : `${did} de ${plan} hecho${did===1?'':'s'}${miss > 0 ? ` · te ${miss === 1 ? 'falta 1' : 'faltan ' + miss}` : ''}.` });
  const kPct = tot.k / s.kcal, pPct = tot.p / s.p;
  if (hr < 11 && tot.k < 200) rows.push({ s: '⚪', t: 'Comida de hoy', d: 'Aún no has registrado comidas. Empieza por el desayuno.' });
  else { const late = hr >= 20; rows.push({ s: pPct >= .9 && kPct >= .9 ? '🟢' : late && (pPct < .8 || kPct < .8) ? '🔴' : '🟡', t: 'Comida de hoy', d: `${Math.round(tot.k)} de ${s.kcal} kcal · ${Math.round(tot.p)} de ${s.p} g de proteína${kPct < .9 && late ? ' · te falta comer' : ''}.` }); }
  const goal = ((S.settings.setup || {}).goal) || 'gain', rate = s.rateKg || 0.25; let A = null; try { A = adaptive(); } catch (e) { }
  if (A && A.ok) { const sl = A.slopeWeek, good = goal === 'gain' ? sl >= rate * .5 && sl <= rate * 1.6 : goal === 'lose' ? sl <= -rate * .5 && sl >= -rate * 1.6 : Math.abs(sl) < .25; rows.push({ s: good ? '🟢' : '🟡', t: 'Tendencia de peso', d: `${sl >= 0 ? '+' : ''}${nf(sl, 2)} kg/semana (objetivo ${goal === 'lose' ? '−' : goal === 'gain' ? '+' : '±'}${nf(rate, 2)}).${good ? '' : ' Revisa las calorías en «Tu evolución».'}` }); }
  else rows.push({ s: '⚪', t: 'Tendencia de peso', d: 'Pésate varias veces por semana y anota tus comidas para calcularla.' });
  const g = (S.profile.goals || []).slice(-1)[0], c = latestWeight(), st = S.profile.startWeight; let eta = '';
  if (g && c && st && g !== st) { const pct = Math.max(0, Math.min(100, Math.round((c - st) / (g - st) * 100))), left = Math.abs(g - c), wk = Math.ceil(left / Math.max(rate, .1)); rows.push({ s: pct >= 100 ? '🏆' : '🎯', t: 'Tu objetivo', d: pct >= 100 ? `¡Conseguido! Ya estás en ${nf(c, 1)} kg.` : `${nf(c, 1)} → ${nf(g, 1)} kg · llevas ${pct}% · faltan ${nf(left, 1)} kg (≈ ${wk} semanas a tu ritmo).` }); }
  const sc = rows.filter(r => r.s === '🟢').length, bad = rows.filter(r => r.s === '🔴' || r.s === '🟠').length;
  const head = bad ? 'Hay cosas por corregir' : sc >= 2 ? 'Vas muy bien' : 'Vamos paso a paso';
  let next; const done = sessionsOn(t).length, due = plannedFor(t).length;
  if (S.active) next = { t: 'Continuar tu entrenamiento', a: 'resumeLive' }; else if (due && !done) next = { t: 'Hoy toca entrenar: ' + dayOf(plannedFor(t)[0].dayId).name, a: 'startWorkout', day: plannedFor(t)[0].dayId };
  else if (tot.k < s.kcal * .6 && hr >= 12) next = { t: 'Registrar tu comida de hoy', a: 'tab', tab: 'nutri' }; else if (!(weightLog().slice(-1)[0] || {}).date || diffDays(weightLog().slice(-1)[0].date, t) > 3) next = { t: 'Pesarte hoy', a: 'tab', tab: 'prog' }; else next = null;
  return { rows, head, next };
}
ACT.coachChat = () => { if (window.__openChat) window.__openChat(); else toast('El chat no está disponible', 'err'); };
const _vCoachB = V.coach;
V.coach = function () {
  const raw = _vCoachB.apply(this, arguments).replace('Mi entrenador', coachName()), C = coachState();
  const blk = `<div class="card hero"><div class="small muted">${esc(coachName())} · tu entrenador personal</div><h2 style="margin:2px 0 8px">${esc(C.head)}</h2>${C.rows.map(r => `<div class="cst"><div class="s">${r.s}</div><div><div class="t">${esc(r.t)}</div><div class="d">${esc(r.d)}</div></div></div>`).join('')}${C.next ? `<button class="btn primary block" style="margin-top:12px" ${C.next.a === 'tab' ? `data-act="tab" data-t="${C.next.tab}"` : `data-act="${C.next.a}" ${C.next.day ? `data-day="${C.next.day}"` : ''}`}>${esc(C.next.t)}</button>` : ''}<button class="btn block" style="margin-top:8px" data-act="coachChat">💬 Preguntarle algo a ${esc(coachName())}</button></div>`;
  const i = raw.indexOf('<div class="hint small"'); return i >= 0 ? raw.slice(0, i) + blk + raw.slice(i) : raw + blk;
};
function coachCard() { const C = coachState(); const one = C.rows.find(r => r.s === '🔴' || r.s === '🟠') || C.rows.find(r => r.s === '🟢') || C.rows[0]; return `<div class="card cohome"><div class="av">🧠</div><div class="grow"><div style="font-weight:800">${esc(coachName())}</div><div class="small muted"><b>${esc(C.head)}.</b> ${esc(one.d)}</div></div><button class="btn sm primary" data-act="goPage" data-p="coach">Ver</button></div>`; }
/* ---------- Inicio: orden y secciones personalizables ---------- */
const HSEC = { coach: '🧠 Tu entrenador', kpis: '📊 Mis indicadores', semana: '📅 Esta semana', nutri: '🍎 Nutrición de hoy', grid: '💧 Agua, creatina y sueño', peso: '⚖️ Peso y objetivo', evo: '📈 Tu evolución', menu: '🍽️ Menú, cocina y compra', tools: '🧰 Más herramientas', tips: '💡 Consejos' };
function secKey(el) {
  if (el.matches && el.matches('details.acc')) { const k = el.dataset.k || el.getAttribute('data-k') || ''; return ['evo', 'menu', 'tools', 'tips'].find(x => k === x) || null; }
  if (el.classList.contains('grid2')) return 'grid'; const k = (el.textContent || '').toLowerCase().slice(0, 90);
  if (/esta semana/.test(k)) return 'semana'; if (/nutrición de hoy|nutricion de hoy/.test(k)) return 'nutri'; if (/peso objetivo|^peso/.test(k)) return 'peso'; return null;
}
const _vHomeB = V.home;
V.home = function () {
  const raw = _vHomeB.apply(this, arguments).replace('<h1>Iron Progress</h1>', '<h1>Inicio</h1>').replace(/<h1>Hola, [^<]*<\/h1>/, () => `<h1>${dispName(true) ? 'Hola, ' + esc(dispName(true)) : 'Inicio'}</h1>`), T = document.createElement('template'); T.innerHTML = raw; const root = T.content.querySelector('.screen'); if (!root) return raw;
  const u = uiS(), kids = [...root.children], hero = kids.find(k => k.classList.contains('today') || k.classList.contains('hero')), blocks = {}, rest = [];
  kids.forEach(el => { if (el === hero || el.classList.contains('head') || (el.classList.contains('row') && el.querySelector('.chip') && kids.indexOf(el) < 3)) return; const k = secKey(el); if (k && !blocks[k]) blocks[k] = el.outerHTML; else rest.push(el.outerHTML); });
  blocks.coach = coachCard(); blocks.kpis = kpiStrip();
  const fixed = kids.filter(k => k.classList.contains('head') || (k.classList.contains('row') && k.querySelector('.chip') && kids.indexOf(k) < 3));
  let h = fixed.map(e => e.outerHTML).join('') + (hero ? hero.outerHTML : '');
  u.home.order.forEach(k => { if (!u.home.hide.includes(k) && blocks[k]) h += blocks[k]; }); h += rest.join('');
  return `<div class="screen">${h}</div>`;
};
ACT.custom = () => {
  const m = openSheet('<div id="cuBody"></div>', {}); const box = m.el.querySelector('#cuBody');
  const draw = () => { const u = uiS();
    box.innerHTML = `<h2>🎨 Personalizar</h2><div class="small muted">Tema</div><div class="row wrap" style="gap:6px;margin:6px 0 12px">${[['dark', '🌙 Oscuro'], ['light', '☀️ Claro'], ['auto', '📱 Automático']].map(([k, n]) => `<button class="chip ${u.mode === k ? 'on' : ''}" data-m="${k}">${n}</button>`).join('')}</div>
    <div class="small muted">Color de la app</div><div class="sw">${ACCENTS.map(([c, n]) => `<button style="background:${c}" class="${u.accent === c ? 'on' : ''}" data-c="${c}" aria-label="${n}"></button>`).join('')}<label class="avbtn" style="cursor:pointer" title="Color propio">🎨<input type="color" id="cuC" value="${u.accent}" style="position:absolute;opacity:0;width:1px;height:1px"></label></div>
    <div class="small muted">Nombre que se muestra</div><div class="row wrap" style="gap:6px;margin:6px 0 4px">${[['auto', 'Automático'], ['name', 'Nombre'], ['nick', 'Apodo'], ['none', 'Ninguno']].map(([k, n]) => `<button class="chip ${(u.nameShow || 'auto') === k ? 'on' : ''}" data-nm="${k}">${n}</button>`).join('')}</div><button class="btn sm ghost" data-ep style="margin-bottom:12px">✏️ Editar nombre, apodo, foto y nombre del entrenador</button><div class="small muted" style="margin-top:6px">Tamaño del texto</div><div class="row wrap" style="gap:6px;margin:6px 0 10px">${[[1, 'Normal'], [1.1, 'Grande'], [1.2, 'Muy grande']].map(([z, n]) => `<button class="chip ${(u.zoom || 1) === z ? 'on' : ''}" data-z="${z}">${n}</button>`).join('')}</div><div class="row sb" style="margin:10px 0"><span>Diseño compacto</span><button class="chip ${u.dense ? 'on' : ''}" data-d="1">${u.dense ? 'Sí' : 'No'}</button></div>
    <div class="small muted" style="margin-top:12px">Indicadores del Inicio (hasta 4)</div><div class="row wrap" style="gap:6px;margin:6px 0 12px">${Object.keys(KPIS).map(k => `<button class="chip ${u.kpis.includes(k) ? 'on' : ''}" data-k="${k}">${KPIS[k][0]}</button>`).join('')}</div>
    <div class="small muted">Secciones del Inicio · ordénalas o ocúltalas</div>${u.home.order.map((k, i) => `<div class="hrow"><div class="t" style="${u.home.hide.includes(k) ? 'opacity:.45' : ''}">${HSEC[k]}</div><button class="ibtn" data-up="${i}" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>▲</button><button class="ibtn" data-dn="${i}" aria-label="Bajar" ${i === u.home.order.length - 1 ? 'disabled' : ''}>▼</button><button class="chip ${u.home.hide.includes(k) ? '' : 'on'}" data-v="${k}">${u.home.hide.includes(k) ? 'Oculta' : 'Visible'}</button></div>`).join('')}
    <div class="row" style="gap:8px;margin-top:14px"><button class="btn grow" data-reset>Restablecer</button><button class="btn primary grow" data-done>Listo</button></div>`; };
  const save = () => { Store.touch('core'); applyUI(); render(); draw(); };
  draw();
  box.addEventListener('input', e => { if (e.target.id === 'cuC') { uiS().accent = e.target.value; Store.touch('core'); applyUI(); } });
  box.addEventListener('change', e => { if (e.target.id === 'cuC') { uiS().accent = e.target.value; save(); } });
  box.addEventListener('click', e => { const u = uiS(), b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.nm) { u.nameShow = d.nm; return save(); } if ('ep' in d) { m.close(); return ACT.profEdit(); } if (d.z) { u.zoom = +d.z; return save(); } if (d.m) { u.mode = d.m; return save(); } if (d.c) { u.accent = d.c; return save(); } if (d.d) { u.dense = !u.dense; return save(); }
    if (d.k) { const i = u.kpis.indexOf(d.k); if (i >= 0) u.kpis.splice(i, 1); else if (u.kpis.length < 4) u.kpis.push(d.k); else return toast('Máximo 4 indicadores'); return save(); }
    if (d.up != null || d.dn != null) { const i = +(d.up ?? d.dn), j = d.up != null ? i - 1 : i + 1, o = u.home.order; [o[i], o[j]] = [o[j], o[i]]; return save(); }
    if (d.v) { const h = u.home.hide, i = h.indexOf(d.v); if (i >= 0) h.splice(i, 1); else h.push(d.v); return save(); }
    if ('reset' in d) { S.settings.ui = null; uiS(); return save(); } if ('done' in d) m.close(); });
};
const _vProfB = V.profile;
V.profile = function () { const h = _vProfB.apply(this, arguments), card = `<div class="card"><div class="ctitle"><h4>🎨 Personalizar la app</h4></div><p class="muted small" style="margin-bottom:8px">Colores, tema, indicadores y orden de las secciones del Inicio.</p><button class="btn block" data-act="custom">Personalizar</button></div>`, i = h.indexOf('<div class="card'); return i >= 0 ? h.slice(0, i) + card + h.slice(i) : h + card; };
/* ---------- barra de marca + botón del entrenador ---------- */
function brandBar() { const s = typeof sbSess === 'function' ? sbSess() : null, n = dispName(); return `<div class="brandbar">${brandLogo(32)}<button class="unbtn" data-act="acct" aria-label="Mi cuenta">${n ? `<span class="un">${esc(n)}</span>` : ''}<span class="avw">${avatarHtml(40, s ? 'on' : 'off')}<span class="dot2 ${s ? '' : 'off'}"></span></span></button></div>`; }
function paintFab() {
  const f = document.getElementById('chatFab'); if (!f) return;
  if (!f.dataset.bx) { f.dataset.bx = 1; window.__openChat = f.onclick; f.onclick = () => navTo({ name: 'coach' }); f.setAttribute('aria-label', 'Mi entrenador personal'); f.innerHTML = '<span class="fa">🧠</span><span class="fl">Entrenador</span><span class="fb" style="display:none"></span>'; }
  const fl = f.querySelector('.fl'); if (fl) fl.textContent = coachName(); const ch = document.querySelector('#chatBox .ch-h b'); if (ch) ch.textContent = '🧠 ' + coachName();
  let n = 0; try { n = coachInsights().filter(i => i.level === 'warn' || i.level === 'alert').length; } catch (e) { } const b = f.querySelector('.fb'); if (b) { b.style.display = n ? 'flex' : 'none'; b.textContent = n; }
  f.style.display = (UI.live || (UI.page && UI.page.name === 'coach') || document.body.classList.contains('chat-open') || document.body.classList.contains('obf')) ? 'none' : 'flex';
}
const _renderBr = render;
render = function () { const r = _renderBr.apply(this, arguments); try { applyUI(); const a = document.getElementById('app'); if (a && !UI.live && !UI.page) { const sc = a.querySelector(':scope > .screen'); if (sc && !sc.querySelector('.brandbar')) sc.insertAdjacentHTML('afterbegin', brandBar()); } paintFab(); } catch (e) { } return r; };
setTimeout(() => { try { applyUI(); paintFab(); } catch (e) { } }, 300);
