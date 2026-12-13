// Byg dit eget program: navn, antal pas, og kryds øvelser af for hvert pas.
import { update, uid } from '../store.js';
import { esc, icon, toast } from '../ui.js';
import { libById, slotFromLib } from '../data/library.js';
import { mountPicker } from './exercise-picker.js';

let draft = null;
const fresh = () => ({ name: '', passes: [{ ids: [] }, { ids: [] }], cur: 0 });
const passLabel = (i) => `Pas ${i + 1}`;

export function render(root) {
  draft ??= fresh();
  const n = draft.passes.length;
  draft.cur = Math.min(draft.cur, n - 1);
  root.innerHTML = `
  <div class="row gap"><a class="btn icon ghost" href="#/indstillinger" aria-label="Tilbage">${icon.left}</a><h1 class="grow">Byg program</h1></div>
  <div class="stack" style="margin-top:14px">
    <div class="field"><label for="pb-name">Navn</label><input id="pb-name" class="input" data-f="name" value="${esc(draft.name)}" placeholder="Fx Mit program" autocomplete="off"></div>
    <div class="field"><span class="lbl">Antal forskellige pas (de skifter)</span>
      <div class="seg">${[1, 2, 3, 4].map((k) => `<button data-n="${k}" class="${k === n ? 'on' : ''}">${k}</button>`).join('')}</div></div>
    ${n > 1 ? `<div class="seg">${draft.passes.map((p, i) => `<button data-cur="${i}" class="${i === draft.cur ? 'on' : ''}">${passLabel(i)} <span class="muted">(${p.ids.length})</span></button>`).join('')}</div>` : ''}
    <p class="muted small">Tryk på øvelserne til <strong>${passLabel(draft.cur)}</strong> i den rækkefølge, du vil tage dem. Tryk på billedet for at læse om øvelsen.</p>
    <div id="picker"></div>
  </div>
  <div class="s-bottom"><button class="btn primary" data-act="save">${saveLabel()}</button></div>`;

  mountPicker(root.querySelector('#picker'), {
    mode: 'pick',
    selected: draft.passes[draft.cur].ids,
    onToggle: (id) => {
      const ids = draft.passes[draft.cur].ids;
      const i = ids.indexOf(id);
      if (i >= 0) ids.splice(i, 1); else ids.push(id);
      refreshCounts(root);
    },
  });

  root.oninput = (e) => { if (e.target.dataset.f === 'name') draft.name = e.target.value; };
  root.onclick = (e) => {
    const nb = e.target.closest('[data-n]');
    if (nb) {
      const k = Number(nb.dataset.n);
      while (draft.passes.length < k) draft.passes.push({ ids: [] });
      draft.passes.length = k;
      return render(root);
    }
    const cb = e.target.closest('[data-cur]');
    if (cb) { draft.cur = Number(cb.dataset.cur); render(root); return window.scrollTo(0, 0); }
    if (e.target.closest('[data-act="save"]')) save();
  };
}

function saveLabel() {
  const empty = draft.passes.findIndex((p) => !p.ids.length);
  return empty >= 0 ? `Vælg øvelser til ${passLabel(empty)}` : 'Gem program';
}

function refreshCounts(root) {
  root.querySelectorAll('[data-cur]').forEach((b) => { b.querySelector('.muted').textContent = `(${draft.passes[b.dataset.cur].ids.length})`; });
  root.querySelector('[data-act="save"]').textContent = saveLabel();
}

function save() {
  const empty = draft.passes.findIndex((p) => !p.ids.length);
  if (empty >= 0) { draft.cur = empty; toast(`Vælg mindst én øvelse til ${passLabel(empty)}`); return render(document.getElementById('view')); }
  const name = draft.name.trim() || 'Mit program';
  const id = `c${uid()}`;
  const passes = draft.passes.map((p, i) => ({ key: `C${uid()}${i}`, name: draft.passes.length === 1 ? name : passLabel(i), ids: p.ids }));
  update((d) => {
    for (const p of passes) d.program[p.key] = p.ids.map((x) => slotFromLib(libById(x), uid()));
    d.customPrograms.push({ id, name, note: `${passes.length} pas · ${passes.reduce((s, p) => s + p.ids.length, 0)} øvelser`, passes: passes.map(({ key, name: n }) => ({ key, name: n })) });
    d.activeProgram = id;
  });
  draft = null;
  toast(`${name} er gemt og valgt`);
  location.hash = '#/';
}
