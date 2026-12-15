/* v-sync.js — cuentas y sincronización con Supabase (REST, sin librerías) */
/* dentro de Claude el navegador bloquea las conexiones a otras webs: mensaje claro en vez de «Failed to fetch» */
(() => { const f0 = window.fetch.bind(window); window.fetch = async (...a) => { try { return await f0(...a); } catch (e) { if (e instanceof TypeError) { const inC = !!(window.claude && window.claude.use); const x = new Error(inC ? 'Esta versión, abierta dentro de Claude, no puede conectarse a internet. Usa la versión de GitHub Pages para esta función.' : 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.'); x.cause = e; throw x; } throw e; } }; })();
const SBX = { mem: {} };
const sbLS = { get(k) { try { const v = localStorage.getItem(k); return v == null ? SBX.mem[k] || null : v; } catch (e) { return SBX.mem[k] || null; } }, set(k, v) { SBX.mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { } }, del(k) { delete SBX.mem[k]; try { localStorage.removeItem(k); } catch (e) { } } };
const sbCfg = () => { const c = window.IRON_CLOUD || {}; let l = {}; try { l = JSON.parse(sbLS.get('iron_cloud_cfg') || '{}'); } catch (e) { } return { url: String(l.url || c.url || '').replace(/\/+$/, ''), anon: String(l.anon || c.anon || '') }; };
const sbOk = () => { const c = sbCfg(); return !!(c.url && c.anon); };
const sbSess = () => { try { return JSON.parse(sbLS.get('iron_sb_sess') || 'null'); } catch (e) { return null; } };
const sbSave = r => { if (!r || !r.access_token) return null; const s = { access_token: r.access_token, refresh_token: r.refresh_token, exp: Date.now() + (r.expires_in || 3600) * 1000, user: r.user || (sbSess() || {}).user }; sbLS.set('iron_sb_sess', JSON.stringify(s)); return s; };
async function sbReq(path, { method = 'GET', body, auth = true, headers = {} } = {}) {
  const c = sbCfg(); let tok = c.anon;
  if (auth) { const t = await sbToken(); if (!t) throw new Error('Sesión caducada: vuelve a entrar'); tok = t; }
  const r = await fetch(c.url + path, { method, headers: { apikey: c.anon, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { }
  if (!r.ok) { const m = (j && (j.msg || j.error_description || j.message || j.error)) || ('Error ' + r.status); const e = new Error(sbEs(m)); e.status = r.status; throw e; }
  return j;
}
const sbEs = m => /invalid login/i.test(m) ? 'Correo o contraseña incorrectos' : /already registered|already been registered/i.test(m) ? 'Ese correo ya tiene cuenta: entra con él' : /email not confirmed/i.test(m) ? 'Confirma primero tu correo (te enviamos un enlace)' : /password.*(short|least|weak)/i.test(m) ? 'La contraseña es demasiado corta o débil (mínimo 8 caracteres)' : /rate limit|too many/i.test(m) ? 'Demasiados intentos: espera unos minutos' : m;
async function sbToken() {
  const s = sbSess(); if (!s) return null; if (s.exp - Date.now() > 60000) return s.access_token;
  try { const c = sbCfg(), r = await fetch(c.url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: c.anon, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) }); if (!r.ok) { if (r.status === 400 || r.status === 401) sbLS.del('iron_sb_sess'); return null; } const n = sbSave(await r.json()); return n && n.access_token; } catch (e) { return s.exp > Date.now() ? s.access_token : null; }
}
const sbRedir = () => /^https:/.test(location.href) && !(window.claude && window.claude.use) ? '?redirect_to=' + encodeURIComponent(location.href.split('#')[0].split('?')[0]) : '';
async function sbSignUp(email, pw) { const r = await sbReq('/auth/v1/signup' + sbRedir(), { method: 'POST', auth: false, body: { email, password: pw, data: { consent_health: new Date().toISOString(), consent_version: '2026-12', terms_accepted: new Date().toISOString(), age14: true, onboard: 'pending' } } }); if (r && r.access_token) { sbSave(r); return 'ok'; } return 'confirm'; }
async function sbSignIn(email, pw) { sbSave(await sbReq('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email, password: pw } })); return 'ok'; }
const sbRecover = email => sbReq('/auth/v1/recover' + sbRedir(), { method: 'POST', auth: false, body: { email } });
/* ---- almacenamiento: mismo contrato que la nube de Claude ---- */
const _ciSB = cloudInit, _craSB = cloudReadAll, _cwSB = cloudWrite;
cloudInit = async function () {
  if (sbOk() && sbSess()) { try { const t = await sbToken(); if (!t) { Cloud.state = 'error'; Cloud.msg = 'Sesión caducada: entra de nuevo en Perfil'; Cloud.backend = 'sb'; return false; } Cloud.uid = sbSess().user.id; Cloud.db = { collection: () => ({ doc: n => ({ delete: () => sbReq('/rest/v1/user_data?key=eq.' + encodeURIComponent(n), { method: 'DELETE' }) }) }) }; Cloud.state = 'ok'; Cloud.msg = 'Sincronización activa (tu cuenta)'; Cloud.backend = 'sb'; return true; } catch (e) { Cloud.state = 'error'; Cloud.msg = e.message; return false; } }
  Cloud.backend = 'claude'; return _ciSB.apply(this, arguments);
};
cloudReadAll = async function () { if (Cloud.backend !== 'sb') return _craSB.apply(this, arguments); const rows = await sbReq('/rest/v1/user_data?select=key,data,ts'), out = {}; (rows || []).forEach(r => { out[r.key] = { ts: Number(r.ts) || 0, data: r.data }; }); return out; };
cloudWrite = async function (name, rec) { if (Cloud.backend !== 'sb') return _cwSB.apply(this, arguments); await sbReq('/rest/v1/user_data?on_conflict=user_id,key', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: [{ key: name, data: rec.data, ts: rec.ts }] }); };
const sbChoice = () => new Promise(res => { const m = openSheet(`<h2>Datos en la nube y en este dispositivo</h2><p class="muted">Tu cuenta ya tiene datos y este dispositivo también. ¿Cuáles quieres conservar? Lo que no elijas se sobrescribe.</p><button class="btn primary block" data-c="pull">Usar los de la nube</button><div class="sp8"></div><button class="btn block" data-c="push">Subir los de este dispositivo</button><div class="sp8"></div><button class="btn ghost block" data-c="">Decidir más tarde</button>`); let done = false; m.el.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; done = true; m.close(); res(b.dataset.c || null); }); });
/* ---- primer enlace de un dispositivo con la cuenta ---- */
async function sbFirstSync() {
  if (!(await cloudInit())) return;
  const remote = await cloudReadAll(), has = !!remote.core, names = allShardNames();
  const local = (S.sessions.length || Object.keys(S.food).length || S.settings.setupDone || S.settings.gustosDone || S.body.length > 1);
  let mode = 'merge';
  if (!has) mode = 'push';
  else if (!local) mode = 'pull';
  else { mode = await sbChoice(); if (!mode) return; }
  if (mode === 'pull') names.forEach(n => { Store.localTs[n] = 0; });
  if (mode === 'push') { names.forEach(n => { Store.localTs[n] = Date.now(); Store.cloudDirty.add(n); }); Object.keys(remote).forEach(n => { if (!names.includes(n)) Store.cloudDirty.add(n); }); }
  const ch = await Store.sync(); if (mode === 'push') await Store.flushCloud(); sbLS.set('iron_sb_first', sbSess().user.id); if (ch) render();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && sbOk() && sbSess() && sbLS.get('iron_sb_first')) Store.sync().then(c => { if (c) render(); }).catch(() => { }); });
/* ---- pantallas ---- */
const sbWhen = t => t ? new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '—';
ACT.sbCfg = async () => { const c = sbCfg(); const r = await formDlg({ title: 'Configurar servidor', note: 'Pega la Project URL y la clave «anon public» de tu proyecto de Supabase. No pegues nunca la clave service_role.', fields: [{ name: 'url', label: 'Project URL', value: c.url, placeholder: 'https://xxxx.supabase.co' }, { name: 'anon', label: 'Clave anon public', value: c.anon }] }); if (!r) return; const url = String(r.url || '').trim(); if (url && !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url)) { toast('La URL debe ser tipo https://xxxx.supabase.co', 'err'); return; } if (/service_role/i.test(String(r.anon))) { toast('Esa parece la clave service_role: usa la anon', 'err'); return; } sbLS.set('iron_cloud_cfg', JSON.stringify({ url, anon: String(r.anon || '').trim() })); toast('Servidor guardado', 'ok'); render(); };
ACT.sbAuth = () => {
  const m = openSheet(`<h2>☁️ Tu cuenta</h2><p class="muted small">Guarda tus datos en la nube y úsalos en todos tus dispositivos. Las fotos de progreso se quedan en este dispositivo.</p><div class="field"><label>Correo</label><input id="sbE" type="email" autocomplete="email" inputmode="email"></div><div class="field"><label>Contraseña (mínimo 8 caracteres)</label><input id="sbP" type="password" autocomplete="current-password"></div><div class="field chk"><input type="checkbox" id="sbC"><label for="sbC">Doy mi consentimiento expreso para guardar mis datos de salud (peso, composición corporal, lesiones, alergias) en la nube para sincronizarlos. Puedo retirarlo y borrar mi cuenta cuando quiera.</label></div><div id="sbM" class="small"></div><div class="row wrap" style="gap:8px;margin-top:8px"><button class="btn primary grow" data-m="in">Entrar</button><button class="btn grow" data-m="up">Crear cuenta</button></div><button class="btn ghost block" style="margin-top:6px" data-m="rec">Olvidé mi contraseña</button>`);
  const say = (t, bad) => { m.el.querySelector('#sbM').innerHTML = `<div class="hint ${bad ? 'warn' : ''}">${esc(t)}</div>`; };
  m.el.addEventListener('click', async e => {
    const b = e.target.closest('[data-m]'); if (!b) return; const em = m.el.querySelector('#sbE').value.trim(), pw = m.el.querySelector('#sbP').value, k = b.dataset.m;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return say('Escribe un correo válido', 1);
    try {
      if (k === 'rec') { await sbRecover(em); return say('Si el correo existe, te hemos enviado un enlace para cambiar la contraseña.'); }
      if (pw.length < 8) return say('La contraseña debe tener al menos 8 caracteres', 1);
      if (k === 'up') { if (!m.el.querySelector('#sbC').checked) return say('Para crear la cuenta hace falta tu consentimiento', 1); const r = await sbSignUp(em, pw); if (r === 'confirm') return say('Cuenta creada. Confirma tu correo con el enlace que te hemos enviado y luego pulsa Entrar.'); }
      else await sbSignIn(em, pw);
      m.close(); toast('Sesión iniciada', 'ok'); await sbFirstSync(); render();
    } catch (x) { say(x.message || 'No se pudo conectar', 1); }
  });
};
ACT.sbNow = async () => { toast('Sincronizando…'); try { const ch = await Store.sync(); await Store.flushCloud(); toast(Cloud.state === 'ok' ? 'Sincronizado' : Cloud.msg, Cloud.state === 'ok' ? 'ok' : 'err'); if (ch) render(); else render(); } catch (e) { toast(e.message, 'err'); } };
ACT.sbOut = async () => { if (!(await confirmDlg('Cerrar sesión', 'Tus datos siguen en este dispositivo y en la nube. Dejará de sincronizar hasta que vuelvas a entrar.', 'Cerrar sesión'))) return; await Store.flushCloud(); sbLS.del('iron_sb_sess'); sbLS.del('iron_sb_first'); Cloud.state = 'off'; Cloud.backend = null; Cloud.msg = 'Sesión cerrada'; render(); };
ACT.sbDel = async () => {
  if (!(await confirmDlg('Borrar mi cuenta', 'Se borran tu cuenta y TODOS tus datos de la nube, sin posibilidad de recuperarlos. Los datos de este dispositivo no se tocan: haz antes una copia si quieres.', 'Borrar cuenta', true))) return;
  try { await sbReq('/rest/v1/rpc/delete_my_account', { method: 'POST', body: {} }); } catch (e) { toast('No se pudo borrar: ' + e.message, 'err'); return; }
  sbLS.del('iron_sb_sess'); sbLS.del('iron_sb_first'); Cloud.state = 'off'; Cloud.backend = null; toast('Cuenta borrada', 'ok'); render();
};
function sbCard() {
  const s = sbSess(), ok = sbOk();
  let b;
  if (!ok) b = `<p class="muted small">Aún no hay servidor configurado. Cuando lo tengas, podrás crear tu cuenta aquí.</p><button class="btn block" data-act="sbCfg">Configurar servidor</button>`;
  else if (!s) b = `<p class="muted small">Entra o crea una cuenta para guardar tus datos en la nube y usarlos en varios dispositivos.</p><button class="btn primary block" data-act="sbAuth">Entrar o crear cuenta</button><button class="btn ghost block" style="margin-top:6px" data-act="sbCfg">Cambiar servidor</button>`;
  else b = `<div class="kv"><span>Cuenta</span><b>${esc((s.user || {}).email || '')}</b></div><div class="kv"><span>Estado</span><span>${Cloud.backend === 'sb' && Cloud.state === 'ok' ? '✅ Sincronizado ' + sbWhen(Cloud.last) : '⚠️ ' + esc(Cloud.msg || 'Sin conexión')}</span></div><div class="row wrap" style="gap:8px;margin-top:8px"><button class="btn grow" data-act="sbNow">Sincronizar ahora</button><button class="btn grow" data-act="sbOut">Cerrar sesión</button></div><button class="btn ghost block danger" style="margin-top:6px" data-act="sbDel">Borrar mi cuenta y mis datos</button>`;
  return `<div class="card"><div class="ctitle"><h4>☁️ Cuenta y sincronización</h4></div>${b}</div>`;
}
const _vProfSB = V.profile;
V.profile = function () { const h = _vProfSB.apply(this, arguments), i = h.indexOf('<div class="card'); return i >= 0 ? h.slice(0, i) + sbCard() + h.slice(i) : h + sbCard(); };
