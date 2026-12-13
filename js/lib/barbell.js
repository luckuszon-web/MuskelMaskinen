// Opvarmningssæt og skiveregner (rene funktioner, testet).

export const ALL_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5];
const r25 = (kg) => Math.round(kg / 2.5) * 2.5;

/** Tre opvarmningssæt før arbejdssættene: 50, 70 og 85 % rundet til 2,5 kg med 8, 5 og 3 reps. Aldrig under min (fx stangen). */
export function warmupSets(workKg, min = 0) {
  return [[0.5, 8], [0.7, 5], [0.85, 3]].map(([p, reps]) => ({ kg: Math.max(min, r25(workKg * p)), reps, w: true, done: false }));
}

/** Skiver pr. side for en samlet vægt. Grådigt med de skiver, man har. rest = det, der mangler pr. side. */
export function platesFor(total, bar = 20, plates = ALL_PLATES) {
  if (total < bar) return { perSide: [], rest: 0, under: true };
  let left = Math.round(((total - bar) / 2) * 1000) / 1000;
  const perSide = [];
  for (const p of [...plates].sort((a, b) => b - a)) {
    while (left + 1e-9 >= p) { perSide.push(p); left = Math.round((left - p) * 1000) / 1000; }
  }
  return { perSide, rest: left, under: false };
}
