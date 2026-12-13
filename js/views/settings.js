// Indstillinger: programmet, backup (eksport/import som JSON) og nulstilling.
import { getData, update, replaceAll, emptyData } from '../store.js';
import { esc, icon, toast, confirmSheet } from '../ui.js';
import { fmtDate, todayKey } from '../lib/format.js';

export function render(root) {
  const d = getData();
  root.innerHTML = `
  <h1>Indstillinger</h1>
  <div class="stack" style="margin-top:14px">
    <div class="card"><h3>Program</h3><ul class="list">
      ${['A', 'B'].map((p) => `<li><a href="#/program/${p}"><span class="pass-tag">${p}</span>
        <span class="grow"><strong>Pas ${p}</strong><br><span class="muted small">${d.program[p].map((s) => esc(s.name)).join(', ')}</span></span>${icon.right}</a></li>`).join('')}
    </ul></div>
    <div class="card stack">
      <h3>Backup</h3>
      <p class="muted small">Alt ligger kun på denne telefon. Tag en backup en gang imellem.
        ${d.lastExport ? `Sidste backup: ${esc(fmtDate(d.lastExport, { day: 'numeric', month: 'long', year: 'numeric' }))}.` : 'Du har ikke taget en backup endnu.'}</p>
      <div class="row gap"><button class="btn primary" data-act="export">Eksportér</button><button class="btn" data-act="import">Importér</button></div>
      <input type="file" accept="application/json,.json" id="import-file" hidden>
    </div>
    <div class="card stack">
      <h3>Data</h3>
      <p class="muted small">${d.sessions.length} pas og ${d.weights.length} vægtmålinger.</p>
      <button class="btn ghost" data-act="reset">Slet alle data</button>
    </div>
    <p class="muted small center">MuskelMaskinen · virker uden net · data forlader aldrig telefonen<br>
      Tegninger: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, CC BY-SA 4.0</p>
  </div>`;

  root.onclick = async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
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

async function exportData() {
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
