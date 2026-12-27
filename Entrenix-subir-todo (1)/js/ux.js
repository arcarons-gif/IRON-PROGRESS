/* ux.js — botón «Ocultar teclado» siempre disponible y menú inferior ocultable */
(function () {
  const nav = document.getElementById('nav'); if (!nav) return;
  let hidden = false; try { hidden = localStorage.getItem('ip_navhidden') === '1'; } catch (e) { }
  const tg = document.createElement('button'); tg.id = 'navtoggle'; nav.insertAdjacentElement('afterend', tg);
  const kb = document.createElement('button'); kb.id = 'kbbtn'; kb.type = 'button'; kb.textContent = 'Ocultar teclado ✓'; document.body.appendChild(kb);
  const paint = () => { document.body.classList.toggle('nav-hidden', hidden); tg.textContent = hidden ? '☰ Menú' : '▾ Ocultar menú'; tg.setAttribute('aria-label', hidden ? 'Mostrar el menú' : 'Ocultar el menú'); try { localStorage.setItem('ip_navhidden', hidden ? '1' : '0'); } catch (e) { } };
  tg.addEventListener('click', () => { hidden = !hidden; paint(); }); paint();
  const isField = t => t && t.matches && t.matches('textarea,select,input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]):not([type=submit]):not([type=range])');
  const place = () => { const vv = window.visualViewport; const off = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0; kb.style.bottom = (off + 12) + 'px'; const r = document.documentElement.style; r.setProperty('--kb', (off > 80 ? off : 0) + 'px'); r.setProperty('--vvh', (vv && off > 80 ? vv.height : window.innerHeight) + 'px'); };
  const open = t => { document.body.classList.add('kb-open'); place(); setTimeout(() => { place(); try { const sh = t.closest('.sheet'); if (sh) { const dy = t.getBoundingClientRect().top - sh.getBoundingClientRect().top - 56; sh.scrollTo({ top: sh.scrollTop + dy, behavior: 'smooth' }); } else t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { } }, 320); };
  const close = () => document.body.classList.remove('kb-open');
  let _it = 0; document.addEventListener('input', e => { const t = e.target; if (!isField(t) || !t.closest) return; const sh = t.closest('.sheet'); if (!sh || !document.body.classList.contains('kb-open')) return; clearTimeout(_it); _it = setTimeout(() => { try { const top = t.getBoundingClientRect().top - sh.getBoundingClientRect().top; if (top > 90 || top < 0) sh.scrollTo({ top: sh.scrollTop + top - 56, behavior: 'smooth' }); } catch (x) { } }, 280); });
  document.addEventListener('focusin', e => { if (isField(e.target)) open(e.target); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!isField(document.activeElement)) close(); }, 60));
  kb.addEventListener('pointerdown', e => e.preventDefault());
  kb.addEventListener('click', () => { const a = document.activeElement; if (a && a.blur) a.blur(); close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('input[data-inp]')) e.target.blur(); });
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', place); window.visualViewport.addEventListener('scroll', place); }
})();
