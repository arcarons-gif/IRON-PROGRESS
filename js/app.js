/* app.js — arranque, navegación y renderizado */
function applyTheme() {
  const t = (S && S.profile.theme) || 'dark'; document.documentElement.dataset.theme = t;
  const mc = document.querySelector('meta[name=theme-color]'); if (mc) mc.content = t === 'light' ? '#f3f4f2' : '#0a0a0b';
}
function backHead(title, sub = '', right = '') {
  return `<div class="head"><div class="row" style="gap:10px;min-width:0"><button class="ibtn" data-act="back" aria-label="Volver">${icon('chevl')}</button><div style="min-width:0"><div class="sub">${sub}</div><h2 style="line-height:1.05">${esc(title)}</h2></div></div>${right}</div>`;
}
function navTo(page) { if (UI.page) UI.stack.push(UI.page); UI.page = page; render(true); }
function back() { UI.page = UI.stack.pop() || null; render(true); }
ACT.back = () => back();

const NAV = [['home', 'Inicio', 'home'], ['train', 'Entreno', 'dumbbell'], ['nutri', 'Nutrición', 'food'], ['prog', 'Progreso', 'chart'], ['profile', 'Perfil', 'user']];
function renderNav() {
  $('#nav').innerHTML = `<div class="bar-nav" role="navigation" aria-label="Principal">${NAV.map(n => `<button class="${UI.tab === n[0] ? 'on' : ''}" data-act="tab" data-t="${n[0]}" aria-label="${n[1]}" ${UI.tab === n[0] ? 'aria-current="page"' : ''}>${icon(n[2])}<span>${n[1]}</span></button>`).join('')}</div>`;
}
let _rendering = false;
function render(reset) {
  if (!S || _rendering) return; _rendering = true;
  const y = window.scrollY, app = $('#app'), nav = $('#nav');
  try {
    if (UI.live && S.active) { app.className = 'live'; nav.classList.add('hide'); app.innerHTML = V.live(); startLiveTick(); }
    else {
      UI.live = false; app.className = ''; nav.classList.remove('hide');
      const fn = UI.page ? V[UI.page.name] : V[{ home: 'home', train: 'train', nutri: 'nutri', prog: 'prog', profile: 'profile' }[UI.tab]];
      app.innerHTML = fn(UI.page || {}); renderNav();
    }
  } catch (e) {
    console.error(e); app.innerHTML = `<div class="card"><h3>Algo ha fallado</h3><p class="muted">Tus datos están a salvo. Detalle técnico:</p><pre style="white-space:pre-wrap;font-size:11px">${esc(e && e.stack || e)}</pre><button class="btn block" data-act="errHome">Volver al inicio</button></div>`;
  }
  window.scrollTo(0, reset ? 0 : y); _rendering = false;
  hydratePhotos().catch(() => { });
}
ACT.errHome = () => { UI.page = null; UI.stack = []; UI.tab = 'home'; UI.live = false; render(true); };
function reportErr(e) { console.error(e); toast('Error: ' + (e && e.message || e), 'err'); }

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return; const f = ACT[el.dataset.act]; if (!f) return;
  if (el.tagName === 'A') e.preventDefault();
  try { const r = f(el, e); if (r && r.catch) r.catch(reportErr); } catch (err) { reportErr(err); }
});
document.addEventListener('change', e => { const el = e.target.closest('[data-chg]'); if (!el) return; const f = CHG[el.dataset.chg]; if (f) { try { f(el, e); } catch (err) { reportErr(err); } } });
document.addEventListener('input', e => { const el = e.target.closest('[data-inp]'); if (el && INP[el.dataset.inp]) INP[el.dataset.inp](el, e); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && _modalStack.length) _modalStack[_modalStack.length - 1].close(); });
window.addEventListener('error', e => { try { toast('Error: ' + e.message, 'err'); } catch (x) { } });
window.addEventListener('unhandledrejection', e => { console.error(e.reason); });
const flush = () => { try { Store.flushNow(); Store.flushCloud(); } catch (e) { } };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); else if (S && S.active && UI.live) { liveTick(); } });
window.addEventListener('pagehide', flush);

(async function init() {
  try { await Store.load(); }
  catch (e) { console.error(e); S = defaultState(); applyExData(); S.profile.initDone = true; S.profile.programStart = today(); S.body.push({ id: uid(), date: today(), weight: 65, src: 'inicial' }); }
  applyTheme(); UI.nDate = today();
  UI.live = false; /* siempre abre en el panel general; la sesión en curso se reanuda desde Inicio */
  render(true);
  const boot = $('#boot'); boot.style.opacity = 0; setTimeout(() => boot.remove(), 350);
  try { if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
  Store.sync().then(changed => { if (changed) { applyTheme(); if (S.active && !UI.live) UI.live = false; render(); toast('Datos sincronizados con tu cuenta', 'ok'); } else if (UI.tab === 'profile') render(); }).catch(e => console.warn('sync', e));
})();
