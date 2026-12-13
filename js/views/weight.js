// Kropsvægt: graf med rå målinger og 7-dages snit, ugentlig ændring, mål og kalorier.
import { getData, update, updateQuiet } from '../store.js';
import { esc, openSheet, confirmSheet } from '../ui.js';
import { fmt, fmt1, fmtSigned, fmtDate, fmtShort, keyFromDay, parseNum, todayKey, dayNum } from '../lib/format.js';
import { avg7, weeklyChange, series, gainStatus } from '../lib/bodyweight.js';
import { lineChart } from '../lib/chart.js';
import { openLogWeight, adviceCard } from './weight-shared.js';

let range = 56;
const STATUS = { langsom: 'Under målet på +0,25 kg/uge', mål: 'I mål (+0,25 til +0,5 kg/uge)', hurtig: 'Over målet på +0,5 kg/uge' };

export function render(root) {
  const d = getData();
  const today = dayNum(todayKey());
  const avg = avg7(d.weights, today);
  const change = weeklyChange(d.weights, today);
  const first = d.weights.length ? dayNum(d.weights[0].date) : today;
  const from = range ? Math.max(first, today - range + 1) : first;
  const s = series(d.weights, from, today);
  const st = gainStatus(change);

  root.innerHTML = `
  <h1>Kropsvægt</h1>
  <div class="stack" style="margin-top:14px">
    <div class="card row between gap">
      <div><div class="lbl">7-dages snit</div><div class="row gap"><span class="big">${avg != null ? fmt1(avg) : 'ingen'}</span>${avg != null ? '<span class="muted">kg</span>' : ''}</div></div>
      <div class="right"><div class="lbl">Pr. uge</div><div class="delta ${st === 'mål' ? 'accent' : ''}">${change != null ? `${fmtSigned(change)} kg` : 'ingen'}</div></div>
    </div>
    ${st ? `<p class="small ${st === 'mål' ? 'accent' : 'muted'}">${STATUS[st]}</p>` : '<p class="small muted">Mål: +0,25 til +0,5 kg om ugen. Vej dig et par gange om ugen, om morgenen.</p>'}
    <button class="btn primary" data-act="log">Log vægt</button>
    ${adviceCard()}
    <div class="card stack">
      <div class="seg">${[[28, '4 uger'], [56, '8 uger'], [182, '6 mdr.'], [0, 'Alt']].map(([v, l]) => `<button data-range="${v}" class="${v === range ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${lineChart({
        label: 'Kropsvægt over tid',
        series: [
          { points: s.raw, color: 'var(--muted)', dots: true, line: true, width: 1.2, opacity: 0.7, r: 3 },
          { points: s.avg, color: 'var(--accent)', width: 3 },
        ],
        xLabel: (x) => fmtShort(keyFromDay(x)),
        yFmt: (v) => fmt1(v),
      })}
      <div class="legend"><span><i style="background:var(--muted)"></i>Målinger</span><span><i style="background:var(--accent)"></i>7-dages snit</span></div>
    </div>
    <div class="card stack">
      <h3>Mål for kost</h3>
      <div class="row gap">
        <div class="field grow"><label for="g-kcal">Kalorier (kcal)</label><input id="g-kcal" class="input" inputmode="numeric" data-goal="kcal" value="${d.goals.kcal}"></div>
        <div class="field grow"><label for="g-prot">Protein (g)</label><input id="g-prot" class="input" inputmode="numeric" data-goal="protein" value="${d.goals.protein}"></div>
      </div>
    </div>
    <div class="card"><h3>Målinger</h3>
      <ul class="list">${[...d.weights].reverse().slice(0, 30).map((w) => `
        <li><button class="item plain" data-edit="${w.date}"><span class="grow">${esc(fmtDate(w.date))}</span><strong>${fmt(w.kg)} kg</strong></button></li>`).join('') || '<li class="muted item">Ingen målinger endnu</li>'}</ul>
    </div>
  </div>`;

  root.onclick = (e) => {
    const r = e.target.closest('[data-range]');
    if (r) { range = Number(r.dataset.range); return render(root); }
    if (e.target.closest('[data-act="log"]')) return openLogWeight();
    const ed = e.target.closest('[data-edit]');
    if (ed) editEntry(ed.dataset.edit);
  };
  root.onchange = (e) => {
    const k = e.target.dataset.goal;
    const v = parseNum(e.target.value);
    if (k && v != null && v > 0) updateQuiet((x) => { x.goals[k] = Math.round(v); });
  };
  root.oninput = null;
}

function editEntry(date) {
  openSheet(`<h2>${esc(fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' }))}</h2>
    <div class="row gap"><button class="btn" data-act="del">Slet</button><button class="btn primary" data-act="edit">Ret vægt</button></div>`,
  async (act, _el, close) => {
    close();
    if (act === 'edit') openLogWeight(date);
    if (act === 'del' && await confirmSheet({ title: 'Slet målingen?', ok: 'Slet' })) update((x) => { x.weights = x.weights.filter((w) => w.date !== date); });
  });
}
