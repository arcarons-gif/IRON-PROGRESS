/* util.js — utilidades generales */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const sum = a => a.reduce((x, y) => x + y, 0);
const avg = a => a.length ? sum(a) / a.length : null;
const round = (n, d = 0) => { const m = Math.pow(10, d); return Math.round((n + Number.EPSILON) * m) / m; };

/* ---------- fechas (siempre en hora local, formato AAAA-MM-DD) ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12, 0, 0); };
const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
const diffDays = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5);
const weekStart = s => { const d = parseISO(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
const dow = s => (parseISO(s).getDay() + 6) % 7; // 0 = lunes
const today = () => iso();
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DAYS3 = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fmtDate = (s, o = { day: 'numeric', month: 'short' }) => parseISO(s).toLocaleDateString('es-ES', o);
const fmtLong = s => parseISO(s).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtTime = ts => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

/* ---------- números ---------- */
const nf = (n, d = 1) => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('es-ES', { maximumFractionDigits: d, minimumFractionDigits: 0, useGrouping: false });
const nfg = (n, d = 0) => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('es-ES', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const kgf = n => n == null ? '—' : nf(n, 2) + ' kg';
const num = v => { if (v == null) return null; const s = String(v).trim().replace(',', '.'); if (s === '') return null; const n = Number(s); return isFinite(n) ? n : null; };
const fmtDur = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`; };
const fmtMin = sec => { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${pad(m % 60)} min` : `${m} min`; };

