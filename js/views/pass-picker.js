// Vælg øvelser til et eksisterende pas ved at krydse af. Indstillinger på øvelser, der bliver, bevares.
import { getData, update, uid } from '../store.js';
import { esc, icon, toast } from '../ui.js';
import { libById, libFind, slotFromLib } from '../data/library.js';
import { passName } from '../programs.js';
import { mountPicker } from './exercise-picker.js';

let sel = null;

export function render(root, key) {
  const slots = getData().program[key];
  if (!slots) { location.hash = '#/indstillinger'; return; }
  const libOf = (s) => s.lib ?? libFind(s.name)?.id ?? null;
  if (!sel || sel.key !== key) sel = { key, ids: slots.map(libOf).filter(Boolean) };
  const custom = slots.filter((s) => !libOf(s));

  root.innerHTML = `
  <div class="row gap"><a class="btn icon ghost" href="#/program/${key}" aria-label="Tilbage">${icon.left}</a><h1 class="grow">${esc(passName(key))}</h1></div>
  <p class="muted small" style="margin:8px 0 12px">Kryds de øvelser af, du vil have med. Nummeret er rækkefølgen. Tryk på billedet for at læse om øvelsen.
    ${custom.length ? `Egne øvelser (${custom.map((s) => esc(s.name)).join(', ')}) bliver i passet.` : ''}</p>
  <div id="picker"></div>
  <div class="s-bottom"><button class="btn primary" data-act="save">Gem (${sel.ids.length + custom.length} øvelser)</button></div>`;

  mountPicker(root.querySelector('#picker'), {
    mode: 'pick',
    selected: sel.ids,
    onToggle: (id) => {
      const i = sel.ids.indexOf(id);
      if (i >= 0) sel.ids.splice(i, 1); else sel.ids.push(id);
      root.querySelector('[data-act="save"]').textContent = `Gem (${sel.ids.length + custom.length} øvelser)`;
    },
  });

  root.onclick = (e) => {
    if (!e.target.closest('[data-act="save"]')) return;
    if (!sel.ids.length && !custom.length) return toast('Vælg mindst én øvelse');
    update((d) => {
      const old = d.program[key];
      const keep = (id) => old.find((s) => libOf(s) === id);
      d.program[key] = [...sel.ids.map((id) => keep(id) ?? slotFromLib(libById(id), uid())), ...old.filter((s) => !libOf(s))];
    });
    sel = null;
    toast('Passet er gemt');
    location.hash = `#/program/${key}`;
  };
}

export function leave() { sel = null; }
