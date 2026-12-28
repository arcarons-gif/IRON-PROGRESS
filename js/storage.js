/* storage.js — persistencia: IndexedDB local + base privada en la nube (si está disponible) */
let S = null;                       // estado en memoria
const CORE_KEYS = ['profile', 'equipment', 'plan', 'schedule', 'settings', 'customFoods', 'customEx', 'exOver', 'menuBase', 'foodPref', 'recipes', 'planner', 'shop', 'photosMeta'];

/* ---------- IndexedDB ---------- */
const idb = (() => {
  let db = null, ok = true; const mem = { kv: {}, photos: {} };
  const open = () => new Promise(res => {
    try {
      const rq = indexedDB.open('ironprogress', 1);
      rq.onupgradeneeded = () => { const d = rq.result; d.createObjectStore('kv'); d.createObjectStore('photos'); };
      rq.onsuccess = () => { db = rq.result; res(true); };
      rq.onerror = () => { ok = false; res(false); };
      rq.onblocked = () => { ok = false; res(false); };
      setTimeout(() => { if (!db) { ok = false; res(false); } }, 3000);
    } catch (e) { ok = false; res(false); }
  });
  const tx = (store, mode, fn) => new Promise((res, rej) => {
    if (!ok || !db) return res(fn === 'noop' ? null : undefined);
    try { const t = db.transaction(store, mode); const r = fn(t.objectStore(store)); t.oncomplete = () => res(r && r.result !== undefined ? r.result : r); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); } catch (e) { rej(e); }
  });
  return {
    open,
    async writeShards(shards, names) {
      if (!this.ok) {
        for (const [name, rec] of Object.entries(shards)) mem.kv['shard:' + name] = rec;
        mem.kv.shards = names;
        return;
      }
      return new Promise((resolve, reject) => {
        const t = db.transaction('kv', 'readwrite');
        t.oncomplete = () => resolve();
        t.onabort = () => reject(t.error || new Error('Guardado cancelado'));
        t.onerror = () => {};
        try {
          const kv = t.objectStore('kv');
          for (const [name, rec] of Object.entries(shards)) kv.put(rec, 'shard:' + name);
          kv.put(names, 'shards');
        } catch (e) { try { t.abort(); } catch (_) {} reject(e); }
      });
    },
    async replaceSnapshot(shards, photos) {
      if (!this.ok) throw new Error('Almacenamiento persistente no disponible');
      return new Promise((resolve, reject) => {
        const t = db.transaction(['kv', 'photos'], 'readwrite');
        t.oncomplete = () => resolve();
        t.onabort = () => reject(t.error || new Error('Restauración cancelada'));
        t.onerror = () => {};
        try {
          const kv = t.objectStore('kv'), ps = t.objectStore('photos');
          kv.clear(); ps.clear();
          kv.put(Object.keys(shards), 'shards');
          for (const [name, rec] of Object.entries(shards)) kv.put(rec, 'shard:' + name);
          for (const p of photos) ps.put(p, p.id);
        } catch (e) { try { t.abort(); } catch (_) {} reject(e); }
      });
    },
    get ok() { return ok && !!db; },
    async get(store, key) { if (!this.ok) return mem[store][key]; return tx(store, 'readonly', s => s.get(key)); },
    async set(store, key, val) { if (!this.ok) { mem[store][key] = val; return; } return tx(store, 'readwrite', s => s.put(val, key)); },
    async del(store, key) { if (!this.ok) { delete mem[store][key]; return; } return tx(store, 'readwrite', s => s.delete(key)); },
    async keys(store) { if (!this.ok) return Object.keys(mem[store]); return tx(store, 'readonly', s => s.getAllKeys()); },
    async clear(store) { if (!this.ok) { mem[store] = {}; return; } return tx(store, 'readwrite', s => s.clear()); },
  };
})();

