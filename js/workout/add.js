// Tilføj øvelser: fuld vælger med "Luk", multivalg med numre og "Tilføj N øvelser". Eget navn kan skrives.
import { icon, openSheet } from '../ui.js';
import { LIBRARY } from '../data/library.js';
import { addExercises } from '../actions.js';
import { mountPicker } from '../views/exercise-picker.js';

export function openAddExercises() {
  const sel = [];
  const { close, el } = openSheet(`<div class="full-head"><h2>Tilføj øvelser</h2>
      <button class="btn small" data-act="close" aria-label="Luk">${icon.x} Luk</button></div>
    <form class="row gap" data-own><input class="input grow" name="n" placeholder="Eget navn på øvelse" autocomplete="off" enterkeyhint="done">
      <button class="btn small">Tilføj</button></form>
    <div class="stack" id="add-pk"></div>
    <div class="full-foot"><button class="btn primary" data-act="addsel" disabled>Vælg en eller flere øvelser</button></div>`,
  (act, form, closeIt) => {
    if (act === 'close') return closeIt();
    if (act === 'addsel' && sel.length) { closeIt(); return addExercises(sel.map((id) => ({ lib: LIBRARY.find((x) => x.id === id) }))); }
    if (act === 'submit' && form.n?.value.trim()) { closeIt(); addExercises([{ name: form.n.value.trim() }]); }
  });
  el.querySelector('.sheet').classList.add('full');
  const btn = el.querySelector('[data-act="addsel"]');
  mountPicker(el.querySelector('#add-pk'), {
    mode: 'pick',
    selected: sel,
    onToggle: (id) => {
      const k = sel.indexOf(id);
      if (k >= 0) sel.splice(k, 1); else sel.push(id);
      btn.disabled = !sel.length;
      btn.textContent = sel.length ? `Tilføj ${sel.length} ${sel.length === 1 ? 'øvelse' : 'øvelser'}` : 'Vælg en eller flere øvelser';
    },
  });
}

