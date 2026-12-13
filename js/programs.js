// Alle programmer: de indbyggede og dine egne. Navne og mærker på pas slås op her.
import { getData } from './store.js';
import { PROGRAMS } from './program.js';

export const customPrograms = () => getData().customPrograms ?? [];
export const allPrograms = () => [...PROGRAMS, ...customPrograms()];
export const programById = (id) => allPrograms().find((p) => p.id === id) ?? PROGRAMS[0];
export const isCustom = (id) => customPrograms().some((p) => p.id === id);

export const FREE = 'FRI';

export function passInfo(key) {
  if (key === FREE) return { key, name: 'Fri træning', short: 'F', program: null };
  for (const p of allPrograms()) {
    const i = p.passes.findIndex((x) => x.key === key);
    if (i >= 0) return { ...p.passes[i], program: p, short: isCustom(p.id) ? String(i + 1) : key };
  }
  return { key, name: 'Pas', short: '·', program: null };
}
export const passName = (key) => passInfo(key).name;
export const passShort = (key) => passInfo(key).short;