/* ---------- fragmentos (shards) ---------- */
const shardName = (kind, date) => kind === 'sess' || kind === 'food' ? `${kind}-${date.slice(0, 7)}` : kind === 'daily' ? `daily-${date.slice(0, 4)}` : kind;
function buildShard(name) {
  if (name === 'wellness') return { wellness: S.wellness || { diary: [], periods: [], health: [], labs: [] } };
  if (name === 'core') { const o = {}; CORE_KEYS.forEach(k => o[k] = S[k]); return o; }
  if (name === 'body') return { body: S.body };
  if (name === 'active') return { active: S.active };
  if (name.startsWith('sess-')) { const m = name.slice(5); return { sessions: S.sessions.filter(x => x.date.slice(0, 7) === m) }; }
  if (name.startsWith('food-')) { const m = name.slice(5), o = {}; for (const d in S.food) if (d.startsWith(m)) o[d] = S.food[d]; return { food: o }; }
  if (name.startsWith('daily-')) { const y = name.slice(6), o = {}; for (const d in S.daily) if (d.startsWith(y)) o[d] = S.daily[d]; return { daily: o }; }
  return {};
}
function applyShard(name, data) {
  if (!data) return;
  if (name === 'wellness') { if (data.wellness) S.wellness = data.wellness; return; }
  if (name === 'core') CORE_KEYS.forEach(k => { if (data[k] !== undefined) S[k] = data[k]; });
  else if (name === 'body') S.body = data.body || [];
  else if (name === 'active') S.active = data.active || null;
  else if (name.startsWith('sess-')) { const m = name.slice(5); S.sessions = S.sessions.filter(x => x.date.slice(0, 7) !== m).concat(data.sessions || []); S.sessions.sort((a, b) => a.startedAt - b.startedAt); }
  else if (name.startsWith('food-')) { const m = name.slice(5); for (const d in S.food) if (d.startsWith(m)) delete S.food[d]; Object.assign(S.food, data.food || {}); }
  else if (name.startsWith('daily-')) { const y = name.slice(6); for (const d in S.daily) if (d.startsWith(y)) delete S.daily[d]; Object.assign(S.daily, data.daily || {}); }
}
function allShardNames() {
  const n = new Set(['core', 'body', 'active']);
  if (S.wellness) n.add('wellness');
  S.sessions.forEach(s => n.add(shardName('sess', s.date)));
  Object.keys(S.food).forEach(d => n.add(shardName('food', d)));
  Object.keys(S.daily).forEach(d => n.add(shardName('daily', d)));
  return [...n];
}
function fillDefaults(st) {
  if (st.wellness === undefined) st.wellness = { diary: [], periods: [], health: [], labs: [] };
  const d = defaultState();
  for (const k in d) {
    if (st[k] === undefined) st[k] = d[k];
    else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && ['profile', 'equipment', 'settings', 'schedule', 'shop'].includes(k)) {
      for (const kk in d[k]) if (st[k][kk] === undefined) st[k][kk] = d[k][kk];
      if (k === 'equipment') { for (const kk in d.equipment.items) if (st.equipment.items[kk] === undefined) st.equipment.items[kk] = d.equipment.items[kk]; for (const kk in d.equipment.machineFns) if (st.equipment.machineFns[kk] === undefined) st.equipment.machineFns[kk] = d.equipment.machineFns[kk]; }
    }
  }
  return st;
}

