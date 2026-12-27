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
  ACT.reportMake = async () => { try { const r = await saveFile('entrenix-informe-' + today() + '.html', build(), 'text/html'); if (r === 'saved') toast('Informe guardado: ábrelo e imprímelo como PDF', 'ok'); } catch (e) { toast('No se pudo crear el informe: ' + e.message, 'err'); } };
  window.reportBuild = build;
  const _pf = V.profile;
  V.profile = function () {
    const h = _pf.apply(this, arguments);
    const card = `<div class="card"><h4>📄 Informe para mi médico o dietista</h4><p class="small muted" style="margin:6px 0 10px">Resumen de los últimos 28 días (peso, alimentación, entrenos, sueño). Se crea en tu dispositivo y lo compartes tú.</p><button class="btn block" data-act="reportMake">Crear informe</button></div>`;
    const i = h.lastIndexOf('</div>'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i);
  };
})();
