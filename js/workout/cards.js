// Øvelseskort i træningsvinduet. Ét kort er åbent ad gangen (active.idx). Sætrækker med − og + på kg og reps;
// hold knappen nede for at tælle hurtigt. ✓-knappen viser sætnummeret, indtil sættet er taget.
import { getData, update, updateQuiet } from '../store.js';
import { esc, icon, toast } from '../ui.js';
import { fmt, fmtClock } from '../lib/format.js';
import { exerciseHistory, formatSets, hitTop, topKg, bestSet } from '../lib/training.js';
import { countedSets } from '../lib/workout-stats.js';
import { illustrationFor } from '../lib/illustrations.js';
import { openExerciseInfo } from '../views/exercise-info.js';
import { openCardMenu } from './menu.js';
import { newTimer } from './bubble.js';
import { setVal, stepVal, startRepeat, lenOf } from './stepper.js';
import { noteHtml } from './notes.js';
import { unlockAudio } from '../lib/device.js';
import { toolsHtml, onToolsClick } from './tools.js';

export function cardsHtml(a) {
  if (!a.items.length) {
    return `<div class="card stack center wo-empty"><span class="icon-tile" style="margin:0 auto">${icon.dumbbell}</span>
      <h2>Tilføj din første øvelse</h2><p class="muted">Vælg en eller flere øvelser. Passet gemmes i historikken som en almindelig træning.</p>
      <button class="btn primary" data-act="add">${icon.plus} Tilføj øvelser</button></div>`;
  }
  return `<div class="wo-cards">${a.items.map((it, i) => card(it, i, i === a.idx)).join('')}</div>
    <button class="btn wo-addmore" data-act="add">${icon.plus} Tilføj øvelse</button>`;
}

const statusTxt = (it) => `${countedSets(it).length} af ${it.log.filter((s) => !s.w).length} sæt`;

function card(it, i, open) {
  const sessions = getData().sessions;
  const pr = bestSet(sessions, it.name);
  const n = countedSets(it).length;
  const all = it.log.filter((s) => !s.w).length;
  const img = illustrationFor(it.name, it.lib)?.[1];
  return `<article class="wo-card ${open ? 'open' : ''} ${n && n >= all ? 'done' : ''} ${it.ss ? 'ss' : ''}" data-i="${i}">
    <div class="wo-card-head">
      <button class="wo-toggle" data-act="toggle" aria-expanded="${open}">
        <span class="wo-thumb">${img ? `<img src="${img}" alt="" loading="lazy">` : icon.dumbbell}</span>
        <span class="grow"><strong>${esc(it.name)}</strong><br><span class="small muted" data-status>${statusTxt(it)}</span>${it.ss ? '<span class="pill ss-tag">Supersæt</span>' : ''}${pr ? ` <span class="pill good wo-pr">${icon.trophy}${fmt(pr.kg)} × ${pr.reps}</span>` : ''}</span>
      </button>
      <button class="btn icon ghost" data-act="more" aria-label="Flere valg for ${esc(it.name)}">${icon.more}</button>
    </div>
    ${open ? body(it, sessions) : ''}
  </article>`;
}

function body(it, sessions) {
  const last = exerciseHistory(sessions, it.name).at(-1);
  return `<div class="wo-card-body stack">
    <div class="ex-meta"><span class="pill">${it.repMin} til ${it.repMax} reps</span><span class="pill">${icon.clock} ${fmtClock(it.rest)}</span>
      <button class="pill wo-info" data-act="info">${icon.list} Om øvelsen</button></div>
    <p class="last">${icon.history}<span>${last ? `Sidst: <strong>${esc(formatSets(last.sets))}</strong>` : 'Første gang. Find en vægt, du kan tage i intervallet.'}</span></p>
    ${badge(it)}
    ${noteHtml(it.name)}
    <div class="wsets">
      <div class="wset-head"><span>kg</span><span>reps</span><span></span></div>
      ${it.log.map((s, j) => setRow(s, j, it)).join('')}
    </div>
    <div class="row between wrap">
      <span class="row gap"><button class="linkbtn" data-act="addset">${icon.plus} Sæt</button>
      ${it.log.length > 1 && !it.log.at(-1).done ? `<button class="linkbtn" data-act="delset">${icon.minus} Sæt</button>` : ''}</span>
      ${toolsHtml(it)}
    </div>
  </div>`;
}

function setRow(s, j, it) {
  const n = it.log.slice(0, j + 1).filter((x) => !x.w).length;
  const stepper = (f, val, ph, mode) => `<div class="stp">
    <button class="stp-b" data-act="step" data-f="${f}" data-d="-1" data-s="${j}" aria-label="${f} minus">${icon.minus}</button>
    <input class="input num" inputmode="${mode}" data-f="${f}" data-s="${j}" data-len="${lenOf(val || ph)}" value="${esc(val)}" placeholder="${esc(ph)}" aria-label="Sæt ${j + 1} ${f}">
    <button class="stp-b" data-act="step" data-f="${f}" data-d="1" data-s="${j}" aria-label="${f} plus">${icon.plus}</button></div>`;
  return `<div class="wset ${s.done ? 'done' : ''} ${s.w ? 'warm' : ''}">
    ${stepper('kg', fmt(s.kg), fmt(s.hk ?? null), 'decimal')}
    ${stepper('reps', s.reps ?? '', s.hr ?? '', 'numeric')}
    <button class="check wcheck ${s.done ? 'on' : ''}" data-act="check" data-s="${j}" aria-pressed="${!!s.done}" aria-label="Sæt ${j + 1} taget">${s.done ? icon.check : s.w ? 'O' : n}</button>
  </div>`;
}