/* ---------- nube (base privada del artefacto) ---------- */
const Cloud = { state: 'off', msg: 'No disponible', db: null, uid: null, last: null };
async function cloudInit() {
  try {
    const timeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
    if (!window.claude || !window.claude.use) { Cloud.msg = 'Sin conexión con el almacenamiento de Claude'; return false; }
    const user = await timeout(window.claude.use('user'), 10000);
    const db = await timeout(window.claude.use('db'), 10000);
    if (!db || !user) { Cloud.msg = 'Almacenamiento en la nube no disponible en esta vista (solo local)'; return false; }
    Cloud.uid = await user.id(); Cloud.db = db; Cloud.state = 'ok'; Cloud.msg = 'Sincronización activa'; return true;
  } catch (e) { Cloud.state = 'error'; Cloud.msg = 'Error al iniciar la nube: ' + (e && e.message || e); return false; }
}
const cloudColl = () => Cloud.db.collection('data/users/' + Cloud.uid);
async function cloudReadAll() {
  const snap = await Promise.race([cloudColl().get(), new Promise((_, rej) => setTimeout(() => rej(new Error('tiempo de espera')), 12000))]);
  const out = {}; let docs = snap && snap.docs ? snap.docs : Array.isArray(snap) ? snap : [];
  if (!docs.length && snap && typeof snap.forEach === 'function') { docs = []; snap.forEach(d => docs.push(d)); }
  for (const d of docs) {
    const id = d.id || d.key; let data = typeof d.data === 'function' ? d.data() : (d.data || d);
    if (id && data && data.json) { try { out[id] = { ts: data.ts || 0, data: JSON.parse(data.json) }; } catch (e) { } }
  }
  return out;
}
async function cloudWrite(name, rec) {
  await cloudColl().doc(name).set({ ts: rec.ts, json: JSON.stringify(rec.data) });
}

