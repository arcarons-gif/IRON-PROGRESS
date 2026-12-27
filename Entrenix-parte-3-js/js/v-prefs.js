/* v-prefs.js — gustos de alimentos (me gusta / no me gusta) y alternativas */
const prefMap = () => S.foodPref || (S.foodPref = {});
function foodPref(id) { const v = prefMap()[id]; if (v) return v; return favs().includes(id) ? 'like' : null; }
const prefScore = id => { const v = foodPref(id); return v === 'like' ? 1 : v === 'dislike' ? -1 : 0; };
function setPref(id, v) {
  const m = prefMap(), cur = foodPref(id), nv = cur === v ? null : v;
  if (nv) m[id] = nv; else delete m[id];
  const fv = favs(), ix = fv.indexOf(id);
  if (nv === 'like' && ix < 0) fv.push(id); if (nv !== 'like' && ix >= 0) fv.splice(ix, 1);
  Store.touch('core');
}
const prefBtns = id => { const v = foodPref(id); return `<button class="ibtn sm" data-act="prefSet" data-id="${id}" data-v="like" aria-label="Me gusta" style="${v === 'like' ? 'color:var(--lime)' : ''}">${icon('heart', 'sm')}</button><button class="ibtn sm" data-act="prefSet" data-id="${id}" data-v="dislike" aria-label="No me gusta" style="${v === 'dislike' ? 'color:var(--red,#ff5d5d)' : ''}">${icon('x', 'sm')}</button>`; };
function prefMatch(f) { const k = UI.foodPrefF || 'all', v = foodPref(f.id); return k === 'all' || (k === 'like' && v === 'like') || (k === 'dislike' && v === 'dislike') || (k === 'none' && !v); }
const prefCounts = () => { let l = 0, d = 0; const base = allFoods().filter(f => !f.off && !f.home); base.forEach(f => { const v = foodPref(f.id); if (v === 'like') l++; else if (v === 'dislike') d++; }); return { l, d, n: base.length - l - d }; };

ACT.prefSet = el => {
  setPref(el.dataset.id, el.dataset.v);
  const l = $('#food-list'); if (l) { l.innerHTML = foodList(); const b = $('#pref-bar'); if (b) b.outerHTML = prefBar(); } else render();
};
ACT.prefFilter = el => { UI.foodPrefF = el.dataset.k; render(); };

function prefBar() {
  const c = prefCounts(), k = UI.foodPrefF || 'all';
  const chip = (id, label, n) => `<button class="${k === id ? 'on' : ''}" data-act="prefFilter" data-k="${id}">${label}${n != null ? ' ' + n : ''}</button>`;
  return `<div id="pref-bar"><div class="hint small" style="margin-bottom:8px">Marca con ${icon('heart', 'sm')} lo que te gusta y con ${icon('x', 'sm')} lo que no. Así te propongo alternativas a tu medida.</div><div class="seg" style="margin-bottom:8px">${chip('all', 'Todos')}${chip('like', 'Me gustan', c.l)}${chip('dislike', 'No me gustan', c.d)}${chip('none', 'Sin valorar', c.n)}</div>${c.n ? `<button class="btn sm primary" style="margin-bottom:10px" data-act="prefQuick">${icon('heart', 'sm')} Valorar rápido (${c.n} sin valorar)</button>` : ''}</div>`;
}
const _nFoods = nFoods;
nFoods = function () { return prefBar() + _nFoods(); };

