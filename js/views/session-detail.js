// Et gemt pas: sæt pr. øvelse, rekorder og hvad der skal sættes op næste gang.
// "Ret" skifter til redigering: ret kg, reps og dato, slet sæt, øvelser eller hele passet.
import { getData, update, updateQuiet } from '../store.js';
import { esc, icon, confirmSheet, toast } from '../ui.js';
import { fmt, fmtDate, parseNum, todayKey } from '../lib/format.js';
import { personalRecords, hitTop } from '../lib/training.js';
import { passName } from '../programs.js';
import { summaryTop, summaryBottom, openSaveProgram } from './session-summary.js';

let editing = false;

export function render(root, id) {
  const d = getData();
  const s = d.sessions.find((x) => x.id === id);
  if (!s) { location.hash = '#/historik'; return; }
  const fresh = sessionStorage.getItem('mm-just-finished') === id;
  root.innerHTML = `
  <div class="row gap"><a class="btn icon ghost" href="#/historik" aria-label="Tilbage">${icon.left}</a>
    <div class="grow"><h1>${fresh && !editing ? 'Godt gået' : esc(passName(s.pass))}</h1><p class="muted">${fresh && !editing ? `${esc(passName(s.pass))} · ` : ''}${esc(fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p></div>
    <button class="btn small ${editing ? 'primary' : ''}" data-act="edit">${editing ? 'Færdig' : 'Ret'}</button></div>
  <div class="stack" style="margin-top:14px">${editing ? editHtml(s) : viewHtml(d, s, id, fresh)}</div>`;

  root.onclick = async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    const ei = Number(b.dataset.e);
    const si = Number(b.dataset.s);
    if (act === 'saveprog') return openSaveProgram(s);
    if (act === 'edit') { editing = !editing; if (!editing) toast('Ændringer gemt'); return render(root, id); }
    if (act === 'delset') return change(id, (x) => { x.exercises[ei].sets.splice(si, 1); if (!x.exercises[ei].sets.length) x.exercises.splice(ei, 1); });
    if (act === 'addset') return change(id, (x) => { const p = x.exercises[ei].sets.at(-1); x.exercises[ei].sets.push({ kg: p?.kg ?? 0, reps: p?.reps ?? 1 }); });
    if (act === 'delex' && await confirmSheet({ title: `Slet ${s.exercises[ei].name}?`, text: 'Øvelsen fjernes fra dette pas.', ok: 'Slet' })) return change(id, (x) => { x.exercises.splice(ei, 1); });
    if (act === 'del' && await confirmSheet({ title: 'Slet passet?', text: 'Det kan ikke fortrydes.', ok: 'Slet' })) {
      editing = false;
      update((x) => { x.sessions = x.sessions.filter((y) => y.id !== id); });
      location.hash = '#/historik';
    }
  };
  root.onchange = (e) => {
    const el = e.target;
    if (el.name === 'date' && el.value) return update((x) => { x.sessions.find((y) => y.id === id).date = el.value; });
    const f = el.dataset.f;
    if (!f) return;
    let v = parseNum(el.value);
    if (v == null || v < 0) { toast('Skriv et tal'); return; }
    if (f === 'reps') v = Math.round(v);
    updateQuiet((x) => { x.sessions.find((y) => y.id === id).exercises[Number(el.dataset.e)].sets[Number(el.dataset.s)][f] = v; });
  };
}

// Tomt pas efter sletning af sidste øvelse: passet slettes også.
function change(id, fn) {
  update((d) => {
    const s = d.sessions.find((y) => y.id === id);
    fn(s);
    if (!s.exercises.length) d.sessions = d.sessions.filter((y) => y.id !== id);
  });
  if (!getData().sessions.some((y) => y.id === id)) { editing = false; location.hash = '#/historik'; }
}

function viewHtml(d, s, id, fresh) {
  const prs = personalRecords(d.sessions).get(id) ?? [];
  const slots = Object.values(d.program).flat();
  const incFor = (e) => (slots.find((x) => x.id === e.slotId) ?? slots.find((x) => x.name === e.name))?.inc ?? 2.5;
  return `${summaryTop(s)}
    ${prs.length ? `<div class="card stack"><div class="row gap"><span class="icon-tile">${icon.trophy}</span><h3>Nye rekorder</h3></div>${prs.map((p) => `<p>${esc(p.name)}: <strong>${fmt(p.kg)} kg × ${p.reps}</strong> <span class="muted small">(1RM ca. ${fmt(Math.round(p.e1rm * 2) / 2)} kg)</span></p>`).join('')}</div>` : ''}
    ${s.exercises.map((e) => {
      const pr = prs.find((p) => p.name === e.name);
      const up = e.repMax && hitTop(e.sets, { sets: e.sets.length, repMax: e.repMax });
      return `<a class="card link stack" href="#/oevelse/${encodeURIComponent(e.name)}">
        <div class="row between gap"><h3>${esc(e.name)}</h3>${pr ? `<span class="pill good">${icon.trophy} PR</span>` : ''}</div>
        <div class="chips">${e.sets.map((x) => `<span class="badge outline ${pr && x.kg === pr.kg && x.reps === pr.reps ? 'pr' : ''}">${fmt(x.kg)} × ${x.reps}</span>`).join('')}</div>
        ${up ? `<p class="badge">${icon.up} Sæt vægten op næste gang: ${fmt(Math.max(...e.sets.map((x) => x.kg)) + incFor(e))} kg</p>` : ''}
      </a>`;
    }).join('')}
    ${summaryBottom(s, fresh)}`;
}

function editHtml(s) {
  return `
    <div class="card"><div class="field"><label for="sd-date">Dato</label><input id="sd-date" class="input" type="date" name="date" value="${s.date}" max="${todayKey()}"></div></div>
    ${s.exercises.map((e, ei) => `<div class="card stack">
      <div class="row between gap"><h3>${esc(e.name)}</h3><button class="btn icon ghost" data-act="delex" data-e="${ei}" aria-label="Slet ${esc(e.name)}">${icon.trash}</button></div>
      <div class="sets"><div class="set-head"><span></span><span>kg</span><span>reps</span><span></span></div>
      ${e.sets.map((x, si) => `<div class="set">
        <span class="set-n">${si + 1}</span>
        <input class="input num" inputmode="decimal" data-f="kg" data-e="${ei}" data-s="${si}" value="${esc(fmt(x.kg))}" aria-label="${esc(e.name)} sæt ${si + 1} kg">
        <input class="input num" inputmode="numeric" pattern="[0-9]*" data-f="reps" data-e="${ei}" data-s="${si}" value="${x.reps}" aria-label="${esc(e.name)} sæt ${si + 1} reps">
        <button class="btn icon ghost" data-act="delset" data-e="${ei}" data-s="${si}" aria-label="Slet sæt ${si + 1}">${icon.x}</button></div>`).join('')}</div>
      <button class="linkbtn" data-act="addset" data-e="${ei}">+ Sæt</button>
    </div>`).join('')}
    <button class="btn ghost" data-act="del" style="color:var(--danger, #f87171)">${icon.trash} Slet hele passet</button>`;
}

export function leave() { sessionStorage.removeItem('mm-just-finished'); editing = false; }