/* ---------- iconos propios (trazo, 24x24) ---------- */
const IC = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  food: '<path d="M7 3v8a2 2 0 002 2v8M11 3v8a2 2 0 01-2 2M9 3v6"/><path d="M17 21V3c-2 1-3.5 3.5-3.5 7 0 2 1 3 3.5 3"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  flame: '<path d="M12 3c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.500 6-11 6-11z"/>',
  moon: '<path d="M20 14.500A8 8 0 019.500 4 8 8 0 1020 14.500z"/>',
  pill: '<rect x="3" y="9" width="18" height="7" rx="3.500" transform="rotate(-35 12 12)"/><path d="M9.500 8.500l5 5"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="3.500"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  chevl: '<path d="M15 5l-7 7 7 7"/>',
  chevd: '<path d="M5 9l7 7 7-7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3M12 14v4M8 21h8"/>',
  down: '<path d="M12 4v12M6 11l6 6 6-6M4 21h16"/>',
  up: '<path d="M12 20V8M6 13l6-6 6 6M4 3h16"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  brain: '<path d="M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 003 3V4zM15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-3 3V4z"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.500 4.500 0 018-2.500A4.500 4.500 0 0120 9c0 6-8 11-8 11z"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500h.01"/>',
  cart: '<circle cx="9" cy="20" r="1.500"/><circle cx="18" cy="20" r="1.500"/><path d="M2 3h3l3 12h11l2-8H6"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  reset: '<path d="M4 4v6h6M4 10a8 8 0 112 7"/>',
  skip: '<path d="M5 5l9 7-9 7zM18 5v14"/>',
  star: '<path d="M12 3l2.800 5.800 6.200.9-4.500 4.400 1 6.200L12 17.300 6.500 20.300l1-6.200L3 9.700l6.200-.9z"/>',
  scale: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M8 10a4 4 0 018 0M12 10l2-2"/>',
  ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M16 8V5a2 2 0 00-2-2H5a2 2 0 00-2 2v9a2 2 0 002 2h3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19"/>',
  bed: '<path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 00-3-3h-7v5"/><circle cx="7" cy="11" r="1.500"/>',
  grip: '<path d="M9 5v.01M9 12v.01M9 19v.01M15 5v.01M15 12v.01M15 19v.01"/>',
};
const icon = (n, c = '') => `<svg class="icon ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;

/* ---------- toasts ---------- */
function toast(msg, type = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + type; t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 320); }, 2600);
}

/* ---------- modales ---------- */
let _modalStack = [];
function openSheet(html, opts = {}) {
  const ov = $('#overlay');
  const wrap = document.createElement('div');
  wrap.className = 'modal-wrap';
  wrap.innerHTML = `<div class="back"></div><div class="sheet ${opts.center ? 'center' : ''}">${opts.center ? '' : '<div class="grab"></div>'}${html}</div>`;
  ov.appendChild(wrap);
  const close = () => { wrap.remove(); _modalStack = _modalStack.filter(m => m !== api); opts.onClose && opts.onClose(); };
  const api = { el: wrap.querySelector('.sheet'), wrap, close };
  wrap.querySelector('.back').addEventListener('click', () => { if (!opts.sticky) close(); });
  /* arrastrar la barra (o tocarla) para cerrar */
  if (!opts.center) {
    let y0 = null, dy = 0, sh = null;
    const start = e => { const g = e.target.closest('.grab'); if (!g) return; sh = g.closest('.sheet'); y0 = e.touches ? e.touches[0].clientY : e.clientY; dy = 0; sh.style.animation = 'none'; sh.style.transition = 'none'; };
    const move = e => { if (y0 == null) return; const y = e.touches ? e.touches[0].clientY : e.clientY; dy = Math.max(0, y - y0); sh.style.transform = `translateX(-50%) translateY(${dy}px)`; if (e.cancelable) e.preventDefault(); };
    const end = () => { if (y0 == null) return; const el = sh; y0 = null; sh = null;
      if (dy > 70 || dy < 4) { el.style.transition = 'transform .18s'; el.style.transform = 'translateX(-50%) translateY(110%)'; setTimeout(close, 170); }
      else { el.style.transition = 'transform .18s'; el.style.transform = 'translateX(-50%)'; } };
    wrap.addEventListener('touchstart', start, { passive: true });
    wrap.addEventListener('touchmove', move, { passive: false });
    wrap.addEventListener('touchend', end); wrap.addEventListener('touchcancel', end);
    wrap.addEventListener('mousedown', e => { start(e); if (y0 == null) return; const mm = ev => move(ev), mu = () => { document.removeEventListener('mousemove', mm); document.removeEventListener('mouseup', mu); end(); }; document.addEventListener('mousemove', mm); document.addEventListener('mouseup', mu); });
  }
  _modalStack.push(api);
  return api;
}
function closeAllSheets() { [..._modalStack].forEach(m => m.close()); }
function confirmDlg(title, text, ok = 'Confirmar', danger = false) {
  return new Promise(res => {
    const m = openSheet(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p><div class="row" style="margin-top:14px"><button class="btn grow" data-r="0">Cancelar</button><button class="btn grow ${danger ? 'danger' : 'primary'}" data-r="1">${esc(ok)}</button></div>`, { center: true, onClose: () => res(false) });
    m.el.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { const v = b.dataset.r === '1'; m.wrap.remove(); _modalStack = _modalStack.filter(x => x !== m); res(v); } });
  });
}
/* formulario genérico con validación. fields: {name,label,type,value,min,max,step,required,options,help,unit} */
function formDlg({ title, fields, submit = 'Guardar', note = '', extra = '' }) {
  return new Promise(res => {
    const fh = fields.map(f => {
      const id = 'f_' + f.name;
      let inp;
      if (f.type === 'select') inp = `<select id="${id}" name="${f.name}">${f.options.map(o => { const v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o; return `<option value="${esc(v)}" ${String(v) === String(f.value) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
      else if (f.type === 'textarea') inp = `<textarea id="${id}" name="${f.name}" placeholder="${esc(f.placeholder || '')}">${esc(f.value ?? '')}</textarea>`;
      else if (f.type === 'checkbox') return `<div class="field chk"><input type="checkbox" id="${id}" name="${f.name}" ${f.value ? 'checked' : ''}><label for="${id}">${esc(f.label)}</label></div>`;
      else if (f.type === 'number') inp = `<input id="${id}" name="${f.name}" type="text" inputmode="decimal" value="${f.value == null ? '' : esc(String(f.value).replace('.', ','))}" placeholder="${esc(f.placeholder || '')}">`;
      else inp = `<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${esc(f.value ?? '')}" placeholder="${esc(f.placeholder || '')}" ${f.max && f.type === 'date' ? `max="${f.max}"` : ''}>`;
      return `<div class="field" data-f="${f.name}"><label for="${id}">${esc(f.label)}${f.unit ? ` <span class="faint">(${esc(f.unit)})</span>` : ''}${f.required ? ' *' : ''}</label>${inp}${f.help ? `<div class="small faint">${esc(f.help)}</div>` : ''}<div class="err"></div></div>`;
    }).join('');
    const m = openSheet(`<h2>${esc(title)}</h2>${note ? `<p class="muted small">${esc(note)}</p>` : ''}<form novalidate><div class="fgrid">${fh}</div>${extra}<div class="row" style="margin-top:6px"><button type="button" class="btn grow" data-cancel>Cancelar</button><button type="submit" class="btn primary grow">${esc(submit)}</button></div></form>`, { onClose: () => res(null) });
    const form = m.el.querySelector('form');
    form.querySelectorAll('.field:not(.chk)').forEach(f => { const n = f.dataset.f; const def = fields.find(x => x.name === n); if (def && (def.type === 'textarea' || def.wide)) f.style.gridColumn = '1/-1'; });
    form.querySelector('[data-cancel]').onclick = () => m.close();
    form.addEventListener('submit', e => {
      e.preventDefault();
      const out = {}; let ok = true;
      for (const f of fields) {
        const el = form.elements[f.name]; const box = form.querySelector(`[data-f="${f.name}"] .err`);
        let v;
        if (f.type === 'checkbox') { out[f.name] = el.checked; continue; }
        v = el.value;
        let err = '';
        if (f.type === 'number') {
          const n = num(v);
          if (v.trim() === '') { if (f.required) err = 'Campo obligatorio'; v = null; }
          else if (n == null) err = 'Introduce un número válido';
          else if (f.min != null && n < f.min) err = `Mínimo ${f.min}`;
          else if (f.max != null && n > f.max) err = `Máximo ${f.max}`;
          else v = n;
        } else if (f.required && !String(v).trim()) err = 'Campo obligatorio';
        if (f.type === 'date' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) err = 'Fecha no válida';
        if (box) box.textContent = err;
        if (err) ok = false;
        out[f.name] = typeof v === 'string' ? v.trim() : v;
      }
      if (!ok) return;
      m.wrap.remove(); _modalStack = _modalStack.filter(x => x !== m); res(out);
    });
    setTimeout(() => { const f = form.querySelector('input:not([type=checkbox]),select,textarea'); if (f && fields[0] && fields[0].focus) f.focus(); }, 80);
  });
}

/* ---------- sonido y vibración ---------- */
let _ac = null;
function audioUnlock() { try { if (!_ac) _ac = new (window.AudioContext || window.webkitAudioContext)(); if (_ac.state === 'suspended') _ac.resume(); } catch (e) { } }
function beep(times = 3, f = 880) {
  try {
    audioUnlock(); if (!_ac) return;
    for (let i = 0; i < times; i++) {
      const o = _ac.createOscillator(), g = _ac.createGain();
      o.type = 'sine'; o.frequency.value = f + (i === times - 1 ? 220 : 0);
      const t0 = _ac.currentTime + i * 0.28;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      o.connect(g); g.connect(_ac.destination); o.start(t0); o.stop(t0 + 0.22);
    }
  } catch (e) { }
}
function vibrate(p = [200, 100, 200]) { try { if (navigator.vibrate) return navigator.vibrate(p); } catch (e) { } return false; }

/* ---------- archivos ---------- */
async function saveFile(filename, text, mime) {
  try {
    const cap = window.claude && await window.claude.use('downloads');
    if (cap && cap.save) { await cap.save({ filename, data: new Blob([text], { type: mime || 'text/plain' }) }); return 'saved'; }
  } catch (e) { if (e && /declin|cancel|denied/i.test(String(e.message || e.code || e))) return 'declined'; }
  if (!window.claude) { try { const url = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain' })), a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000); return 'saved'; } catch (e) { } }
  // alternativa: mostrar el contenido para copiarlo
  return new Promise(res => {
    const m = openSheet(`<h2>${esc(filename)}</h2><p class="muted small">Este entorno no permite descargar archivos directamente. Copia el contenido y guárdalo en un archivo de texto con este nombre.</p><textarea id="cp" class="inp" style="height:200px;font-size:12px" readonly>${esc(text)}</textarea><div class="row" style="margin-top:10px"><button class="btn grow" data-x>Cerrar</button><button class="btn primary grow" data-cp>Copiar</button></div>`, { onClose: () => res('copy') });
    m.el.querySelector('[data-x]').onclick = () => m.close();
    m.el.querySelector('[data-cp]').onclick = async () => { const ta = m.el.querySelector('#cp'); try { await navigator.clipboard.writeText(text); toast('Copiado', 'ok'); } catch (e) { ta.select(); try { document.execCommand('copy'); toast('Copiado', 'ok'); } catch (e2) { toast('Selecciona y copia manualmente', 'err'); } } };
  });
}
const csvCell = v => { if (v == null) return ''; const s = String(v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const toCSV = (head, rows) => '﻿' + [head, ...rows].map(r => r.map(csvCell).join(';')).join('\r\n');

/* ---------- registro global de vistas y acciones ---------- */
const ACT = {}, V = {}, CHG = {};
const UI = { tab: 'home', sub: { train: 'plan', nutri: 'diario', prog: 'cuerpo' }, page: null, stack: [], live: false, nDate: null, calMonth: null, calView: 'month', restMin: false, chartMode: 'week', libQ: '', libM: '' };
