/* v-scan.js — escáner de código de barras con la cámara (BarcodeDetector del navegador; si no existe, queda la búsqueda escrita) */
(() => {
  const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
  const supported = () => 'BarcodeDetector' in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
  let stream = null, timer = null;
  function stop() { clearInterval(timer); timer = null; if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
  async function scan(onCode, host) {
    const det = new BarcodeDetector({ formats: FORMATS });
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    const v = document.createElement('video'); v.setAttribute('playsinline', ''); v.muted = true; v.srcObject = stream; v.style.cssText = 'width:100%;border-radius:12px;background:#000;max-height:260px;object-fit:cover';
    host.innerHTML = ''; host.appendChild(v); await v.play();
    let busy = false;
    timer = setInterval(async () => {
      if (busy || v.readyState < 2) return; busy = true;
      try { const r = await det.detect(v); if (r && r[0] && r[0].rawValue) { const code = r[0].rawValue; stop(); onCode(code); } } catch (e) { }
      busy = false;
    }, 300);
  }
  const _off = ACT.fitOff;
  ACT.fitOff = function () {
    const r = _off.apply(this, arguments);
    try {
      const sh = [...document.querySelectorAll('.sheet')].pop(); if (!sh) return r;
      const q = sh.querySelector('#offq'), go = sh.querySelector('[data-go]'); if (!q || !go) return r;
      const holder = document.createElement('div'); holder.id = 'scanbox';
      holder.innerHTML = supported()
        ? '<button class="btn block" data-scan style="margin:0 0 8px">📷 Escanear código de barras</button><div id="scanview"></div>'
        : '<div class="small faint" style="margin-bottom:8px">Tu navegador no permite escanear con la cámara. Escribe el número bajo las rayas.</div>';
      q.closest('.field').insertAdjacentElement('afterend', holder);
      const b = holder.querySelector('[data-scan]');
      if (b) b.onclick = async () => {
        const view = holder.querySelector('#scanview'); b.disabled = true; b.textContent = 'Apunta al código…';
        try { await scan(code => { q.value = code; b.disabled = false; b.textContent = '📷 Escanear otro'; view.innerHTML = ''; toast('Código ' + code, 'ok'); go.click(); }, view); }
        catch (e) { stop(); b.disabled = false; b.textContent = '📷 Escanear código de barras'; view.innerHTML = `<div class="small muted">No he podido usar la cámara (${esc((e && e.name) || 'error')}). Revisa el permiso de cámara del navegador o escribe el número.</div>`; }
      };
      const mo = new MutationObserver(() => { if (!document.body.contains(sh)) { stop(); mo.disconnect(); } }); mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) { }
    return r;
  };
  window.BarcodeScan = { supported, stop };
})();
