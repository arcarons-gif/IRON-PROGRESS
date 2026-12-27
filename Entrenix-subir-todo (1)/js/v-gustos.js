/* ====================================================================
   MIS GUSTOS: marca Sí / No en todos los alimentos; menús y compra salen de ahí
   ==================================================================== */
const GCATS = ['Proteínas', 'Legumbres', 'Cereales y féculas', 'Verduras', 'Frutas', 'Lácteos y alternativas', 'Grasas y frutos secos', 'Otros', 'Suplementos'];
const gFoods = () => allFoods().filter(f => !f.off && !f.home && !foodFlags(f).length && !['Bebidas', 'Fuera de dieta', 'Platos caseros'].includes(f.cat) && GCATS.includes(f.cat));
const gCount = () => { const fs = gFoods(); let y = 0, n = 0; fs.forEach(f => { const p = foodPref(f.id); if (p === 'like') y++; else if (p === 'dislike') n++; }); return { y, n, u: fs.length - y - n, t: fs.length }; };
function gRow(f) {
  const p = foodPref(f.id), btn = (v, lab, col) => `<button data-act="gSet" data-id="${f.id}" data-v="${v}" style="min-width:64px;height:40px;border-radius:12px;border:1px solid ${p === v ? col : 'var(--line)'};background:${p === v ? col : 'var(--card2)'};color:${p === v ? '#0b0b0b' : 'var(--tx)'};font-weight:700;font-size:14px">${lab}</button>`;
  return `<div class="li" data-gid="${f.id}" style="align-items:center"><div class="grow"><div class="t">${esc(f.n.replace(/ \(.*\)/, ''))}</div><div class="s">${nf(f.k, 0)} kcal · P ${nf(f.p, 0)} · C ${nf(f.c, 0)} · G ${nf(f.f, 0)} /100 g</div></div><div class="row" style="gap:6px">${btn('like', '👍 Sí', 'var(--lime)')}${btn('dislike', '👎 No', 'var(--red, #ff6b6b)')}</div></div>`;
}
function nGustos() {
  const c = gCount(), q = UI.gFilter || 'todos', fs = gFoods().filter(f => q === 'todos' ? true : q === 'sin' ? !foodPref(f.id) : q === 'si' ? foodPref(f.id) === 'like' : foodPref(f.id) === 'dislike');
  const chip = (v, l) => `<button class="btn sm ${q === v ? 'primary' : ''}" data-act="gFilter" data-v="${v}">${l}</button>`;
  let h = `<div class="card hero"><h4>Mis gustos</h4><h2 style="margin:6px 0 4px;font-size:22px">Marca lo que sí y lo que no</h2><p class="small muted" style="margin:0">Tu objetivo es <b>${esc(({ gain: 'ganar músculo o peso', lose: 'perder grasa', recomp: 'tonificar', maintain: 'mantener tu peso' })[(S.settings.setup || {}).goal] || 'cuidar tu alimentación')}</b> (${kcalFmt(S.settings.kcal)} kcal y ${S.settings.p} g de proteína al día). Con lo que marques «Sí» armo tus menús y tu lista de la compra. Lo que marques «No» no sale nunca. Lo que no marques lo uso solo si en un grupo no tienes ningún «Sí».</p>
  <div class="row" style="gap:14px;margin-top:10px" id="gcount">${gCountHtml(c)}</div></div>
  <div class="row wrap" style="margin:10px 0">${chip('todos', 'Todos')}${chip('sin', 'Sin marcar')}${chip('si', '👍 Sí')}${chip('no', '👎 No')}</div>`;
  GCATS.forEach(cat => {
    const l = fs.filter(f => f.cat === cat); if (!l.length) return;
    h += `<div class="card"><div class="ctitle"><h4>${cat}</h4><button class="btn sm ghost" data-act="gAll" data-c="${esc(cat)}">Todo «Sí»</button></div><div class="list" style="margin-top:4px">${l.sort((a, b) => a.n.localeCompare(b.n, 'es')).map(gRow).join('')}</div></div>`;
  });
  h += `<div style="height:70px"></div><div style="position:sticky;bottom:78px"><button class="btn primary block" data-act="gDone" style="box-shadow:0 6px 24px #000a">${S.settings.gustosDone ? 'Rehacer mis menús con mis gustos' : 'Hecho: crear mis menús'}</button></div>`;
  return h;
}
const gCountHtml = c => `<div><b class="num" style="font-size:24px;color:var(--lime)">${c.y}</b><div class="small muted">Sí</div></div><div><b class="num" style="font-size:24px">${c.n}</b><div class="small muted">No</div></div><div><b class="num" style="font-size:24px">${c.u}</b><div class="small muted">sin marcar</div></div>`;
ACT.gFilter = el => { UI.gFilter = el.dataset.v; render(); };
ACT.gSet = el => {
  const id = el.dataset.id; setPref(id, el.dataset.v); const f = foodMapNow()[id], row = el.closest('.li');
  if (row && f && (UI.gFilter || 'todos') === 'todos') { row.outerHTML = gRow(f); const c = document.getElementById('gcount'); if (c) c.innerHTML = gCountHtml(gCount()); } else render();
};
ACT.gAll = el => { gFoods().filter(f => f.cat === el.dataset.c && !foodPref(f.id)).forEach(f => setPref(f.id, 'like')); render(); };
ACT.gDone = async () => {
  const c = gCount(); if (!c.y) { toast('Marca al menos algunos alimentos con «Sí»', 'err'); return; }
  if (!(await confirmDlg('Crear mis menús', `Voy a rehacer tus menús de hoy en adelante (2 semanas) usando tus ${c.y} «Sí» y evitando tus ${c.n} «No». Mantengo tu objetivo de volumen.`, 'Crear'))) return;
  S.settings.gustosDone = true; S.settings.eaten = S.settings.eaten || {};
  genApply(0, true); genApply(1, true); Store.touch('core');
  UI.sub.nutri = 'comer'; UI.cDay = today(); toast('Menús y compra hechos con tus gustos', 'ok'); render();
};
(() => { const i = MAS.findIndex(m => m[0] === 'alimentos'); MAS.splice(i, 0, ['gustos', '👍 Mis gustos', 'Marca Sí / No en todos los alimentos']); })();
const _V3 = V.nutri;
V.nutri = function () {
  if (UI.sub.nutri === 'gustos') return `<div class="screen"><div class="head"><div><div class="sub">Tus preferencias</div><h1>Mis gustos</h1></div></div><button class="btn sm" data-act="sub" data-k="nutri" data-s="comer" style="margin-bottom:12px">${icon('chevl', 'sm')} Volver</button>${nGustos()}</div>`;
  let h = _V3();
  if (UI.sub.nutri === 'comer' && !S.settings.gustosDone) { const b = `<button class="card hero" data-act="sub" data-k="nutri" data-s="gustos" style="text-align:left;width:100%;color:var(--tx);margin-bottom:12px"><b style="font-size:17px">👍 Dime qué alimentos te gustan</b><div class="small muted" style="margin-top:4px">Marca Sí / No (2 min) y rehago tus menús y tu compra con tus gustos y tu objetivo de volumen.</div></button>`, k = h.indexOf('<div class="row sb" style="margin-bottom:8px">'); if (k > 0) h = h.slice(0, k) + b + h.slice(k); }
  return h;
};
