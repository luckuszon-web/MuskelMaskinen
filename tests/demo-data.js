// Deterministiske demodata til røgtesten: 6 ugers pas og vægtmålinger frem til 13. dec. 2026.
import { defaultProgram } from '../js/program.js';
import { dayNum, keyFromDay } from '../js/lib/format.js';

export function demoData() {
  const program = defaultProgram();
  const end = dayNum('2026-12-12');
  const sessions = [];
  let pass = 'A';
  let n = 0;
  for (let d = end - 41; d <= end; d++) {
    const wd = new Date(d * 864e5).getUTCDay();
    if (![1, 3, 5].includes(wd)) continue;
    const exercises = program[pass].map((s, i) => {
      const base = [60, 50, 45, 60, 6, 10, 90, 30, 45, 16, 20, 40][(pass === 'A' ? 0 : 6) + i];
      const kg = base + Math.floor(n / 4) * s.inc;
      const reps = Array.from({ length: s.sets }, (_, j) => Math.min(s.repMax, s.repMin + ((n + j) % (s.repMax - s.repMin + 1))));
      return { name: s.name, slotId: s.id, repMin: s.repMin, repMax: s.repMax, sets: reps.map((r) => ({ kg, reps: r })) };
    });
    sessions.push({ id: `s${n}`, pass, date: keyFromDay(d), exercises });
    pass = pass === 'A' ? 'B' : 'A';
    n++;
  }
  const weights = [];
  for (let d = end - 55; d <= end; d++) if (d % 3 !== 0) weights.push({ id: `w${d}`, date: keyFromDay(d), time: '07:30', fastH: 10, kg: Math.round((72 + (d - end + 55) * 0.05 + Math.sin(d) * 0.4) * 10) / 10 });
  return { schema: 1, program, sessions, weights, goals: { kcal: 3000, protein: 145 }, advice: { snoozeUntil: null, log: [] }, active: null, lastExport: null };
}