function badge(it) {
  if (hitTop(it.log.filter((s) => !s.w), it)) return `<p class="badge">${icon.up} Sæt vægten op næste gang: ${fmt(topKg(it.log.filter((s) => s.done && !s.w)) + it.inc)} kg</p>`;
  if (it.prog?.type === 'up') return `<p class="badge">${icon.up} Sæt vægten op: ${fmt(it.prog.kg)} kg (sidst ${fmt(it.prog.from)})</p>`;
  if (it.prog?.type === 'down') {
    return `<div class="badge outline col">${icon.down} Under ${it.repMin} reps to pas i træk. Hold vægten, eller sænk 10 %.
      <button class="btn small" data-act="deload">Sænk til ${fmt(it.prog.kg)} kg</button></div>`;
  }
  return '';
}

export function onCardsClick(e, b) {
  const cardEl = b.closest('[data-i]');
  if (!cardEl) return;
  const i = Number(cardEl.dataset.i);
  const a = getData().active;
  const it = a.items[i];
  const s = Number(b.dataset.s);
  switch (b.dataset.act) {
    case 'toggle': return update((d) => { d.active.idx = d.active.idx === i ? -1 : i; });
    case 'more': return openCardMenu(i);
    case 'info': return openExerciseInfo(it.name, it.lib);
    case 'check': unlockAudio(); return toggleSet(i, s);
    case 'step': if (e.detail === 0) stepVal(cardEl, i, s, b.dataset.f, Number(b.dataset.d)); return;
    case 'addset': return update((d) => { const l = d.active.items[i].log; const p = l.at(-1); l.push({ kg: p?.kg ?? null, reps: p?.reps ?? null, hk: p?.hk ?? null, hr: p?.hr ?? null, done: false }); });
    case 'delset': return update((d) => { d.active.items[i].log.pop(); });
    case 'deload': return update((d) => { const x = d.active.items[i]; x.log.forEach((y) => { if (!y.done) y.kg = x.prog.kg; }); x.prog = null; });
    default: onToolsClick(b.dataset.act, i);
  }
}

export function onCardsInput(e) {
  const el = e.target;
  const cardEl = el.closest('[data-i]');
  if (!el.dataset.f || !cardEl || el.dataset.note != null) return;
  setVal(cardEl, Number(cardEl.dataset.i), Number(el.dataset.s), el.dataset.f, el.value, true);
}

export function onStepDown(e) {
  const b = e.target.closest('.stp-b');
  if (!b) return;
  e.preventDefault();
  const cardEl = b.closest('[data-i]');
  startRepeat(() => stepVal(cardEl, Number(cardEl.dataset.i), Number(b.dataset.s), b.dataset.f, Number(b.dataset.d)));
}

function toggleSet(i, s) {
  const set = getData().active.items[i].log[s];
  // Tomme felter tager den grå værdi fra sidste gang, så et uændret sæt kun kræver ét tryk.
  const kg = set.kg ?? set.hk ?? null;
  const reps = set.reps || set.hr || null;
  if (!set.done && (kg == null || !reps)) { toast('Skriv kg og reps først'); return; }
  const nowDone = !set.done;
  update((d) => {
    const a = d.active;
    const it = a.items[i];
    it.log[s].done = nowDone;
    if (!nowDone) return;
    it.log[s].kg = kg;
    it.log[s].reps = reps;
    if (it.log[s].w) return;
    const everything = a.items.every((x) => x.log.every((y) => y.done || y.w));
    const restNow = afterSet(a, i);
    if (d.autoRest && !everything && restNow) a.timer = newTimer(it.rest);
  });
}

// Efter et taget sæt: ved supersæt hoppes til den næste i kæden; ellers åbnes næste øvelse, når alle sæt er taget.
// Returnerer true, hvis pausen skal starte nu.
function afterSet(a, i) {
  const it = a.items[i];
  if (it.ss && a.items[i + 1]?.ss === it.ss) { a.idx = i + 1; return false; }
  if (it.ss && i > 0 && a.items[i - 1]?.ss === it.ss) {
    const first = a.items.findIndex((x) => x.ss === it.ss);
    if (a.items[first].log.some((y) => !y.done)) a.idx = first;
    return true;
  }
  if (it.log.every((y) => y.done || y.w)) {
    const next = a.items.findIndex((x, k) => k > i && x.log.some((y) => !y.done && !y.w));
    if (next >= 0) a.idx = next;
  }
  return true;
}

export { statusTxt };