/* ---- valoración rápida, uno a uno ---- */
ACT.prefQuick = () => {
  const todo = allFoods().filter(f => !f.off && !f.home && !foodPref(f.id) && !foodFlags(f).length).sort((a, b) => a.cat.localeCompare(b.cat, 'es') || a.n.localeCompare(b.n, 'es'));
  if (!todo.length) { toast('Ya has valorado todo', 'ok'); return; }
  let i = 0; const total = todo.length;
  const m = openSheet('', { sticky: true });
  const draw = () => {
    const f = todo[i];
    if (!f) { m.close(); render(); toast('Valoración terminada', 'ok'); return; }
    m.el.innerHTML = `<div class="grab"></div><div class="row sb"><span class="small muted">${i + 1} de ${total}</span><button class="ibtn sm" data-k="x" aria-label="Cerrar">${icon('x', 'sm')}</button></div><div style="text-align:center;padding:18px 0"><div class="small muted">${esc(f.cat)}</div><h2 style="margin:6px 0">${esc(f.n)}</h2><div class="small faint">${kcalFmt(f.k)} kcal · P ${nf(f.p, 0)} · C ${nf(f.c, 0)} · G ${nf(f.f, 0)} /100 g</div></div><div class="row" style="gap:10px"><button class="btn big grow danger" data-k="dislike">${icon('x')} No me gusta</button><button class="btn big grow primary" data-k="like">${icon('heart')} Me gusta</button></div><button class="btn block" style="margin-top:10px" data-k="skip">Me da igual / Saltar</button>`;
  };
  m.el.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k;
    if (k === 'x') { m.close(); render(); return; }
    if (k === 'like' || k === 'dislike') setPref(todo[i].id, k);
    i++; draw();
  });
  draw();
};

/* ---- alternativas ---- */
function mainMacro(f) { const a = { p: f.p * 4, c: f.c * 4, f: f.f * 9 }; return Object.keys(a).sort((x, y) => a[y] - a[x])[0]; }
function foodAlts(fid, g) {
  const fm = foodMapNow(), f = fm[fid]; if (!f) return [];
  const mm = mainMacro(f), tgt = f[mm] * g / 100; if (tgt <= 0) return [];
  const prof = S.profile || {};
  const cand = allFoods().filter(x => x.id !== fid && !x.off && !x.home && !foodFlags(x).length && foodPref(x.id) !== 'dislike' && x[mm] >= 1).map(x => {
    let ng = Math.round(tgt / x[mm] * 100 / 5) * 5; ng = Math.max(5, ng);
    const ratio = ng / Math.max(g, 1); const same = x.cat === f.cat;
    const dk = Math.abs(x.k * ng / 100 - f.k * g / 100) / Math.max(f.k * g / 100, 50);
    const score = (same ? 3 : 0) + prefScore(x.id) * 1.5 - dk * 2 - (ratio > 2.5 || ratio < 0.4 ? 3 : 0) - (mainMacro(x) !== mm ? 1.5 : 0);
    return { f: x, g: ng, score, same };
  }).filter(a => a.score > -2.5).sort((a, b) => b.score - a.score);
  return cand.slice(0, 8);
}
function altSheet(fid, g, cb) {
  const fm = foodMapNow(), f = fm[fid]; if (!f) return;
  const alts = foodAlts(fid, g), mm = mainMacro(f), mn = { p: 'proteína', c: 'carbohidratos', f: 'grasa' }[mm];
  const o = { k: f.k * g / 100, p: f.p * g / 100, c: f.c * g / 100, f: f.f * g / 100 };
  const dis = foodPref(fid) === 'dislike';
  const m = openSheet(`<h2>Alternativas a ${esc(f.n)}</h2><div class="small muted" style="margin-bottom:8px">${nf(g, 0)} g · ${kcalFmt(o.k)} kcal · P ${nf(o.p, 0)} · C ${nf(o.c, 0)} · G ${nf(o.f, 0)}. Cantidades ajustadas para igualar la ${mn}. Sin gluten, lactosa ni chocolate y sin lo que no te gusta.</div>
  <div class="list">${alts.map(a => { const t = { k: a.f.k * a.g / 100, p: a.f.p * a.g / 100, c: a.f.c * a.g / 100, f: a.f.f * a.g / 100 }; return `<button class="li" data-id="${a.f.id}" data-g="${a.g}"><div class="grow"><div class="t">${foodPref(a.f.id) === 'like' ? '♥ ' : ''}${esc(a.f.n)} · ${a.g} g${a.f.unit ? ' (≈ ' + nf(a.g / a.f.unit.g, 1) + ' ' + esc(a.f.unit.n) + ')' : ''}</div><div class="s">${kcalFmt(t.k)} kcal (${t.k - o.k >= 0 ? '+' : '−'}${kcalFmt(Math.abs(t.k - o.k))}) · P ${nf(t.p, 0)} · C ${nf(t.c, 0)} · G ${nf(t.f, 0)}${a.same ? '' : ' · ' + esc(a.f.cat)}</div></div>${cb ? icon('chev', 'sm') : ''}</button>`; }).join('') || '<div class="empty">No encuentro alternativas con tus gustos. Revisa los «No me gustan».</div>'}</div>
  <button class="btn block ${dis ? '' : 'danger'}" style="margin-top:10px" data-dis>${icon('x', 'sm')} ${dis ? 'Quitar «no me gusta»' : 'No me gusta este alimento'}</button>`);
  m.el.addEventListener('click', e => {
    if (e.target.closest('[data-dis]')) { setPref(fid, 'dislike'); m.close(); toast(dis ? 'Valoración quitada' : 'Anotado: no te gusta ' + f.n, 'ok'); render(); return; }
    const b = e.target.closest('[data-id]'); if (!b || !cb) return; m.close(); cb(fm[b.dataset.id], +b.dataset.g);
  });
}

