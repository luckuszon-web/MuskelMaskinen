// Enhedstests af beregningerne. Kør: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextPass, progression, prefillSets, personalRecords, sessionsThisWeek, formatSets, e1rm, hitTop } from '../js/lib/training.js';
import { avg7, weeklyChange, advice, series } from '../js/lib/bodyweight.js';
import { dayNum, keyFromDay, parseNum, fmtSigned } from '../js/lib/format.js';

const squat = { id: 'a1', name: 'Squat', sets: 3, repMin: 6, repMax: 10, rest: 120, inc: 5 };
const curl = { id: 'a6', name: 'Biceps curl', sets: 2, repMin: 10, repMax: 15, rest: 90, inc: 1 };
const sess = (id, date, pass, name, sets) => ({ id, date, pass, exercises: [{ name, sets: sets.map(([kg, reps]) => ({ kg, reps })) }] });

test('næste pas skifter mellem A og B', () => {
  assert.equal(nextPass([]), 'A');
  assert.equal(nextPass([sess('1', '2026-12-01', 'A', 'Squat', [[60, 8]])]), 'B');
  assert.equal(nextPass([sess('2', '2026-12-03', 'B', 'Dødløft', [[80, 5]]), sess('1', '2026-12-01', 'A', 'Squat', [[60, 8]])]), 'A');
});

test('næste pas følger det valgte program', () => {
  const s = [sess('1', '2026-12-01', 'A', 'Squat', [[60, 8]]), sess('2', '2026-12-03', 'UP', 'Bænkpres', [[60, 8]])];
  assert.equal(nextPass(s, ['UP', 'LO']), 'LO');
  assert.equal(nextPass(s, ['PU', 'PL']), 'PU');
  assert.equal(nextPass(s, ['A', 'B']), 'B');
});

test('sæt vægten op når alle sæt rammer toppen', () => {
  const s = [sess('1', '2026-12-01', 'A', 'Squat', [[60, 10], [60, 10], [60, 10]])];
  assert.deepEqual(progression(s, squat), { type: 'up', from: 60, kg: 65 });
  assert.deepEqual(prefillSets(s, squat).map((x) => x.kg), [65, 65, 65]);
  assert.equal(progression([sess('1', '2026-12-01', 'A', 'Squat', [[60, 10], [60, 10], [60, 9]])], squat), null);
  assert.equal(progression([sess('1', '2026-12-01', 'A', 'Biceps curl', [[12, 15], [12, 15]])], curl).kg, 13);
});

test('ikke op hvis ikke alle planlagte sæt er taget', () => {
  assert.equal(progression([sess('1', '2026-12-01', 'A', 'Squat', [[60, 10], [60, 10]])], squat), null);
});

test('sænk 10 % efter to pas under bunden', () => {
  const s = [sess('1', '2026-12-01', 'A', 'Squat', [[100, 7], [100, 5]]), sess('2', '2026-12-05', 'A', 'Squat', [[100, 6], [100, 5]])];
  assert.deepEqual(progression(s, squat), { type: 'down', from: 100, kg: 90 });
  assert.equal(progression(s.slice(1), squat), null);
});

test('forudfyld med sidste gangs værdier', () => {
  const s = [sess('1', '2026-12-01', 'A', 'Squat', [[60, 8], [60, 8], [60, 7]])];
  assert.deepEqual(prefillSets(s, squat), [{ kg: null, reps: null, hk: 60, hr: 8, done: false }, { kg: null, reps: null, hk: 60, hr: 8, done: false }, { kg: null, reps: null, hk: 60, hr: 7, done: false }]);
  assert.equal(formatSets(s[0].exercises[0].sets), '60 kg × 8, 8, 7');
  assert.equal(formatSets([{ kg: 60, reps: 8 }, { kg: 62.5, reps: 7 }]), '60 × 8, 62,5 × 7');
});

