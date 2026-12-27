/* v-health.js — Apple Salud (iPhone) mediante Atajos: pegas el resumen del día y la app lo guarda con su procedencia */
(function () {
  if (typeof HealthRecords === 'undefined' || typeof V === 'undefined') return;
  const SRC = 'apple-salud-atajos';
  const W = () => S.wellness || (S.wellness = { diary: [], periods: [], health: [], labs: [] });
  const MET = { steps: ['steps', 'count', 'Pasos', 0], activeKcal: ['activeEnergy', 'kcal', 'Calorías activas', 0], sleepHours: ['sleep', 'min', 'Sueño', 60], restingHR: ['heartRate', 'bpm', 'FC en reposo', 1], weightKg: ['weight', 'kg', 'Peso', 1], bodyFat: ['bodyFat', '%', 'Grasa corporal', 1] };
  const num = v => { v = typeof v === 'string' ? Number(v.replace(',', '.')) : v; return typeof v === 'number' && isFinite(v) && v >= 0 ? v : null; };
  /* acepta un objeto o una lista de objetos {day, steps, activeKcal, sleepHours, restingHR, weightKg, bodyFat} */
  function parse(txt) {
    let j; try { j = JSON.parse(txt); } catch (e) { throw Error('El texto pegado no es un resumen válido. Copia de nuevo desde el Atajo.'); }
    const arr = Array.isArray(j) ? j : [j], out = [], dayCount = {};
    arr.slice(0, 120).forEach(o => {
      if (!o || typeof o !== 'object') return; const day = String(o.day || o.date || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > addDays(today(), 1)) return;
      Object.keys(MET).forEach(k => {
        const v = num(o[k]); if (v == null) return; const m = MET[k];
        if (k === 'steps' && v > 100000) return; if (k === 'restingHR' && (v < 25 || v > 140)) return; if (k === 'weightKg' && (v < 25 || v > 300)) return; if (k === 'bodyFat' && v > 70) return; if (k === 'sleepHours' && v > 20) return;
        out.push({ metric: m[0], value: k === 'sleepHours' ? Math.round(v * 60) : v, unit: m[1], source: SRC, externalId: day + ':' + k, start: day + 'T12:00:00.000Z' });
      });
    });
    if (!out.length) throw Error('No he encontrado datos de ningún día en ese texto.');
    return out;
  }
  function upsert(list) {
    const have = new Map((W().health || []).map(r => [HealthRecords.key(r), r])); let added = 0, updated = 0;
    list.forEach(i => {
      const r = HealthRecords.normalize(i); r.permissions = { display: true, analysis: true, ai: false }; r.importedAt = new Date().toISOString();
      const k = HealthRecords.key(r); if (have.has(k)) updated++; else added++; have.set(k, r);
    });
    W().health = [...have.values()];
    // el peso también entra en tu evolución corporal si ese día no tenías medición
    list.filter(i => i.metric === 'weight').forEach(i => { const d = i.start.slice(0, 10); if (!S.body.some(b => b.date === d)) S.body.push({ id: uid(), date: d, weight: +i.value.toFixed(1), src: 'Apple Salud' }); });
    return { added, updated };
  }
  const dayVal = (d, metric) => { const r = (W().health || []).filter(x => x.source === SRC && x.metric === metric && x.start.slice(0, 10) === d).pop(); return r ? r.value : null; };
  const fmtH = m => (Math.floor(m / 60)) + ' h ' + String(Math.round(m % 60)).padStart(2, '0') + ' min';
  function chip(d) {
    const st = dayVal(d, 'steps'), sl = dayVal(d, 'sleep'), ak = dayVal(d, 'activeEnergy'); if (st == null && sl == null && ak == null) return '';
    return `<button class="modechip" data-act="healthOpen" style="margin-left:6px">${st != null ? '👟 ' + nf(st, 0) : ''}${sl != null ? ' · 😴 ' + fmtH(sl) : ''}${ak != null ? ' · 🔥 ' + nf(ak, 0) : ''}</button>`;
  }
  const _home = V.home;
  V.home = function () {
    const h = _home.apply(this, arguments);
    try { const c = chip(today()); if (!c) return h; const i = h.indexOf('</button>', h.indexOf('class="modechip"')); return i < 0 ? h : h.slice(0, i + 9) + c + h.slice(i + 9); } catch (e) { return h; }
  };
  async function persist() { Store.touch('wellness'); Store.touch('core'); await Store.flushNow(); if (Store.lastError || !idb.ok) throw Error('No se ha confirmado el guardado. Exporta una copia.'); render(); }
  ACT.healthOpen = () => {
    const days = [...Array(7)].map((_, i) => addDays(today(), -i));
    const rows = days.map(d => { const s = dayVal(d, 'steps'), sl = dayVal(d, 'sleep'), a = dayVal(d, 'activeEnergy'), hr = dayVal(d, 'heartRate'), w = dayVal(d, 'weight'); if ([s, sl, a, hr, w].every(x => x == null)) return ''; return `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="small faint">${fmtDate(d, { weekday: 'long', day: 'numeric', month: 'short' })}</div><div class="row wrap" style="gap:12px;margin-top:3px">${s != null ? `<span>👟 <b>${nf(s, 0)}</b></span>` : ''}${a != null ? `<span>🔥 <b>${nf(a, 0)}</b> kcal</span>` : ''}${sl != null ? `<span>😴 <b>${fmtH(sl)}</b></span>` : ''}${hr != null ? `<span>❤️ <b>${nf(hr, 0)}</b> lpm</span>` : ''}${w != null ? `<span>⚖️ <b>${nf(w, 1)}</b> kg</span>` : ''}</div></div>`; }).join('');
    const m = openSheet(`<h2>❤️ Apple Salud</h2><p class="small muted">Una app web no puede leer Apple Salud directamente. Con un Atajo de tu iPhone puedes copiar el resumen del día y pegarlo aquí. Los datos se guardan en tu dispositivo y se marcan como importados de Apple Salud.</p>
    <button class="btn primary block" data-k="paste">📋 Pegar resumen desde el portapapeles</button>
    <div class="field" style="margin-top:10px"><textarea id="hp" rows="3" placeholder="…o pégalo aquí" style="font-size:14px"></textarea></div><button class="btn block" data-k="imp">Importar</button>
    <h4 style="margin:16px 0 4px">Últimos 7 días</h4>${rows || '<div class="small muted">Aún no has importado nada.</div>'}
    <details class="acc" style="margin-top:14px"><summary style="padding:12px 0">⚙️ Cómo crear el Atajo</summary><div class="small muted" style="line-height:1.55">
    1. En <b>Atajos</b> crea uno nuevo y añade <b>Encontrar muestras de Salud</b> (Pasos, hoy) → <b>Calcular estadísticas</b> (suma).<br>
    2. Repite para Calorías activas, Sueño, Frecuencia cardíaca en reposo y Peso si los quieres.<br>
    3. Añade <b>Diccionario</b> con estas claves: <code>day</code> (fecha de hoy, formato 2026-12-25), <code>steps</code>, <code>activeKcal</code>, <code>sleepHours</code>, <code>restingHR</code>, <code>weightKg</code>, <code>bodyFat</code>. Solo hace falta lo que tengas.<br>
    4. Añade <b>Copiar al portapapeles</b>. Opcional: automatización diaria a las 21:00.<br>
    5. Abre esta pantalla y pulsa «Pegar». Importar el mismo día otra vez actualiza los valores, no los duplica.<br><br>
    Para varios días, el Atajo puede copiar una lista de diccionarios.</div></details>
    <div class="small faint" style="margin-top:10px">Solo importa pasos, calorías activas, sueño, FC en reposo, peso y grasa corporal. No se envía nada a ningún servidor ni a la IA.</div>`);
    const run = async txt => { try { const r = upsert(parse(txt)); await persist(); m.close(); toast(`Importado: ${r.added} nuevos, ${r.updated} actualizados`, 'ok'); ACT.healthOpen(); } catch (e) { toast(e.message || 'No se pudo importar', 'err'); } };
    m.el.addEventListener('click', async ev => {
      if (ev.target.closest('[data-k="imp"]')) return run(m.el.querySelector('#hp').value);
      if (ev.target.closest('[data-k="paste"]')) { try { const t = await navigator.clipboard.readText(); if (!t) throw 0; m.el.querySelector('#hp').value = t; run(t); } catch (e) { toast('No he podido leer el portapapeles: pégalo en el cuadro', 'err'); } }
    });
  };
  window.__healthParse = parse; window.__healthUpsert = upsert;
})();
