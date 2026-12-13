// Gem som program: lav et nyt program med ét pas ud fra et gemt pas (fx fri træning).
import { libFor, slotFromLib } from '../data/library.js';

/** Returnerer { program, key, slots }. newId() laver unikke id'er. Antal sæt = antal sæt i passet. */
export function programFromSession(s, name, newId) {
  const key = `C${newId()}`;
  const slots = s.exercises.map((e) => {
    const lib = libFor(e);
    const base = lib ? slotFromLib(lib, newId()) : { id: newId(), lib: null, name: e.name, sets: 3, repMin: 8, repMax: 12, rest: 90, inc: 2.5, alts: [] };
    const n = e.sets.filter((x) => !x.w).length;
    return { ...base, name: e.name, sets: n || base.sets, repMin: e.repMin ?? base.repMin, repMax: e.repMax ?? base.repMax };
  });
  const program = { id: `c${newId()}`, name, note: `1 pas · ${slots.length} ${slots.length === 1 ? 'øvelse' : 'øvelser'}`, passes: [{ key, name }] };
  return { program, key, slots };
}
