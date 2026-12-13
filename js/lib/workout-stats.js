// Rene beregninger om et igangværende eller gemt pas: tællede sæt, volumen, tid og muskelsæt.
// Opvarmningssæt (w) tæller aldrig med i sæt, volumen, progression eller rekorder.
import { e1rm } from './training.js';

/** Sæt der gemmes: krydset af, eller kg og reps skrevet ind (grå hjælpetal tæller ikke). */
export const countedSets = (item) => item.log.filter((x) => !x.w && x.reps > 0 && x.kg != null && (x.done || x.typed));

export const volumeOf = (sets) => sets.reduce((v, s) => v + (s.w ? 0 : (s.kg || 0) * (s.reps || 0)), 0);

/** Totaler for et aktivt pas. */
export function totals(active) {
  let sets = 0; let reps = 0; let volume = 0; let exercises = 0;
  for (const it of active.items) {
    const c = countedSets(it);
    if (c.length) exercises++;
    sets += c.length;
    reps += c.reduce((n, s) => n + s.reps, 0);
    volume += volumeOf(c);
  }
  return { sets, reps, volume, exercises, planned: active.items.reduce((n, it) => n + it.log.filter((s) => !s.w).length, 0) };
}

/** "24:10" eller "1:02:10". */
export function fmtElapsed(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Sæt pr. muskelgruppe: primær muskel 1 sæt, sekundær 0,5. exercises: [{ lib, sets }] hvor lib har p og s. */
export function muscleSets(exercises) {
  const out = {};
  for (const { lib, sets } of exercises) {
    if (!lib || !sets) continue;
    for (const m of lib.p) out[m] = (out[m] ?? 0) + sets;
    for (const m of lib.s) if (!lib.p.includes(m)) out[m] = (out[m] ?? 0) + sets * 0.5;
  }
  return out;
}

/** Ændring i procent fra før til nu (null hvis intet at sammenligne med). */
export const pctChange = (now, before) => (before > 0 ? ((now - before) / before) * 100 : null);

/** Estimeret tid tilbage i sekunder: resterende sæt × (pause + 40 s). */
export function etaSeconds(active) {
  return active.items.reduce((t, it) => t + it.log.filter((s) => !s.done && !s.typed && !s.w).length * ((it.rest || 90) + 40), 0);
}

/** Totaler for et gemt pas. */
export function sessionTotals(s) {
  let sets = 0; let reps = 0; let volume = 0;
  for (const e of s?.exercises ?? []) {
    const ok = e.sets.filter((x) => !x.w && x.reps > 0);
    sets += ok.length;
    reps += ok.reduce((n, x) => n + x.reps, 0);
    volume += volumeOf(ok);
  }
  return { sets, reps, volume, exercises: (s?.exercises ?? []).length };
}

const when = (s) => `${s.date} ${s.startedAt ?? ''}`;
/** Seneste gemte pas med samme pas-nøgle før `before` (et gemt pas), eller før alt hvis before mangler. */
export function previousSame(sessions, pass, before = null) {
  return sessions
    .filter((s) => s.pass === pass && s.id !== before?.id && (!before || when(s) < when(before)))
    .sort((a, b) => (when(a) < when(b) ? -1 : 1)).at(-1) ?? null;
}

/** Rekorder i det aktive pas: bedste sæt (estimeret 1RM) slår det bedste fra tidligere. bestOf(navn) giver tidligere bedste sæt. */
export function livePRs(items, bestOf) {
  const out = [];
  for (const it of items) {
    const c = countedSets(it);
    if (!c.length) continue;
    const top = c.reduce((a, b) => (e1rm(b.kg, b.reps) > e1rm(a.kg, a.reps) ? b : a));
    const prev = bestOf(it.name);
    if (prev && e1rm(top.kg, top.reps) > e1rm(prev.kg, prev.reps) + 1e-9) out.push({ name: it.name, kg: top.kg, reps: top.reps });
  }
  return out;
}
