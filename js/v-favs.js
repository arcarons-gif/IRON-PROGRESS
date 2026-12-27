/* v-favs.js — alimentos favoritos y «más usados» para anotar en dos toques */
(() => {
  const favs = () => S.settings.favFoods || (S.settings.favFoods = []);
  const key = f => (f.id || '') + '|' + f.n;
  const fromEntry = e => ({ id: e.fid, n: e.name, k: e.per.k, p: e.per.p, c: e.per.c, f: e.per.f, ...(e.per.mic ? { mic: e.per.mic } : {}), ...(e.off ? { _off: true } : {}) });
  function frequent() {
    const from = addDays(today(), -60), m = {};
    Object.keys(S.food || {}).filter(d => d >= from).forEach(d => (S.food[d] || []).forEach(e => { if (!e.per || !e.name) return; const k = (e.fid || '') + '|' + e.name; (m[k] = m[k] || { n: 0, g: e.g, food: fromEntry(e) }).n++; m[k].g = e.g; }));
    return Object.values(m).sort((a, b) => b.n - a.n).slice(0, 10);
  }
  const lastG = f => { const d = Object.keys(S.food || {}).sort().reverse(); for (const x of d) { const e = (S.food[x] || []).find(y => y.name === f.n); if (e) return e.g; } return null; };
  async function logIt(f) {
    if (!(await flagCheck(f))) return false;
    const g = await askGrams(f, lastG(f) || undefined); if (!g) return false;
    const d = cDay(), meal = mealNow(); const isOff = !!f._off || String(f.id || '').startsWith('off'); const clean = { ...f }; delete clean._off;
    logFood(d, meal, clean, g, isOff); toast('Añadido a ' + mealName(meal).toLowerCase(), 'ok'); render(); return true;
  }
  ACT.favOpen = () => {
    const F = favs(), isFav = f => F.some(x => key(x) === key(f)), fq = frequent().filter(x => !isFav(x.food));
    const row = (f, i, kind) => `<div class="li" style="align-items:center"><button class="grow" data-add="${kind}${i}" style="all:unset;flex:1;cursor:pointer"><div class="t">${esc(f.n)}</div><div class="s">${kcalFmt(f.k)} kcal · P ${nf(f.p, 1)} · C ${nf(f.c, 1)} · G ${nf(f.f, 1)} /100 g</div></button><button class="ibtn sm" data-${kind === 'f' ? 'unfav' : 'fav'}="${i}" aria-label="${kind === 'f' ? 'Quitar de favoritos' : 'Marcar como favorito'}">${kind === 'f' ? '⭐' : '☆'}</button></div>`;
    const m = openSheet(`<h2>⭐ Favoritos</h2>${F.length ? `<div class="list">${F.map((f, i) => row(f, i, 'f')).join('')}</div>` : '<div class="small muted" style="margin-bottom:8px">Aún no tienes favoritos. Marca con ☆ los que más comes, o añade uno nuevo.</div>'}
    <button class="btn block" data-new style="margin:10px 0">＋ Añadir un favorito</button>
    ${fq.length ? `<h4 style="margin:12px 0 6px">Los que más usas</h4><div class="list">${fq.map((x, i) => row(x.food, i, 'q')).join('')}</div>` : ''}`);
    const refresh = () => { m.close(); ACT.favOpen(); };
    m.el.addEventListener('click', async ev => {
      const a = ev.target.closest('[data-add]'), fv = ev.target.closest('[data-fav]'), uf = ev.target.closest('[data-unfav]'), nw = ev.target.closest('[data-new]');
      if (uf) { F.splice(+uf.dataset.unfav, 1); Store.touch('core'); return refresh(); }
      if (fv) { F.push(fq[+fv.dataset.fav].food); Store.touch('core'); return refresh(); }
      if (nw) { m.close(); pickFood(f => { if (f && !F.some(x => key(x) === key(f))) { F.push({ id: f.id, n: f.n, k: f.k, p: f.p, c: f.c, f: f.f, ...(f.mic ? { mic: f.mic } : {}), ...(f.unit ? { unit: f.unit } : {}) }); Store.touch('core'); toast('Favorito añadido', 'ok'); } ACT.favOpen(); }); return; }
      if (a) { const t = a.dataset.add, i = +t.slice(1), f = t[0] === 'f' ? F[i] : fq[i].food; m.close(); await logIt(f); }
    });
  };
  const _en = ACT.eatNow;
  ACT.eatNow = function () {
    const r = _en.apply(this, arguments);
    try {
      const sh = [...document.querySelectorAll('.sheet')].pop(), col = sh && sh.querySelector('.col'); if (!col) return r;
      const b = document.createElement('button'); b.className = 'btn block'; b.style.cssText = 'justify-content:flex-start;gap:12px;text-align:left'; b.dataset.favbtn = '1';
      b.innerHTML = '<span style="font-size:22px">⭐</span><span><b>Favoritos y más usados</b><span class="small faint" style="display:block;font-weight:400">Repite lo de siempre en dos toques</span></span>';
      b.addEventListener('click', e => { e.stopPropagation(); const sheetEl = b.closest('.sheet'); closeAllSheets(); ACT.favOpen(); }); col.insertBefore(b, col.children[1] || null);
    } catch (e) { }
    return r;
  };
})();
