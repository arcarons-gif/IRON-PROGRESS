/* v-places.js — supermercados y gimnasios cercanos (OpenStreetMap), "mis sitios" */
const PL = { kind: 'super', loc: null, res: [], busy: false, err: '' };
const myPlaces = () => S.settings.places || (S.settings.places = []);
const plDist = (a, b, c, d) => { const R = 6371, r = x => x * Math.PI / 180, dl = r(c - a), dn = r(d - b), h = Math.sin(dl / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
/* Overpass público: varios servidores, un intento por cada uno, y caché corta para no saturarlos */
const PL_EP = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'], PL_CACHE = {};
async function plOverpass(q) {
  if (PL_CACHE[q] && Date.now() - PL_CACHE[q].t < 6e5) return PL_CACHE[q].j;
  let last = 'sin conexión';
  for (const ep of PL_EP) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 18000);
    try { const r = await fetch(ep, { method: 'POST', body: 'data=' + encodeURIComponent(q), signal: ctl.signal }); clearTimeout(to); if (r.ok) { const j = await r.json(); PL_CACHE[q] = { t: Date.now(), j }; return j; } last = 'error ' + r.status; }
    catch (e) { clearTimeout(to); last = e.name === 'AbortError' ? 'tarda demasiado' : 'sin conexión'; }
  }
  throw new Error('El servicio de mapas no responde ahora (' + last + '). Prueba en un minuto o escribe tu zona a mano.');
}
async function plSearch(lat, lon, kind, rad) {
  const flt = kind === 'super' ? '["shop"~"^(supermarket|convenience|greengrocer)$"]' : '["leisure"="fitness_centre"]', q = `[out:json][timeout:20];nwr${flt}(around:${rad},${lat},${lon});out center 80;`;
  const j0 = await plOverpass(q);
  const j = j0; return (j.elements || []).map(e => { const t = e.tags || {}, la = e.lat ?? (e.center && e.center.lat), lo = e.lon ?? (e.center && e.center.lon); if (!t.name || la == null) return null; return { id: e.type[0] + e.id, name: t.name, brand: t.brand || '', hours: t.opening_hours || '', addr: [t['addr:street'], t['addr:housenumber'], t['addr:city']].filter(Boolean).join(' '), lat: la, lon: lo, km: plDist(lat, lon, la, lo), kind }; }).filter(Boolean).sort((a, b) => a.km - b.km).slice(0, 25);
}
async function plGeocode(text) { const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(text)); if (!r.ok) throw new Error('No se pudo buscar esa zona'); const j = await r.json(); if (!j.length) throw new Error('No encuentro esa zona: prueba con ciudad o código postal'); return { lat: +j[0].lat, lon: +j[0].lon, label: j[0].display_name.split(',').slice(0, 2).join(',') }; }
function plLocate() { return new Promise((res, rej) => { if (!navigator.geolocation) return rej(new Error('Este dispositivo no da la ubicación: escribe tu zona')); navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lon: p.coords.longitude, label: 'tu ubicación' }), () => rej(new Error('Sin permiso de ubicación: escribe tu zona')), { timeout: 10000, maximumAge: 600000 }); }); }
ACT.plOpen = () => {
  const m = openSheet('<div id="plB"></div>'), box = m.el.querySelector('#plB');
  const draw = () => {
    const mine = myPlaces(), isMine = id => mine.some(x => x.id === id);
    box.innerHTML = `<h2>📍 Mis sitios</h2><p class="muted small">Elige tus supermercados y tu gimnasio. Datos de OpenStreetMap: pueden faltar tiendas u horarios desactualizados.</p>
    ${mine.length ? `<div class="small muted" style="margin:6px 0 2px">Guardados</div>${mine.map(p => `<div class="kv"><span>${p.kind === 'super' ? '🛒' : '🏋️'} ${esc(p.name)}</span><button class="ibtn sm" data-del="${p.id}" aria-label="Quitar">✕</button></div>`).join('')}` : ''}
    <div class="row wrap" style="gap:6px;margin:10px 0"><button class="chip ${PL.kind === 'super' ? 'on' : ''}" data-k="super">🛒 Supermercados</button><button class="chip ${PL.kind === 'gym' ? 'on' : ''}" data-k="gym">🏋️ Gimnasios</button></div>
    <div class="row" style="gap:8px"><button class="btn grow" data-geo="1">📍 Usar mi ubicación</button></div><div class="field" style="margin-top:8px"><label>O escribe tu zona</label><div class="row" style="gap:6px"><input id="plQ" placeholder="Ciudad o código postal" value="${esc(PL.q || '')}"><button class="btn primary" data-q="1">Buscar</button></div></div>
    ${PL.busy ? '<div class="muted">Buscando…</div>' : ''}${PL.err ? `<div class="hint warn small">${esc(PL.err)}</div>` : ''}
    ${PL.loc ? `<div class="small faint" style="margin:6px 0">Cerca de ${esc(PL.loc.label)}</div>` : ''}
    <div class="list">${PL.res.filter(r => r.kind === PL.kind).map(r => `<div class="li"><div class="grow"><div class="t">${esc(r.name)}</div><div class="s">${nf(r.km, 1)} km${r.addr ? ' · ' + esc(r.addr) : ''}${r.hours ? ' · ' + esc(r.hours.slice(0, 40)) : ''}</div><a class="small" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lon}#map=17/${r.lat}/${r.lon}">Ver en el mapa</a></div><button class="btn sm ${isMine(r.id) ? '' : 'primary'}" data-pick="${r.id}">${isMine(r.id) ? 'Quitar' : 'Guardar'}</button></div>`).join('') || (PL.loc && !PL.busy ? '<div class="muted small">No hay resultados en 3 km.</div>' : '')}</div>`;
  };
  const run = async loc => { PL.loc = loc; PL.busy = true; PL.err = ''; draw(); try { const a = await plSearch(loc.lat, loc.lon, 'super', 3000), b = await plSearch(loc.lat, loc.lon, 'gym', 5000); PL.res = [...a, ...b]; } catch (e) { PL.err = e.message || 'Error de red'; PL.res = []; } PL.busy = false; draw(); };
  draw();
  m.el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'plQ') { e.preventDefault(); m.el.querySelector('[data-q]').click(); } });
  m.el.addEventListener('click', async e => {
    const k = e.target.closest('[data-k]'); if (k) { PL.kind = k.dataset.k; draw(); return; }
    if (e.target.closest('[data-geo]')) { try { await run(await plLocate()); } catch (x) { PL.err = x.message; draw(); } return; }
    if (e.target.closest('[data-q]')) { PL.q = m.el.querySelector('#plQ').value.trim(); if (!PL.q) return; try { PL.busy = true; PL.err = ''; draw(); await run(await plGeocode(PL.q)); } catch (x) { PL.busy = false; PL.err = x.message; draw(); } return; }
    const d = e.target.closest('[data-del]'); if (d) { S.settings.places = myPlaces().filter(x => x.id !== d.dataset.del); Store.touch('core'); draw(); render(); return; }
    const p = e.target.closest('[data-pick]'); if (p) { const r = PL.res.find(x => x.id === p.dataset.pick); if (myPlaces().some(x => x.id === r.id)) S.settings.places = myPlaces().filter(x => x.id !== r.id); else myPlaces().push({ id: r.id, name: r.name, kind: r.kind, lat: r.lat, lon: r.lon, addr: r.addr, hours: r.hours }); Store.touch('core'); draw(); render(); }
  });
};
const _vProfPL = V.profile;
V.profile = function () { const h = _vProfPL.apply(this, arguments), l = myPlaces(), i = h.indexOf('<div class="card'); const c = `<div class="card"><div class="ctitle"><h4>📍 Mis sitios</h4></div>${l.length ? l.map(p => `<div class="small" style="padding:2px 0">${p.kind === 'super' ? '🛒' : '🏋️'} ${esc(p.name)}</div>`).join('') : '<p class="muted small">Elige tus supermercados y gimnasio cercanos.</p>'}<button class="btn block" style="margin-top:8px" data-act="plOpen">${l.length ? 'Editar mis sitios' : 'Buscar cerca de mí'}</button></div>`; return i >= 0 ? h.slice(0, i) + c + h.slice(i) : h + c; };
const _vNutriPL = V.nutri;
V.nutri = function () { let h = _vNutriPL.apply(this, arguments); const st = myPlaces().filter(p => p.kind === 'super'); if (UI.sub.nutri === 'compra' && st.length) h = h.replace('<div class="card', `<div class="small faint" style="margin:6px 0">🛒 Tus supermercados: ${st.map(p => esc(p.name)).join(', ')}</div><div class="card`); return h; };
