// SVG-grafer. Farver sættes via style (Safari ignorerer ellers CSS-variabler i attributter).
// Linjer tegnes ind ved sideskift (klassen "draw" + pathLength), og den vigtigste serie får en farvet flade.
const W = 360;
const H = 200;
const PAD = { l: 40, r: 12, t: 12, b: 26 };
let gid = 0;

/**
 * series: [{ points:[{x,y}], color, width, dots, line, opacity, area }]
 * xLabel(x) giver tekst til x-aksen; yFmt(y) til y-aksen.
 */
export function lineChart({ series, xLabel, yFmt = (v) => String(v), height = H, label = 'Graf' }) {
  const pts = series.flatMap((s) => s.points);
  if (!pts.length) return '<p class="muted center small" style="padding:40px 0">Ingen data endnu</p>';
  let [x0, x1] = [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x))];
  let [y0, y1] = [Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.y))];
  if (x0 === x1) { x0 -= 1; x1 += 1; }
  const padY = Math.max((y1 - y0) * 0.15, 0.5);
  y0 -= padY; y1 += padY;
  const sx = (x) => PAD.l + ((x - x0) / (x1 - x0)) * (W - PAD.l - PAD.r);
  const sy = (y) => PAD.t + (1 - (y - y0) / (y1 - y0)) * (height - PAD.t - PAD.b);
  const id = `g${++gid}`;

  const grid = [0, 1, 2, 3].map((i) => {
    const v = y0 + ((y1 - y0) * i) / 3;
    return `<line x1="${PAD.l}" x2="${W - PAD.r}" y1="${sy(v)}" y2="${sy(v)}" style="stroke:oklch(1 0 0 / 0.06);stroke-width:1;stroke-dasharray:3 5"/>
      <text x="${PAD.l - 8}" y="${sy(v) + 4}" text-anchor="end" style="fill:var(--faint);font:600 12px var(--font)">${yFmt(v)}</text>`;
  }).join('');
  const ticks = [x0, (x0 + x1) / 2, x1].map((x, i) =>
    `<text x="${sx(x)}" y="${height - 6}" text-anchor="${['start', 'middle', 'end'][i]}" style="fill:var(--faint);font:600 12px var(--font)">${xLabel(Math.round(x))}</text>`).join('');

  const body = series.map((s) => {
    const sorted = [...s.points].sort((a, b) => a.x - b.x);
    const d = sorted.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
    const area = s.area && sorted.length > 1
      ? `<path d="${d}L${sx(sorted.at(-1).x).toFixed(1)},${height - PAD.b}L${sx(sorted[0].x).toFixed(1)},${height - PAD.b}Z" style="fill:url(#${id})"/>` : '';
    const line = s.line !== false && sorted.length > 1
      ? `<path class="draw" pathLength="1000" d="${d}" style="--len:1000;fill:none;stroke:${s.color};stroke-width:${s.width ?? 2.5};stroke-linejoin:round;stroke-linecap:round;opacity:${s.opacity ?? 1}"/>` : '';
    const dots = s.dots ? sorted.map((p) => `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="${s.r ?? 3}" style="fill:${s.color};opacity:${s.opacity ?? 1}"/>`).join('') : '';
    const last = s.area && sorted.length ? `<circle cx="${sx(sorted.at(-1).x)}" cy="${sy(sorted.at(-1).y)}" r="9" style="fill:${s.color};opacity:0.2"/>
      <circle cx="${sx(sorted.at(-1).x)}" cy="${sy(sorted.at(-1).y)}" r="4.5" style="fill:${s.color};stroke:var(--card);stroke-width:2"/>` : '';
    return area + line + dots + last;
  }).join('');

  return `<svg class="chart" viewBox="0 0 ${W} ${height}" role="img" aria-label="${label}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent);stop-opacity:0.28"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></linearGradient></defs>
    ${grid}${body}${ticks}</svg>`;
}

/** Lille kurve uden akser (forsidens vægtkort). */
export function sparkline(points, height = 40) {
  if (points.length < 2) return '';
  const w = 160;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const sx = (x) => ((x - x0) / (x1 - x0 || 1)) * (w - 6) + 3;
  const sy = (y) => height - 4 - ((y - y0) / (y1 - y0 || 1)) * (height - 8);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
  const id = `s${++gid}`;
  return `<svg class="spark" viewBox="0 0 ${w} ${height}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent);stop-opacity:0.3"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></linearGradient></defs>
    <path d="${d}L${sx(x1)},${height}L${sx(x0)},${height}Z" style="fill:url(#${id})"/>
    <path class="draw" pathLength="1000" d="${d}" style="--len:1000;fill:none;stroke:var(--accent);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke"/></svg>`;
}