/* ---------- guardado ---------- */
const Store = {
  dirty: new Set(), cloudDirty: new Set(), tLocal: null, tCloud: null, busy: false, localTs: {},
  touch(kind, date) {
    const name = date || ['core', 'body', 'active'].includes(kind) ? shardName(kind, date) : kind;
    this.dirty.add(name); if (name !== 'wellness') this.cloudDirty.add(name);
    clearTimeout(this.tLocal); this.tLocal = setTimeout(() => this.flushLocal(), kind === 'active' ? 80 : 400);
    clearTimeout(this.tCloud); this.tCloud = setTimeout(() => this.flushCloud(), 2500);
  },
  async flushLocal() {
    if (this.localPending) { await this.localPending; return this.flushLocal(); }
    const names = [...this.dirty];
    if (!names.length) return;
    this.dirty.clear();
    const run = async () => {
      try {
        const records = {}, ts = Date.now();
        for (const n of names) records[n] = { ts, data: JSON.parse(JSON.stringify(buildShard(n))) };
        await idb.writeShards(records, allShardNames());
        for (const n of names) this.localTs[n] = ts;
        if (!this.dirty.size && idb.ok) { this.lastSave = Date.now(); this.lastError = null; }
        else if (!idb.ok) this.lastError = 'Almacenamiento temporal: exporta una copia';
      } catch (e) {
        for (const n of names) this.dirty.add(n);
        this.lastError = String(e); console.warn('IDB', e);
      }
    };
    this.localPending = run();
    try { await this.localPending; } finally { this.localPending = null; }
  },
  async flushCloud() {
    if (Cloud.state !== 'ok' || this.busy) { if (this.busy) { clearTimeout(this.tCloud); this.tCloud = setTimeout(() => this.flushCloud(), 1500); } return; }
    this.busy = true;
    try {
      const names = [...this.cloudDirty]; this.cloudDirty.clear();
      for (const n of names) { if (n === 'wellness') continue; try { await cloudWrite(n, { ts: this.localTs[n] || Date.now(), data: buildShard(n) }); Cloud.last = Date.now(); } catch (e) { Cloud.state = 'error'; Cloud.msg = 'Error al guardar en la nube: ' + (e && e.message || e); for (const pending of names.slice(names.indexOf(n))) this.cloudDirty.add(pending); break; } }
    } finally { this.busy = false; }
  },
  async flushNow() { clearTimeout(this.tLocal); await this.flushLocal(); },
  async load() {
    await idb.open();
    let st = null; const local = {};
    try {
      const indexed = await idb.get('kv', 'shards');
      // Recover committed shards even if a previous save failed to update the manifest.
      const keys = await idb.keys('kv');
      const names = [...new Set([...(Array.isArray(indexed) ? indexed : []), ...keys.filter(k => typeof k === 'string' && k.startsWith('shard:')).map(k => k.slice(6))])];
      if (names && names.length) {
        for (const n of names) { const r = await idb.get('kv', 'shard:' + n); if (r) local[n] = r; }
      }
    } catch (e) { console.warn(e); }
    st = defaultState(); S = st;
    st.sessions = []; st.food = {}; st.daily = {}; st.body = [];
    for (const n in local) { applyShard(n, local[n].data); this.localTs[n] = local[n].ts; }
    fillDefaults(S); applyExData();
    this.firstRun = !local.core;
    S.sessions.sort((a, b) => a.startedAt - b.startedAt);
    if (!S.profile.initDone) {
      S.profile.initDone = true; if (!S.profile.programStart) S.profile.programStart = today();
      if (!S.body.length) S.body.push({ id: uid(), date: today(), weight: S.profile.startWeight, src: 'inicial' });
      this.touch('core'); this.touch('body');
    }
    return this.firstRun;
  },
  /* sincroniza con la nube en segundo plano; devuelve true si cambió algo en memoria */
  async sync() {
    if (!(await cloudInit())) return false;
    let changed = false;
    try {
      const remote = await cloudReadAll();
      for (const n in remote) {
        // Preserve local-only wellness and unsaved local edits during remote sync.
        if (n === 'wellness' || this.dirty.has(n) || this.cloudDirty.has(n)) continue;
        const lt = this.localTs[n] || 0;
        if (remote[n].ts > lt + 500) { applyShard(n, remote[n].data); this.localTs[n] = remote[n].ts; try { await idb.set('kv', 'shard:' + n, remote[n]); } catch (e) { } changed = true; }
        else if (lt > remote[n].ts + 500) this.cloudDirty.add(n);
      }
      for (const n of allShardNames()) if (n !== 'wellness' && !remote[n] && this.localTs[n]) this.cloudDirty.add(n);
      if (changed) { fillDefaults(S); applyExData(); try { await idb.set('kv', 'shards', allShardNames()); } catch (e) { } }
      this.flushCloud();
      Cloud.last = Date.now();
    } catch (e) { Cloud.state = 'error'; Cloud.msg = 'Error de sincronización: ' + (e && e.message || e); }
    return changed;
  },
  async wipe() {
    await idb.clear('kv'); await idb.clear('photos');
    if (Cloud.state === 'ok') { try { const names = Object.keys(await cloudReadAll()); for (const n of names) await cloudColl().doc(n).delete(); } catch (e) { } }
    this.localTs = {}; S = defaultState(); S.profile.initDone = true; S.profile.programStart = today();
    S.body.push({ id: uid(), date: today(), weight: S.profile.startWeight, src: 'inicial' });
    allShardNames().forEach(n => { this.dirty.add(n); this.cloudDirty.add(n); }); await this.flushLocal(); this.flushCloud();
  },
};

