// Program-afsnittet i Indstillinger: vælg aktivt program, ret pas, byg eget program, omdøb og slet egne.
import { getData, update } from '../store.js';
import { esc, icon, toast, confirmSheet, openSheet } from '../ui.js';
import { allPrograms, isCustom, programById, passShort } from '../programs.js';

export function programsHtml() {
  const d = getData();
  return `<div class="row between gap"><h2>Program</h2><a class="btn small primary" href="#/nyt-program">${icon.plus} Byg dit eget</a></div>
    ${allPrograms().map((p) => `<div class="card prog ${p.id === d.activeProgram ? 'on' : ''}">
      <button class="prog-pick" data-prog="${p.id}" aria-pressed="${p.id === d.activeProgram}">
        <span class="radio"></span><span class="grow"><strong>${esc(p.name)}</strong><br><span class="muted small">${esc(p.note ?? '')}</span></span>
        ${p.id === d.activeProgram ? '<span class="badge">Aktivt</span>' : ''}</button>
      <ul class="list">${p.passes.map((x) => `<li><a href="#/program/${x.key}"><span class="pass-tag">${esc(passShort(x.key))}</span>
        <span class="grow"><strong>${esc(x.name)}</strong><br><span class="muted small">${(d.program[x.key] ?? []).map((s) => esc(s.name)).join(', ')}</span></span>${icon.right}</a></li>`).join('')}</ul>
      ${isCustom(p.id) ? `<div class="row gap"><button class="btn small" data-rename="${p.id}">Omdøb</button><span class="grow"></span>
        <button class="btn small ghost" data-del="${p.id}">${icon.trash} Slet</button></div>` : ''}
    </div>`).join('')}`;
}

/** Returnerer true, hvis klikket hørte til program-afsnittet. */
export async function programsClick(e) {
  const pick = e.target.closest('[data-prog]');
  if (pick) {
    update((x) => { x.activeProgram = pick.dataset.prog; });
    toast(`${programById(pick.dataset.prog).name} er valgt`);
    return true;
  }
  const ren = e.target.closest('[data-rename]');
  if (ren) { rename(ren.dataset.rename); return true; }
  const del = e.target.closest('[data-del]');
  if (del) {
    const p = programById(del.dataset.del);
    if (await confirmSheet({ title: `Slet ${p.name}?`, text: 'Programmet slettes. Dine gennemførte pas og din historik bevares.', ok: 'Slet' })) {
      update((x) => {
        x.customPrograms = x.customPrograms.filter((c) => c.id !== p.id);
        for (const k of p.passes) delete x.program[k.key];
        if (x.activeProgram === p.id) x.activeProgram = 'helkrop';
      });
      toast(`${p.name} er slettet`);
    }
    return true;
  }
  return false;
}

function rename(id) {
  const p = programById(id);
  openSheet(`<h2>Omdøb program</h2><form class="stack"><input class="input" name="n" value="${esc(p.name)}" autofocus autocomplete="off">
    ${p.passes.length > 1 ? p.passes.map((x, i) => `<div class="field"><label>Pas ${i + 1}</label><input class="input" name="p${i}" value="${esc(x.name)}"></div>`).join('') : ''}
    <button class="btn primary">Gem</button></form>`,
  (act, form, close) => {
    if (act !== 'submit') return;
    const name = form.n.value.trim();
    if (!name) return;
    close();
    update((x) => {
      const c = x.customPrograms.find((q) => q.id === id);
      c.name = name;
      c.passes.forEach((ps, i) => { ps.name = c.passes.length > 1 ? form[`p${i}`].value.trim() || ps.name : name; });
    });
  });
}
