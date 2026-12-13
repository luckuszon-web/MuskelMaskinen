// Én øvelse i galleriet: alt om øvelsen, og knap til at lægge den i et program.
import { getData, update, updateQuiet, uid } from '../store.js';
import { esc, icon, openSheet, toast } from '../ui.js';
import { libById, slotFromLib } from '../data/library.js';
import { allPrograms, passName } from '../programs.js';
import { exerciseHistory } from '../lib/training.js';
import { exerciseInfoHtml } from './exercise-info.js';

export function render(root, id) {
  const e = libById(id);
  if (!e) { location.hash = '#/bibliotek'; return; }
  const has = exerciseHistory(getData().sessions, e.name).length > 0;
  root.innerHTML = `
  <div class="row gap"><a class="btn icon ghost" href="#/bibliotek" aria-label="Tilbage">${icon.left}</a><h1 class="grow">${esc(e.name)}</h1>
    <button class="star ${getData().favorites.includes(e.id) ? 'on' : ''}" data-act="star" aria-pressed="${getData().favorites.includes(e.id)}" aria-label="Favorit">${icon.star}</button></div>
  <div class="stack" style="margin-top:14px">
    ${exerciseInfoHtml(e.name, e.id)}
    <button class="btn primary" data-act="add">${icon.plus} Læg i et program</button>
    ${has ? `<a class="btn" href="#/oevelse/${encodeURIComponent(e.name)}">Se din fremgang</a>` : ''}
  </div>`;
  root.onclick = (ev) => {
    if (ev.target.closest('[data-act="add"]')) chooseProgram(e);
    const st = ev.target.closest('[data-act="star"]');
    if (st) {
      updateQuiet((d) => { d.favorites = d.favorites.includes(e.id) ? d.favorites.filter((x) => x !== e.id) : [...d.favorites, e.id]; });
      const on = getData().favorites.includes(e.id);
      st.classList.toggle('on', on);
      st.setAttribute('aria-pressed', on);
      toast(on ? 'Lagt i favoritter' : 'Fjernet fra favoritter');
    }
  };
}

function chooseProgram(e) {
  const d = getData();
  openSheet(`<h2>Læg ${esc(e.name)} i</h2>
    ${allPrograms().map((p) => `<div class="stack-s"><p class="muted small">${esc(p.name)}</p>
      <div class="row gap wrap">${p.passes.map((x) => {
        const there = (d.program[x.key] ?? []).some((s) => s.lib === e.id || s.name === e.name);
        return `<button class="btn small" data-act="pass" data-k="${x.key}" ${there ? 'disabled' : ''}>${esc(x.name)}${there ? ' ✓' : ''}</button>`;
      }).join('')}</div></div>`).join('')}
    <button class="btn" data-act="close">Annullér</button>`,
  (act, el, close) => {
    if (act === 'close') return close();
    if (act !== 'pass') return;
    close();
    update((x) => { x.program[el.dataset.k].push(slotFromLib(e, uid())); });
    toast(`${e.name} er lagt i ${passName(el.dataset.k)}`);
  });
}
