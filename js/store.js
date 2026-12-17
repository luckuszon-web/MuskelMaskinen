// Al data ligger lokalt i browseren (localStorage). Én nøgle, ét JSON-objekt, nemt at tage backup af.
import { defaultProgram, PROGRAMS } from './program.js';

const KEY = 'muskelmaskinen:v1';
export const SCHEMA = 1;

export function emptyData() {
  return {
    schema: SCHEMA,
    program: defaultProgram(),
    activeProgram: 'helkrop',
    customPrograms: [],
    sessions: [],
    weights: [],
    goals: { kcal: 3000, protein: 145 },
    advice: { snoozeUntil: null, log: [] },
    active: null,
    lastExport: null,
    lastFastH: null,
    favorites: [],
    timers: [90, 180],
    autoRest: true,
    bubblePos: null,
    notes: {},
    bar: 20,
    plates: [25, 20, 15, 10, 5, 2.5, 1.25],
    push: null,
    food: {},
  };
}

/** Gør indlæste data robuste (gamle eller importerede filer). Kaster fejl ved noget, der ikke ligner en backup. */
export function normalize(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('Filen er ikke en MuskelMaskinen-backup.');
  const base = emptyData();
  // Gamle data havde kun Pas A og B: de nye pas tilføjes, og egne ændringer bevares.
  const custom = Array.isArray(d.customPrograms)
    ? d.customPrograms.filter((p) => p && p.id && p.name && Array.isArray(p.passes) && p.passes.every((x) => x.key && Array.isArray(d.program?.[x.key])))
    : [];
  const program = { ...base.program };
  if (d.program && typeof d.program === 'object') for (const [k, v] of Object.entries(d.program)) if (Array.isArray(v)) program[k] = v;
  return {
    ...base,
    ...d,
    schema: SCHEMA,
    program,
    customPrograms: custom,
    activeProgram: [...PROGRAMS, ...custom].some((p) => p.id === d.activeProgram) ? d.activeProgram : 'helkrop',
    sessions: Array.isArray(d.sessions) ? d.sessions.filter((s) => s && s.id && s.date && Array.isArray(s.exercises)) : [],
    weights: Array.isArray(d.weights)
      ? d.weights.filter((w) => w && typeof w.date === 'string' && typeof w.kg === 'number')
        .map((w, i) => ({ id: w.id ?? `w${i}${w.date}`, date: w.date, time: w.time ?? null, kg: w.kg, fastH: w.fastH ?? null }))
      : [],
    timers: Array.isArray(d.timers) && d.timers.length === 2 && d.timers.every((n) => n > 0) ? d.timers : base.timers,
    autoRest: d.autoRest !== false,
    notes: d.notes && typeof d.notes === 'object' && !Array.isArray(d.notes) ? d.notes : {},
    bar: typeof d.bar === 'number' && d.bar >= 0 ? d.bar : base.bar,
    plates: Array.isArray(d.plates) && d.plates.length && d.plates.every((n) => n > 0) ? d.plates : base.plates,
    active: d.active && Array.isArray(d.active.items) ? d.active : null,
    food: d.food && typeof d.food === 'object' && !Array.isArray(d.food)
      ? Object.fromEntries(Object.entries(d.food).filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v))
        .map(([k, v]) => [k, v.filter((e) => e && typeof e.n === 'string' && typeof e.k === 'number')]))
      : {},
    favorites: Array.isArray(d.favorites) ? d.favorites.filter((x) => typeof x === 'string') : [],
    goals: { ...base.goals, ...(d.goals ?? {}) },
    advice: { ...base.advice, ...(d.advice ?? {}) },
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? normalize(JSON.parse(raw)) : emptyData();
  } catch {
    return emptyData();
  }
}

let data = load();
const listeners = new Set();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch { alert('Kunne ikke gemme. Lageret i browseren er fuldt.'); }
}

export const getData = () => data;
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
/** Ændr data, gem og tegn skærmen igen. */
export function update(fn) { fn(data); save(); listeners.forEach((l) => l()); }
/** Ændr og gem uden at tegne igen (fx mens der skrives i et felt). */
export function updateQuiet(fn) { fn(data); save(); }
export function replaceAll(next) { data = normalize(next); save(); listeners.forEach((l) => l()); }
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
