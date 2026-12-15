/* v-pwa.js — instalar en la pantalla de inicio, accesos directos y accesibilidad básica */
const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let _bip = null; window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); _bip = e; try { render(); } catch (x) { } });
window.addEventListener('appinstalled', () => { _bip = null; try { render(); } catch (x) { } });
/* accesos directos del icono (?go=train / ?go=nutri) */
/* enlace de invitación: ?instalar abre la guía de instalación nada más entrar */
try { const q = new URLSearchParams(location.search); if (q.has('instalar') || q.has('install')) { window.__pwaAuto = true; history.replaceState(null, '', location.pathname); } } catch (e) { }
try { const g = new URLSearchParams(location.search).get('go'); if (g && ['train', 'nutri', 'prog', 'profile'].includes(g)) { UI.tab = g; history.replaceState(null, '', location.pathname); } } catch (e) { }
ACT.pwaInstall = async () => { if (_bip) { _bip.prompt(); try { await _bip.userChoice; } catch (e) { } _bip = null; render(); } else ACT.pwaHelp(); };
ACT.pwaHelp = () => {
  const ios = isIOS(), m = openSheet(`<h2>📲 Instalar IRON PROGRESS</h2><p class="muted small">Se abre a pantalla completa, con su icono, como cualquier app.</p>${ios ? `<ol style="padding-left:20px;line-height:1.7"><li>Abre esta página en <b>Safari</b> (no dentro de otra app).</li><li>Pulsa el botón <b>Compartir</b> <span style="font-size:18px">⬆️</span> (abajo, en el centro).</li><li>Baja y elige <b>«Añadir a pantalla de inicio»</b>.</li><li>Pulsa <b>Añadir</b>.</li></ol>` : `<ol style="padding-left:20px;line-height:1.7"><li>Abre esta página en <b>Chrome</b>.</li><li>Pulsa el menú <b>⋮</b> (arriba a la derecha).</li><li>Elige <b>«Instalar aplicación»</b> o <b>«Añadir a la pantalla de inicio»</b>.</li></ol>`}<button class="btn primary block" style="margin-top:10px" data-x>Entendido</button>`); m.el.querySelector('[data-x]').onclick = () => m.close();
};
ACT.pwaHide = () => { S.settings.pwaHide = true; Store.touch('core'); render(); };
const pwaShow = () => !isStandalone() && !(window.claude && window.claude.use) && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) && !S.settings.pwaHide;
const _vHomePWA = V.home;
V.home = function () { const h = _vHomePWA.apply(this, arguments); if (!pwaShow() || S.active) return h; const card = `<div class="card cohome"><div class="av" style="border-radius:12px">📲</div><div class="grow"><div style="font-weight:800">Instala la app</div><div class="small muted">Ábrela desde tu pantalla de inicio, a pantalla completa.</div></div><div style="display:flex;flex-direction:column;gap:6px"><button class="btn sm primary" data-act="pwaInstall">Instalar</button><button class="btn sm ghost" data-act="pwaHide">Ahora no</button></div></div>`; const i = h.indexOf('<div class="card hero'); return i >= 0 ? h.slice(0, i) + card + h.slice(i) : h.replace(/(<div class="screen">)/, '$1' + card); };
const _vProfPWA = V.profile;
V.profile = function () { const h = _vProfPWA.apply(this, arguments), st = isStandalone(), inClaude = !!(window.claude && window.claude.use), card = `<div class="card"><div class="ctitle"><h4>📲 Instalar la app</h4></div>${st ? '<p class="muted small">✅ Ya la tienes instalada.</p>' : inClaude ? '<p class="muted small">Para instalarla, abre la versión web de IRON PROGRESS en el navegador de tu móvil.</p>' : `<p class="muted small" style="margin-bottom:8px">Añádela a tu pantalla de inicio para abrirla como una app.</p><button class="btn block" data-act="pwaInstall">${_bip ? 'Instalar ahora' : 'Cómo instalarla'}</button>`}</div>`, i = h.indexOf('<div class="card'); return i >= 0 ? h.slice(0, i) + card + h.slice(i) : h + card; };
/* accesibilidad: foco visible, movimiento reducido y zonas táctiles */
{ const st = document.createElement('style'); st.textContent = ':focus-visible{outline:3px solid var(--lime);outline-offset:2px;border-radius:8px}@media (prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}button,.chip,.ibtn,[role=button]{touch-action:manipulation}'; document.head.appendChild(st); }

/* si viene del enlace de invitación y aún no está instalada, mostrar la guía (tras la pantalla de acceso, si la hay) */
if (window.__pwaAuto && !(window.matchMedia('(display-mode: standalone)').matches || navigator.standalone)) {
  let n = 0; const t = setInterval(() => { n++; if (n > 40) return clearInterval(t); if (document.getElementById('gate') || document.body.classList.contains('obf') || document.getElementById('overlay')?.children.length) return; clearInterval(t); try { ACT.pwaHelp(); } catch (e) { } }, 500);
}
