// Et gemt pas: sæt pr. øvelse, rekorder (🏆) og hvad der skal sættes op næste gang.
import { getData, update } from '../store.js';
import { esc, icon, confirmSheet } from '../ui.js';
import { fmt, fmtDate } from '../lib/format.js';
import { personalRecords, hitTop } from '../lib/training.js';
import { passName } from '../programs.js';

export function render(root, id) {
  const d = getData();
  const s = d.sessions.find((x) => x.id === id);
  if (!s) { location.hash = '#/historik'; return; }
  const prs = personalRecords(d.sessions).get(id) ?? [];
  const fresh = sessionStorage.getItem('mm-just-finished') === id;
  const slots = Object.values(d.program).flat();
  const incFor = (e) => (slots.find((x) => x.id === e.slotId) ?? slots.find((x) => x.name === e.name))?.inc ?? 2.5;

  root.innerHTML = `
  <div class="row gap"><a class="btn icon ghost" href="#/historik" aria-label="Tilbage">${icon.left}</a>
    <div class="grow"><h1>${fresh ? 'Godt gået' : esc(passName(s.pass))}</h1><p class="muted">${fresh ? `${esc(passName(s.pass))} · ` : ''}${esc(fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p></div></div>
  <div class="stack" style="margin-top:14px">
    ${prs.length ? `<div class="card stack"><div class="row gap"><span class="icon-tile">${icon.trophy}</span><h3>Nye rekorder</h3></div>${prs.map((p) => `<p>${esc(p.name)}: <strong>${fmt(p.kg)} kg × ${p.reps}</strong> <span class="muted small">(1RM ca. ${fmt(Math.round(p.e1rm * 2) / 2)} kg)</span></p>`).join('')}</div>` : ''}
    ${s.exercises.map((e) => {
      const pr = prs.find((p) => p.name === e.name);
      const up = e.repMax && hitTop(e.sets, { sets: e.sets.length, repMax: e.repMax });
      return `<a class="card link stack" href="#/oevelse/${encodeURIComponent(e.name)}">
        <div class="row between gap"><h3>${esc(e.name)}</h3>${pr ? `<span class="pill good">${icon.trophy} PR</span>` : ''}</div>
        <div class="chips">${e.sets.map((x) => `<span class="badge outline ${pr && x.kg === pr.kg && x.reps === pr.reps ? 'pr' : ''}">${fmt(x.kg)} × ${x.reps}</span>`).join('')}</div>
        ${up ? `<p class="badge">${icon.up} Sæt vægten op næste gang: ${fmt(Math.max(...e.sets.map((x) => x.kg)) + incFor(e))} kg</p>` : ''}
      </a>`;
    }).join('')}
    ${fresh ? '<a class="btn primary" href="#/">Til forsiden</a>' : '<button class="btn ghost" data-act="del">Slet pas</button>'}
  </div>`;

  root.onclick = async (e) => {
    if (!e.target.closest('[data-act="del"]')) return;
    if (await confirmSheet({ title: 'Slet passet?', text: 'Det kan ikke fortrydes.', ok: 'Slet' })) {
      update((x) => { x.sessions = x.sessions.filter((y) => y.id !== id); });
      location.hash = '#/historik';
    }
  };
  root.oninput = null;
}

export function leave() { sessionStorage.removeItem('mm-just-finished'); }
