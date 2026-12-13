// Indstillinger: programmet, backup (eksport/import som JSON) og nulstilling.
import { getData, update, replaceAll, emptyData } from '../store.js';
import { esc, icon, toast, confirmSheet } from '../ui.js';
import { fmtDate, todayKey } from '../lib/format.js';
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
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'hard') return hardRefresh();
    if (act === 'export') exportData();
    if (act === 'import') root.querySelector('#import-file').click();
    if (act === 'reset' && await confirmSheet({ title: 'Slet alle data?', text: 'Alle pas, vægtmålinger og dit program slettes. Tag en backup først.', ok: 'Slet alt' })) {
      replaceAll(emptyData());
      toast('Alle data er slettet');
    }
  };
  root.onchange = (e) => { if (e.target.id === 'import-file' && e.target.files[0]) importData(e.target.files[0]); };
  root.oninput = null;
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
