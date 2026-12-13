// Øvelseslisten med søgning og kategorier. To tilstande:
//  browse: hver række åbner øvelsen i galleriet.
//  pick:   tryk på rækken for at krydse af (nummeret viser rækkefølgen), tryk på billedet for at læse om øvelsen.
import { esc, icon } from '../ui.js';
import { LIBRARY } from '../data/library.js';
import { MUSCLES, CATEGORIES } from '../data/muscles.js';
import { openExerciseInfo } from './exercise-info.js';

const state = { q: '', cat: 'alle' };

export function mountPicker(el, { mode = 'browse', selected = [], onToggle = () => {}, keepSearch = false } = {}) {
  if (!keepSearch) { state.q = ''; state.cat = 'alle'; }
  el.innerHTML = `
    <input class="input" type="search" placeholder="Søg efter øvelse eller muskel" value="${esc(state.q)}" data-pk="q" enterkeyhint="search" autocomplete="off">
    <div class="chips cat-chips">${[{ id: 'alle', name: 'Alle' }, ...CATEGORIES].map((c) =>
      `<button class="chip ${c.id === state.cat ? 'on' : ''}" data-cat="${c.id}">${esc(c.name)}</button>`).join('')}</div>
    <div class="pick-list"></div>`;
  const list = el.querySelector('.pick-list');

  const draw = () => {
    const q = state.q.trim().toLowerCase();
    const hits = LIBRARY.filter((e) => (state.cat === 'alle' || e.cat === state.cat) && (!q || haystack(e).includes(q)));
    const groups = CATEGORIES.map((c) => ({ c, items: hits.filter((e) => e.cat === c.id) })).filter((g) => g.items.length);
    list.innerHTML = groups.map(({ c, items }) => `<h3 class="pick-h">${esc(c.name)}</h3>
      <div class="card pick-card">${items.map((e) => row(e, mode, selected)).join('')}</div>`).join('')
      || '<p class="muted center">Ingen øvelser matcher søgningen.</p>';
  };

  el.oninput = (e) => { if (e.target.dataset.pk === 'q') { state.q = e.target.value; draw(); } };
  el.onclick = (e) => {
    const cat = e.target.closest('[data-cat]');
    if (cat) {
      state.cat = cat.dataset.cat;
      el.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('on', b.dataset.cat === state.cat));
      return draw();
    }
    const info = e.target.closest('[data-info]');
    if (info) { const lib = LIBRARY.find((x) => x.id === info.dataset.info); return openExerciseInfo(lib.name, lib.id); }
    const t = e.target.closest('[data-toggle]');
    if (t) { onToggle(t.dataset.toggle); draw(); }
  };
  draw();
  return { redraw: draw };
}

function haystack(e) {
  return [e.name, ...(e.aka ?? []), ...e.p.map((m) => MUSCLES[m]?.name), e.eq].join(' ').toLowerCase();
}

function row(e, mode, selected) {
  const muscles = e.p.map((m) => MUSCLES[m]?.name).join(', ');
  const thumb = `<img src="img/oevelser/${e.img}-2.svg" alt="" loading="lazy" decoding="async">`;
  if (mode === 'browse') {
    return `<a class="pick-row" href="#/bibliotek/${e.id}"><span class="pick-thumb">${thumb}</span>
      <span class="grow"><strong>${esc(e.name)}</strong><br><span class="muted small">${esc(muscles)}</span></span>${icon.right}</a>`;
  }
  const n = selected.indexOf(e.id) + 1;
  return `<div class="pick-row ${n ? 'on' : ''}">
    <button class="pick-thumb" data-info="${e.id}" aria-label="Læs om ${esc(e.name)}">${thumb}<span class="pick-i">i</span></button>
    <button class="pick-main" data-toggle="${e.id}" aria-pressed="${!!n}">
      <span class="grow"><strong>${esc(e.name)}</strong><br><span class="muted small">${esc(muscles)}</span></span>
      <span class="pick-check">${n ? n : ''}</span></button></div>`;
}
