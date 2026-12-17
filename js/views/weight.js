// Kropsvægt: graf med dagens tal og 7-dages snit, ugentlig ændring, mål og kalorier.
import { getData, update, updateQuiet } from '../store.js';
import { esc, icon, openSheet, confirmSheet, toast } from '../ui.js';
import { fmt, fmt1, fmtSigned, fmtDate, fmtShort, keyFromDay, parseNum, todayKey, dayNum } from '../lib/format.js';
import { avg7, weeklyChange, series, gainStatus, fastLabel, isFasting } from '../lib/bodyweight.js';
import { lineChart } from '../lib/chart.js';
import { openLogWeight, adviceCard } from './weight-shared.js';

let range = 56;
const STATUS = { langsom: 'Under målet', mål: 'I mål', hurtig: 'Over målet' };

const entryMeta = (w) => [w.time, w.fastH != null ? (isFasting(w.fastH) ? 'fastende' : `spist ${fastLabel(w.fastH)} før`) : null].filter(Boolean).join(' · ');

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
  <div class="stack" style="margin-top:16px">
    <div class="stat-grid">
      <div class="card"><div class="lbl">7-dages snit</div>
        <div class="stat-big num">${avg != null ? fmt1(avg) : '–'}${avg != null ? '<span class="stat-unit">kg</span>' : ''}</div>
        <span class="small muted" style="margin-top:auto">${d.weights.length} målinger</span></div>
      <div class="card"><div class="lbl">Pr. uge</div>
        <div class="stat-big num">${change != null ? fmtSigned(change) : '–'}${change != null ? '<span class="stat-unit">kg</span>' : ''}</div>
        <span class="pill ${st === 'mål' ? 'good' : ''}" style="margin-top:auto;align-self:flex-start">${st ? STATUS[st] : 'Ingen data'}</span></div>
    </div>
    <p class="small muted">Mål: +0,25 til +0,5 kg om ugen. Dagens tal er den mest fastende måling.</p>
    <button class="btn primary" data-act="log">${icon.scale} Log vægt</button>
    ${adviceCard()}
    <div class="card stack">
      <div class="seg">${[[28, '4 uger'], [56, '8 uger'], [182, '6 mdr.'], [0, 'Alt']].map(([v, l]) => `<button data-range="${v}" class="${v === range ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${lineChart({
        label: 'Kropsvægt over tid',
        series: [
          { points: s.raw, color: 'var(--muted)', dots: true, line: false, r: 3, opacity: 0.8 },
          { points: s.avg, color: 'var(--accent)', width: 3, area: true },
        ],
        xLabel: (x) => fmtShort(keyFromDay(x)),
        yFmt: (v) => fmt1(v),
      })}
      <div class="legend"><span><i style="background:var(--muted)"></i>Dagens tal</span><span><i style="background:var(--accent)"></i>7-dages snit</span></div>
    </div>
    <div class="card stack">
      <h3>Mål for kost</h3>
      <div class="row gap">
        <div class="field grow"><label for="g-kcal">Kalorier (kcal)</label><input id="g-kcal" class="input num" inputmode="numeric" data-goal="kcal" value="${d.goals.kcal}"></div>
        <div class="field grow"><label for="g-prot">Protein (g)</label><input id="g-prot" class="input num" inputmode="numeric" data-goal="protein" value="${d.goals.protein}"></div>
      </div>
    </div>
    <div class="card"><h3>Målinger</h3>
      <ul class="list">${[...d.weights].reverse().slice(0, 20).map((w) => `
        <li class="swipe-row"><button class="item plain swipe-main" data-edit="${esc(w.id)}"><span class="grow"><span>${esc(fmtDate(w.date))}</span>${entryMeta(w) ? `<br><span class="w-entry-meta">${esc(entryMeta(w))}</span>` : ''}</span><strong class="num">${fmt(w.kg)} kg</strong>${icon.right}</button><button class="swipe-del" data-wdel="${esc(w.id)}">Slet</button></li>`).join('') || '<li class="muted item">Ingen målinger endnu</li>'}</ul>
    </div>
  </div>`;

  root.onclick = (e) => {
    const r = e.target.closest('[data-range]');
    if (r) { range = Number(r.dataset.range); return render(root); }
    if (e.target.closest('[data-act="log"]')) return openLogWeight();
    const wd = e.target.closest('[data-wdel]');
    if (wd) { update((x) => { x.weights = x.weights.filter((y) => y.id !== wd.dataset.wdel); }); return toast('Målingen er slettet'); }
    const ed = e.target.closest('[data-edit]');
    if (ed) editEntry(ed.dataset.edit);
  };
  root.onchange = (e) => {
    const k = e.target.dataset.goal;
    const v = parseNum(e.target.value);
    if (k && v != null && v > 0) updateQuiet((x) => { x.goals[k] = Math.round(v); });
  };
}

function editEntry(id) {
  const w = getData().weights.find((x) => x.id === id);
  if (!w) return;
  openSheet(`<h2>${esc(fmtDate(w.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</h2>
    <p class="muted"><strong class="num">${fmt(w.kg)} kg</strong>${entryMeta(w) ? ` · ${esc(entryMeta(w))}` : ''}</p>
    <div class="row gap"><button class="btn" data-act="del">${icon.trash} Slet</button><button class="btn primary" data-act="edit">Ret</button></div>`,
  async (act, _el, close) => {
    close();
    if (act === 'edit') openLogWeight(id);
    if (act === 'del' && await confirmSheet({ title: 'Slet målingen?', ok: 'Slet' })) update((x) => { x.weights = x.weights.filter((y) => y.id !== id); });
  });
}
