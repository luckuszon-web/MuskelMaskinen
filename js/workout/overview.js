// Overblik-fanen i træningsvinduet: tal for passet indtil nu.
import { fmt } from '../lib/format.js';
import { totals } from '../lib/workout-stats.js';

export function overviewHtml(a) {
  const t = totals(a);
  const tile = (v, l) => `<div class="card wo-stat"><div class="stat-big num">${v}</div><div class="lbl">${l}</div></div>`;
  return `<div class="wo-stats">
    ${tile('<span data-elapsed></span>', 'Tid')}${tile(t.sets, 'Sæt')}${tile(t.reps, 'Reps')}
    ${tile(`${fmt(Math.round(t.volume))}<span class="stat-unit">kg</span>`, 'Volumen')}${tile(t.exercises, 'Øvelser')}
  </div>`;
}
