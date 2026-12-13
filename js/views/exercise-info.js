// Info om en øvelse: tegning, muskelkort, forklaring og hvad man skal være opmærksom på.
// Bruges på galleriets detaljeside og som bundark, når man trykker på tegningen i et pas eller program.
import { esc, icon, openSheet } from '../ui.js';
import { libById, libFind } from '../data/library.js';
import { MUSCLES } from '../data/muscles.js';
import { bodyMap } from '../lib/bodymap.js';
import { illustrationLarge } from '../lib/illustrations.js';
import { fmtClock } from '../lib/format.js';
import { ratingHtml } from '../data/ratings.js';

export const findLib = (name, libId) => (libId && libById(libId)) || libFind(name);

const chips = (keys, cls) => keys.map((k) => `<span class="badge ${cls}">${esc(MUSCLES[k]?.name ?? k)}</span>`).join('');

/** HTML med alt om øvelsen. Mangler den i biblioteket, vises kun tegningen (hvis der er en). */
export function exerciseInfoHtml(name, libId = null) {
  const e = findLib(name, libId);
  const illu = illustrationLarge(name, e?.id);
  if (!e) return `${illu || ''}<p class="muted">${esc(name)} er ikke i øvelsesbiblioteket, så der er ingen beskrivelse.</p>`;
  const [sets, rMin, rMax, rest] = e.d;
  return `
    ${illu ? `<div class="illu-box">${illu}</div>` : ''}
    <p>${esc(e.desc)}</p>
    ${ratingHtml(e.id)}
    <div class="stack-s">
      <h3>Muskler</h3>
      ${bodyMap(e.p, e.s)}
      <div class="chips">${chips(e.p, '')}${chips(e.s.filter((m) => !e.p.includes(m)), 'outline')}</div>
      <p class="muted small">Fyldt: primære muskler. Svag: hjælpemuskler.</p>
    </div>
    <div class="stack-s">
      <h3>Vær opmærksom på</h3>
      <ul class="tips">${e.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    </div>
    <p class="muted small">Udstyr: ${esc(e.eq)} · Forslag: ${sets} sæt · ${rMin} til ${rMax} reps · pause ${fmtClock(rest)}</p>`;
}

export function openExerciseInfo(name, libId = null) {
  const e = findLib(name, libId);
  openSheet(`<div class="row between gap"><h2>${esc(e?.name ?? name)}</h2><button class="btn icon ghost" data-act="close" aria-label="Luk">${icon.x}</button></div>
    ${exerciseInfoHtml(name, libId)}
    <button class="btn" data-act="close">Luk</button>`, (act, _el, close) => { if (act === 'close') close(); });
}