test('rekorder og Epley', () => {
  assert.equal(e1rm(100, 0), 0);
  assert.ok(Math.abs(e1rm(100, 6) - 120) < 1e-9);
  const s = [sess('1', '2026-12-01', 'A', 'Squat', [[60, 8]]), sess('2', '2026-12-05', 'A', 'Squat', [[62.5, 8]]), sess('3', '2026-12-08', 'A', 'Squat', [[60, 8]])];
  const pr = personalRecords(s);
  assert.equal(pr.has('1'), false);
  assert.equal(pr.get('2')[0].kg, 62.5);
  assert.equal(pr.has('3'), false);
});

test('pas denne uge tæller fra mandag', () => {
  const s = ['2026-12-06', '2026-12-07', '2026-12-09', '2026-12-13'].map((d, i) => sess(String(i), d, 'A', 'Squat', [[60, 8]]));
  assert.equal(sessionsThisWeek(s, '2026-12-13'), 3); // søndag: 7., 9. og 13. dec.
  assert.equal(sessionsThisWeek(s, '2026-12-14'), 0);
});

test('hitTop kræver afkrydsede sæt', () => {
  assert.equal(hitTop([{ kg: 60, reps: 10, done: true }, { kg: 60, reps: 10, done: false }, { kg: 60, reps: 10, done: true }], squat), false);
});

const days = (start, kgs) => kgs.map((kg, i) => ({ date: keyFromDay(dayNum(start) + i), kg }));

test('glidende snit og ugentlig ændring', () => {
  const w = days('2026-12-01', [70, 70, 70, 70, 70, 70, 70, 71, 71, 71, 71, 71, 71, 71]);
  const t = dayNum('2026-12-14');
  assert.equal(avg7(w, t), 71);
  assert.equal(weeklyChange(w, t), 1);
  const s = series(w, dayNum('2026-12-01'), t);
  assert.equal(s.raw.length, 14);
});

test('råd: +200 kcal ved stilstand, −200 ved for hurtig stigning', () => {
  const flat = days('2026-11-20', Array(25).fill(75));
  const t = dayNum(flat.at(-1).date);
  assert.equal(advice(flat, t).delta, 200);
  assert.equal(advice(flat, t, t + 3), null);
  const fast = days('2026-11-20', Array.from({ length: 25 }, (_, i) => 70 + i * 0.15));
  assert.equal(advice(fast, dayNum(fast.at(-1).date)).delta, -200);
  const good = days('2026-11-20', Array.from({ length: 25 }, (_, i) => 70 + i * 0.05));
  assert.equal(advice(good, dayNum(good.at(-1).date)), null);
  assert.equal(advice(flat.slice(0, 10), dayNum(flat[9].date)), null);
});

test('tal på dansk', () => {
  assert.equal(parseNum('62,5'), 62.5);
  assert.equal(parseNum(''), null);
  assert.equal(fmtSigned(0.34), '+0,3');
  assert.equal(fmtSigned(-0.5), '−0,5');
});

test('alle øvelser i standardprogrammet har en tegning, og filerne findes', async () => {
  const { illustrationFor } = await import('../js/lib/illustrations.js');
  const { defaultProgram } = await import('../js/program.js');
  const { existsSync } = await import('node:fs');
  const p = defaultProgram();
  for (const s of Object.values(p).flat()) {
    for (const name of [s.name, ...s.alts]) {
      const imgs = illustrationFor(name);
      assert.ok(imgs, `mangler tegning: ${name}`);
      for (const f of imgs) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
    }
  }
  assert.equal(illustrationFor('Bulgarsk split squat')[0], 'img/oevelser/0129-1.svg');
  assert.equal(illustrationFor('Rumænsk dødløft')[0], 'img/oevelser/0118-1.svg');
  assert.equal(illustrationFor('Yoga'), null);
});

test('gamle data med kun Pas A og B får de nye programmer og beholder egne ændringer', async () => {
  const { normalize } = await import('../js/store.js');
  const { defaultProgram, PROGRAMS } = await import('../js/program.js');
  const old = { program: { A: [{ id: 'x', name: 'Frontsquat', sets: 3, repMin: 5, repMax: 8, rest: 120, inc: 5, alts: [] }], B: defaultProgram().B }, sessions: [], weights: [] };
  const d = normalize(old);
  assert.equal(d.program.A[0].name, 'Frontsquat');
  assert.equal(d.activeProgram, 'helkrop');
  for (const p of PROGRAMS) for (const x of p.passes) assert.ok(d.program[x.key]?.length, x.key);
  assert.equal(normalize({ ...old, activeProgram: 'pp' }).activeProgram, 'pp');
  assert.equal(normalize({ ...old, activeProgram: 'findes-ikke' }).activeProgram, 'helkrop');
});

