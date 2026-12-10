/* Fotos de progreso incluidas con la app: se añaden a tu dispositivo con un toque */
const SEED_PH = { views: ['back','front','front','front','front','front','side','front','front','front','front','front','side','side','back','side','front','front','front','front'] };
const seedUI = () => UI.seed || (UI.seed = { from: addDays(today(), -365), to: today(), inc: SEED_PH.views.map(() => true), views: SEED_PH.views.slice(), busy: false });
const seedDate = i => { const u = seedUI(), n = SEED_PH.views.length, a = new Date(u.from + 'T12:00:00').getTime(), b = new Date(u.to + 'T12:00:00').getTime(); return new Date(a + (b - a) * ((n - 1 - i) / (n - 1))).toISOString().slice(0, 10); };
const seedCard = () => {
  if ((S.settings || {}).seedPhotosDone) return '';
  const u = seedUI();
  return `<div class="card hero"><b>📷 20 fotos listas para añadir</b>
  <p class="muted small" style="margin:6px 0 10px">Van de la más antigua (IMG_2719) a la más reciente (IMG_6621). No traen fecha: indica el rango aproximado y se repartirán por orden. Puedes quitar las que no quieras y cambiar la vista.</p>
  <div class="row wrap" style="gap:8px;margin-bottom:10px"><label class="small muted">Más antigua<input class="inp" type="date" value="${u.from}" data-chg="seedFrom"></label><label class="small muted">Más reciente<input class="inp" type="date" value="${u.to}" data-chg="seedTo"></label></div>
  <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">${SEED_PH.views.map((v, i) => `<div style="opacity:${u.inc[i] ? 1 : .35}"><img src="seed/p${String(i + 1).padStart(2, '0')}.jpg" alt="" loading="lazy" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:10px"><div class="row sb" style="gap:6px;margin-top:4px"><select class="inp" data-chg="seedView" data-i="${i}" style="min-height:34px;flex:1">${Object.entries(VIEWS).map(([k, l]) => `<option value="${k}" ${u.views[i] === k ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn sm" data-act="seedTog" data-i="${i}">${u.inc[i] ? '✓' : '✕'}</button></div><div class="small muted">${esc(fmtDate(seedDate(i), { day: 'numeric', month: 'short', year: 'numeric' }))}</div></div>`).join('')}</div>
  <button class="btn primary block" style="margin-top:12px" data-act="seedGo" ${u.busy ? 'disabled' : ''}>${u.busy ? 'Añadiendo…' : 'Añadir ' + u.inc.filter(Boolean).length + ' fotos a Progreso'}</button></div>`;
};
CHG.seedFrom = el => { seedUI().from = el.value || seedUI().from; render(); };
CHG.seedTo = el => { seedUI().to = el.value || seedUI().to; render(); };
CHG.seedView = el => { seedUI().views[+el.dataset.i] = el.value; };
ACT.seedTog = el => { const u = seedUI(), i = +el.dataset.i; u.inc[i] = !u.inc[i]; render(); };
ACT.seedGo = async () => {
  const u = seedUI(); if (u.busy) return; if (u.from > u.to) { toast('La fecha inicial debe ser anterior a la final', 'err'); return; }
  u.busy = true; render(); let ok = 0;
  try {
    for (let i = 0; i < SEED_PH.views.length; i++) {
      if (!u.inc[i]) continue;
      const r = await fetch('seed/p' + String(i + 1).padStart(2, '0') + '.jpg'); if (!r.ok) throw new Error('no se pudo leer la foto ' + (i + 1));
      const blob = await r.blob(); await Photos.add(new File([blob], 'p' + (i + 1) + '.jpg', { type: 'image/jpeg' }), seedDate(i), u.views[i]); ok++;
    }
    S.settings.seedPhotosDone = true; Store.touch('core'); toast(ok + ' fotos añadidas', 'ok');
  } catch (e) { toast('Error: ' + (e && e.message || e), 'err'); }
  u.busy = false; render();
};
const _pPhotosSeed = pPhotos;
pPhotos = function () { return seedCard() + _pPhotosSeed.apply(this, arguments); };
