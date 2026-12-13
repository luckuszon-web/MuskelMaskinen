// Kropsvægt: 7-dages glidende gennemsnit, ugentlig ændring og kalorieråd.
import { dayNum } from './format.js';

export function avg7(weights, day) {
  const xs = weights.filter((w) => { const d = dayNum(w.date); return d <= day && d > day - 7; }).map((w) => w.kg);
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

export function weeklyChange(weights, day) {
  const a = avg7(weights, day);
  const b = avg7(weights, day - 7);
  return a != null && b != null ? a - b : null;
}

/** Dagspunkter til grafen: rå måling (snit af dagens målinger) og glidende snit. */
export function series(weights, from, to) {
  const byDay = new Map();
  for (const w of weights) {
    const d = dayNum(w.date);
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(w.kg);
  }
  const raw = [];
  const avg = [];
  for (let d = from; d <= to; d++) {
    const xs = byDay.get(d);
    if (xs) raw.push({ x: d, y: xs.reduce((a, b) => a + b, 0) / xs.length });
    const a = avg7(weights, d);
    if (a != null && (xs || raw.length)) avg.push({ x: d, y: a });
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
  const first = Math.min(...weights.map((w) => dayNum(w.date)));
  if (today - first < 14) return null;
  const a0 = avg7(weights, today);
  const a7 = avg7(weights, today - 7);
  const a14 = avg7(weights, today - 14);
  if (a0 == null || a14 == null) return null;
  if (a7 != null && a0 - a7 > 0.75 && a7 - a14 > 0.75) return { type: 'cut', delta: -200, text: 'Overvej at skære 200 kcal fra' };
  if (a0 <= a14) return { type: 'add', delta: 200, text: 'Læg 200 kcal oveni dit daglige indtag' };
  return null;
}