/* ---------- fotos (siempre en este dispositivo) ---------- */
const Photos = {
  async resize(file, max = 1100) {
    const url = URL.createObjectURL(file);
    try {
      let img; try { img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img')); i.src = url; }); } catch (e) { try { img = await createImageBitmap(file); } catch (e2) { throw new Error('formato de imagen no compatible (prueba con otra foto o una captura)'); } }
      const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.min(1, max / Math.max(iw, ih)); const c = document.createElement('canvas');
      c.width = Math.round(iw * k); c.height = Math.round(ih * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.82);
    } finally { URL.revokeObjectURL(url); }
  },
  async add(file, date, view) {
    const data = await this.resize(file); const id = uid();
    await idb.set('photos', id, { id, date, view, data });
    S.photosMeta.push({ id, date, view }); Store.touch('core'); return id;
  },
  async get(id) { const r = await idb.get('photos', id); return r ? r.data : null; },
  async del(id) { await idb.del('photos', id); S.photosMeta = S.photosMeta.filter(p => p.id !== id); Store.touch('core'); },
  async all() { const out = []; for (const m of S.photosMeta) { const d = await this.get(m.id); if (d) out.push({ ...m, data: d }); } return out; },
};

/* ---------- copia de seguridad ---------- */
async function makeBackup(withPhotos = true) {
  await Store.flushNow();
  // A full backup must not silently omit a failed pending write.
  if (withPhotos && idb.ok && (Store.dirty.size || Store.lastError)) throw new Error('No se puede exportar una copia completa: guardado local pendiente o fallido');
  const st = JSON.parse(JSON.stringify(S));
  const photos = withPhotos ? await Photos.all() : [];
  if (withPhotos) {
    const ids = new Set(photos.map(p => p.id));
    const expected = new Set((st.photosMeta || []).map(p => p.id));
    if (ids.size !== photos.length || expected.size !== (st.photosMeta || []).length || [...ids].some(id => !expected.has(id))) throw new Error('No se puede exportar una copia completa: fotografías duplicadas o modificadas durante la exportación');
    if ((st.photosMeta || []).some(p => !ids.has(p.id))) throw new Error('No se puede exportar una copia completa: faltan fotografías');
  }
  return JSON.stringify({ app: 'IRON PROGRESS', version: 1, exported: new Date().toISOString(), state: st, photos });
}
function validateBackup(obj) {
  if (!obj || obj.app !== 'IRON PROGRESS' || !obj.state) throw new Error('El archivo no es una copia de IRON PROGRESS');
  const st = obj.state;
  for (const k of ['profile', 'equipment', 'plan', 'sessions', 'body', 'food']) if (st[k] === undefined) throw new Error('Copia incompleta: falta «' + k + '»');
  if (!Array.isArray(st.sessions) || !Array.isArray(st.body) || !Array.isArray(st.plan)) throw new Error('Formato de datos no válido');
  return st;
}
async function restoreBackup(obj) {
  const st = validateBackup(obj);
  const next = fillDefaults(JSON.parse(JSON.stringify(st)));
  next.profile.initDone = true;
  if (obj.photos !== undefined && !Array.isArray(obj.photos)) throw new Error('Formato de fotos no válido');
  const photos = [], ids = new Set();
  for (const p of (obj.photos || [])) {
    if (!p || typeof p.id !== 'string' || !p.id || typeof p.data !== 'string' || !p.data || ids.has(p.id)) throw new Error('Foto no válida o duplicada');
    ids.add(p.id); photos.push({ id: p.id, date: p.date, view: p.view, data: p.data });
  }
  if ((next.photosMeta || []).some(p => !ids.has(p.id))) throw new Error('Copia incompleta: faltan fotografías');
  next.photosMeta = photos.map(({id,date,view}) => ({id,date,view}));
  if (!idb.ok) throw new Error('Almacenamiento persistente no disponible');
  if (Store.busy || Store.localPending) throw new Error('Sincronización en curso; vuelve a intentarlo');
  const previous = S, shards = {}, ts = Date.now();
  // Build a detached snapshot synchronously, without exposing it across awaits.
  try {
    S = next;
    for (const n of allShardNames()) shards[n] = { ts, data: JSON.parse(JSON.stringify(buildShard(n))) };
  } finally { S = previous; }
  // Existing data remains intact if the transaction aborts.
  await idb.replaceSnapshot(shards, photos);
  S = next;
  applyExData();
  Store.localTs = Object.fromEntries(Object.keys(shards).map(n => [n, ts]));
  Store.dirty.clear();
  // Do not automatically overwrite remote history with an imported snapshot.
  Store.cloudDirty.clear();
}
