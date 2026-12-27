/* v-videos.js — tu biblioteca de vídeos propios por ejercicio (se guardan solo en este dispositivo) */
(() => {
  const DB = 'ironvideos', MAX = 200 * 1024 * 1024;
  const open = () => new Promise((res, rej) => { try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('v'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  const run = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('v', mode), rq = fn(t.objectStore('v')); t.oncomplete = () => { db.close(); res(rq && rq.result); }; t.onerror = t.onabort = () => { db.close(); rej(t.error); }; }); };
  const Vid = { get: id => run('readonly', s => s.get(id)), set: (id, v) => run('readwrite', s => s.put(v, id)), del: id => run('readwrite', s => s.delete(id)) };
  window.ExVideos = Vid;
  let urlNow = null;
  const card = id => `<div class="card" id="exvid" data-ex="${esc(id)}"><div class="ctitle"><h4>🎥 Mi vídeo</h4></div><div id="exvid-body" class="small faint">Cargando…</div></div>`;
  async function paint() {
    const box = document.getElementById('exvid-body'); if (!box) return; const id = document.getElementById('exvid').dataset.ex;
    let rec = null; try { rec = await Vid.get(id); } catch (e) { box.innerHTML = 'Este dispositivo no permite guardar vídeos.'; return; }
    if (urlNow) { URL.revokeObjectURL(urlNow); urlNow = null; }
    if (rec && rec.blob) {
      urlNow = URL.createObjectURL(rec.blob);
      box.innerHTML = `<video src="${urlNow}" controls playsinline preload="metadata" style="width:100%;border-radius:12px;background:#000;max-height:320px"></video>
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn sm grow" data-act="exVidPick">Cambiar</button><button class="btn sm danger" data-act="exVidDel">Quitar</button></div>
      <div class="small faint" style="margin-top:6px">${esc(rec.name || 'vídeo')} · ${nf(rec.blob.size / 1048576, 1)} MB · solo en este dispositivo</div>`;
    } else {
      box.innerHTML = `<div class="small muted">Añade un vídeo tuyo de la técnica correcta para verlo antes de entrenar.</div><button class="btn sm block" data-act="exVidPick" style="margin-top:8px">＋ Añadir vídeo</button>
      <div class="small faint" style="margin-top:6px">Se guarda solo en este dispositivo (no entra en la copia de seguridad ni se sube a la nube).</div>`;
    }
  }
  const curEx = () => { const e = document.getElementById('exvid'); return e ? e.dataset.ex : null; };
  ACT.exVidPick = () => {
    const id = curEx(); if (!id) return;
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'video/*'; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
      if (f.size > MAX) { toast('El vídeo pesa más de 200 MB: recórtalo antes', 'err'); return; }
      try { await Vid.set(id, { blob: f, name: f.name, size: f.size, at: Date.now() }); toast('Vídeo guardado', 'ok'); } catch (e) { toast('No se pudo guardar el vídeo (¿poco espacio?)', 'err'); }
      paint();
    };
    inp.click();
  };
  ACT.exVidDel = async () => { const id = curEx(); if (!id) return; if (!(await confirmDlg('¿Quitar el vídeo?', 'Se borra de este dispositivo.', 'Quitar', true))) return; try { await Vid.del(id); } catch (e) { } paint(); };
  const _ex = V.exercise;
  V.exercise = function (p) {
    const h = _ex.apply(this, arguments); if (!p || !exOf(p.id)) return h;
    const k = '<div class="grid2" style="margin:12px 0">', i = h.indexOf(k); setTimeout(paint, 30);
    return i < 0 ? h : h.slice(0, i) + card(p.id) + h.slice(i);
  };
})();
