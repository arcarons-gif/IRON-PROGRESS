/* v-entryedit.js — editar un alimento anotado: cantidad, mover a otra comida (⬆ ⬇ o elegir) y borrar, sin volver a introducirlo */
(function () {
  if (typeof ACT === 'undefined') return;
  const findEntry = (id, d0) => { const tries = [d0, UI.nDate, UI.cDay, today()].filter(Boolean); for (const d of tries) { const e = (S.food[d] || []).find(x => x.id === id); if (e) return { e, d }; } for (const d of Object.keys(S.food)) { const e = (S.food[d] || []).find(x => x.id === id); if (e) return { e, d }; } return null; };
  ACT.editEntry = el => {
    const r = findEntry(el.dataset.id, el.dataset.d); if (!r) return; const { e, d } = r;
    const idx = MEALS.findIndex(m => m[0] === e.meal), prev = MEALS[idx - 1], next = MEALS[idx + 1];
    const m = openSheet(`<h2>${esc(e.name.replace(/ \(.*\)/, ''))}</h2>
      <div class="small muted" style="margin-bottom:8px">${kcalFmt(entryM(e).k)} kcal · en ${mealName(e.meal).toLowerCase()}</div>
      <div class="small muted" style="margin-bottom:6px">¿En qué comida va? Toca para moverlo, sin volver a introducirlo:</div>
      <div class="row" style="gap:8px;margin-bottom:8px">${prev ? `<button class="btn grow" data-mv="${prev[0]}">⬆ ${prev[1]}</button>` : ''}${next ? `<button class="btn grow" data-mv="${next[0]}">⬇ ${next[1]}</button>` : ''}</div>
      <div class="row wrap" style="gap:6px;margin-bottom:12px">${MEALS.map(([k, n]) => `<button class="chip ${k === e.meal ? 'lime' : ''}" data-mv="${k}" style="padding:8px 10px">${n}</button>`).join('')}</div>
      <div class="field"><label for="ee-g">Cantidad (g)</label><input id="ee-g" type="text" inputmode="decimal" value="${String(e.g).replace('.', ',')}"></div>
      <div class="row" style="gap:8px;margin-top:6px"><button class="btn grow" data-k="del" style="color:var(--red,#ff6b6b)">Eliminar</button><button class="btn primary grow" data-k="ok">Guardar</button></div>`);
    m.el.addEventListener('click', async ev => {
      const mv = ev.target.closest('[data-mv]');
      if (mv) { const nm = mv.dataset.mv; if (nm !== e.meal) { e.meal = nm; Store.touch('food', d); toast('Movido a ' + mealName(nm).toLowerCase(), 'ok'); } m.close(); render(); return; }
      const k = ev.target.closest('[data-k]'); if (!k) return;
      if (k.dataset.k === 'ok') { const g = num(m.el.querySelector('#ee-g').value); if (!(g > 0 && g <= 5000)) { toast('Cantidad no válida', 'err'); return; } e.g = g; Store.touch('food', d); m.close(); render(); }
      else if (k.dataset.k === 'del') { m.close(); if (!(await confirmDlg('Eliminar', 'Se quitará «' + e.name.replace(/ \(.*\)/, '') + '» de este día.', 'Eliminar', true))) return; S.food[d] = (S.food[d] || []).filter(x => x.id !== e.id); if (e.plan && S.settings.eaten) delete S.settings.eaten[e.plan]; Store.touch('food', d); Store.touch('core'); render(); }
    });
  };
})();
