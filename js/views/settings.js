// Indstillinger: programmet, backup (eksport/import som JSON) og nulstilling.
import { getData, update, updateQuiet, replaceAll, emptyData } from '../store.js';
import { esc, icon, toast, confirmSheet } from '../ui.js';
import { fmtDate, todayKey, fmtClock, fmt, parseNum } from '../lib/format.js';
import { ALL_PLATES } from '../lib/barbell.js';
import { pushHtml, pushClick } from './settings-push.js';
import { programsHtml, programsClick } from './settings-programs.js';
import { VERSION } from '../version.js';
import { hardRefresh } from '../update.js';

export function render(root) {
  const d = getData();
  root.innerHTML = `
  <h1>Indstillinger</h1>
  <div class="stack" style="margin-top:14px">
    ${programsHtml()}
    <div class="card stack">
      <h3>Træning</h3>
      <p class="muted small">De to quick-timere i træningsvinduet (minutter:sekunder).</p>
      <div class="row gap">${d.timers.map((t, i) => `<div class="field grow"><label for="tm${i}">Timer ${i + 1}</label>
        <input id="tm${i}" class="input num" inputmode="numeric" data-timer-set="${i}" value="${fmtClock(t)}"></div>`).join('')}</div>
      <label class="row gap check-row"><input type="checkbox" data-autorest ${d.autoRest ? 'checked' : ''}> Start pause automatisk ved ✓</label>
    </div>
    ${pushHtml()}
    <div class="card stack">
      <h3>Stang og skiver</h3>
      <div class="field"><label for="bar-kg">Stangens vægt (kg)</label><input id="bar-kg" class="input num" inputmode="decimal" data-bar value="${fmt(d.bar)}"></div>
      <div class="lbl">Skiver du har (tryk for at slå til og fra)</div>
      <div class="plate-chips">${ALL_PLATES.map((p) => `<button class="btn small ${d.plates.includes(p) ? 'primary' : ''}" data-plate="${p}" aria-pressed="${d.plates.includes(p)}">${fmt(p)}</button>`).join('')}</div>
    </div>
    <div class="card stack">
      <h3>Backup</h3>
      <p class="muted small">Alt ligger kun i appen på denne telefon. Sletter du historik og websitedata i Safari, eller sletter du appen fra hjemmeskærmen, forsvinder det. Gem en backup i Filer eller iCloud en gang imellem.
        ${d.lastExport ? `Sidste backup: ${esc(fmtDate(d.lastExport, { day: 'numeric', month: 'long', year: 'numeric' }))}.` : 'Du har ikke taget en backup endnu.'}</p>
      <div class="row gap"><button class="btn primary" data-act="export">Eksportér</button><button class="btn" data-act="import">Importér</button></div>
      <input type="file" accept="application/json,.json" id="import-file" hidden>
    </div>
    <div class="card stack">
      <h3>Data</h3>
      <p class="muted small">${d.sessions.length} pas og ${d.weights.length} vægtmålinger.</p>
      <button class="btn ghost" data-act="reset">Slet alle data</button>
    </div>
    <div class="card stack">
      <h3>App-version</h3>
      <p class="muted small">Du kører version <strong class="num">${VERSION}</strong>. Mangler du noget nyt, så tryk her.</p>
      <button class="btn" data-act="hard">Opdater app nu</button>
    </div>
    <p class="muted small center">MuskelMaskinen · virker uden net · data gemmes kun på denne telefon<br>
      Tegninger: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, CC BY-SA 4.0</p>
  </div>`;

  root.onclick = async (e) => {
    if (await programsClick(e)) return;
    if (await pushClick(e)) return;
    const pl = e.target.closest('[data-plate]');
    if (pl) {
      const p = Number(pl.dataset.plate);
      return update((x) => { x.plates = x.plates.includes(p) ? x.plates.filter((q) => q !== p) : [...x.plates, p].sort((a, b) => b - a); });
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'hard') return hardRefresh();
    if (act === 'export') exportData();
    if (act === 'import') root.querySelector('#import-file').click();
    if (act === 'reset' && await confirmSheet({ title: 'Slet alle data?', text: 'Alle pas, vægtmålinger og dit program slettes. Tag en backup først.', ok: 'Slet alt' })) {
      replaceAll(emptyData());
      toast('Alle data er slettet');
    }
  };
  root.onchange = (e) => {
    const t = e.target;
    if (t.id === 'import-file' && t.files[0]) return importData(t.files[0]);
    if (t.dataset.autorest != null) return updateQuiet((d) => { d.autoRest = t.checked; });
    if (t.dataset.bar != null) {
      const v = parseNum(t.value);
      if (v == null || v < 0 || v > 50) { toast('Skriv stangens vægt i kg'); return; }
      updateQuiet((d) => { d.bar = v; });
      toast(`Stang: ${fmt(v)} kg`);
    }
    if (t.dataset.timerSet != null) {
      const sec = parseClock(t.value);
      if (!sec) { toast('Skriv tiden som 1:30'); return; }
      updateQuiet((d) => { d.timers[Number(t.dataset.timerSet)] = sec; });
      t.value = fmtClock(sec);
      toast(`Timer ${Number(t.dataset.timerSet) + 1}: ${fmtClock(sec)}`);
    }
  };
  root.oninput = null;
}

/** "1:30" eller "90" til sekunder (5 sek. til 30 min.). */
export function parseClock(v) {
  const m = String(v).trim().match(/^(\d{1,2})(?:[:.,](\d{1,2}))?$/);
  if (!m) return null;
  const sec = m[2] != null ? Number(m[1]) * 60 + Number(m[2]) : Number(m[1]) <= 30 ? Number(m[1]) * 60 : Number(m[1]);
  return sec >= 5 && sec <= 1800 ? sec : null;
}

export async function exportData() {
  update((d) => { d.lastExport = todayKey(); });
  const json = JSON.stringify(getData(), null, 2);
  const name = `muskelmaskinen-${todayKey()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  // På iPhone giver delingsarket mulighed for at gemme i Filer eller sende til sig selv.
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'MuskelMaskinen backup' }); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function importData(file) {
  try {
    const parsed = JSON.parse(await file.text());
    const n = Array.isArray(parsed.sessions) ? parsed.sessions.length : 0;
    const w = Array.isArray(parsed.weights) ? parsed.weights.length : 0;
    if (!await confirmSheet({ title: 'Importér backup?', text: `Filen har ${n} pas og ${w} vægtmålinger. Det, der er på telefonen nu, erstattes.`, ok: 'Importér' })) return;
    replaceAll(parsed);
    toast('Backup indlæst');
  } catch (err) {
    toast(err instanceof SyntaxError ? 'Filen kunne ikke læses' : err.message);
  }
}
