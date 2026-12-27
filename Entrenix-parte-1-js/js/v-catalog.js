/* v-catalog.js — Catálogo abierto de ejercicios (free-exercise-db, dominio público): explorar y añadir a tu biblioteca */
(function () {
  const POSE = { pecho: 'press_flat', hombro_ant: 'ohp', hombro_lat: 'lat_raise', hombro_post: 'fly_rear', biceps: 'curl', triceps: 'pushdown', antebrazo: 'curl', abdomen: 'crunch', trapecio: 'row_bar', dorsal: 'pulldown', espalda_media: 'row_seated', lumbar: 'hinge', gluteos: 'hip_thrust', cuadriceps: 'squat', isquios: 'hinge', gemelos: 'calf', aductores: 'lunge' };
  let DB = null, st = { q: '', m: '', n: 40 };
  const load = async () => { if (DB) return DB; const r = await fetch('data/exdb.json'); if (!r.ok) throw Error('HTTP ' + r.status); DB = await r.json(); return DB; };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const have = n => EX.some(e => norm(e.n) === norm(n));
  function list() {
    const q = norm(st.q), L = DB.filter(x => (!st.m || x.p === st.m) && (!q || norm(x.n).includes(q))), sh = L.slice(0, st.n);
    return `<div class="small faint" style="margin:4px 0 8px">${L.length} ejercicios</div>` + sh.map((x, i) => `<button class="btn block" data-i="${DB.indexOf(x)}" style="justify-content:space-between;text-align:left;min-height:54px;margin-bottom:6px"><span><b>${esc(x.n)}</b><span class="small faint" style="display:block;font-weight:400">${MUSCLES[x.p]} · ${esc(x.eq)} · ${esc(x.lv)}</span></span>${have(x.n) ? '<span class="chip lime">En tu biblioteca</span>' : ''}</button>`).join('') + (L.length > sh.length ? `<button class="btn block ghost" data-k="more">Ver más</button>` : '');
  }
  ACT.exCatalog = async () => {
    const m = openSheet(`<h2>📚 Catálogo de ejercicios</h2><p class="small muted">Base abierta de ejercicios (dominio público). Los nombres e instrucciones están en inglés: al añadir uno, la IA los traduce si está disponible. Para tus vídeos, usa luego «Editar».</p>
    <div class="field"><input id="cq" placeholder="Buscar (ej.: row, squat, curl)" autocomplete="off"></div>
    <div class="seg" id="cm"><button class="on" data-m="">Todos</button>${Object.keys(MUSCLES).map(k => `<button data-m="${k}">${MUSCLES[k]}</button>`).join('')}</div><div id="cl"><div class="small muted">Cargando…</div></div>`);
    const $ = s => m.el.querySelector(s), draw = () => { $('#cl').innerHTML = list(); };
    try { await load(); draw(); } catch (e) { $('#cl').innerHTML = '<div class="small amber">No se ha podido cargar el catálogo (' + esc(e.message) + ').</div>'; return; }
    let t; $('#cq').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { st.q = e.target.value; st.n = 40; draw(); }, 200); });
    m.el.addEventListener('click', async ev => {
      const mb = ev.target.closest('#cm [data-m]'); if (mb) { st.m = mb.dataset.m; st.n = 40; m.el.querySelectorAll('#cm button').forEach(b => b.classList.toggle('on', b === mb)); return draw(); }
      if (ev.target.closest('[data-k="more"]')) { st.n += 40; return draw(); }
      const b = ev.target.closest('[data-i]'); if (!b) return; const x = DB[+b.dataset.i];
      if (have(x.n)) return toast('Ya está en tu biblioteca', 'ok');
      if (!(await confirmDlg(x.n, `${MUSCLES[x.p]} · ${x.eq} · ${x.lv}\n\n${x.ins.slice(0, 2).join(' ')}\n\n¿Añadir a tu biblioteca?`, 'Añadir', false))) return;
      b.disabled = true; toast('Añadiendo…', 'ok');
      let name = x.n, steps = x.ins.slice(), tr = false;
      try {
        if (typeof sample !== 'undefined') {
          const o = await Promise.race([sample.json(`Traduce al español de España, con vocabulario de gimnasio, el nombre de este ejercicio y sus pasos. Responde SOLO JSON {"n":"nombre","steps":["paso",...]} con el mismo número de pasos.\nNombre: ${x.n}\nPasos: ${JSON.stringify(x.ins)}`, { modelTier: 'default', cache: false }), new Promise((_, r) => setTimeout(() => r(Error('t')), 25000))]);
          if (o && o.n && Array.isArray(o.steps) && o.steps.length) { name = String(o.n).slice(0, 80); steps = o.steps.map(s => String(s).slice(0, 400)); tr = true; }
        }
      } catch (e) { /* se queda en inglés */ }
      const ex = { id: 'x_' + uid(), alt: [], n: name, p: [x.p], s: x.s, load: LOAD_OPTS[x.lo][1], needs: x.needs, pose: POSE[x.p] || 'curl', start: 0, sp: steps[0] || '', ep: '', steps, tech: '', br: '', err: [], note: `Del catálogo abierto free-exercise-db. Equipo: ${x.eq}. Nivel: ${x.lv}.${tr ? '' : ' (Texto en inglés.)'}` };
      S.customEx.push(ex); applyExData(); Store.touch('core'); toast('Añadido: ' + name, 'ok'); draw();
    });
  };
})();
