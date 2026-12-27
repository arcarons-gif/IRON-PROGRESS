/* v-train3.js — drop sets y series al fallo (con peso sugerido) y aviso de récord personal en el momento */
(() => {
  const _st = ACT.setType;
  ACT.setType = function (el) {
    const A = S.active, v = el.dataset.v; 
    try { const e = A.exercises[A.cur], s = e.sets.find(x => x.id === _openSet); if (s && v === 'drop' && !s.done) { const i = e.sets.indexOf(s), ref = [...e.sets.slice(0, i)].reverse().find(x => x.type !== 'warm' && x.w > 0); if (ref) s.w = Math.max(0, Math.round(ref.w * 0.8 * 2) / 2); } } catch (er) { }
    return _st.apply(this, arguments);
  };
  const _sd = ACT.setDone;
  ACT.setDone = function (el) {
    let idx = -1; try { idx = +el.closest('[data-si]').dataset.si; } catch (er) { }
    const r = _sd.apply(this, arguments);
    try {
      const A = S.active, e = A.exercises[A.cur], st = e.sets[idx];
      if (st && st.done && st.type !== 'warm' && st.type !== 'drop') {
        const v = prValue(exOf(e.exId), st, A.bw);
        if (v) {
          const b = bestOf(e.exId), prev = Math.max(b ? b.val : 0, e.prBest || 0);
          if (b && v.kind === b.kind && v.val > prev) { toast('🏆 ¡Récord personal! ' + (v.kind === 'e1rm' ? nf(st.w, 2) + ' kg × ' + st.reps : st.reps + ' reps'), 'ok'); try { if (navigator.vibrate) navigator.vibrate([60, 40, 60]); } catch (er) { } }
          e.prBest = Math.max(prev, v.val);
        }
      }
    } catch (er) { }
    return r;
  };
})();
