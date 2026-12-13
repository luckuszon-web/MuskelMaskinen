// Øvelseslisten med søgning, kategorier, favoritter (stjerne) og senest brugte. To tilstande:
//  browse: hver række åbner øvelsen i galleriet.
//  pick:   tryk på rækken for at krydse af (nummeret viser rækkefølgen), tryk på billedet for at læse om øvelsen.
import { getData, updateQuiet } from '../store.js';
import { esc, icon } from '../ui.js';
import { LIBRARY, libFind } from '../data/library.js';
import { MUSCLES, CATEGORIES } from '../data/muscles.js';
import { ratingMini } from '../data/ratings.js';
import { recentExercises, formatSets } from '../lib/training.js';
import { fmtShort } from '../lib/format.js';
import { illustrationFor } from '../lib/illustrations.js';
import { openExerciseInfo } from './exercise-info.js';

const state = { q: '', cat: 'alle' };

export function mountPicker(el, { mode = 'browse', selected = [], onToggle = () => {}, keepSearch = false } = {}) {
  if (!keepSearch) { state.q = ''; state.cat = 'alle'; }
  el.innerHTML = `
    <input class="input" type="search" placeholder="Søg efter øvelse eller muskel" value="${esc(state.q)}" data-pk="q" enterkeyhint="search" autocomplete="off">
    <div class="chips cat-chips"></div>
    <div class="pick-list"></div>`;
  const list = el.querySelector('.pick-list');
  const chips = el.querySelector('.cat-chips');

  const draw = () => {
    const favs = getData().favorites;
    chips.innerHTML = [{ id: 'alle', name: 'Alle' }, ...(favs.length ? [{ id: 'fav', name: '★ Favoritter' }] : []), ...CATEGORIES].map((c) =>
      `<button class="chip ${c.id === state.cat ? 'on' : ''}" data-cat="${c.id}">${esc(c.name)}</button>`).join('');
    const q = state.q.trim().toLowerCase();
    const hits = LIBRARY.filter((e) => (state.cat === 'alle' || state.cat === 'fav' || e.cat === state.cat) && (!q || haystack(e).includes(q)));
    const groups = [];
    const fav = hits.filter((e) => favs.includes(e.id));
    if (fav.length && (state.cat === 'alle' || state.cat === 'fav')) groups.push({ name: '★ Favoritter', html: fav.map((e) => row(e, mode, selected, favs)).join('') });
    if (!q && state.cat === 'alle') {
      const recent = recentExercises(getData().sessions).map((r) => ({ r, e: libFind(r.name) })).filter((x) => x.e || mode === 'browse');
      if (recent.length) groups.push({ name: 'Senest brugt', html: recent.map(({ r, e }) => (e ? row(e, mode, selected, favs, r) : ownRow(r))).join('') });
    }
    if (state.cat !== 'fav') {
      for (const c of CATEGORIES) {
        const items = hits.filter((e) => e.cat === c.id);
        if (items.length) groups.push({ name: c.name, html: items.map((e) => row(e, mode, selected, favs)).join('') });
      }
    }
    list.innerHTML = groups.map((g) => `<h3 class="pick-h">${esc(g.name)}</h3><div class="card pick-card">${g.html}</div>`).join('')
      || '<p class="muted center">Ingen øvelser matcher søgningen.</p>';
  };

  el.oninput = (e) => { if (e.target.dataset.pk === 'q') { state.q = e.target.value; draw(); } };
  el.onclick = (e) => {
    const cat = e.target.closest('[data-cat]');
    if (cat) { state.cat = cat.dataset.cat; return draw(); }
    const star = e.target.closest('[data-star]');
    if (star) {
      const id = star.dataset.star;
      updateQuiet((d) => { d.favorites = d.favorites.includes(id) ? d.favorites.filter((x) => x !== id) : [...d.favorites, id]; });
      if (state.cat === 'fav' && !getData().favorites.length) state.cat = 'alle';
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

const lastTxt = (r) => `Sidst ${fmtShort(r.date)} · ${formatSets(r.sets)}`;
const starBtn = (e, favs) => `<button class="star ${favs.includes(e.id) ? 'on' : ''}" data-star="${e.id}" aria-pressed="${favs.includes(e.id)}" aria-label="Favorit: ${esc(e.name)}">${icon.star}</button>`;

function row(e, mode, selected, favs, recent = null) {
  const sub = recent ? `<span class="pick-sub">${esc(lastTxt(recent))}</span>` : `<span class="muted small">${esc(e.p.map((m) => MUSCLES[m]?.name).join(', '))}</span><br>${ratingMini(e.id)}`;
  const thumb = `<img src="img/oevelser/${e.img}-2.svg" alt="" loading="lazy" decoding="async">`;
  if (mode === 'browse') {
    return `<div class="pick-row"><a class="pick-main" href="#/bibliotek/${e.id}"><span class="pick-thumb">${thumb}</span>
      <span class="grow"><strong>${esc(e.name)}</strong><br>${sub}</span></a>${starBtn(e, favs)}</div>`;
  }
  const n = selected.indexOf(e.id) + 1;
  return `<div class="pick-row ${n ? 'on' : ''}">
    <button class="pick-thumb" data-info="${e.id}" aria-label="Læs om ${esc(e.name)}">${thumb}<span class="pick-i">i</span></button>
    <button class="pick-main" data-toggle="${e.id}" aria-pressed="${!!n}">
      <span class="grow"><strong>${esc(e.name)}</strong><br>${sub}</span>
      <span class="pick-check">${n || ''}</span></button>${starBtn(e, favs)}</div>`;
}

// Egen øvelse uden for biblioteket: åbner fremgangen.
function ownRow(r) {
  const img = illustrationFor(r.name)?.[1];
  return `<div class="pick-row"><a class="pick-main" href="#/oevelse/${encodeURIComponent(r.name)}"><span class="pick-thumb">${img ? `<img src="${img}" alt="" loading="lazy">` : icon.dumbbell}</span>
    <span class="grow"><strong>${esc(r.name)}</strong><br><span class="pick-sub">${esc(lastTxt(r))}</span></span></a></div>`;
}
