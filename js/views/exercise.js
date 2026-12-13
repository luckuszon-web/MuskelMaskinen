// Fremgang for én øvelse: tungeste sæt og estimeret 1RM (Epley) over tid, med rekorder.
import { getData } from '../store.js';
import { esc, icon } from '../ui.js';
import { fmt, fmtDate, fmtShort, keyFromDay, dayNum } from '../lib/format.js';
import { exerciseHistory, e1rm, topKg, formatSets } from '../lib/training.js';
import { lineChart } from '../lib/chart.js';
import { illustrationLarge } from '../lib/illustrations.js';
import { noteHtml } from '../workout/notes.js';

export function render(root, name) {
  const hist = exerciseHistory(getData().sessions, name);
  let best = -1;
  const rows = hist.map((h) => {
    const top = h.sets.reduce((a, b) => (e1rm(b.kg, b.reps) > e1rm(a.kg, a.reps) ? b : a));
    const v = e1rm(top.kg, top.reps);
    const pr = best >= 0 && v > best + 1e-9;
    best = Math.max(best, v);
    return { ...h, x: dayNum(h.date), heavy: topKg(h.sets), e1: v, pr };
  });
  const maxHeavy = rows.length ? Math.max(...rows.map((r) => r.heavy)) : 0;

  root.innerHTML = `
  <div class="row gap"><a class="btn icon ghost" href="#/historik" aria-label="Tilbage">${icon.left}</a><h1 class="grow">${esc(name)}</h1></div>
  <div class="stack" style="margin-top:14px">
    ${illustrationLarge(name) ? `<div class="card">${illustrationLarge(name)}</div>` : ''}
    <div class="card ex-note">${noteHtml(name)}</div>
    <div class="card row between gap">
      <div><div class="lbl">Bedste 1RM (estimat)</div><div class="big">${rows.length ? fmt(Math.round(best * 2) / 2) : 'ingen'}</div></div>
      <div class="right"><div class="lbl">Tungeste sæt</div><div class="delta">${rows.length ? `${fmt(maxHeavy)} kg` : 'ingen'}</div></div>
    </div>
    <div class="card stack">
      ${lineChart({
        label: `Fremgang i ${name}`,
        series: [
          { points: rows.map((r) => ({ x: r.x, y: r.heavy })), color: 'var(--muted)', dots: true, width: 1.5, opacity: 0.7 },
          { points: rows.map((r) => ({ x: r.x, y: r.e1 })), color: 'var(--accent)', dots: true, width: 3, r: 2.5, area: true },
        ],
        xLabel: (x) => fmtShort(keyFromDay(x)),
        yFmt: (v) => fmt(Math.round(v)),
      })}
      <div class="legend"><span><i style="background:var(--muted)"></i>Tungeste sæt</span><span><i style="background:var(--accent)"></i>Estimeret 1RM</span></div>
    </div>
    <div class="card"><ul class="list">${[...rows].reverse().map((r) => `
      <li><a href="#/historik/${r.sessionId}"><span class="grow"><strong>${esc(fmtDate(r.date))}</strong><br><span class="muted small">${esc(formatSets(r.sets))}</span></span>
        ${r.pr ? `<span class="pill good">${icon.trophy}</span>` : ''}<span class="muted small">${fmt(Math.round(r.e1))}</span></a></li>`).join('')}</ul></div>
  </div>`;
  root.onclick = null;
  root.oninput = null;
}
