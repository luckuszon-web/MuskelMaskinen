// Madlog: dagens totaler og "senest brugt". Data: food = { 'ÅÅÅÅ-MM-DD': [{ id, n, k, p }] }.

export const dayTotals = (list = []) => list.reduce((t, e) => ({ k: t.k + (e.k || 0), p: t.p + (e.p || 0) }), { k: 0, p: 0 });

/** Madvarer brugt de seneste dage, de hyppigste først (ved lige: senest brugt). Én pr. navn med sidste kcal og protein. */
export function recentFoods(food, today, n = 12, days = 30) {
  const m = new Map();
  const keys = Object.keys(food).filter((k) => k <= today).sort().slice(-days);
  keys.forEach((k, i) => {
    for (const e of food[k]) {
      const key = e.n.toLowerCase();
      const prev = m.get(key);
      m.set(key, { n: e.n, k: e.k, p: e.p, count: (prev?.count ?? 0) + 1, last: i });
    }
  });
  return [...m.values()].sort((a, b) => b.count - a.count || b.last - a.last).slice(0, n).map(({ n: name, k, p }) => ({ n: name, k, p }));
}

/** Behold kun de seneste `days` dage, så lageret ikke vokser. */
export function pruneFood(food, today, days = 120) {
  const min = new Date(Date.parse(`${today}T00:00:00Z`) - days * 864e5).toISOString().slice(0, 10);
  return Object.fromEntries(Object.entries(food).filter(([k, v]) => k >= min && Array.isArray(v) && v.length));
}

/** Snit pr. dag over de seneste dage med noget logget (null hvis ingen). */
export function avgDays(food, today, days = 7) {
  const keys = Object.keys(food).filter((k) => k < today && food[k].length).sort().slice(-days);
  if (!keys.length) return null;
  const s = keys.reduce((t, k) => { const d = dayTotals(food[k]); return { k: t.k + d.k, p: t.p + d.p }; }, { k: 0, p: 0 });
  return { k: s.k / keys.length, p: s.p / keys.length, days: keys.length };
}
