/* v-report.js — informe imprimible de las últimas semanas para compartir con tu médico o dietista (se genera en tu dispositivo) */
(() => {
  const N = 28;
  const avg = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null;
  function build() {
    const t = today(), from = addDays(t, -(N - 1)), days = []; for (let i = 0; i < N; i++) days.push(addDays(from, i));
    const logged = days.filter(d => dayEntries(d).length), tot = logged.map(d => dayTotals(d));
    const W = (S.body || []).filter(b => b.date >= from && b.date <= t && b.weight).sort((a, b) => a.date.localeCompare(b.date));
    const ses = (S.sessions || []).filter(s => s.date >= from && s.date <= t);
    const H = (S.wellness && S.wellness.health) || [], hm = m => avg(H.filter(x => x.metric === m && x.start.slice(0, 10) >= from).map(x => x.value));
    const sl = hm('sleep'), st = hm('steps');
    const alc = (typeof alcDay === 'function') ? days.reduce((a, d) => a + alcDay(d).g, 0) : null;
    const sup = (S.settings.supps || []).map(s => s.name).filter(Boolean);
    const av = (typeof obAvoid === 'function' ? obAvoid() : S.settings.avoid) || {}, avoid = Object.keys(av).filter(k => av[k]);
    const row = (a, b) => `<tr><td>${esc(a)}</td><td>${b}</td></tr>`, f = (v, d = 0) => v == null ? '—' : nf(v, d);
    const p = S.profile || {};
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Informe ENTRENIX</title>
<style>body{font:15px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;max-width:720px;margin:24px auto;padding:0 16px;color:#111}h1{font-size:22px;margin:0}h2{font-size:16px;margin:22px 0 6px;border-bottom:2px solid #c6ff00;padding-bottom:4px}table{width:100%;border-collapse:collapse}td{padding:6px 4px;border-bottom:1px solid #ddd}td:last-child{text-align:right;font-weight:600}.s{color:#666;font-size:12px}@media print{body{margin:0}}</style></head><body>
<h1>Informe de seguimiento · ENTRENIX</h1><div class="s">${esc(p.name || '')} · periodo ${from} a ${t} (${N} días) · generado el ${t}</div>
<h2>Peso</h2><table>${row('Primer registro del periodo', W.length ? f(W[0].weight, 1) + ' kg (' + W[0].date + ')' : '—')}${row('Último registro', W.length ? f(W[W.length - 1].weight, 1) + ' kg (' + W[W.length - 1].date + ')' : '—')}${row('Cambio', W.length > 1 ? (W[W.length - 1].weight - W[0].weight >= 0 ? '+' : '') + f(W[W.length - 1].weight - W[0].weight, 1) + ' kg' : '—')}${row('Pesajes', W.length)}</table>
<h2>Alimentación (solo días registrados)</h2><table>${row('Días con comidas anotadas', logged.length + ' de ' + N)}${row('Calorías medias', f(avg(tot.map(x => x.k))) + ' kcal')}${row('Proteína media', f(avg(tot.map(x => x.p))) + ' g')}${row('Hidratos medios', f(avg(tot.map(x => x.c))) + ' g')}${row('Grasa media', f(avg(tot.map(x => x.f))) + ' g')}${row('Objetivo diario', f(S.settings.kcal) + ' kcal')}${row('Evita', avoid.length ? esc(avoid.join(', ')) : '—')}</table>
<h2>Entrenamiento</h2><table>${row('Sesiones realizadas', ses.length)}${row('Sesiones por semana (media)', f(ses.length / (N / 7), 1))}</table>
<h2>Otros datos</h2><table>${row('Sueño medio (Apple Salud)', sl == null ? 'sin datos' : f(sl / 60, 1) + ' h')}${row('Pasos medios (Apple Salud)', st == null ? 'sin datos' : f(st))}${row('Alcohol total del periodo', alc == null ? '—' : f(alc) + ' g de alcohol puro')}${row('Suplementos', sup.length ? esc(sup.join(', ')) : '—')}</table>
<p class="s" style="margin-top:20px">Datos introducidos por la propia persona; las cifras de nutrición son estimaciones. Este informe no es un diagnóstico ni sustituye la valoración de un profesional sanitario.</p></body></html>`;
  }
  const spark = (pts, w = 640, h = 90) => {
    if (pts.length < 2) return '';
    const v = pts.map(x => x.weight), mn = Math.min(...v) - 0.3, mx = Math.max(...v) + 0.3, X = i => 8 + i * (w - 16) / (pts.length - 1), Y = y => 8 + (h - 16) * (1 - (y - mn) / (mx - mn || 1));
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" style="margin:6px 0"><polyline fill="none" stroke="#5a8a00" stroke-width="2.5" points="${pts.map((x, i) => X(i).toFixed(1) + ',' + Y(x.weight).toFixed(1)).join(' ')}"/>${pts.map((x, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(x.weight).toFixed(1)}" r="3" fill="#5a8a00"/>`).join('')}</svg>`;
  };
  const extra = () => {
    const t = today(), from = addDays(t, -(N - 1)), days = []; for (let i = 0; i < N; i++) days.push(addDays(from, i));
    const row = (a, b) => `<tr><td>${esc(a)}</td><td>${b}</td></tr>`, f = (v, d = 0) => v == null ? '—' : nf(v, d);
    const W = (S.body || []).filter(b => b.date >= from && b.date <= t && b.weight).sort((a, b) => a.date.localeCompare(b.date));
    const logged = days.filter(d => dayEntries(d).length), tot = logged.map(d => dayTotals(d)), K = S.settings.kcal || 0, P = S.settings.p || 0;
    const okK = tot.filter(x => K && Math.abs(x.k - K) / K <= 0.1).length, okP = tot.filter(x => P && x.p >= P * 0.9).length;
    let h = '';
    h += `<h2>Objetivo</h2><table>${row('Meta', esc(({ gain: 'Hipertrofia / ganar peso', lose: 'Adelgazar / perder grasa', recomp: 'Tonificar', maintain: 'Mantener' })[(S.settings.setup || {}).goal] || '—'))}${row('Peso meta', (S.profile.goals || []).length ? f(S.profile.goals[S.profile.goals.length - 1], 1) + ' kg' : '—')}${row('Días cerca de las calorías objetivo (±10 %)', logged.length ? okK + ' de ' + logged.length : '—')}${row('Días con proteína ≥ 90 % del objetivo', logged.length ? okP + ' de ' + logged.length : '—')}</table>`;
    h += `<h2>Evolución del peso</h2>${spark(W) || '<div class="s">Faltan registros de peso en este periodo.</div>'}`;
    const bia = (S.body || []).filter(b => b.fat != null || b.muscleKg != null).sort((a, b) => a.date.localeCompare(b.date)).pop();
    if (bia) h += `<h2>Composición corporal (último registro: ${esc(bia.date)})</h2><table>${bia.fat != null ? row('Grasa corporal', f(bia.fat, 1) + ' %') : ''}${bia.muscleKg != null ? row('Masa muscular', f(bia.muscleKg, 1) + ' kg') : ''}${bia.water != null ? row('Agua', f(bia.water, 1) + ' %') : ''}${bia.visceral != null ? row('Grasa visceral', f(bia.visceral)) : ''}</table>`;
    const ses = (S.sessions || []).filter(s => s.date >= from && s.date <= t).sort((a, b) => a.date.localeCompare(b.date));
    if (ses.length) h += `<h2>Entrenos del periodo</h2><table>${ses.slice(-14).map(x => row(x.date, esc(x.name || x.title || x.dayId || 'Sesión'))).join('')}</table>`;
    return h;
  };
  const html = () => { let h = build(); const i = h.indexOf('<h2>Peso</h2>'); try { const ex = extra(); h = h.slice(0, i) + ex + h.slice(i); } catch (e) { } return h; };
  const dl = () => saveFile('entrenix-informe-' + today() + '.html', html(), 'text/html');
  ACT.reportMake = async () => {
    try {
      const m = openSheet(`<h2>📄 Informe</h2><p class="small muted" style="margin-bottom:8px">Resumen de los últimos 28 días. Para guardarlo como PDF: «Imprimir / PDF» y, en el menú de compartir del iPhone, «Guardar en Archivos».</p>
<iframe id="repf" style="width:100%;height:46vh;border:1px solid var(--line);border-radius:10px;background:#fff"></iframe>
<div class="row wrap" style="gap:8px;margin-top:10px"><button class="btn primary" data-r="print">🖨 Imprimir / PDF</button><button class="btn" data-r="share">📤 Compartir</button><button class="btn ghost" data-r="dl">⬇ Descargar</button><button class="btn ghost" data-r="x">Cerrar</button></div>`);
      const fr = m.el.querySelector('#repf'); fr.srcdoc = html();
      m.el.addEventListener('click', async e => {
        const b = e.target.closest('[data-r]'); if (!b) return; const k = b.dataset.r;
        if (k === 'x') return m.close();
        if (k === 'print') { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (x) { toast('No se pudo imprimir: usa Descargar', 'err'); } }
        if (k === 'dl') { const r = await dl(); if (r === 'saved') toast('Informe guardado', 'ok'); }
        if (k === 'share') {
          try { const file = new File([html()], 'entrenix-informe-' + today() + '.html', { type: 'text/html' }); if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Informe Entrenix' }); else { const r = await dl(); if (r === 'saved') toast('Informe guardado', 'ok'); } } catch (x) { if (x && x.name !== 'AbortError') toast('No se pudo compartir', 'err'); }
        }
      });
    } catch (e) { toast('No se pudo crear el informe: ' + e.message, 'err'); }
  };
  window.reportBuild = () => html();
  const _pf = V.profile;
  V.profile = function () {
    const h = _pf.apply(this, arguments);
    const card = `<div class="card"><h4>📄 Informe para mi médico o dietista</h4><p class="small muted" style="margin:6px 0 10px">Resumen de los últimos 28 días (peso, alimentación, entrenos, sueño). Se crea en tu dispositivo y lo compartes tú.</p><button class="btn block" data-act="reportMake">Crear informe</button></div>`;
    const i = h.lastIndexOf('</div>'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i);
  };
})();
