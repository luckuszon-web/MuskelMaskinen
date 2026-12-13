// Enkel SVG-linjegraf. Farver sættes via style (Safari ignorerer ellers CSS-variabler i attributter).
const W = 360;
const H = 190;
const PAD = { l: 38, r: 10, t: 10, b: 24 };

/**
 * series: [{ points:[{x,y}], color, width, dots, line, opacity }]
 * xLabel(x) giver tekst til x-aksen; yFmt(y) til y-aksen.
 */
export function lineChart({ series, xLabel, yFmt = (v) => String(v), height = H, label = 'Graf' }) {
  const pts = series.flatMap((s) => s.points);
  if (!pts.length) return '<p class="muted center">Ingen data endnu</p>';
  let [x0, x1] = [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x))];
  let [y0, y1] = [Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.y))];
  if (x0 === x1) { x0 -= 1; x1 += 1; }
  const padY = Math.max((y1 - y0) * 0.12, 0.5);
  y0 -= padY; y1 += padY;
  const sx = (x) => PAD.l + ((x - x0) / (x1 - x0)) * (W - PAD.l - PAD.r);
  const sy = (y) => PAD.t + (1 - (y - y0) / (y1 - y0)) * (height - PAD.t - PAD.b);

  const grid = [0, 1, 2, 3].map((i) => {
    const v = y0 + ((y1 - y0) * i) / 3;
    return `<line x1="${PAD.l}" x2="${W - PAD.r}" y1="${sy(v)}" y2="${sy(v)}" style="stroke:var(--border);stroke-width:1"/>
      <text x="${PAD.l - 6}" y="${sy(v) + 4}" text-anchor="end" style="fill:var(--muted);font-size:12.5px">${yFmt(v)}</text>`;
  }).join('');
  const ticks = [x0, (x0 + x1) / 2, x1].map((x, i) =>
    `<text x="${sx(x)}" y="${height - 6}" text-anchor="${['start', 'middle', 'end'][i]}" style="fill:var(--muted);font-size:12.5px">${xLabel(Math.round(x))}</text>`).join('');

  const body = series.map((s) => {
    const sorted = [...s.points].sort((a, b) => a.x - b.x);
    const path = sorted.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
    const line = s.line !== false && sorted.length > 1
      ? `<path d="${path}" style="fill:none;stroke:${s.color};stroke-width:${s.width ?? 2.5};stroke-linejoin:round;stroke-linecap:round;opacity:${s.opacity ?? 1}"/>` : '';
    const dots = s.dots ? sorted.map((p) => `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="${s.r ?? 3}" style="fill:${s.color};opacity:${s.opacity ?? 1}"/>`).join('') : '';
    return line + dots;
  }).join('');

  return `<svg class="chart" viewBox="0 0 ${W} ${height}" role="img" aria-label="${label}">${grid}${body}${ticks}</svg>`;
}