test('version.json og js/version.js har samme versionsnummer', async () => {
  const { readFileSync } = await import('node:fs');
  const { VERSION } = await import('../js/version.js');
  const json = JSON.parse(readFileSync(new URL('../version.json', import.meta.url), 'utf8'));
  assert.equal(json.version, VERSION, 'Kør sh scripts/bump-version.sh');
});

test('øvelsesbiblioteket hænger sammen', async () => {
  const { LIBRARY, libFind } = await import('../js/data/library.js');
  const { MUSCLES, CATEGORIES } = await import('../js/data/muscles.js');
  const { defaultProgram } = await import('../js/program.js');
  const { existsSync } = await import('node:fs');
  const ids = new Set();
  for (const e of LIBRARY) {
    assert.ok(!ids.has(e.id), `dobbelt id ${e.id}`); ids.add(e.id);
    assert.ok(CATEGORIES.some((c) => c.id === e.cat), `${e.id}: kategori`);
    for (const m of [...e.p, ...e.s]) assert.ok(MUSCLES[m], `${e.id}: ukendt muskel ${m}`);
    assert.ok(e.p.length && e.d.length === 5 && e.desc && e.tips.length >= 2, `${e.id}: mangler data`);
    for (const n of [1, 2]) assert.ok(existsSync(new URL(`../img/oevelser/${e.img}-${n}.svg`, import.meta.url)), `${e.id}: tegning`);
  }
  for (const s of Object.values(defaultProgram()).flat()) for (const n of [s.name, ...s.alts]) assert.ok(libFind(n), `${n} findes ikke i biblioteket`);
  assert.equal(libFind('lat pulldown').id, 'pulldown');
});

test('egne programmer valideres ved indlæsning', async () => {
  const { normalize } = await import('../js/store.js');
  const ok = { id: 'c1', name: 'Mit', passes: [{ key: 'C1', name: 'Mit' }] };
  const bad = { id: 'c2', name: 'Uden øvelser', passes: [{ key: 'C2', name: 'x' }] };
  const d = normalize({ program: { C1: [{ id: 'x', name: 'Squat', sets: 3, repMin: 6, repMax: 10, rest: 120, inc: 5 }] }, customPrograms: [ok, bad], activeProgram: 'c1' });
  assert.deepEqual(d.customPrograms.map((p) => p.id), ['c1']);
  assert.equal(d.activeProgram, 'c1');
  assert.ok(d.program.A.length && d.program.C1.length);
});

test('vægt: flere målinger pr. dag, den mest fastende tæller', async () => {
  const { dailyValues, avg7 } = await import('../js/lib/bodyweight.js');
  const { dayNum } = await import('../js/lib/format.js');
  const ws = [
    { id: '1', date: '2026-12-10', time: '18:00', kg: 76.4, fastH: 1.5 },
    { id: '2', date: '2026-12-10', time: '07:00', kg: 75.0, fastH: 10 },
    { id: '3', date: '2026-12-11', time: '08:00', kg: 75.2, fastH: null },
    { id: '4', date: '2026-12-11', time: '07:00', kg: 75.4, fastH: null },
  ];
  const daily = dailyValues(ws);
  assert.equal(daily.get(dayNum('2026-12-10')), 75.0);
  assert.equal(daily.get(dayNum('2026-12-11')), 75.4); // samme faste: tidligste tidspunkt
  assert.equal(avg7(ws, dayNum('2026-12-11')), 75.2);
  const { normalize } = await import('../js/store.js');
  const old = normalize({ weights: [{ date: '2026-01-01', kg: 70 }] });
  assert.ok(old.weights[0].id);
  assert.equal(old.weights[0].fastH, null);
});

