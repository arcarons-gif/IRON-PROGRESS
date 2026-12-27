/* i18n.js — idioma de la interfaz (español por defecto; inglés en beta, parcial). Traduce el texto fijo de la interfaz; tus datos (alimentos, notas, nombres) no se tocan. */
(() => {
  const lang = () => (S && S.settings && S.settings.lang) || 'es';
  const SKIP = 'script,style,textarea,input,select,[contenteditable],[data-noi18n]';
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const PRE = /^([^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ¿¡«]*)(.*?)\s*$/s;
  function tr(raw) {
    const D = window.I18N_EN; if (!D) return null; const t = norm(raw); if (!t) return null;
    if (D[t]) return D[t];
    const m = PRE.exec(t); if (!m) return null; const rest = m[2];
    if (D[rest]) return m[1] + D[rest];
    const c = /^(.*?)([:.…]+)$/.exec(rest); if (c && D[c[1]]) return m[1] + D[c[1]] + c[2];
    for (const [re, to] of (window.I18N_PAT || [])) { if (re.test(rest)) return m[1] + rest.replace(re, (...a) => to.replace(/\$(\d)/g, (_, i) => D[a[i]] || a[i])); }
    const dm = /^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo) (\d+)$/.exec(rest); if (dm) return m[1] + D[dm[1]] + ' ' + dm[2];
    let o = rest, ch = false; for (const [re, to] of (window.I18N_TOK || [])) { if (re.test(o)) { o = o.replace(new RegExp(re.source, 'g'), to); ch = true; } }
    return ch ? m[1] + o : null;
  }
  const walkNodes = root => { const out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement && !n.parentElement.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT }); let n; while ((n = w.nextNode())) out.push(n); return out; };
  let obs = null, tm = null, busy = false;
  function apply() {
    if (lang() !== 'en' || !window.I18N_EN) return; busy = true;
    try {
      walkNodes(document.body).forEach(n => { const v = n.nodeValue, r = tr(v); if (r) { const lead = /^\s*/.exec(v)[0], trail = /\s*$/.exec(v)[0]; n.nodeValue = lead + r + trail; } });
      document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e => ['placeholder', 'aria-label', 'title'].forEach(a => { const v = e.getAttribute(a); if (v) { const r = tr(v); if (r) e.setAttribute(a, r); } }));
    } finally { if (obs) obs.takeRecords(); busy = false; }
  }
  const later = () => { if (busy || lang() !== 'en') return; clearTimeout(tm); tm = setTimeout(apply, 25); };
  function start() { if (obs) return; obs = new MutationObserver(later); obs.observe(document.body, { childList: true, subtree: true, characterData: true }); }
  function setLang(l) {
    S.settings.lang = l; try { Store.touch('core'); } catch (e) { }
    document.documentElement.lang = l; if (l === 'en') start(); render(true); if (l === 'en') apply();
  }
  ACT.setLang = el => setLang(el.dataset.l === 'en' ? 'en' : 'es');
  const _pf = V.profile;
  V.profile = function () {
    const h = _pf.apply(this, arguments), en = lang() === 'en';
    const card = `<div class="card"><div class="ctitle"><h4>🌐 Idioma</h4></div><div class="seg"><button class="${en ? '' : 'on'}" data-act="setLang" data-l="es">Español</button><button class="${en ? 'on' : ''}" data-act="setLang" data-l="en">English (beta)</button></div><div class="small faint" style="margin-top:6px">${en ? 'Partial translation: menus, buttons and main screens. Your own data is never translated.' : 'Traducción parcial: menús, botones y pantallas principales. Tus datos no se traducen.'}</div></div>`;
    const i = h.lastIndexOf('</div>'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i);
  };
  window.addEventListener('load', () => setTimeout(() => { if (lang() === 'en') { document.documentElement.lang = 'en'; start(); apply(); } }, 400));
  window.I18N = { tr, apply };
})();
