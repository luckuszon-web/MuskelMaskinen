// Handlinger, der ændrer data på tværs af skærme: start og afslut pas, log kropsvægt.
import { getData, update, uid } from './store.js';
import { prefillSets, progression } from './lib/training.js';
import { todayKey } from './lib/format.js';
import { slotFromLib } from './data/library.js';

/** Et aktivt pas er en kopi af programmet (så ændringer i programmet ikke rører passet undervejs). */
export function startSession(pass) {
  update((d) => {
    d.active = {
      id: uid(), pass, startedAt: new Date().toISOString(), idx: 0, restEnd: null, restTotal: 0,
      items: (d.program[pass] ?? []).map((slot) => makeItem(d.sessions, slot)),
    };
  });
  location.hash = '#/pas';
}

export function makeItem(sessions, slot, name = slot.name) {
  const s = { ...slot, name };
  return {
    slotId: slot.id, lib: name === slot.name ? slot.lib ?? null : null, name, alts: [slot.name, ...(slot.alts ?? [])].filter((n, i, a) => n !== name && a.indexOf(n) === i),
    sets: s.sets, repMin: s.repMin, repMax: s.repMax, rest: s.rest, inc: s.inc,
    log: prefillSets(sessions, s), prog: progression(sessions, s),
  };
}

/** Tilføj en øvelse til det aktive pas (fra biblioteket eller med eget navn) og gå til den. */
export function addExercise(lib, name = null) {
  update((d) => {
    const slot = lib ? slotFromLib(lib, uid()) : { id: uid(), lib: null, name, sets: 3, repMin: 8, repMax: 12, rest: 90, inc: 2.5, alts: [] };
    d.active.items.push(makeItem(d.sessions, slot));
    d.active.idx = d.active.items.length - 1;
  });
}

// Et sæt gemmes, hvis det er krydset af, eller hvis både kg og reps er skrevet ind (grå hjælpetal tæller ikke).
export const finishedSets = (item) => item.log.filter((x) => x.reps > 0 && x.kg != null && (x.done || x.typed));

/** Gemmer passet med dato. Kun afkrydsede sæt kommer med. Returnerer id (eller null, hvis intet var taget). */
export function finishSession() {
  const a = getData().active;
  if (!a) return null;
  const exercises = a.items
    .map((it) => ({ name: it.name, slotId: it.slotId, repMin: it.repMin, repMax: it.repMax, sets: finishedSets(it).map(({ kg, reps }) => ({ kg, reps })) }))
    .filter((e) => e.sets.length);
  let id = null;
  update((d) => {
    if (exercises.length) {
      id = a.id;
      d.sessions.push({ id, pass: a.pass, date: todayKey(new Date(a.startedAt)), startedAt: a.startedAt, endedAt: new Date().toISOString(), exercises });
    }
    d.active = null;
  });
  return id;
}

/** Gem en vægtmåling. Med id rettes en eksisterende; ellers tilføjes en ny (flere pr. dag er tilladt). */
export function logWeight({ id = null, date, time = null, kg, fastH = null }) {
  update((d) => {
    const entry = { id: id ?? uid(), date, time, kg, fastH };
    d.weights = d.weights.filter((w) => w.id !== entry.id);
    d.weights.push(entry);
    const key = (w) => `${w.date} ${w.time ?? '00:00'}`;
    d.weights.sort((a, b) => (key(a) < key(b) ? -1 : 1));
    d.lastFastH = fastH;
  });
}