test('karakterer for alle øvelser og senest brugte', async () => {
  const { LIBRARY } = await import('../js/data/library.js');
  const { RATINGS } = await import('../js/data/ratings.js');
  for (const e of LIBRARY) {
    const r = RATINGS[e.id];
    assert.ok(r && r.length === 2 && r.every((n) => n >= 1 && n <= 5), `karakter mangler: ${e.id}`);
  }
  const { recentExercises } = await import('../js/lib/training.js');
  const s = [sess('1', '2026-12-01', 'A', 'Squat', [[60, 8]]), sess('2', '2026-12-05', 'B', 'Pull-ups', [[0, 8]]), sess('3', '2026-12-08', 'A', 'Squat', [[65, 8]])];
  const r = recentExercises(s);
  assert.deepEqual(r.map((x) => x.name), ['Squat', 'Pull-ups']);
  assert.equal(r[0].sets[0].kg, 65);
});

test('træningsvindue: tællede sæt, volumen, tid og estimeret tid tilbage', async () => {
  const { totals, countedSets, fmtElapsed, etaSeconds } = await import('../js/lib/workout-stats.js');
  const a = { items: [
    { rest: 120, log: [{ kg: 60, reps: 8, done: true }, { kg: 60, reps: 8, typed: true }, { kg: null, reps: null, hk: 60, hr: 8 }, { kg: 30, reps: 8, done: true, w: true }] },
    { rest: 60, log: [{ kg: null, reps: null }] },
  ] };
  assert.equal(countedSets(a.items[0]).length, 2); // opvarmning og grå hjælpetal tæller ikke
  const t = totals(a);
  assert.deepEqual([t.sets, t.reps, t.volume, t.exercises, t.planned], [2, 16, 960, 1, 4]);
  assert.equal(etaSeconds(a), 160 + 100);
  assert.equal(fmtElapsed(61_000), '1:01');
  assert.equal(fmtElapsed(3_725_000), '1:02:05');
});

test('overblik: muskelsæt, procent, sidste samme pas og rekorder', async () => {
  const { muscleSets, pctChange, previousSame, livePRs, sessionTotals } = await import('../js/lib/workout-stats.js');
  const bench = { p: ['bryst'], s: ['triceps', 'forskulder'] };
  const dip = { p: ['bryst', 'triceps'], s: ['forskulder'] };
  assert.deepEqual(muscleSets([{ lib: bench, sets: 3 }, { lib: dip, sets: 2 }, { lib: null, sets: 4 }]), { bryst: 5, triceps: 3.5, forskulder: 2.5 });
  assert.equal(pctChange(110, 100), 10);
  assert.equal(pctChange(5, 0), null);
  const s1 = sess('1', '2026-12-01', 'A', 'Squat', [[60, 8], [60, 8]]);
  const s2 = sess('2', '2026-12-05', 'A', 'Squat', [[65, 8]]);
  const s3 = sess('3', '2026-12-03', 'B', 'Squat', [[70, 5]]);
  assert.equal(previousSame([s1, s2, s3], 'A').id, '2');
  assert.equal(previousSame([s1, s2, s3], 'A', s2).id, '1');
  assert.equal(previousSame([s1, s2, s3], 'A', s1), null);
  assert.deepEqual(sessionTotals(s1), { sets: 2, reps: 16, volume: 960, exercises: 1 });
  const items = [{ name: 'Squat', log: [{ kg: 70, reps: 8, done: true }, { kg: 100, reps: 1, w: true, done: true }] }, { name: 'Ny', log: [{ kg: 20, reps: 8, done: true }] }];
  const best = (n) => (n === 'Squat' ? { kg: 65, reps: 8 } : null);
  assert.deepEqual(livePRs(items, best), [{ name: 'Squat', kg: 70, reps: 8 }]);
});

