// Rene beregninger om et igangværende eller gemt pas: tællede sæt, volumen, tid og muskelsæt.
// Opvarmningssæt (w) tæller aldrig med i sæt, volumen, progression eller rekorder.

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
