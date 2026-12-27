/* v-ideal.js — peso ideal orientativo + objetivos propuestos según los datos de cada persona */
const IDEAL_BMI = { lo: 18.5, hi: 24.9 };
/* w: {sex:'M'|'F', age, height(cm), weight(kg), days, level, fat(%)?}  →  propuesta o {blocked} */
function idealCalc(w) {
  const age = +w.age, h = +w.height, wt = +w.weight;
  if (!(age >= 14 && h >= 120 && wt >= 30)) return null;
  if (age < 18) return { blocked: 'Eres menor de 18 años: el peso ideal depende del crecimiento y no te propongo un número. Consúltalo con tu pediatra o médico.' };
  const m2 = (h / 100) ** 2, male = w.sex === 'M', bmi = wt / m2;
  const lo = IDEAL_BMI.lo * m2, hi = IDEAL_BMI.hi * m2;
  const strong = (+w.days || 0) >= 3 && /inter|adv|avanz/i.test(String(w.level || ''));
  let ideal = (male ? 22.5 : 21.5) * m2, via = 'IMC saludable';
  const fat = +w.fat;
  if (fat > 3 && fat < 60) { const lean = wt * (1 - fat / 100), tf = male ? 0.14 : 0.23; const x = lean / (1 - tf); if (x > 0) { ideal = x; via = 'tu masa magra y un % de grasa de ' + Math.round(tf * 100) + ' %'; } }
  ideal = Math.max(lo, Math.min(strong ? hi * 1.08 : hi, ideal));
  const diff = ideal - wt;
  let goal = 'maintain';
  if (bmi >= IDEAL_BMI.hi + 0.05 && !(strong && (!fat || (male ? fat < 20 : fat < 30)))) goal = 'lose';
  else if (diff > 1.5) goal = 'gain';
  else if (diff < -1.5 && bmi > 23.5 && !strong) goal = 'lose';
  if (goal === 'maintain' && (+w.days || 0) >= 3) goal = 'recomp';
  const flat = goal === 'maintain' || goal === 'recomp';
  const target = flat ? Math.round(wt * 2) / 2 : Math.round(ideal * 2) / 2;
  const lvl = /princ|beg/i.test(String(w.level || '')) ? 0.35 : /adv|avanz/i.test(String(w.level || '')) ? 0.2 : 0.25;
  const rate = goal === 'gain' ? lvl : goal === 'recomp' ? 0 : goal === 'lose' ? Math.round(Math.min(wt * 0.007, wt * 0.01) * 20) / 20 || 0.25 : 0;
  const weeks = flat || !rate ? 0 : Math.ceil(Math.abs(target - wt) / rate);
  const plan = obCalc({ sex: w.sex, age, height: h, weight: wt, days: +w.days || 4, goal, rate: rate || 0.25 });
  const d = new Date(); d.setDate(d.getDate() + weeks * 7);
  return { bmi, lo, hi, ideal, via, goal, target, rate: plan.rate, weeks, date: weeks ? d.toISOString().slice(0, 10) : null, plan, strong };
}
const idealGoalTxt = { gain: 'Ganar peso (músculo)', lose: 'Perder grasa', recomp: 'Tonificar (mantener peso)', maintain: 'Mantener tu peso' };
function idealHtml(r, compact) {
  if (!r) return '';
  if (r.blocked) return `<div class="card flat"><div class="small amber">${esc(r.blocked)}</div></div>`;
  const kg = x => nf(x, 1) + ' kg', row = (a, b) => `<div class="row sb" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="muted small">${a}</span><b class="small" style="text-align:right">${b}</b></div>`;
  return `<div class="small muted" style="margin-bottom:6px">Peso orientativo: <b>${kg(r.ideal)}</b> (rango saludable ${nf(r.lo, 0)}–${nf(r.hi, 0)} kg)</div>`
    + row('Tu IMC ahora', nf(r.bmi, 1)) + row('Objetivo propuesto', idealGoalTxt[r.goal])
    + (r.goal !== 'maintain' && r.goal !== 'recomp' ? row('Peso meta', kg(r.target)) + row('Ritmo', nf(r.rate, 2) + ' kg/semana') + row('Plazo aproximado', '≈ ' + r.weeks + ' semanas' + (r.date ? ' (' + fmtDate(r.date) + ')' : '')) : '')
    + (compact ? '' : row('Calorías', kcalFmt(r.plan.kcal) + ' kcal') + row('Proteína · Hidr. · Grasa', r.plan.p + ' · ' + r.plan.c + ' · ' + r.plan.f + ' g'))
    + `<div class="small faint" style="margin-top:8px">Es una referencia calculada con tu altura, sexo y edad${r.strong ? ' (con margen extra porque entrenas fuerza: el músculo pesa)' : ''}, usando ${esc(r.via)}. No es un diagnóstico: si tienes dudas o una enfermedad, consúltalo con tu médico.</div>`;
}
function idealFromState() {
  const p = S.profile, su = S.settings.setup || {}; let fat = null;
  try { const b = (S.body || []).filter(x => x.fat != null).sort((a, b) => a.date < b.date ? -1 : 1); if (b.length) fat = b[b.length - 1].fat; } catch (e) { }
  return idealCalc({ sex: p.sex === 'Femenino' ? 'F' : 'M', age: p.age, height: p.height, weight: latestWeight(), days: su.days, level: su.level, fat });
}
ACT.idealApply = async () => {
  const r = idealFromState(); if (!r || r.blocked) return;
  const su = S.settings.setup || (S.settings.setup = {}), st = S.settings;
  const txt = `${idealGoalTxt[r.goal]}${r.goal !== 'maintain' && r.goal !== 'recomp' ? ' hasta ' + nf(r.target, 1) + ' kg a ' + nf(r.rate, 2) + ' kg/semana' : ''}. Calorías ${kcalFmt(r.plan.kcal)} kcal · P ${r.plan.p} · H ${r.plan.c} · G ${r.plan.f} g.`;
  if (!(await confirmDlg('¿Aplicar esta propuesta?', txt + ' Sustituye tu objetivo y tus números diarios actuales (queda anotado en el historial).', 'Aplicar'))) return;
  const before = `${GOALS_TXT[su.goal] || '—'}, ${kcalFmt(st.kcal)} kcal`;
  su.goal = r.goal; S.profile.goals = [r.target]; st.rateKg = r.rate; st.kcal = r.plan.kcal; st.p = r.plan.p; st.c = r.plan.c; st.f = r.plan.f; st.water = r.plan.water;
  (st.objLog || (st.objLog = [])).push({ d: today(), t: `Propuesta automática aplicada: ${txt} (antes: ${before})` });
  Store.touch('core'); toast('Propuesta aplicada', 'ok'); render();
};
const GOALS_TXT = { gain: 'Hipertrofia / ganar peso', lose: 'Adelgazar / perder grasa', recomp: 'Tonificar', maintain: 'Mantener' };
/* en Objetivos, arriba */
(function () {
  if (typeof V === 'undefined' || !V.train) return;
  const prev = V.train;
  V.train = function () {
    let h = prev.apply(this, arguments);
    if (UI.sub.train !== 'obj') return h;
    try {
      const r = idealFromState(), i = h.indexOf('<div class="card"'); if (!r || i < 0) return h;
      const card = `<div class="card"><div class="ctitle"><h4>✨ Peso ideal y plan sugerido</h4></div>${idealHtml(r)}${r.blocked ? '' : '<button class="btn primary block" style="margin-top:10px" data-act="idealApply">Aplicar esta propuesta</button>'}</div>`;
      h = h.slice(0, i) + card + h.slice(i);
    } catch (e) { }
    return h;
  };
})();