test('gem som program: ét pas med øvelserne og antal sæt', async () => {
  const { programFromSession } = await import('../js/lib/program-from-session.js');
  let n = 0;
  const s = { id: 's', pass: 'FRI', date: '2026-12-13', exercises: [
    { name: 'Squat', lib: null, sets: [{ kg: 60, reps: 8 }, { kg: 60, reps: 8 }] },
    { name: 'Kettlebell swing', lib: null, repMin: 10, repMax: 15, sets: [{ kg: 16, reps: 15 }] },
  ] };
  const { program, key, slots } = programFromSession(s, 'Mit pas', () => `x${n++}`);
  assert.equal(program.name, 'Mit pas');
  assert.deepEqual(program.passes, [{ key, name: 'Mit pas' }]);
  assert.equal(slots.length, 2);
  assert.equal(slots[0].lib != null, true);
  assert.equal(slots[0].sets, 2);
  assert.deepEqual([slots[1].lib, slots[1].sets, slots[1].repMin, slots[1].repMax], [null, 1, 10, 15]);
  assert.ok(program.id.startsWith('c') && key.startsWith('C'));
});

test('opvarmning: 50/70/85 % rundet til 2,5 kg, tæller ikke med', async () => {
  const { warmupSets } = await import('../js/lib/barbell.js');
  const { countedSets, totals } = await import('../js/lib/workout-stats.js');
  const { doneSets } = await import('../js/lib/training.js');
  const w = warmupSets(100);
  assert.deepEqual(w.map((s) => [s.kg, s.reps, s.w]), [[50, 8, true], [70, 5, true], [85, 3, true]]);
  assert.deepEqual(warmupSets(61).map((s) => s.kg), [30, 42.5, 52.5]);
  assert.deepEqual(warmupSets(30, 20).map((s) => s.kg), [20, 20, 25]);
  const it = { log: [...w.map((s) => ({ ...s, done: true })), { kg: 100, reps: 5, done: true }] };
  assert.equal(countedSets(it).length, 1);
  assert.equal(totals({ items: [it] }).volume, 500);
  assert.equal(doneSets({ sets: [{ kg: 50, reps: 8, w: true }, { kg: 100, reps: 5 }] }).length, 1);
});

test('skiveregner: skiver pr. side med de skiver, man har', async () => {
  const { platesFor } = await import('../js/lib/barbell.js');
  assert.deepEqual(platesFor(100), { perSide: [25, 15], rest: 0, under: false });
  assert.deepEqual(platesFor(62.5).perSide, [20, 1.25]);
  assert.deepEqual(platesFor(20).perSide, []);
  assert.equal(platesFor(15).under, true);
  const r = platesFor(102.5, 20, [20, 10, 5]);
  assert.deepEqual(r.perSide, [20, 20]);
  assert.equal(r.rest, 1.25);
});

test('ugens sæt pr. muskel: kun denne uge, opvarmning tæller ikke', async () => {
  const { weekExercises, muscleSets, weekLevel } = await import('../js/lib/workout-stats.js');
  const s = [
    { date: '2026-12-07', exercises: [{ name: 'Squat', sets: [{ kg: 60, reps: 8 }, { kg: 30, reps: 8, w: true }] }] },
    { date: '2026-12-06', exercises: [{ name: 'Squat', sets: [{ kg: 60, reps: 8 }] }] },
    { date: '2026-12-13', exercises: [{ name: 'Bænkpres', sets: [{ kg: 60, reps: 8 }, { kg: 60, reps: 8 }] }] },
  ];
  const ex = weekExercises(s, '2026-12-13', [{ name: 'Dips', sets: 1 }]);
  assert.deepEqual(ex.map((e) => [e.name, e.sets]), [['Squat', 1], ['Bænkpres', 2], ['Dips', 1]]);
  assert.equal(muscleSets([{ lib: { p: ['forlaar'], s: [] }, sets: ex[0].sets }]).forlaar, 1);
  assert.deepEqual([weekLevel(4), weekLevel(10), weekLevel(20), weekLevel(20.5)], ['lo', 'ok', 'ok', 'hi']);
});

