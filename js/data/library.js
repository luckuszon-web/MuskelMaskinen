// Opslag i øvelsesbiblioteket. En øvelse i et program findes via sit lib-id eller sit navn (også andre navne).
import { LOWER } from './exercises-lower.js';
import { UPPER } from './exercises-upper.js';

export const LIBRARY = [...LOWER, ...UPPER];
const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-zæøå0-9]+/g, ' ').trim();
const byKey = new Map();
for (const e of LIBRARY) {
  byKey.set(norm(e.name), e);
  for (const a of e.aka ?? []) if (!byKey.has(norm(a))) byKey.set(norm(a), e);
}

export const libById = (id) => LIBRARY.find((e) => e.id === id) ?? null;
/** Find en øvelse ud fra et navn: præcist navn, andet navn eller "Roning med stang" → indeholder "roning". */
export function libFind(name) {
  const n = norm(name);
  if (!n) return null;
  return byKey.get(n) ?? null;
}

/** En ny øvelse til et program med bibliotekets standardværdier. */
export function slotFromLib(e, id) {
  const [sets, repMin, repMax, rest, inc] = e.d;
  return { id, lib: e.id, name: e.name, sets, repMin, repMax, rest, inc, alts: [] };
}

/** Bibliotekets øvelse for en øvelse i et pas eller program: via lib-id, ellers navnet. */
export const libFor = (x) => (x?.lib && libById(x.lib)) || libFind(x?.name);
