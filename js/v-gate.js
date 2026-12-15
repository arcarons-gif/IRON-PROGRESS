/* v-gate.js — pantalla inicial de acceso (entrar / crear cuenta / continuar sin cuenta) */
let _gateEl = null;
const gateNeeded = () => sbOk() && !sbSess() && !sbLS.get('iron_gate_skip') && !(window.claude && window.claude.use && !window.__gateTest);
function gateClose() { if (_gateEl) { _gateEl.remove(); _gateEl = null; } }
function gateOpen() {
  if (_gateEl) return; _obShown = true;
  const d = document.createElement('div'); _gateEl = d; d.id = 'gate';
  d.style.cssText = 'position:fixed;inset:0;z-index:9000;background:var(--bg,#0b0b0c);color:var(--text,#fff);overflow:auto;padding:max(28px,env(safe-area-inset-top)) 22px 28px;display:flex;flex-direction:column;justify-content:center';
  let mode = 'in';
  const draw = () => {
    d.innerHTML = `<div style="max-width:380px;width:100%;margin:0 auto"><div style="margin-bottom:14px">${typeof brandLogo === 'function' ? brandLogo(96, false) : ''}</div><div class="small muted" style="letter-spacing:.14em">TU ENTRENADOR Y NUTRICIONISTA</div><h1 style="font-size:40px;margin:4px 0 6px">IRON PROGRESS</h1><p class="muted" style="margin-bottom:16px">Entra para guardar tus datos en la nube y usarlos en todos tus dispositivos.</p>
    <div class="row" style="gap:6px;margin-bottom:12px"><button class="chip ${mode === 'in' ? 'on' : ''}" data-g="in" style="flex:1">Entrar</button><button class="chip ${mode === 'up' ? 'on' : ''}" data-g="up" style="flex:1">Crear cuenta</button></div>
    <div class="field"><label>Correo</label><input id="gE" type="email" autocomplete="email" inputmode="email"></div>
    <div class="field"><label>Contraseña${mode === 'up' ? ' (mínimo 8 caracteres)' : ''}</label><input id="gP" type="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}"></div>
    ${mode === 'up' ? '<div class="field chk"><input type="checkbox" id="gC"><label for="gC">Doy mi consentimiento expreso para tratar mis datos de salud (peso, medidas, lesiones, alergias) y guardarlos en la nube, según la <a href="#" data-lg="privacy">Política de privacidad</a>. Puedo retirarlo y borrar mi cuenta cuando quiera.</label></div><div class="field chk"><input type="checkbox" id="gA"><label for="gA">Tengo 14 años o más y acepto los <a href="#" data-lg="terms">Términos de uso</a> y el <a href="#" data-lg="health">Aviso de salud</a>.</label></div>' : ''}
    <div id="gM" class="small"></div>
    <button class="btn primary block" style="margin-top:10px" data-g="go">${mode === 'in' ? 'Entrar' : 'Crear cuenta'}</button>
    ${mode === 'in' ? '<button class="btn ghost block" style="margin-top:6px" data-g="rec">Olvidé mi contraseña</button>' : ''}
    <button class="btn ghost block" style="margin-top:14px" data-g="skip">Continuar sin cuenta</button><div class="small faint" style="text-align:center;margin-top:4px">Sin cuenta, tus datos se quedan solo en este dispositivo.</div><div style="margin-top:12px">${typeof lgLinks === 'function' ? lgLinks() : ''}</div></div>`;
  };
  const say = (t, bad) => { const m = d.querySelector('#gM'); if (m) m.innerHTML = `<div class="hint ${bad ? 'warn' : ''}">${esc(t)}</div>`; };
  const finish = async () => { gateClose(); await sbFirstSync().catch(() => { }); render(); };
  draw();
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target.id === 'gE' || e.target.id === 'gP')) { e.preventDefault(); d.querySelector('[data-g="go"]').click(); } });
  d.addEventListener('click', async e => {
    const b = e.target.closest('[data-g]'); if (!b) return; const k = b.dataset.g;
    if (k === 'in' || k === 'up') { mode = k; draw(); return; }
    if (k === 'skip') { sbLS.set('iron_gate_skip', '1'); gateClose(); render(); if (!S.settings.setupDone && !S.sessions.length && !Object.keys(S.food).length && !S.settings.gustosDone) void 0; return; }
    const em = d.querySelector('#gE').value.trim(), pw = d.querySelector('#gP').value;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return say('Escribe un correo válido', 1);
    try {
      if (k === 'rec') { await sbRecover(em); return say('Si el correo existe, te hemos enviado un enlace para cambiar la contraseña.'); }
      if (pw.length < 8) return say('La contraseña debe tener al menos 8 caracteres', 1);
      b.disabled = true;
      if (mode === 'up') { if (!d.querySelector('#gC').checked || !d.querySelector('#gA').checked) { b.disabled = false; return say('Para crear la cuenta hace falta aceptar las dos casillas', 1); } const r = await sbSignUp(em, pw); if (r === 'confirm') { b.disabled = false; mode = 'in'; draw(); d.querySelector('#gE').value = em; return say('Cuenta creada. Confirma tu correo con el enlace que te hemos enviado y luego pulsa Entrar.'); } }
      else await sbSignIn(em, pw);
      await finish();
    } catch (x) { b.disabled = false; say(x.message || 'No se pudo conectar', 1); }
  });
  document.body.appendChild(d);
}
const _renderGate = render;
render = function () { const g = !!(S && gateNeeded()); if (g) _obShown = true; const r = _renderGate.apply(this, arguments); if (g) gateOpen(); return r; };
const _sbOutG = ACT.sbOut; ACT.sbOut = async function () { await _sbOutG.apply(this, arguments); if (!sbSess()) { sbLS.del('iron_gate_skip'); render(); } };

/* cuestionario obligatorio solo para cuentas recién creadas (marca en la cuenta: onboard=pending) */
const obPending = () => { const s = sbSess(); return !!(s && s.user && s.user.user_metadata && s.user.user_metadata.onboard === 'pending'); };
const _renderOBG = render;
render = function () { const r = _renderOBG.apply(this, arguments); try { if (S && sbOk() && obPending() && !S.settings.setupDone && !gateNeeded() && !document.querySelector('#obBody')) setTimeout(() => { if (!document.querySelector('#obBody') && obPending() && !S.settings.setupDone) obOpen(true); }, 60); } catch (e) { } return r; };
const _oaG = obApply;
obApply = function () { const r = _oaG.apply(this, arguments); if (obPending()) { try { const s = sbSess(); s.user.user_metadata.onboard = 'done'; sbLS.set('iron_sb_sess', JSON.stringify(s)); sbReq('/auth/v1/user', { method: 'PUT', body: { data: { onboard: 'done' } } }).catch(() => { }); } catch (e) { } } return r; };