/* ---- revisión del menú base con tus gustos ---- */
function menuDislikes() {
  const out = [], b = menuBase(), fm = foodMapNow();
  MEALS.forEach(([k, name]) => (b[k] || []).forEach((p, i) => {
    if (p.fid && foodPref(p.fid) === 'dislike' && fm[p.fid]) out.push({ k, i, name, p });
    else if (p.rid) { const r = S.recipes.find(x => x.id === p.rid); if (r) { const bad = r.items.filter(it => foodPref(it.fid) === 'dislike' && fm[it.fid]).map(it => fm[it.fid].n); if (bad.length) out.push({ k, i, name, p, rec: r.name, bad }); } }
  }));
  return out;
}
ACT.prefSwap = el => { const k = el.dataset.m, i = +el.dataset.i, arr = menuBase()[k], p = arr[i]; if (p && p.fid) altSheet(p.fid, p.g, (af, g) => { arr[i] = { fid: af.id, g }; Store.touch('core'); render(); }); };
const _nMenus = nMenus;
nMenus = function () {
  const c = prefCounts(), bad = menuDislikes();
  let h = `<div class="card"><div class="ctitle"><h4>Tus gustos</h4><button class="btn sm" data-act="sub" data-k="nutri" data-s="alimentos">Valorar alimentos</button></div><div class="small muted">${c.l} te gustan · ${c.d} no te gustan · ${c.n} sin valorar</div>`;
  if (bad.length) h += `<div class="small amber" style="margin:8px 0 4px">⚠ Tu menú base incluye ${bad.length === 1 ? 'algo que no te gusta' : bad.length + ' cosas que no te gustan'}:</div><div class="list">${bad.map(x => `<div class="li"><div class="grow"><div class="t">${esc(x.rec || entryName(x.p))}</div><div class="s">${esc(x.name)}${x.bad ? ' · lleva ' + esc(x.bad.join(', ')) : ''}</div></div>${x.p.fid ? `<button class="btn sm primary" data-act="prefSwap" data-m="${x.k}" data-i="${x.i}">Alternativas</button>` : `<button class="btn sm" data-act="menuEdit" data-m="${x.k}" data-i="${x.i}">Editar</button>`}</div>`).join('')}</div>`;
  else if (c.d) h += `<div class="small" style="margin-top:6px">${icon('check', 'sm')} Tu menú base no incluye nada que hayas marcado como «no me gusta».</div>`;
  else h += `<div class="small muted" style="margin-top:6px">Marca lo que no te gusta y revisaré tu menú y te propondré alternativas.</div>`;
  return h + '</div>' + _nMenus();
};
