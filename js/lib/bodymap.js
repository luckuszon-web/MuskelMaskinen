// Kropskort forfra og bagfra. Primære muskler i accentfarve, sekundære svagere. Farver via style (Safari).
const BASE = `<circle cx="60" cy="20" r="12"/><rect x="54" y="30" width="12" height="10" rx="3"/>
  <rect x="34" y="40" width="52" height="84" rx="16"/><rect x="38" y="116" width="44" height="24" rx="9"/>
  <rect x="17" y="44" width="16" height="50" rx="8"/><rect x="87" y="44" width="16" height="50" rx="8"/>
  <rect x="13" y="90" width="14" height="46" rx="7"/><rect x="93" y="90" width="14" height="46" rx="7"/>
  <rect x="38" y="134" width="21" height="66" rx="10"/><rect x="61" y="134" width="21" height="66" rx="10"/>
  <rect x="40" y="198" width="17" height="46" rx="8"/><rect x="63" y="198" width="17" height="46" rx="8"/>`;

const both = (l, r) => l + r;
const FRONT = {
  bryst: '<rect x="37" y="46" width="22" height="22" rx="9"/><rect x="61" y="46" width="22" height="22" rx="9"/>',
  forskulder: '<ellipse cx="31" cy="49" rx="8" ry="8"/><ellipse cx="89" cy="49" rx="8" ry="8"/>',
  sideskulder: '<ellipse cx="22" cy="52" rx="5" ry="8"/><ellipse cx="98" cy="52" rx="5" ry="8"/>',
  biceps: '<ellipse cx="25" cy="73" rx="6" ry="14"/><ellipse cx="95" cy="73" rx="6" ry="14"/>',
  underarme: '<ellipse cx="20" cy="112" rx="6" ry="17"/><ellipse cx="100" cy="112" rx="6" ry="17"/>',
  mave: '<rect x="48" y="72" width="24" height="46" rx="7"/>',
  forlaar: '<ellipse cx="47" cy="166" rx="9" ry="28"/><ellipse cx="73" cy="166" rx="9" ry="28"/>',
  inderlaar: '<ellipse cx="57" cy="152" rx="3.5" ry="13"/><ellipse cx="63" cy="152" rx="3.5" ry="13"/>',
};
const BACK = {
  oevreryg: '<path d="M60 36 L78 46 L66 80 L54 80 L42 46 Z"/>',
  bagskulder: '<ellipse cx="31" cy="49" rx="8" ry="8"/><ellipse cx="89" cy="49" rx="8" ry="8"/>',
  triceps: '<ellipse cx="25" cy="73" rx="6" ry="14"/><ellipse cx="95" cy="73" rx="6" ry="14"/>',
  underarme: '<ellipse cx="20" cy="112" rx="6" ry="17"/><ellipse cx="100" cy="112" rx="6" ry="17"/>',
  lats: both('<path d="M38 58 L53 76 L52 108 L40 96 Z"/>', '<path d="M82 58 L67 76 L68 108 L80 96 Z"/>'),
  laend: '<rect x="53" y="94" width="14" height="26" rx="5"/>',
  baller: '<ellipse cx="49" cy="132" rx="11" ry="10"/><ellipse cx="71" cy="132" rx="11" ry="10"/>',
  baglaar: '<ellipse cx="48" cy="170" rx="8.5" ry="24"/><ellipse cx="72" cy="170" rx="8.5" ry="24"/>',
  laegge: '<ellipse cx="48.5" cy="216" rx="7" ry="17"/><ellipse cx="71.5" cy="216" rx="7" ry="17"/>',
};

function figure(regions, primary, secondary, label) {
  const g = (keys, style) => keys.filter((k) => regions[k]).map((k) => `<g style="${style}">${regions[k]}</g>`).join('');
  return `<figure class="bodymap-fig"><svg viewBox="0 0 120 250" role="img" aria-label="${label}">
    <g style="fill:var(--card-2);stroke:var(--border);stroke-width:1">${BASE}</g>
    ${g(secondary, 'fill:var(--accent);opacity:0.38')}${g(primary, 'fill:var(--accent)')}
  </svg><figcaption>${label}</figcaption></figure>`;
}

/** Kropskort for en øvelse: primary og secondary er lister af muskelnøgler fra data/muscles.js. */
export function bodyMap(primary = [], secondary = []) {
  const sec = secondary.filter((m) => !primary.includes(m));
  return `<div class="bodymap">${figure(FRONT, primary, sec, 'Forfra')}${figure(BACK, primary, sec, 'Bagfra')}</div>`;
}
