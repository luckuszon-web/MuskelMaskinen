// Standardprogrammet. Kan redigeres under Indstillinger; dette er kun udgangspunktet.
// inc = hvor meget vægten sættes op (kg), rest = pause i sekunder.
const ex = (id, name, sets, repMin, repMax, rest, inc, alts = []) =>
  ({ id, name, sets, repMin, repMax, rest, inc, alts });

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
  };
}
