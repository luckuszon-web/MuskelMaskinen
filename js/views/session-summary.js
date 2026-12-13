// Opsummering øverst på et gemt pas: tid, sæt, volumen, sammenligning og muskler. Plus "Gem som program".
import { getData, update, uid } from '../store.js';
import { esc, openSheet, confirmSheet, toast } from '../ui.js';
import { fmtElapsed, sessionTotals, previousSame } from '../lib/workout-stats.js';
import { programFromSession } from '../lib/program-from-session.js';
import { FREE, passName } from '../programs.js';
import { tile, kgTxt, muscleBlock, compareBlock } from '../lib/session-blocks.js';

export function summaryTop(s) {
  const t = sessionTotals(s);
  const ms = s.startedAt && s.endedAt ? new Date(s.endedAt) - new Date(s.startedAt) : null;
  const prev = s.pass === FREE ? null : previousSame(getData().sessions, s.pass, s);
  return `<div class="wo-stats">
    ${ms != null ? tile(fmtElapsed(ms), 'Tid') : ''}${tile(t.sets, 'Sæt')}${tile(kgTxt(t.volume), 'Volumen')}${tile(t.exercises, t.exercises === 1 ? 'Øvelse' : 'Øvelser')}
  </div>${compareBlock(t, sessionTotals(prev), prev)}`;
}

export function summaryBottom(s, fresh) {
  return `${muscleBlock(s.exercises.map((e) => ({ name: e.name, lib: e.lib, sets: e.sets.filter((x) => !x.w).length })))}
    <div class="stack">${fresh ? '<a class="btn primary" href="#/">Til forsiden</a>' : ''}
    <button class="btn" data-act="saveprog">Gem som program</button></div>`;
}

/** Ark: navngiv og gem passet som et nyt program med ét pas. Spørger bagefter, om det skal være det aktive. */
export function openSaveProgram(s) {
  const def = s.pass === FREE ? 'Mit pas' : `${passName(s.pass)} (kopi)`;
  openSheet(`<h2>Gem som program</h2><p class="muted">Øvelserne og antal sæt fra passet bliver et nyt program, du kan træne igen.</p>
    <form class="stack"><div class="field"><label for="sp-name">Navn</label><input id="sp-name" class="input" name="n" value="${esc(def)}" maxlength="40" autofocus></div>
    <button class="btn primary" type="submit">Gem program</button><button class="btn ghost" type="button" data-act="close">Annullér</button></form>`,
  async (act, el, close) => {
    if (act === 'close') return close();
    if (act !== 'submit') return;
    const name = el.querySelector('[name=n]').value.trim() || def;
    const { program, key, slots } = programFromSession(s, name, uid);
    update((d) => { d.program[key] = slots; d.customPrograms.push(program); });
    close();
    if (await confirmSheet({ title: `Brug ${name} nu?`, text: 'Det bliver dit aktive program på forsiden. Du kan altid skifte under Indstillinger.', ok: 'Ja, brug det', cancel: 'Ikke nu' })) {
      update((d) => { d.activeProgram = program.id; });
      toast(`${name} er valgt`);
    } else toast(`${name} er gemt`);
  });
}
