/* v-backupnudge.js — recordatorio de copia de seguridad (tus datos viven en este dispositivo salvo que uses cuenta) */
(() => {
  const _sf = saveFile;
  saveFile = async function (name) {
    const r = await _sf.apply(this, arguments);
    try { if (r === 'saved' && /^(entrenix|iron-progress)-copia/.test(name || '')) { S.settings.lastBackup = today(); Store.touch('core'); } } catch (e) { }
    return r;
  };
  const days = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5);
  function due() {
    try {
      if (S.settings.nudgeOff) return false;
      if (typeof sbSess === 'function' && sbSess()) return false;            // con cuenta ya se sincroniza
      const t = today(), snooze = S.settings.nudgeSnooze; if (snooze && snooze > t) return false;
      const first = (S.body && S.body[0] && S.body[0].date) || (S.sessions && S.sessions[0] && S.sessions[0].date) || t;
      const last = S.settings.lastBackup;
      if (last) return days(last, t) >= 14;
      return days(first, t) >= 7;
    } catch (e) { return false; }
  }
  ACT.nudgeLater = () => { S.settings.nudgeSnooze = addDays(today(), 7); Store.touch('core'); render(true); };
  ACT.nudgeOff = () => { S.settings.nudgeOff = true; Store.touch('core'); render(true); toast('No te lo recordaré más', 'ok'); };
  const _home = V.home;
  V.home = function () {
    const h = _home.apply(this, arguments); if (!due()) return h;
    const last = S.settings.lastBackup, msg = last ? `Tu última copia es de hace ${days(last, today())} días.` : 'Aún no has hecho ninguna copia.';
    const card = `<div class="card"><h4>💾 Haz una copia de seguridad</h4><p class="small muted" style="margin:6px 0 10px">${msg} Tus datos están solo en este dispositivo: si pierdes el móvil o borras el navegador, se pierden. Tarda 10 segundos.</p><button class="btn primary block" data-act="exportJSON">Guardar copia ahora</button><div class="row" style="gap:8px;margin-top:8px"><button class="btn sm grow" data-act="nudgeLater">En 7 días</button><button class="btn sm grow" data-act="nudgeOff">No volver a avisar</button></div></div>`;
    const i = h.indexOf('<div class="card'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i);
  };
})();
