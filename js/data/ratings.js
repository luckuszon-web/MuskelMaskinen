// Karakter pr. øvelse, 1 til 5: [sværhedsgrad, effektivitet for muskelvækst].
// Sværhedsgrad = teknik, balance og hvor krævende den er at lære. Effektivitet = hvor meget muskelstimulus
// øvelsen giver for indsatsen (belastning, bevægeudslag, stabilitet, nem at progrediere). Et skøn, ikke eksakt videnskab.
export const RATINGS = {
  squat: [4, 5], frontsquat: [5, 4], benpres: [2, 4], bulgarsk: [4, 5], udfald: [3, 4], gobletsquat: [2, 3], stepup: [2, 3],
  benstraek: [1, 3], rdl: [3, 5], doedloeft: [5, 4], trapbar: [3, 4], bencurl: [1, 4], sidbencurl: [1, 5], rygstraek: [2, 3],
  laegloeft: [1, 3], sidlaeg: [1, 3], crunch: [1, 2], kabelcrunch: [2, 4], benloeft: [3, 3], abrollout: [4, 4],
  baenkpres: [3, 5], baenkhaand: [3, 4], skraabaenk: [3, 4], skraahaand: [3, 5], flyes: [2, 3], kabelcross: [2, 4],
  dips: [4, 4], armstraek: [2, 3], roning: [4, 4], kabelroning: [2, 4], haandroning: [2, 4], tbar: [3, 4], pulldown: [2, 4],
  pullups: [4, 5], shrugs: [1, 3], pullover: [2, 3], skulderpres: [4, 4], skulderhaand: [3, 4], sidehaev: [2, 5],
  bagskulderflyes: [2, 4], bicepscurl: [1, 4], stangcurl: [2, 4], hammercurl: [1, 4], preacher: [2, 4], pushdown: [1, 4],
  pushdownreb: [1, 4], skullcrusher: [3, 4], overheadtri: [2, 5], closegrip: [3, 4],
};

const DIFF = ['', 'Let', 'Let til middel', 'Middel', 'Svær', 'Meget svær'];
const EFF = ['', 'Lav', 'Under middel', 'God', 'Meget god', 'Topklasse'];

const meter = (n, cls = '') => `<span class="meter ${cls}" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;

/** Fuld visning (galleri og info-ark). */
export function ratingHtml(id) {
  const r = RATINGS[id];
  if (!r) return '';
  return `<div class="ratings">
    <div><div class="lbl">Sværhedsgrad</div>${meter(r[0], 'diff')}<div class="small"><strong>${DIFF[r[0]]}</strong></div></div>
    <div><div class="lbl">Effektivitet</div>${meter(r[1])}<div class="small"><strong>${EFF[r[1]]}</strong></div></div>
  </div>`;
}

/** Kort visning i lister. */
export function ratingMini(id) {
  const r = RATINGS[id];
  return r ? `<span class="rating-mini"><span>Svær</span>${meter(r[0], 'diff')}<span>Effekt</span>${meter(r[1])}</span>` : '';
}
