// Overblik-fanen i træningsvinduet: tal for passet indtil nu, sammenligning, rekorder, volumen og muskler.
import { getData } from '../store.js';
import { totals, countedSets, volumeOf, etaSeconds, sessionTotals, previousSame, livePRs, weekExercises } from '../lib/workout-stats.js';
import { todayKey } from '../lib/format.js';
import { bestSet } from '../lib/training.js';
import { FREE } from '../programs.js';
import { tile, kgTxt, volumeBars, muscleBlock, compareBlock, prBlock, weekBlock } from '../lib/session-blocks.js';

export function overviewHtml(a) {
  const d = getData();
  const t = totals(a);
  const eta = Math.ceil(etaSeconds(a) / 60);
  const rows = a.items.map((it) => { const c = countedSets(it); return { name: it.name, lib: it.lib, sets: c.length, volume: volumeOf(c) }; });
  const prev = a.pass === FREE ? null : previousSame(d.sessions, a.pass);
  return `<div class="stack">
    <div class="wo-stats">
      ${tile('<span data-elapsed></span>', 'Tid')}${tile(eta ? `${eta}<span class="stat-unit">min</span>` : '0', 'Tilbage ca.', 'data-eta')}
      ${tile(`${t.sets}<span class="stat-unit">af ${t.planned}</span>`, 'Sæt')}${tile(t.reps, 'Reps')}
      ${tile(kgTxt(t.volume), 'Volumen')}${tile(t.exercises, t.exercises === 1 ? 'Øvelse' : 'Øvelser')}
    </div>
    ${compareBlock(t, sessionTotals(prev), prev)}
    ${prBlock(livePRs(a.items, (n) => bestSet(d.sessions, n)))}
    ${volumeBars(rows)}
    ${muscleBlock(rows.filter((r) => r.sets))}
    ${weekBlock(weekExercises(d.sessions, todayKey(), rows.filter((r) => r.sets)), 'Ugens sæt pr. muskel, med i dag')}
  </div>`;
}
