// Rene funktioner om træning: næste pas, "sidst", progression, 1RM og rekorder.
import { dayNum, todayKey, fmt } from './format.js';

export const e1rm = (kg, reps) => (reps > 0 ? kg * (1 + reps / 30) : 0);
export const doneSets = (ex) => (ex?.sets ?? []).filter((s) => !s.w && s.done !== false && s.reps > 0 && s.kg != null);
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
export const sortedSessions = (sessions) => [...sessions].sort(byDate);

/** Næste pas i programmet: det efter det senest gennemførte pas fra samme program. */
export function nextPass(sessions, keys = ['A', 'B']) {
  const last = sortedSessions(sessions).filter((s) => keys.includes(s.pass)).at(-1);
  return last ? keys[(keys.indexOf(last.pass) + 1) % keys.length] : keys[0];
}

/** Alle gennemførte forekomster af en øvelse (efter navn), ældste først. */
export function exerciseHistory(sessions, name) {
  const out = [];
  for (const s of sortedSessions(sessions)) {
    for (const ex of s.exercises) {
      const sets = doneSets(ex);
      if (ex.name === name && sets.length) out.push({ sessionId: s.id, date: s.date, sets });
    }
  }
  return out;
}

export const topKg = (sets) => Math.max(...sets.map((s) => s.kg));

/** "60 kg × 8, 8, 7" eller "60 × 8, 62,5 × 7" ved forskellige vægte. */
export function formatSets(sets) {
  if (!sets?.length) return '';
  const same = sets.every((s) => s.kg === sets[0].kg);
  if (same) return `${fmt(sets[0].kg)} kg × ${sets.map((s) => s.reps).join(', ')}`;
  return sets.map((s) => `${fmt(s.kg)} × ${s.reps}`).join(', ');
}

function roundTo(kg, step) { return Math.round(kg / step) * step; }

/** Forslag ud fra historikken: op (alle sæt i toppen sidst) eller ned (under bunden to pas i træk). */
export function progression(sessions, slot) {
  const hist = exerciseHistory(sessions, slot.name);
  const last = hist.at(-1);
  if (!last) return null;
  const top = topKg(last.sets);
  if (hitTop(last.sets, slot)) return { type: 'up', from: top, kg: top + slot.inc };
  const under = (h) => h.sets.some((s) => s.reps < slot.repMin);
  if (hist.length >= 2 && under(last) && under(hist.at(-2))) {
    const step = slot.inc >= 2.5 ? 2.5 : 1;
    return { type: 'down', from: top, kg: Math.max(0, roundTo(top * 0.9, step)) };
  }
  return null;
}

/** Alle planlagte sæt er taget, og alle rammer toppen af intervallet. */
export function hitTop(sets, slot) {
  const done = sets.filter((s) => s.done !== false && s.reps > 0);
  return done.length >= slot.sets && done.every((s) => s.reps >= slot.repMax);
}

/** Sæt til et nyt pas: sidste gangs kg og reps, og ny vægt hvis den skal op. */
export function prefillSets(sessions, slot) {
  const last = exerciseHistory(sessions, slot.name).at(-1);
  const prog = progression(sessions, slot);
  return Array.from({ length: slot.sets }, (_, i) => {
    const ls = last?.sets[i] ?? last?.sets.at(-1);
    // Sidste gangs tal står som grå hjælpetekst (hk/hr) i felterne. Kun en ny, højere vægt udfyldes rigtigt.
    return { kg: prog?.type === 'up' ? prog.kg : null, reps: null, hk: ls?.kg ?? null, hr: ls?.reps ?? null, done: false };
  });
}

/** Bedste sæt nogensinde (højeste estimerede 1RM) for en øvelse, eller null. */
export function bestSet(sessions, name) {
  let best = null;
  for (const s of exerciseHistory(sessions, name)) {
    for (const x of s.sets) if (x.reps > 0 && (!best || e1rm(x.kg, x.reps) > e1rm(best.kg, best.reps))) best = x;
  }
  return best;
}

/** Senest brugte øvelser (nyeste først, hver én gang) med dato og sæt fra sidste gang. */
export function recentExercises(sessions, n = 8) {
  const seen = new Map();
  for (const s of sortedSessions(sessions).reverse()) {
    for (const ex of s.exercises) {
      const sets = doneSets(ex);
      if (sets.length && !seen.has(ex.name)) seen.set(ex.name, { name: ex.name, date: s.date, sets });
    }
    if (seen.size >= n) break;
  }
  return [...seen.values()].slice(0, n);
}

/** Rekorder pr. pas: sæt, hvis estimerede 1RM slår alt tidligere for øvelsen. Første gang tæller ikke. */
export function personalRecords(sessions) {
  const best = new Map();
  const prs = new Map();
  for (const s of sortedSessions(sessions)) {
    const list = [];
    for (const ex of s.exercises) {
      const sets = doneSets(ex);
      if (!sets.length) continue;
      const top = sets.reduce((a, b) => (e1rm(b.kg, b.reps) > e1rm(a.kg, a.reps) ? b : a));
      const v = e1rm(top.kg, top.reps);
      const prev = best.get(ex.name);
      if (prev != null && v > prev + 1e-9) list.push({ name: ex.name, kg: top.kg, reps: top.reps, e1rm: v });
      if (prev == null || v > prev) best.set(ex.name, v);
    }
    if (list.length) prs.set(s.id, list);
  }
  return prs;
}

/** Antal pas i den aktuelle uge (mandag til søndag). */
export function sessionsThisWeek(sessions, today = todayKey()) {
  const t = dayNum(today);
  const monday = t - ((new Date(t * 864e5).getUTCDay() + 6) % 7);
  return sessions.filter((s) => { const d = dayNum(s.date); return d >= monday && d <= t; }).length;
}

export function exerciseNames(sessions) {
  const m = new Map();
  for (const s of sortedSessions(sessions)) for (const ex of s.exercises) if (doneSets(ex).length) m.set(ex.name, (m.get(ex.name) ?? 0) + 1);
  return [...m.entries()].map(([name, count]) => ({ name, count }));
}