test('påmindelser: skema i dansk tid, også ved sommertid', async () => {
  await import('../nudges.js');
  const N = globalThis.MMNudges;
  // Vinter (UTC+1): 16:10 UTC = 17:10 dansk. Mandag 14. dec. 2026.
  assert.equal(N.kindFor(new Date('2026-12-14T12:00:00Z'), 16), 'train');
  assert.equal(N.kindFor(new Date('2026-12-14T12:00:00Z'), 15), '');
  assert.equal(N.kindFor(new Date('2026-12-15T12:00:00Z'), 6), 'weigh');
  assert.equal(N.kindFor(new Date('2026-12-15T12:00:00Z'), 5), '');
  // Sommer (UTC+2): 15:10 UTC = 17:10 dansk. Onsdag 17. juni 2026.
  assert.equal(N.kindFor(new Date('2026-06-17T12:00:00Z'), 15), 'train');
  assert.equal(N.kindFor(new Date('2026-06-17T12:00:00Z'), 16), '');
  assert.equal(N.kindFor(new Date('2026-12-16T12:00:00Z'), 6), '');
});

test('påmindelser: teksten passer til ugen', async () => {
  await import('../nudges.js');
  const { pick } = globalThis.MMNudges;
  const sun = new Date(2026, 11, 20, 17);
  const mon = new Date(2026, 11, 14, 17);
  assert.equal(pick('train', { sessions: ['2026-12-20'], weighs: [] }, sun, 0.1).title, 'Godt gået i dag');
  assert.equal(pick('train', { sessions: ['2026-12-15', '2026-12-17', '2026-12-19'], weighs: [] }, sun, 0.1).title, 'Ugens mål er nået');
  assert.equal(pick('train', { sessions: ['2026-12-15', '2026-12-17'], weighs: [] }, sun, 0.1).title, 'Sidste chance i denne uge');
  assert.equal(pick('train', { sessions: ['2026-12-15'], weighs: [] }, sun, 0.1).title, 'Ugens mål ryger');
  assert.equal(pick('train', { sessions: ['2026-12-08'], weighs: [] }, mon, 0.1).title, '6 dage siden sidst');
  const gen = pick('train', { sessions: ['2026-12-13'], weighs: [], next: 'Pas B' }, mon, 0.99);
  assert.equal(gen.url, './#/');
  assert.ok(!gen.body.includes('{'));
  assert.equal(pick('weigh', { sessions: [], weighs: [] }, mon, 0.5).title, 'Vej dig i dag');
  assert.equal(pick('weigh', { sessions: [], weighs: ['2026-12-04'] }, mon, 0.5).title, '10 dage uden vejning');
  assert.equal(pick('weigh', { sessions: [], weighs: ['2026-12-12'] }, mon, 0.5).url, './#/vaegt');
  assert.equal(pick('train', null, mon, 0.5).tag, 'mm-train');
});

test('madlog: dagens totaler, senest brugt og oprydning', async () => {
  const { dayTotals, recentFoods, pruneFood, avgDays } = await import('../js/lib/food.js');
  const food = {
    '2026-12-15': [{ n: 'Whey 1 scoop', k: 120, p: 24 }, { n: 'Banan', k: 100, p: 1 }],
    '2026-12-16': [{ n: 'Whey 1 scoop', k: 120, p: 24 }, { n: 'Shake', k: 800, p: 30 }],
    '2026-12-17': [{ n: 'Shake', k: 810, p: 32 }],
    '2026-06-01': [{ n: 'Gammel', k: 1, p: 0 }],
  };
  assert.deepEqual(dayTotals(food['2026-12-16']), { k: 920, p: 54 });
  assert.deepEqual(dayTotals(undefined), { k: 0, p: 0 });
  const r = recentFoods(food, '2026-12-17');
  assert.deepEqual(r.slice(0, 2).map((f) => [f.n, f.k]), [['Shake', 810], ['Whey 1 scoop', 120]]);
  assert.equal(r.length, 4);
  assert.deepEqual(Object.keys(pruneFood(food, '2026-12-17')).sort(), ['2026-12-15', '2026-12-16', '2026-12-17']);
  assert.deepEqual(avgDays(food, '2026-12-17', 2), { k: 570, p: 39.5, days: 2 });
});
