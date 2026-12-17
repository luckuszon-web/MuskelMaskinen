// Historik: alle gennemførte pas eller alle øvelser.
import { getData, update } from '../store.js';
import { esc, icon, confirmSheet } from '../ui.js';
import { fmt, fmtDate } from '../lib/format.js';
import { passName, passShort } from '../programs.js';
import { sortedSessions, personalRecords, exerciseNames, exerciseHistory, topKg } from '../lib/training.js';

let tab = 'pas';

export function render(root) {
  const d = getData();
  const prs = personalRecords(d.sessions);
  const sessions = sortedSessions(d.sessions).reverse();

  const passList = sessions.map((s) => {
    const sets = s.exercises.reduce((n, e) => n + e.sets.length, 0);
    const n = prs.get(s.id)?.length ?? 0;
    return `<li class="swipe-row"><a class="swipe-main" href="#/historik/${s.id}">
      <span class="pass-tag">${esc(passShort(s.pass))}</span>
      <span class="grow"><strong>${esc(fmtDate(s.date))}</strong><br><span class="muted small">${esc(passName(s.pass))} · ${s.exercises.length} øvelser · ${sets} sæt</span></span>
      ${n ? `<span class="pill good">${icon.trophy}${n > 1 ? ` ${n}` : ''}</span>` : ''}${icon.right}</a><button class="swipe-del" data-sdel="${s.id}">Slet</button></li>`;
  }).join('');

  const exList = exerciseNames(d.sessions).sort((a, b) => a.name.localeCompare(b.name, 'da')).map(({ name, count }) => {
    const last = exerciseHistory(d.sessions, name).at(-1);
    return `<li><a href="#/oevelse/${encodeURIComponent(name)}">
      <span class="grow"><strong>${esc(name)}</strong><br><span class="muted small">${count} gange · senest ${fmt(topKg(last.sets))} kg</span></span>${icon.right}</a></li>`;
  }).join('');

  root.innerHTML = `
  <h1>Historik</h1>
  <div class="stack" style="margin-top:14px">
    <div class="seg"><button data-tab="pas" class="${tab === 'pas' ? 'on' : ''}">Pas</button><button data-tab="ov" class="${tab === 'ov' ? 'on' : ''}">Øvelser</button></div>
    <div class="card"><ul class="list">${(tab === 'pas' ? passList : exList) || '<li class="item muted">Ingen pas endnu. Start dit første fra forsiden.</li>'}</ul></div>
  </div>`;
  root.onclick = async (e) => {
    const t = e.target.closest('[data-tab]');
    if (t) { tab = t.dataset.tab; render(root); return; }
    const del = e.target.closest('[data-sdel]');
    if (del && await confirmSheet({ title: 'Slet passet?', text: 'Det kan ikke fortrydes.', ok: 'Slet' })) {
      update((x) => { x.sessions = x.sessions.filter((s) => s.id !== del.dataset.sdel); });
    } else if (del) del.closest('.swipe-row').classList.remove('open');
  };
  root.oninput = null;
}
