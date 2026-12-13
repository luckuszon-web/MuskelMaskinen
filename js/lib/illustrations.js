import { libById, libFind } from '../data/library.js';
// Tegning til en øvelse ud fra navnet (også egne navne og alternativer). Rækkefølgen betyder noget:
// de mest specifikke mønstre står først. Tegninger: Everkinetic, CC BY-SA 4.0 (se img/oevelser/LICENS.md).
const RULES = [
  [/bulgarsk|split ?squat|udfald|lunge/, '0129'],
  [/siddende bencurl|seated leg curl/, '0119'],
  [/bencurl|leg ?curl|hamstring ?curl/, '0117'],
  [/skråbænk|incline/, '0061'],
  [/front ?squat/, '0138'],
  [/squat|knæbøj/, '0122'],
  [/bænkpres|bench/, '0042'],
  [/kabelroning|kabel.*ron|cable row|siddende roning/, '0025'],
  [/roning|row/, '0028'],
  [/rumænsk|rdl|stiff/, '0118'],
  [/dødløft|trap ?bar|deadlift/, '0099'],
  [/sidehæv|lateral/, '0018'],
  [/skulderpres|military|overhead ?press|shoulder ?press/, '0004'],
  [/pull-?ups?|chin-?ups?|pullups?/, '0087'],
  [/pull-?downs?|lat ?pull|lat-?træk/, '0093'],
  [/benpres|leg ?press/, '0127'],
  [/triceps|pushdown/, '0205'],
  [/lægløft|læg|calf/, '0281'],
  [/curl/, '0224'],
];

/** Tegning ud fra bibliotekets id, ellers navnet i biblioteket, ellers mønstrene ovenfor. */
export function illustrationFor(name, libId = null) {
  const lib = (libId && libById(libId)) || libFind(name);
  const n = String(name ?? '').toLowerCase();
  const id = lib?.img ?? RULES.find(([re]) => re.test(n))?.[1];
  return id ? [`img/oevelser/${id}-1.svg`, `img/oevelser/${id}-2.svg`] : null;
}

/** Lille animeret miniature (skifter mellem start og slut). Tom streng, hvis der ingen tegning er. */
export function illustrationThumb(name, act = 'illu', libId = null) {
  const imgs = illustrationFor(name, libId);
  if (!imgs) return '';
  return `<button class="illu" data-act="${act}" aria-label="Vis tegning af ${name.replace(/"/g, '')}">
    <img src="${imgs[0]}" alt="" decoding="async"><img src="${imgs[1]}" alt="" decoding="async"></button>`;
}

/** De to positioner i bevægelsen side om side. */
export function illustrationLarge(name, libId = null) {
  const imgs = illustrationFor(name, libId);
  if (!imgs) return '';
  return `<div class="illu-large">
    <figure><img src="${imgs[0]}" alt="Position 1"></figure>
    <figure><img src="${imgs[1]}" alt="Position 2"></figure></div>`;
}
