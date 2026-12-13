// Standardprogrammerne. Kan redigeres under Indstillinger; dette er kun udgangspunktet.
// Hvert pas har en nøgle (A, B, UP ...). inc = hvor meget vægten sættes op (kg), rest = pause i sekunder.
// Historik og progression følger øvelsens navn, så fx Squat har samme historik i alle programmer.
const ex = (id, name, sets, repMin, repMax, rest, inc, alts = []) =>
  ({ id, name, sets, repMin, repMax, rest, inc, alts });

export const PROGRAMS = [
  { id: 'helkrop', name: 'Helkrop', note: 'Pas A og B skifter, 3 gange om ugen', passes: [{ key: 'A', name: 'Pas A' }, { key: 'B', name: 'Pas B' }] },
  { id: 'ul', name: 'Upper / Lower', note: 'Overkrop og underkrop skifter', passes: [{ key: 'UP', name: 'Upper' }, { key: 'LO', name: 'Lower' }] },
  { id: 'pp', name: 'Push / Pull', note: 'Pres og squat, så træk og dødløft', passes: [{ key: 'PU', name: 'Push' }, { key: 'PL', name: 'Pull' }] },
];

export function defaultProgram() {
  return {
    A: [
      ex('a1', 'Squat', 3, 6, 10, 120, 5),
      ex('a2', 'Bænkpres', 3, 6, 10, 120, 2.5),
      ex('a3', 'Roning med stang', 3, 8, 12, 120, 2.5, ['Kabelroning']),
      ex('a4', 'Rumænsk dødløft', 2, 8, 12, 120, 5),
      ex('a5', 'Sidehævninger', 2, 12, 15, 90, 1),
      ex('a6', 'Biceps curl', 2, 10, 15, 90, 1),
    ],
    B: [
      ex('b1', 'Dødløft', 3, 5, 8, 120, 5, ['Trap bar-løft']),
      ex('b2', 'Skulderpres', 3, 6, 10, 120, 2.5),
      ex('b3', 'Pull-downs', 3, 8, 12, 120, 2.5, ['Pull-ups']),
      ex('b4', 'Bulgarsk split squat', 2, 8, 12, 120, 5, ['Benpres']),
      ex('b5', 'Triceps pushdown', 2, 10, 15, 90, 2.5),
      ex('b6', 'Lægløft', 2, 10, 15, 90, 2.5),
    ],
    UP: [
      ex('u1', 'Bænkpres', 3, 6, 10, 120, 2.5),
      ex('u2', 'Roning med stang', 3, 6, 10, 120, 2.5, ['Kabelroning']),
      ex('u3', 'Skulderpres', 3, 8, 12, 120, 2.5),
      ex('u4', 'Pull-downs', 3, 8, 12, 120, 2.5, ['Pull-ups']),
      ex('u5', 'Sidehævninger', 2, 12, 15, 90, 1),
      ex('u6', 'Biceps curl', 2, 10, 15, 90, 1),
      ex('u7', 'Triceps pushdown', 2, 10, 15, 90, 2.5),
    ],
    LO: [
      ex('l1', 'Squat', 3, 6, 10, 120, 5),
      ex('l2', 'Rumænsk dødløft', 3, 8, 12, 120, 5),
      ex('l3', 'Benpres', 3, 10, 15, 120, 5, ['Bulgarsk split squat']),
      ex('l4', 'Liggende bencurl', 2, 10, 15, 90, 2.5, ['Siddende bencurl']),
      ex('l5', 'Lægløft', 3, 10, 15, 90, 2.5),
    ],
    PU: [
      ex('p1', 'Squat', 3, 6, 10, 120, 5),
      ex('p2', 'Bænkpres', 3, 6, 10, 120, 2.5),
      ex('p3', 'Skulderpres', 3, 6, 10, 120, 2.5),
      ex('p4', 'Skråbænkpres med håndvægte', 2, 8, 12, 120, 2.5),
      ex('p5', 'Sidehævninger', 2, 12, 15, 90, 1),
      ex('p6', 'Triceps pushdown', 2, 10, 15, 90, 2.5),
    ],
    PL: [
      ex('q1', 'Dødløft', 3, 5, 8, 120, 5, ['Trap bar-løft']),
      ex('q2', 'Pull-downs', 3, 6, 10, 120, 2.5, ['Pull-ups']),
      ex('q3', 'Roning med stang', 3, 8, 12, 120, 2.5, ['Kabelroning']),
      ex('q4', 'Liggende bencurl', 2, 10, 15, 90, 2.5, ['Siddende bencurl']),
      ex('q5', 'Biceps curl', 3, 10, 15, 90, 1),
      ex('q6', 'Lægløft', 2, 10, 15, 90, 2.5),
    ],
  };
}

const PASSES = PROGRAMS.flatMap((p) => p.passes.map((x) => ({ ...x, program: p })));
export const passInfo = (key) => PASSES.find((p) => p.key === key) ?? { key, name: `Pas ${key}`, program: PROGRAMS[0] };
export const passName = (key) => passInfo(key).name;
export const programById = (id) => PROGRAMS.find((p) => p.id === id) ?? PROGRAMS[0];
