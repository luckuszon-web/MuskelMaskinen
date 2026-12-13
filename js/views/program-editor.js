// Rediger et pas: øvelser, sæt, rep-interval, pause, spring og alternativer.
import { getData, update, updateQuiet, uid } from '../store.js';
import { esc, icon, confirmSheet } from '../ui.js';
import { fmt, parseNum } from '../lib/format.js';
import { passName } from '../programs.js';
import { libFind } from '../data/library.js';
import { illustrationThumb } from '../lib/illustrations.js';
import { openExerciseInfo } from './exercise-info.js';

const FIELDS = [
  ['sets', 'Sæt', 1, 10],
  ['repMin', 'Reps fra', 1, 50],
  ['repMax', 'Reps til', 1, 50],
  ['rest', 'Pause (sek)', 15, 600],
  ['inc', 'Spring (kg)', 0.5, 20],
];

export function render(root, pass) {
  const list = getData().program[pass];
  if (!list) { location.hash = '#/indstillinger'; return; }
  root.innerHTML = `
  <div class="row gap"><a class="btn icon ghost" href="#/indstillinger" onclick="if (history.length > 1) { history.back(); return false; }" aria-label="Tilbage">${icon.left}</a><h1 class="grow">${esc(passName(pass))}</h1></div>
  <div class="stack" style="margin-top:14px">
    <a class="btn primary" href="#/vaelg/${pass}">${icon.list} Vælg øvelser fra biblioteket</a>
    <p class="muted small">Ændringer gemmes med det samme. "Spring" er hvor meget vægten sættes op. Tryk på billedet for at læse om øvelsen.</p>
    ${list.map((s, i) => `
    <div class="card stack" data-i="${i}">
      <div class="row gap">${illustrationThumb(s.name, 'info', s.lib).replace('class="illu"', 'class="illu sm"') || ''}
        <div class="field grow"><label>Øvelse</label><input class="input" data-k="name" value="${esc(s.name)}"></div></div>
      <div class="grid5">${FIELDS.map(([k, l]) => `<div class="field"><label>${l}</label><input class="input num sm" inputmode="decimal" data-k="${k}" value="${esc(fmt(s[k]))}"></div>`).join('')}</div>
      <div class="field"><label>Alternativer (adskil med komma)</label><input class="input" data-k="alts" value="${esc((s.alts ?? []).join(', '))}" placeholder="fx Pull-ups"></div>
      <div class="row gap">
        <button class="btn small" data-act="up" ${i === 0 ? 'disabled' : ''} aria-label="Flyt op">${icon.up}</button>
        <button class="btn small" data-act="down" ${i === list.length - 1 ? 'disabled' : ''} aria-label="Flyt ned">${icon.down}</button>
        <span class="grow"></span>
        <button class="btn small ghost" data-act="del" aria-label="Fjern ${esc(s.name)}">${icon.trash}</button>
      </div>
    </div>`).join('')}
    <button class="btn" data-act="add">${icon.plus} Tilføj egen øvelse</button>
  </div>`;

  root.onchange = (e) => {
    const k = e.target.dataset.k;
    const i = Number(e.target.closest('[data-i]')?.dataset.i);
    if (!k || Number.isNaN(i)) return;
    updateQuiet((d) => {
      const s = d.program[pass][i];
      if (k === 'name') { const v = e.target.value.trim(); if (v) { s.name = v; s.lib = libFind(v)?.id ?? null; } else e.target.value = s.name; return; }
      if (k === 'alts') { s.alts = e.target.value.split(',').map((x) => x.trim()).filter(Boolean); return; }
      const [, , min, max] = FIELDS.find((f) => f[0] === k);
      let v = parseNum(e.target.value);
      if (v == null) { e.target.value = fmt(s[k]); return; }
      v = Math.min(max, Math.max(min, k === 'inc' ? v : Math.round(v)));
      s[k] = v;
      if (k === 'repMin' && s.repMax < v) s.repMax = v;
      if (k === 'repMax' && s.repMin > v) s.repMin = v;
      e.target.value = fmt(v);
    });
  };

  root.onclick = async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    if (act === 'info') { const s = list[Number(e.target.closest('[data-i]').dataset.i)]; return openExerciseInfo(s.name, s.lib); }
    if (act === 'add') return update((d) => { d.program[pass].push({ id: uid(), name: 'Ny øvelse', sets: 3, repMin: 8, repMax: 12, rest: 90, inc: 2.5, alts: [] }); });
    const i = Number(e.target.closest('[data-i]').dataset.i);
    if (act === 'del') {
      if (!await confirmSheet({ title: `Fjern ${list[i].name}?`, text: 'Historikken for øvelsen bevares.', ok: 'Fjern' })) return;
      return update((d) => { d.program[pass].splice(i, 1); });
    }
    const j = act === 'up' ? i - 1 : i + 1;
    update((d) => { const p = d.program[pass]; [p[i], p[j]] = [p[j], p[i]]; });
  };
  root.oninput = null;
}
