/* v-memory.js — memoria personal del entrenador: recuerda cosas duraderas de cada usuario entre conversaciones */
const MEM_MAX = 40;
const memList = () => (S.settings.mem = S.settings.mem || []);
const memOn = () => S.settings.memOff !== true;
const memNorm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
function memAdd(text, src = 'chat') {
  text = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 160); if (text.length < 4) return false;
  const L = memList(), n = memNorm(text); if (L.some(m => memNorm(m.t) === n)) return false;
  L.push({ id: uid(), t: text, d: today(), src }); while (L.length > MEM_MAX) L.shift(); Store.touch('core'); return true;
}
function memForget(text) { const n = memNorm(text); if (n.length < 3) return 0; const L = memList(), k = L.length; S.settings.mem = L.filter(m => { const x = memNorm(m.t); return !(x.includes(n) || n.includes(x)); }); const d = k - S.settings.mem.length; if (d) Store.touch('core'); return d; }
/* texto para el prompt del chat */
window.memPrompt = () => {
  const cp = window.coachPrompt ? window.coachPrompt() : '';
  if (!memOn()) return cp;
  const L = memList();
  return cp + `MEMORIA DE ESTA PERSONA${L.length ? ' (úsala con naturalidad, sin repetirla):\n' + L.map(m => '- ' + m.t).join('\n') : ': todavía no sabes nada duradero de ella.'}\nSi la persona cuenta algo DURADERO y útil para entrenarla o alimentarla (alergias, lesiones, horarios, material, preferencias, hábitos, objetivos), añade AL FINAL de tu respuesta, en una línea aparte, [[recordar: frase corta en tercera persona]]. Si pide olvidar algo o deja de ser cierto: [[olvidar: texto]]. No lo hagas con cosas puntuales ni inventes. Nunca menciones estos marcadores.\n\n`;
};
/* quita los marcadores del texto mostrado (también los incompletos mientras llega la respuesta) */
window.memStrip = t => String(t || '').replace(/\[\[\s*(recordar|olvidar)\s*:[^\]]*\]\]/gi, '').replace(/\[\[[^\]]*$/, '').replace(/\n{3,}/g, '\n\n').trimEnd();
window.memHandle = t => {
  t = String(t || ''); if (!memOn()) return window.memStrip(t); let added = 0, gone = 0;
  t.replace(/\[\[\s*(recordar|olvidar)\s*:\s*([^\]]{3,200})\]\]/gi, (m, k, v) => { if (/^recordar$/i.test(k)) { if (memAdd(v, 'chat')) added++; } else gone += memForget(v); return m; });
  if (added || gone) { toast(added ? '🧠 Lo recordaré' : '🧠 Olvidado', 'ok'); try { render(); } catch (e) { } }
  return window.memStrip(t);
};
/* pantalla de gestión */
ACT.memOpen = () => {
  const m = openSheet('<div id="mmBody"></div>'), box = m.el.querySelector('#mmBody');
  const draw = () => { const L = memList().slice().reverse();
    box.innerHTML = `<h2>🧠 Lo que recuerda tu entrenador</h2><p class="muted small">Cosas duraderas que le has contado (lesiones, horarios, preferencias…). Las usa para personalizar sus respuestas. Solo se guardan en tu cuenta y las puedes borrar cuando quieras.</p>
    <div class="row sb" style="margin:10px 0"><span>Recordar lo que le cuento</span><button class="chip ${memOn() ? 'on' : ''}" data-t="1">${memOn() ? 'Activado' : 'Desactivado'}</button></div>
    ${L.length ? L.map(x => `<div class="hrow"><div class="t">${esc(x.t)}<div class="small faint">${esc(fmtDate(x.d, { day: 'numeric', month: 'short' }))}${x.src === 'chat' ? ' · del chat' : ''}</div></div><button class="ibtn" data-x="${x.id}" aria-label="Olvidar">✕</button></div>`).join('') : '<div class="hint small">Aún no recuerda nada. Cuéntale en el chat, por ejemplo: «me duele la rodilla al bajar escaleras» o «solo puedo entrenar 40 minutos».</div>'}
    <div class="field" style="margin-top:12px"><label>Añadir algo a mano</label><input id="mmI" placeholder="Ej. Entrena en casa con mancuernas hasta 20 kg" maxlength="160"></div>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn grow" data-add>Añadir</button>${L.length ? '<button class="btn grow" data-all style="color:var(--red)">Borrar todo</button>' : ''}</div><button class="btn primary block" style="margin-top:8px" data-done>Listo</button>`; };
  draw();
  box.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.t) { S.settings.memOff = memOn(); Store.touch('core'); return draw(); }
    if (d.x) { S.settings.mem = memList().filter(x => x.id !== d.x); Store.touch('core'); draw(); render(); return; }
    if ('add' in d) { const i = box.querySelector('#mmI'); if (memAdd(i.value, 'manual')) { draw(); render(); } else toast('Escribe algo nuevo (mín. 4 letras)'); return; }
    if ('all' in d) { m.el.style.display = 'none'; const ok = await confirmDlg('Borrar la memoria', 'El entrenador olvidará todo lo que recuerda de ti.', 'Borrar todo', true); m.el.style.display = ''; if (ok) { S.settings.mem = []; Store.touch('core'); draw(); render(); } return; }
    if ('done' in d) m.close(); });
};
const _vProfMem = V.profile;
V.profile = function () { const h = _vProfMem.apply(this, arguments), n = memList().length, card = `<div class="card"><div class="ctitle"><h4>🧠 Memoria del entrenador</h4></div><p class="muted small" style="margin-bottom:8px">${n ? 'Recuerda ' + n + (n === 1 ? ' cosa' : ' cosas') + ' de ti para personalizar sus consejos.' : 'Aún no recuerda nada de ti. Se irá llenando cuando le cuentes cosas en el chat.'}</p><button class="btn block" data-act="memOpen">Ver y editar lo que recuerda</button></div>`, i = h.indexOf('<div class="card'); return i >= 0 ? h.slice(0, i) + card + h.slice(i) : h + card; };
const _vCoachMem = V.coach;
V.coach = function () { const h = _vCoachMem.apply(this, arguments), n = memList().length, line = `<button class="btn ghost block" style="margin:-4px 0 12px" data-act="memOpen">🧠 Recuerdo ${n} ${n === 1 ? 'cosa' : 'cosas'} de ti · ver</button>`, i = h.indexOf('<div class="hint small"'); return i >= 0 ? h.slice(0, i) + line + h.slice(i) : h + line; };
