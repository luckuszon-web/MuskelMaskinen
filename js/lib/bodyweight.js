// Kropsvægt: 7-dages glidende gennemsnit, ugentlig ændring og kalorieråd.
// En måling: { id, date 'YYYY-MM-DD', time 'HH:MM', kg, fastH (timer siden sidste måltid, eller null) }.
// Vejer man flere gange samme dag, tæller den mest fastende måling (ved lige: den tidligste), fordi mad og
// væske giver udsving på op til 1 til 2 kg i løbet af dagen.
import { dayNum } from './format.js';

export const FAST_OPTIONS = [
  { h: 10, label: 'Fastende', hint: 'over 8 timer' },
  { h: 6, label: '4 til 8 t' },
  { h: 3, label: '2 til 4 t' },
  { h: 1.5, label: '1 til 2 t' },
  { h: 0.5, label: 'Under 1 t' },
];
export const fastLabel = (h) => (h == null ? '' : FAST_OPTIONS.find((o) => o.h === h)?.label ?? `${h} t`);
export const isFasting = (h) => h != null && h >= 8;

/** Dagens tal: den mest fastende måling pr. dag. Returnerer Map dag → kg. */
export function dailyValues(weights) {
  const best = new Map();
  for (const w of weights) {
    const d = dayNum(w.date);
    const cur = best.get(d);
    const score = (x) => [x.fastH ?? -1, x.time ? -Number(x.time.replace(':', '')) : -9999];
    const [a1, a2] = score(w);
    const better = !cur || a1 > score(cur)[0] || (a1 === score(cur)[0] && a2 > score(cur)[1]);
    if (better) best.set(d, w);
  }
  return new Map([...best].map(([d, w]) => [d, w.kg]));
}

function avgFrom(daily, day) {
  let sum = 0;
  let n = 0;
  for (let d = day - 6; d <= day; d++) if (daily.has(d)) { sum += daily.get(d); n++; }
  return n ? sum / n : null;
}

export const avg7 = (weights, day) => avgFrom(dailyValues(weights), day);

export function weeklyChange(weights, day) {
  const daily = dailyValues(weights);
  const a = avgFrom(daily, day);
  const b = avgFrom(daily, day - 7);
  return a != null && b != null ? a - b : null;
}

/** Dagspunkter til grafen: dagens tal og glidende snit. */
export function series(weights, from, to) {
  const daily = dailyValues(weights);
  const raw = [];
  const avg = [];
  for (let d = from; d <= to; d++) {
    if (daily.has(d)) raw.push({ x: d, y: daily.get(d) });
    const a = avgFrom(daily, d);
    if (a != null && raw.length) avg.push({ x: d, y: a });
  }
  return { raw, avg };
}

export function gainStatus(change) {
  if (change == null) return null;
  if (change < 0.25) return 'langsom';
  if (change > 0.5) return 'hurtig';
  return 'mål';
}

/** Råd: +200 kcal hvis snittet ikke er steget i 14 dage, −200 hvis over 0,75 kg/uge i 2 uger. */
export function advice(weights, today, snoozeUntil = null) {
  if (!weights.length || (snoozeUntil != null && today < snoozeUntil)) return null;
  const daily = dailyValues(weights);
  const first = Math.min(...daily.keys());
  if (today - first < 14) return null;
  const a0 = avgFrom(daily, today);
  const a7 = avgFrom(daily, today - 7);
  const a14 = avgFrom(daily, today - 14);
  if (a0 == null || a14 == null) return null;
  if (a7 != null && a0 - a7 > 0.75 && a7 - a14 > 0.75) return { type: 'cut', delta: -200, text: 'Overvej at skære 200 kcal fra' };
  if (a0 <= a14) return { type: 'add', delta: 200, text: 'Læg 200 kcal oveni dit daglige indtag' };
  return null;
}
