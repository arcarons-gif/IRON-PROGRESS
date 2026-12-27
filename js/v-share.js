/* v-share.js — compartir el resumen de un entreno como texto (hoja de compartir del móvil o copiar) */
(() => {
  function text(sess) {
    const st = sessionStats(sess), pr = detectPRs(sess); const lines = [];
    lines.push(`🏋️ ${sess.dayName} · ${fmtLong(sess.date)}`);
    lines.push(`⏱ ${fmtDur(sess.durationSec)} · ${nf(st.vol, 0)} kg de volumen`);
    sess.exercises.forEach(e => {
      const ex = exOf(e.exId); if (!ex) return; const ss = e.sets.filter(s => s.done !== false && s.type !== 'warm' && s.reps > 0); if (!ss.length) return;
      lines.push(`• ${ex.n}: ` + ss.map(s => `${nf(s.w || 0, 1)}×${s.reps}${s.type === 'drop' ? ' (drop)' : s.type === 'fail' ? ' (fallo)' : ''}`).join(' · '));
    });
    if (pr.prs && pr.prs.length) lines.push('🏆 Récords: ' + pr.prs.map(r => exOf(r.exId).n).join(', '));
    lines.push('— ENTRENIX');
    return lines.join('\n');
  }
  ACT.shareSession = async el => {
    const sess = S.sessions.find(s => s.id === el.dataset.id); if (!sess) return; const t = text(sess);
    try { if (navigator.share) { await navigator.share({ title: sess.dayName, text: t }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(t); toast('Resumen copiado', 'ok'); } catch (e) { openSheet(`<h2>Resumen</h2><textarea class="inp" style="height:220px;width:100%">${esc(t)}</textarea>`); }
  };
  const _sm = V.summary;
  V.summary = function (p) {
    const h = _sm.apply(this, arguments); if (!S.sessions.find(s => s.id === p.id)) return h;
    const btn = `<button class="btn block" data-act="shareSession" data-id="${esc(p.id)}" style="margin:12px 0">📤 Compartir resumen</button>`;
    const i = h.lastIndexOf('</div>'); return i < 0 ? h + btn : h.slice(0, i) + btn + h.slice(i);
  };
  window.sessionText = text;
})();
