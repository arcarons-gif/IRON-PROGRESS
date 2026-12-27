/* v-admin.js — (1) contadores de uso anónimos agregados que se envían 1 vez al día-ish; (2) panel de administración solo para cuentas en la tabla `admins` */
const adOn = () => { try { return typeof sbOk === 'function' && sbOk() && !!sbSess(); } catch (e) { return false; } };

/* ---- 1) contadores (solo números; nunca el contenido de entrenos ni comidas) ---- */
let _adLast = 0;
async function adPing(force) {
  if (!adOn() || (!force && Date.now() - _adLast < 20 * 60 * 1000)) return; _adLast = Date.now();
  try {
    const t = today(), su = S.settings.setup || {};
    const sessions = (S.sessions || []).filter(s => String(s.startedAt || s.date || '').slice(0, 10) === t && (s.finishedAt || s.done || s.endedAt)).length;
    let meals = 0; try { meals = dayEntries(t).length; } catch (e) { }
    const c = { sessions, meals, goal: su.goal || null, level: su.level || null, v: 1 };
    await sbReq('/rest/v1/rpc/usage_ping', { method: 'POST', body: { p_day: t, p_c: c } });
  } catch (e) { }
}
setTimeout(adPing, 6000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') adPing(); });

/* ---- 2) panel admin ---- */
let _isAdm = null;
async function adIsAdmin() { if (!adOn()) return false; if (_isAdm !== null) return _isAdm; try { _isAdm = (await sbReq('/rest/v1/rpc/is_admin', { method: 'POST', body: {} })) === true; } catch (e) { _isAdm = false; } return _isAdm; }
const adRpc = (fn, body) => sbReq('/rest/v1/rpc/' + fn, { method: 'POST', body: body || {} });
const adBars = (arr, key, color) => { const mx = Math.max(1, ...arr.map(x => +x[key] || 0)); return `<div style="display:flex;align-items:flex-end;gap:2px;height:56px">${arr.map(x => `<div title="${esc(String(x.d || '').slice(5))}: ${x[key] || 0}" style="flex:1;min-width:2px;background:${color || 'var(--lime,#c8ff2e)'};opacity:${(+x[key] || 0) ? 1 : .15};height:${Math.max(3, Math.round((+x[key] || 0) / mx * 100))}%;border-radius:2px"></div>`).join('')}</div>`; };
const adKpi = (v, l) => `<div class="card" style="padding:10px;text-align:center"><div style="font-size:22px;font-weight:800">${v}</div><div class="muted small">${l}</div></div>`;

ACT.adminOpen = async () => {
  const m = openSheet('<h2>🛠️ Administración</h2><div id="adB"><p class="muted">Cargando…</p></div>', { sticky: false }); let days = 30;
  const load = async () => {
    const B = m.el.querySelector('#adB'); if (!B) return;
    try {
      const [st, us] = await Promise.all([adRpc('admin_stats', { p_days: days }), adRpc('admin_users', { p_limit: 100 })]);
      const ai7 = (st.ai || []).slice(-7).reduce((a, x) => a + x.n, 0), aiAll = (st.ai || []).reduce((a, x) => a + x.n, 0);
      const goals = Object.entries(st.goals || {}).map(([k, n]) => `${({ gain: 'Ganar músculo', lose: 'Perder grasa', maintain: 'Mantener', '?': 'Sin dato' })[k] || k}: <b>${n}</b>`).join(' · ') || '—';
      B.innerHTML = `
      <p class="muted small">Datos agregados. No se ven los entrenos ni las comidas de cada persona.</p>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${adKpi(st.users, 'Cuentas')}${adKpi(st.new7, 'Nuevas 7 d')}${adKpi(st.onboarded, 'Cuestionario hecho')}${adKpi(st.dau, 'Activas hoy')}${adKpi(st.wau, 'Activas 7 d')}${adKpi(st.mau, 'Activas 30 d')}</div>
      <div class="row" style="gap:6px;margin:12px 0 6px">${[7, 30, 90].map(n => `<button class="chip ${n === days ? 'on' : ''}" data-d="${n}">${n} días</button>`).join('')}</div>
      <div class="card"><h4>Altas por día</h4>${adBars(st.signups || [], 'n')}</div>
      <div class="card"><h4>Cuentas activas por día</h4>${adBars(st.activity || [], 'users', '#2fae78')}</div>
      <div class="card"><h4>Entrenos terminados por día</h4>${adBars(st.activity || [], 'sessions', '#4a8df7')}</div>
      <div class="card"><h4>Comidas registradas por día</h4>${adBars(st.activity || [], 'meals', '#f59e0b')}</div>
      <div class="card"><h4>Consultas a la IA por día</h4>${adBars((st.ai || []).map(x => ({ d: x.d, n: x.n })), 'n', '#8b5cf6')}<p class="muted small" style="margin-top:6px">Últimos 7 días: <b>${ai7}</b> · periodo: <b>${aiAll}</b> · respuestas guardadas: <b>${st.faq_n}</b></p></div>
      <div class="card"><h4>Objetivos</h4><p class="small">${goals}</p><p class="muted small">Pro: <b>${st.pro}</b> · Suspendidas: <b>${st.banned}</b></p></div>
      <div class="card"><h4>Preguntas más repetidas (memoria)</h4>${(st.faq || []).length ? (st.faq || []).map(f => `<div class="small" style="margin:6px 0">${esc(f.q)} <span class="muted">· ${f.hits} usos · 👍${f.up} 👎${f.down}</span></div>`).join('') : '<p class="muted small">Aún no hay.</p>'}</div>
      <div class="card"><h4>Cuentas (${us.length})</h4>${us.map(u => `<div class="small" style="padding:8px 0;border-top:1px solid var(--line)"><b>${esc(u.email || '—')}</b> ${u.plan === 'pro' ? '<span class="tag">PRO</span>' : ''} ${u.banned ? '<span class="tag" style="color:var(--red)">suspendida</span>' : ''}<div class="muted">Alta ${String(u.created_at).slice(0, 10)} · última actividad ${u.last_day || '—'} · cuestionario ${u.onboard === 'done' ? '✓' : '—'} · IA ${u.ai_total}</div><div class="row" style="gap:6px;margin-top:4px"><button class="btn sm ghost" data-pl="${esc(u.email)}|${u.plan === 'pro' ? 'free' : 'pro'}">${u.plan === 'pro' ? 'Quitar Pro' : 'Dar Pro'}</button><button class="btn sm ghost" data-bn="${esc(u.email)}|${u.banned ? 0 : 1}">${u.banned ? 'Reactivar' : 'Suspender'}</button></div></div>`).join('')}</div>`;
    } catch (e) { B.innerHTML = `<div class="hint warn">No se pudo cargar: ${esc(e.message)}<br>Revisa que ejecutaste <b>supabase/admin.sql</b> con tu correo.</div>`; }
  };
  m.el.addEventListener('click', async e => {
    const d = e.target.closest('[data-d]'); if (d) { days = +d.dataset.d; load(); return; }
    const p = e.target.closest('[data-pl]'); if (p) { const [em, pl] = p.dataset.pl.split('|'); try { await adRpc('admin_set_plan', { p_email: em, p_plan: pl }); toast('Plan actualizado', 'ok'); load(); } catch (x) { toast(x.message, 'err'); } return; }
    const b = e.target.closest('[data-bn]'); if (b) { const [em, on] = b.dataset.bn.split('|'); if (+on && !(await confirmDlg('Suspender cuenta', 'No podrá entrar hasta que la reactives. ¿Seguro?', 'Suspender', true))) return; try { await adRpc('admin_ban', { p_email: em, p_on: !!+on }); toast(+on ? 'Cuenta suspendida' : 'Cuenta reactivada', 'ok'); load(); } catch (x) { toast(x.message, 'err'); } }
  });
  load();
};

/* botón en «Mi cuenta», solo si eres administrador */
const _adAcct = ACT.acct;
ACT.acct = function () {
  const r = _adAcct.apply(this, arguments);
  adIsAdmin().then(ok => { const B = ok && document.getElementById('acBody'); if (!B || B.querySelector('[data-adm]')) return; const b = document.createElement('button'); b.className = 'btn block'; b.style.marginTop = '12px'; b.dataset.adm = '1'; b.textContent = '🛠️ Panel de administración'; b.onclick = () => ACT.adminOpen(); B.prepend(b); });
  return r;
};
