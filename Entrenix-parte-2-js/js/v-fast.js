/* v-fast.js — temporizador de ayuno intermitente (opcional; no está pensado para todo el mundo) */
(() => {
  const GOALS = [12, 14, 16, 18, 20, 24], st = () => S.settings;
  const fmt = ms => { const m = Math.max(0, Math.floor(ms / 60000)); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min'; };
  const log = () => st().fastLog || (st().fastLog = []);
  function inner() {
    const f = st().fast, goal = st().fastGoal || 16;
    const warn = '<div class="small faint" style="margin-top:8px">No lo uses si estás embarazada o en lactancia, tienes diabetes, tomas medicación que requiera comida, o has tenido un trastorno de la conducta alimentaria. Si estás en volumen, el ayuno puede dificultar llegar a tus calorías: úsalo solo si te encaja.</div>';
    if (f) {
      const el = Date.now() - f.start, g = f.goalH * 3600e3, pct = Math.min(100, el / g * 100), done = el >= g;
      return `<div class="row sb" style="align-items:baseline"><div id="fast-t" style="font-size:30px;font-weight:800">${fmt(el)}</div><div class="small muted">objetivo ${f.goalH} h</div></div>
      <div class="bar" style="margin:8px 0"><i id="fast-b" style="width:${pct}%"></i></div>
      <div class="small muted" id="fast-s">${done ? '✅ Objetivo cumplido. Puedes terminar cuando quieras.' : 'Faltan ' + fmt(g - el)}</div>
      <button class="btn block" data-act="fastEnd" style="margin-top:10px">Terminar ayuno</button>${warn}`;
    }
    const L = log().slice(-3).reverse();
    return `<div class="small muted" style="margin-bottom:6px">Objetivo de horas</div><div class="row wrap" style="gap:6px;margin-bottom:10px">${GOALS.map(h => `<button class="chip ${h === goal ? 'on' : ''}" data-act="fastGoal" data-h="${h}">${h} h</button>`).join('')}</div>
    <div class="row" style="gap:8px"><button class="btn primary grow" data-act="fastStart">Empezar ahora</button><button class="btn grow" data-act="fastStartAgo">Empecé antes…</button></div>
    ${L.length ? `<div class="small faint" style="margin-top:10px">Últimos: ${L.map(x => fmt(x.end - x.start) + (x.end - x.start >= x.goalH * 3600e3 ? ' ✓' : '')).join(' · ')}</div>` : ''}${warn}`;
  }
  ACT.fastGoal = el => { st().fastGoal = +el.dataset.h; Store.touch('core'); render(true); };
  ACT.fastStart = () => { st().fast = { start: Date.now(), goalH: st().fastGoal || 16 }; UI.acc.fast = true; Store.touch('core'); toast('Ayuno iniciado', 'ok'); render(true); };
  ACT.fastStartAgo = async () => {
    const r = await formDlg({ title: '¿Hace cuánto empezaste?', fields: [{ name: 'h', label: 'Horas', type: 'number', value: 1, min: 0, max: 48, required: true }], submit: 'Empezar' }); if (!r) return;
    st().fast = { start: Date.now() - r.h * 3600e3, goalH: st().fastGoal || 16 }; UI.acc.fast = true; Store.touch('core'); render(true);
  };
  ACT.fastEnd = async () => {
    const f = st().fast; if (!f) return; const el = Date.now() - f.start;
    if (!(await confirmDlg('¿Terminar el ayuno?', 'Llevas ' + fmt(el) + '.', 'Terminar', false))) return;
    log().push({ start: f.start, end: Date.now(), goalH: f.goalH }); if (log().length > 60) st().fastLog = log().slice(-60); st().fast = null; Store.touch('core'); toast('Ayuno guardado: ' + fmt(el), 'ok'); render(true);
  };
  setInterval(() => { try { const f = st().fast, t = document.getElementById('fast-t'); if (!f || !t) return; const el = Date.now() - f.start, g = f.goalH * 3600e3; t.textContent = fmt(el); const b = document.getElementById('fast-b'); if (b) b.style.width = Math.min(100, el / g * 100) + '%'; const s = document.getElementById('fast-s'); if (s) s.textContent = el >= g ? '✅ Objetivo cumplido. Puedes terminar cuando quieras.' : 'Faltan ' + fmt(g - el); } catch (e) { } }, 30000);
  const _nut = V.nutri;
  V.nutri = function () {
    const h = _nut.apply(this, arguments);
    try {
      if (UI.sub.nutri && UI.sub.nutri !== 'comer') return h;
      const card = accHtml('fast', '⏱ Ayuno intermitente', st().fast ? 'En curso' : 'Opcional', inner(), !!st().fast);
      const i = h.indexOf('<details class="acc"'); return i < 0 ? h : h.slice(0, i) + card + h.slice(i);
    } catch (e) { return h; }
  };
})();
