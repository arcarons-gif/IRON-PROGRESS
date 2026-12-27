/* v-privacy.js — cada cuenta ve solo sus datos: si en este dispositivo entra OTRA cuenta, se borran los datos locales de la anterior (siguen en la nube de su dueño) */
(function () {
  if (typeof sbFirstSync !== 'function') return;
  const uidNow = () => { try { return (sbSess() || {}).user.id || null; } catch (e) { return null; } };
  const hasLocal = () => !!(S.sessions.length || Object.keys(S.food).length || (S.settings && (S.settings.setupDone || S.settings.gustosDone)) || S.body.length > 1 || (S.photosMeta || []).length);
  async function localReset() {
    try { await idb.clear('kv'); await idb.clear('photos'); } catch (e) { }
    Store.localTs = {}; Store.dirty.clear(); Store.cloudDirty.clear();
    S = defaultState(); S.settings.avoid = {}; S.profile.initDone = true; S.profile.programStart = today();
    S.body.push({ id: uid(), date: today(), weight: S.profile.startWeight, src: 'inicial' });
    allShardNames().forEach(n => Store.dirty.add(n)); await Store.flushLocal();   /* solo local: nada de esto se sube */
    try { UI.sub = UI.sub || {}; } catch (e) { }
  }
  window.localReset = localReset;
  try { const u0 = uidNow(); if (u0 && !sbLS.get('iron_owner') && sbLS.get('iron_sb_first')) sbLS.set('iron_owner', u0); } catch (e) { }
  const _first = sbFirstSync;
  sbFirstSync = async function () {
    const u = uidNow(), owner = sbLS.get('iron_owner');
    if (u && owner && owner !== u && hasLocal()) {
      const ok = await confirmDlg('Este dispositivo tiene datos de otra cuenta', 'Para proteger la privacidad, se borrarán de aquí los datos de la cuenta anterior (siguen en su nube). Verás solo los de la cuenta con la que acabas de entrar.', 'Borrar y continuar', true);
      if (!ok) { try { sbLS.del('iron_sb_sess'); Cloud.state = 'off'; Cloud.backend = null; } catch (e) { } render(); return; }
      await localReset(); sbLS.del('iron_sb_first');
    } else if (u && owner && owner !== u) { await localReset(); }
    const r = await _first.apply(this, arguments);
    if (u && sbLS.get('iron_sb_first')) sbLS.set('iron_owner', u);
    return r;
  };
})();
