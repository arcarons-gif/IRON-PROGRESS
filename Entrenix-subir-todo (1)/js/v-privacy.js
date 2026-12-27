/* v-privacy.js — cada cuenta ve solo sus datos: si en este dispositivo entra OTRA cuenta, se borran los datos locales de la anterior (siguen en la nube de su dueño) */

/* ---- bóveda: copias que NUNCA se borran al cambiar de cuenta (base de datos aparte) ---- */
const Vault = (() => {
  let db = null;
  const open = () => db ? Promise.resolve(db) : new Promise(res => { try { const rq = indexedDB.open('entrenix-vault', 1); rq.onupgradeneeded = () => rq.result.createObjectStore('v'); rq.onsuccess = () => { db = rq.result; res(db); }; rq.onerror = () => res(null); } catch (e) { res(null); } });
  const run = async (mode, fn) => { const d = await open(); if (!d) return undefined; return new Promise(res => { try { const t = d.transaction('v', mode), r = fn(t.objectStore('v')); t.oncomplete = () => res(r && r.result); t.onerror = () => res(undefined); t.onabort = () => res(undefined); } catch (e) { res(undefined); } }); };
  return { put: (k, v) => run('readwrite', s => s.put(v, k)), get: k => run('readonly', s => s.get(k)), del: k => run('readwrite', s => s.delete(k)), keys: async () => (await run('readonly', s => s.getAllKeys())) || [] };
})();
window.Vault = Vault;
async function snapRec(withPhotos) {
  const shards = {}; allShardNames().forEach(n => { if (n === 'wellness') return; shards[n] = { ts: (Store.localTs && Store.localTs[n]) || Date.now(), data: buildShard(n) }; });
  const rec = { ts: Date.now(), uid: (typeof sbSess === 'function' && (sbSess() || {}).user || {}).id || null, name: (S.profile || {}).name || '', shards, photos: null, sess: S.sessions.length, days: Object.keys(S.food).length };
  if (withPhotos) { try { rec.photos = []; for (const k of await idb.keys('photos')) { const v = await idb.get('photos', k); if (v) rec.photos.push(v); } } catch (e) { rec.photos = null; } }
  return rec;
}
async function snapNow(tag, withPhotos) {
  try { if (!hasLocalData()) return; const rec = await snapRec(withPhotos); rec.tag = tag; await Vault.put(tag, rec); await pruneSnaps(); } catch (e) { console.warn('snap', e); }
}
async function pruneSnaps() { const ks = (await Vault.keys()).filter(k => /^snap:/.test(k)).sort(); while (ks.length > 8) await Vault.del(ks.shift()); }
async function applyRec(rec) {
  try { await idb.clear('kv'); if (rec.photos) { await idb.clear('photos'); for (const p of rec.photos) await idb.set('photos', p.id, p); } } catch (e) { }
  Store.localTs = {}; S = defaultState(); S.sessions = []; S.food = {}; S.daily = {}; S.body = [];
  for (const n in rec.shards) applyShard(n, rec.shards[n].data);
  fillDefaults(S); applyExData(); S.sessions.sort((a, b) => a.startedAt - b.startedAt); S.profile.initDone = true;
  Store.dirty.clear(); allShardNames().forEach(n => { Store.dirty.add(n); Store.cloudDirty.add(n); }); await Store.flushLocal(); Store.flushCloud();
}
function hasLocalData() { return !!(S.sessions.length || Object.keys(S.food).length || (S.settings && (S.settings.setupDone || S.settings.gustosDone)) || S.body.length > 1 || (S.photosMeta || []).length); }
(function () {
  if (typeof sbFirstSync !== 'function') return;
  const uidNow = () => { try { return (sbSess() || {}).user.id || null; } catch (e) { return null; } };
  const hasLocal = hasLocalData;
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
    await snapNow('snap:pre-sync', false);
    if (u && owner && owner !== u) {
      if (hasLocal()) {
        const ok = await confirmDlg('Este dispositivo tiene datos de otra cuenta', 'Para proteger la privacidad, los datos de la otra cuenta se guardan aparte en este dispositivo (no se pierden ni los verá esta cuenta). Verás solo los de la cuenta con la que acabas de entrar.', 'Continuar');
        if (!ok) { try { sbLS.del('iron_sb_sess'); Cloud.state = 'off'; Cloud.backend = null; } catch (e) { } render(); return; }
        try { await Vault.put('acct:' + owner, await snapRec(true)); } catch (e) { }
      }
      await localReset(); sbLS.del('iron_sb_first');
      const mine = await Vault.get('acct:' + u);   /* si esta cuenta ya estuvo aquí, se recuperan sus datos locales (fotos incluidas) */
      if (mine && mine.shards) { await applyRec(mine); }
    }
    const r = await _first.apply(this, arguments);
    if (u && sbLS.get('iron_sb_first')) sbLS.set('iron_owner', u);
    return r;
  };
  /* copia automática diaria */
  setTimeout(() => { snapNow('snap:' + today(), false); }, 6000);
  /* pantalla de recuperación */
  const _vp = V.profile;
  V.profile = function () {
    const h = _vp.apply(this, arguments);
    const card = `<div class="card"><div class="ctitle"><h4>🛟 Copias automáticas</h4></div><p class="small muted" style="margin:6px 0 10px">La app guarda sola una copia diaria en este dispositivo. Si algún día falta algo, aquí puedes recuperarlo.</p><button class="btn block" data-act="vaultOpen">Ver copias</button></div>`;
    const i = h.lastIndexOf('</div>'); return i < 0 ? h + card : h.slice(0, i) + card + h.slice(i);
  };
  ACT.vaultOpen = async () => {
    const ks = (await Vault.keys()).sort().reverse(), items = [];
    for (const k of ks) { const r = await Vault.get(k); if (r) items.push([k, r]); }
    const lab = (k, r) => k.startsWith('acct:') ? 'Cuenta anterior de este dispositivo' + (r.name ? ' (' + esc(r.name) + ')' : '') : 'Copia ' + (k.replace('snap:', '') === 'pre-sync' ? 'antes de sincronizar' : k.replace('snap:', ''));
    const m = openSheet(`<h2>🛟 Copias automáticas</h2>${items.length ? items.map(([k, r], i) => `<div class="row sb" style="padding:10px 0;border-bottom:1px solid var(--line)"><div><b class="small">${lab(k, r)}</b><div class="small muted">${new Date(r.ts).toLocaleString('es-ES')} · ${r.sess || 0} entrenos · ${r.days || 0} días de comidas</div></div><button class="btn sm" data-i="${i}">Recuperar</button></div>`).join('') : '<p class="muted small">Todavía no hay copias. Se crean solas cuando tienes datos.</p>'}<button class="btn ghost block" data-x style="margin-top:12px">Cerrar</button>`);
    m.el.addEventListener('click', async e => {
      if (e.target.closest('[data-x]')) return m.close();
      const b = e.target.closest('[data-i]'); if (!b) return; const [k, r] = items[+b.dataset.i];
      if (!(await confirmDlg('¿Recuperar esta copia?', 'Sustituye los datos actuales de este dispositivo por los de la copia. Antes se guarda una copia de lo que tienes ahora.', 'Recuperar'))) return;
      await snapNow('snap:antes-de-recuperar', true); await applyRec(r); m.close(); toast('Copia recuperada', 'ok'); render();
    });
  };
})();
