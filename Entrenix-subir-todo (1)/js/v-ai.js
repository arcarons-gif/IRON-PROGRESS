/* IA: usa Claude si la app está dentro de Claude; si no, la clave de API propia (guardada solo en este dispositivo) */
const AIKEY = {
  get() { try { return localStorage.getItem('iron_ai_key') || ''; } catch (e) { return ''; } },
  set(v) { try { v ? localStorage.setItem('iron_ai_key', v) : localStorage.removeItem('iron_ai_key'); } catch (e) { } },
  model() { try { return localStorage.getItem('iron_ai_model') || 'claude-sonnet-5-5'; } catch (e) { return 'claude-sonnet-5-5'; } },
  setModel(m) { try { localStorage.setItem('iron_ai_model', m); } catch (e) { } }
};
const proxyFetch = async (body, signal) => {
  const c = sbCfg(), go = async () => fetch(c.url + '/functions/v1/ai-chat', { method: 'POST', signal, headers: { 'content-type': 'application/json', apikey: c.anon, Authorization: 'Bearer ' + await sbToken() }, body: JSON.stringify({ messages: body.messages, tools: body.tools, max_tokens: body.max_tokens, q: body.q, kind: body.kind }) });
  let r = await go();
  if (r.status === 401) { try { const ss = sbSess(); if (ss) { ss.exp = 0; sbLS.set('iron_sb_sess', JSON.stringify(ss)); } r = await go(); } catch (e) { } }  /* token caducado: renovar y reintentar una vez */
  return r;
};
const aiVote = async (id, vote) => { const c = sbCfg(), t = await sbToken(); return fetch(c.url + '/functions/v1/ai-chat', { method: 'POST', headers: { 'content-type': 'application/json', apikey: c.anon, Authorization: 'Bearer ' + t }, body: JSON.stringify({ feedback: { id, vote } }) }); };
/* con cuenta, la IA (chat, alimentos, fotos) usa el servidor de la app; solo el chat envía la pregunta a la memoria */
async function aiChatSample() { const s = await aiSample(true); if (s) return s; try { if (typeof sbOk === 'function' && sbOk() && sbSess()) return apiSample('chat'); } catch (e) { } return null; }
async function aiSample(noProxy) {
  try { if (typeof claude !== 'undefined' && claude && claude.use) { const s = await claude.use('sample'); if (s) return s; } } catch (e) { }
  const logged = (() => { try { return typeof sbOk === 'function' && sbOk() && !!sbSess(); } catch (e) { return false; } })();
  if (logged && !noProxy) return apiSample(true);   /* con cuenta, la IA va por el servidor de la app: la clave propia (si hay) no se usa */
  if (AIKEY.get()) { const own = apiSample(); return logged ? aiFallback(own, () => apiSample(noProxy ? 'chat' : true)) : own; }
  if (!noProxy) { try { if (typeof sbOk === 'function' && sbOk() && sbSess()) return apiSample(true); } catch (e) { } }
  return null;
}
/* clave propia caducada/inválida/sin saldo → con cuenta, se usa el servidor de la app en vez de fallar */
function aiFallback(own, mkProxy) {
  const f = async (input, opts = {}) => { try { return await own(input, opts); } catch (e) { if (e && (e.code === 'bad_key' || e.code === 'rate_limited' || /credit|balance|saldo|invalid|clave/i.test(String(e.message)))) { try { toast('Tu clave propia no funciona: uso el servidor de la app (puedes borrarla en Perfil)', 'warn'); } catch (x) { } return mkProxy()(input, opts); } throw e; } };
  f.limits = own.limits; f.json = async (prompt, opts = {}) => { const r = await f(String(prompt) + '\n\nResponde SOLO con JSON válido, sin texto antes ni después.', opts); let t = (r.text || '').replace(/```json|```/g, ''); const a = t.indexOf('{'), z = t.lastIndexOf('}'); if (a < 0 || z < a) { const e = new Error('La IA no devolvió datos válidos'); e.raw = t.trim().slice(0, 300); throw e; } try { return JSON.parse(t.slice(a, z + 1)); } catch (x) { const e = new Error('La IA no devolvió datos válidos'); e.raw = t.trim().slice(0, 300); throw e; } };
  return f;
}
const aiViaClaude = async () => { try { return !!(typeof claude !== 'undefined' && claude && claude.use && await claude.use('sample')); } catch (e) { return false; } };
function apiSample(proxy) {
  const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(new Error('No se pudo leer la foto')); r.readAsDataURL(blob); });
  const f = async (input, opts = {}) => {
    const key = proxy ? 'proxy' : AIKEY.get(); if (!key) { const e = new Error('Falta la clave de API (Perfil → IA fuera de Claude)'); e.code = 'bad_key'; throw e; }
    const msgs = (typeof input === 'string' ? [{ role: 'user', content: input }] : input.map(m => ({ role: m.role, content: m.content })));
    if (opts.images && opts.images.length) { const last = msgs[msgs.length - 1], bl = []; for (const b of opts.images) bl.push({ type: 'image', source: { type: 'base64', media_type: b.type || 'image/jpeg', data: await b64(b) } }); bl.push({ type: 'text', text: last.content }); last.content = bl; }
    const defs = (opts.tools || []).map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema || { type: 'object', properties: {} } }));
    let text = '', faq = null;
    for (let it = 0; it < 10; it++) {
      const body = { model: AIKEY.model(), max_tokens: 4096, messages: msgs }; if (defs.length) body.tools = defs; if (proxy === 'chat' && it === 0 && window.__chatQ) body.q = window.__chatQ; if (opts.kind || (opts.images && opts.images.length)) body.kind = opts.kind || 'photo';
      const r = await (proxy ? proxyFetch(body, opts.signal) : fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: opts.signal, headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify(body) }));
      if (!r.ok) { let m = ''; try { m = (await r.json()).error.message; } catch (e) { } const err = new Error(r.status === 401 ? (proxy ? 'Tu sesión ha caducado: cierra sesión y vuelve a entrar' + (m ? ' (' + m + ')' : '') : 'Clave de API no válida') : (m || 'Error ' + r.status)); err.code = r.status === 429 ? 'rate_limited' : r.status === 401 ? (proxy ? 'auth' : 'bad_key') : 'error'; throw err; }
      const j = await r.json(); if (j.faq_id) faq = j.faq_id; msgs.push({ role: 'assistant', content: j.content });
      const tx = j.content.filter(c => c.type === 'text').map(c => c.text).join(''); if (tx) { text += (text ? '\n' : '') + tx; if (opts.onText) opts.onText({ text, delta: tx }); }
      const uses = j.content.filter(c => c.type === 'tool_use'); if (!uses.length || j.stop_reason !== 'tool_use') return { text, faq, truncated: j.stop_reason === 'max_tokens' };
      const results = [];
      for (const u of uses) { const t = (opts.tools || []).find(x => x.name === u.name); let out; try { out = t ? await t.execute(u.input || {}) : { error: 'herramienta desconocida' }; } catch (e) { out = { ok: false, error: String(e && e.message || e) }; } results.push({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(out === undefined ? { ok: true } : out).slice(0, 12000) }); }
      msgs.push({ role: 'user', content: results });
    }
    return { text, truncated: true };
  };
  f.limits = async () => ({ images: true });
  f.json = async (prompt, opts = {}) => { const r = await f(String(prompt) + '\n\nResponde SOLO con JSON válido, sin texto antes ni después.', opts); let t = (r.text || '').replace(/```json|```/g, ''); const a = t.indexOf('{'), z = t.lastIndexOf('}'); if (a < 0 || z < a) { const e = new Error('La IA no devolvió datos válidos'); e.raw = t.trim().slice(0, 300); throw e; } try { return JSON.parse(t.slice(a, z + 1)); } catch (x) { const e = new Error('La IA no devolvió datos válidos'); e.raw = t.trim().slice(0, 300); throw e; } };
  return f;
}
/* tarjeta en Perfil */
const _vProfAI = V.profile;
V.profile = function () {
  let h = _vProfAI.apply(this, arguments), k = AIKEY.get(), m = AIKEY.model();
  const card = `<div class="card"><div class="ctitle"><h4>🔑 ${typeof sbOk === 'function' && sbOk() ? 'Clave propia (opcional)' : 'IA fuera de Claude'}</h4></div><p class="muted small" style="margin-bottom:8px">Con cuenta no la necesitas. Si no tienes cuenta, para usar el asistente 💬 y el análisis de fotos fuera de Claude pega tu clave de la API de Anthropic. Se guarda solo en este dispositivo y no va en las copias de seguridad. Dentro de Claude no hace falta.</p><div class="small" style="margin-bottom:8px">Estado: <b>${k ? '✓ clave guardada (…' + esc(k.slice(-4)) + ')' : 'sin clave'}</b></div><input id="aiKey" class="inp" type="password" autocomplete="off" placeholder="sk-ant-…" style="margin-bottom:8px"><select id="aiModel" class="inp" style="margin-bottom:8px"><option value="claude-sonnet-5-5" ${m === 'claude-sonnet-5-5' ? 'selected' : ''}>Sonnet 5.5 (recomendado)</option><option value="claude-haiku-5-5" ${m === 'claude-haiku-5-5' ? 'selected' : ''}>Haiku 5.5 (más barato)</option></select><div class="row" style="gap:8px"><button class="btn primary grow" data-act="aiSave">Guardar</button><button class="btn grow" data-act="aiTest">Probar</button><button class="btn" data-act="aiDel">Borrar</button></div></div>`;
  const i = h.indexOf('Datos y copia'), c = i > 0 ? h.lastIndexOf('<div class="card"', i) : -1;
  return c > 0 ? h.slice(0, c) + card + h.slice(c) : h.replace(/<\/div>\s*$/, card + '</div>');
};
ACT.aiSave = () => { const v = (document.getElementById('aiKey') || {}).value || '', mo = (document.getElementById('aiModel') || {}).value; if (mo) AIKEY.setModel(mo); if (v.trim()) { if (!/^sk-ant-/.test(v.trim())) { toast('La clave debería empezar por sk-ant-', 'err'); return; } AIKEY.set(v.trim()); toast('Clave guardada en este dispositivo', 'ok'); } else toast('Modelo guardado', 'ok'); render(); };
ACT.aiDel = () => { AIKEY.set(''); toast('Clave borrada', 'ok'); render(); };
ACT.aiTest = async () => { const v = (document.getElementById('aiKey') || {}).value || ''; if (v.trim()) AIKEY.set(v.trim()); if (!AIKEY.get()) { toast('Pega primero tu clave', 'err'); return; } toast('Probando…'); try { const r = await apiSample()('Responde solo con la palabra: ok', {}); toast(/ok/i.test(r.text) ? '✓ Funciona' : 'Respuesta: ' + r.text.slice(0, 40), 'ok'); } catch (e) { toast('Error: ' + (e.message || e), 'err'); } render(); };
