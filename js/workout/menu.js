// ⋯-menuen på et øvelseskort: byt, læs om, flyt, supersæt og fjern.
import { getData, update, uid } from '../store.js';
import { esc, icon, openSheet, confirmSheet } from '../ui.js';
import { openSwap } from '../views/session-sheets.js';
import { openExerciseInfo } from '../views/exercise-info.js';

export function openCardMenu(i) {
  const a = getData().active;
  const it = a.items[i];
  const next = a.items[i + 1];
  const inSS = it.ss && (a.items[i - 1]?.ss === it.ss || next?.ss === it.ss);
  openSheet(`<h2>${esc(it.name)}</h2>
    <div class="stack">
      <button class="btn" data-act="swap">${icon.swap} Byt øvelse</button>
      <button class="btn" data-act="info">${icon.list} Læs om øvelsen</button>
      <div class="row gap"><button class="btn" data-act="up" ${i === 0 ? 'disabled' : ''}>${icon.up} Flyt op</button>
        <button class="btn" data-act="down" ${!next ? 'disabled' : ''}>${icon.down} Flyt ned</button></div>
      ${inSS ? `<button class="btn" data-act="unss">Ophæv supersæt</button>`
        : next ? `<button class="btn" data-act="ss">Lav supersæt med ${esc(next.name)}</button>` : ''}
      <button class="btn ghost" data-act="remove">${icon.trash} Fjern fra passet</button>
    </div>`,
  async (act, _el, close) => {
    close();
    if (act === 'swap') return openSwap(i);
    if (act === 'info') return openExerciseInfo(it.name, it.lib);
    if (act === 'up' || act === 'down') return move(i, act === 'up' ? -1 : 1);
    if (act === 'ss') return update((d) => { const x = d.active.items; const g = x[i].ss ?? uid(); x[i].ss = g; x[i + 1].ss = g; });
    if (act === 'unss') return update((d) => { const g = it.ss; d.active.items.forEach((x) => { if (x.ss === g) delete x.ss; }); });
    if (act === 'remove') {
      const taken = it.log.some((s) => s.done || s.typed);
      if (taken && !await confirmSheet({ title: `Fjern ${it.name}?`, text: 'De sæt, du har taget i øvelsen, slettes fra passet.', ok: 'Fjern' })) return;
      update((d) => {
        d.active.items.splice(i, 1);
        if (d.active.idx >= d.active.items.length) d.active.idx = d.active.items.length - 1;
      });
    }
  });
}

function move(i, dir) {
  update((d) => {
    const x = d.active.items;
    const j = i + dir;
    [x[i], x[j]] = [x[j], x[i]];
    if (d.active.idx === i) d.active.idx = j;
    else if (d.active.idx === j) d.active.idx = i;
  });
}
