/* v-learn.js — el entrenador aprende de TUS resultados: constancia, hábitos de comida, ejercicios que progresan o se estancan */
const LW = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const lwp = i => LW[i] + (i >= 5 ? 's' : ''), lwd = d => (parseISO(d).getDay() + 6) % 7;
function learned() {
  const out = [], t = today(), need = [];
  /* 1) constancia por día de la semana (últimas 8 semanas) */
  const miss = Array(7).fill(0), plan = Array(7).fill(0); let tp = 0, td = 0;
  for (let i = 1; i <= 56; i++) { const d = addDays(t, -i); if (d < (S.profile.programStart || '0000')) continue; if (plannedFor(d).length) { const w = lwd(d); plan[w]++; tp++; if (sessionsOn(d).length) td++; else miss[w]++; } }
  if (tp >= 6) {
    const rate = Math.round(td / tp * 100); out.push({ ic: rate >= 80 ? '🟢' : rate >= 55 ? '🟡' : '🔴', t: `Cumples el ${rate}% de tus entrenos previstos`, d: `${td} de ${tp} en las últimas 8 semanas.` });
    let wi = -1, wr = 0; plan.forEach((p, i) => { if (p >= 3 && miss[i] / p > wr) { wr = miss[i] / p; wi = i; } });
    if (wi >= 0 && wr >= .4) out.push({ ic: '📅', t: `Los ${lwp(wi)} te cuesta entrenar`, d: `Te saltas el ${Math.round(wr * 100)}% de esas sesiones. Puedes moverlas a otro día en Entreno → Programa → Semana tipo.`, act: 'editWeek', lab: 'Cambiar días' });
  } else need.push('entrenar unas semanas');
  /* 2) hora habitual */
  const hrs = S.sessions.filter(s => s.startedAt).slice(-30).map(s => new Date(s.startedAt).getHours());
  if (hrs.length >= 6) { const b = [0, 0, 0, 0]; hrs.forEach(h => b[h < 12 ? 0 : h < 16 ? 1 : h < 20 ? 2 : 3]++); const k = b.indexOf(Math.max(...b)); if (b[k] / hrs.length >= .55) out.push({ ic: '⏰', t: `Sueles entrenar ${['por la mañana', 'a mediodía', 'por la tarde', 'por la noche'][k]}`, d: `${Math.round(b[k] / hrs.length * 100)}% de tus sesiones. Lo tengo en cuenta para los recordatorios y para la comida pre-entreno.` }); }
  /* 3) comida por día de la semana (últimas 4 semanas) */
  const ks = Array.from({ length: 7 }, () => []), ps = []; let logged = 0;
  for (let i = 0; i < 28; i++) { const d = addDays(t, -i), x = dayTotals(d); if (x.k >= 800) { ks[lwd(d)].push(x.k); ps.push(x.p); logged++; } }
  if (logged >= 10) {
    const kc = S.settings.kcal; let wi = -1, wv = 1; ks.forEach((a, i) => { if (a.length >= 2) { const r = a.reduce((x, y) => x + y, 0) / a.length / kc; if (r < wv) { wv = r; wi = i; } } });
    if (wi >= 0 && wv < .85) out.push({ ic: '🍽️', t: `Los ${lwp(wi)} comes menos de lo previsto`, d: `Media de ${kcalFmt(Math.round(wv * kc))} kcal frente a ${kcalFmt(kc)}. Prepara esas comidas con antelación o añade un snack calórico.` });
    const okP = ps.filter(p => p >= S.settings.p * .9).length, pr = Math.round(okP / ps.length * 100);
    out.push({ ic: pr >= 70 ? '🟢' : '🟡', t: `Llegas a tu proteína el ${pr}% de los días`, d: pr >= 70 ? 'Muy buena constancia.' : 'Prueba a repartirla en 4 tomas o a añadir un batido.' });
    const cnt = {}; for (let i = 0; i < 28; i++) dayEntries(addDays(t, -i)).forEach(e => { if (e.name) cnt[e.name] = (cnt[e.name] || 0) + 1; });
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3).filter(x => x[1] >= 5); if (top.length) out.push({ ic: '⭐', t: 'Tus comidas de siempre', d: top.map(x => x[0]).join(', ') + '. Las tengo en cuenta al proponerte menús.' });
  } else need.push('anotar tus comidas (10 días)');
  /* 4) ejercicios que progresan o se estancan */
  const prog = [], stuck = [];
  const ids = new Set(); S.sessions.forEach(s => s.exercises.forEach(e => ids.add(e.exId)));
  ids.forEach(id => { const ex = exOf(id); if (!ex) return; const h = exerciseHistory(id); if (h.length < 4) return;
    const best = x => Math.max(...x.sets.map(s => (prValue(ex, s, x.bw) || { val: 0 }).val)); const first = best(h[0]), last3 = Math.max(...h.slice(-3).map(best)), prev = Math.max(...h.slice(0, -3).map(best));
    if (first > 0 && last3 > first * 1.08) prog.push({ n: ex.n, g: Math.round((last3 / first - 1) * 100) });
    else if (h.length >= 5 && last3 <= prev * 1.01) stuck.push(ex.n); });
  if (prog.length) { prog.sort((a, b) => b.g - a.g); out.push({ ic: '📈', t: 'Lo que más te está funcionando', d: prog.slice(0, 3).map(p => `${p.n} (+${p.g}%)`).join(', ') + '.' }); }
  if (stuck.length) out.push({ ic: '🧱', t: 'Posible estancamiento', d: stuck.slice(0, 3).join(', ') + ': llevas 3 sesiones sin mejorar. Prueba más descanso entre series, bajar 5-10% el peso y reconstruir, o cambiar de variante.' });
  if (!prog.length && !stuck.length) need.push('registrar 4+ sesiones del mismo ejercicio');
  return { items: out, need };
}
window.learnPrompt = () => { try { const L = learned().items; return L.length ? 'LO QUE HAS APRENDIDO DE SUS DATOS (usa solo si viene al caso):\n' + L.map(i => '- ' + i.t + '. ' + i.d).join('\n') + '\n\n' : ''; } catch (e) { return ''; } };
const _mpL = window.memPrompt; window.memPrompt = () => (_mpL ? _mpL() : '') + window.learnPrompt();
const _vCoachL = V.coach;
V.coach = function () {
  const raw = _vCoachL.apply(this, arguments); let L; try { L = learned(); } catch (e) { return raw; }
  const body = L.items.length ? L.items.map(i => `<div class="cst"><div class="s">${i.ic}</div><div class="grow"><div class="t">${esc(i.t)}</div><div class="d">${esc(i.d)}</div>${i.act ? `<button class="btn sm" style="margin-top:6px" data-act="${i.act}">${esc(i.lab)}</button>` : ''}</div></div>`).join('') : '<div class="hint small">Todavía estoy aprendiendo de ti. Cuantos más datos me des, más útil seré.</div>';
  const card = `<div class="card"><div class="ctitle"><h4>🧠 Lo que he aprendido de ti</h4></div>${body}${L.need.length && L.items.length < 4 ? `<div class="small faint" style="margin-top:8px">Para aprender más: ${esc(L.need.join(', '))}.</div>` : ''}</div>`;
  const i = raw.indexOf('<div class="hint small"'); return i >= 0 ? raw.slice(0, i) + card + raw.slice(i) : raw + card;
};
