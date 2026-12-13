// Aktivt træningspas: én øvelse ad gangen, sæt med kg og reps, afkrydsning starter pausetimeren.
import { getData, update, updateQuiet } from '../store.js';
import { esc, icon, toast } from '../ui.js';
import { fmt, fmtClock, parseNum } from '../lib/format.js';
import { exerciseHistory, formatSets, hitTop, topKg, bestSet } from '../lib/training.js';
import { keepAwake, unlockAudio } from '../lib/device.js';
import { startTimer, stopTimer, startRest } from './session-timer.js';
import { openSwap, openFinish, openDiscard, openAddExercise, removeCurrent, openOverview } from './session-sheets.js';
import { openExerciseInfo } from './exercise-info.js';
import { illustrationThumb } from '../lib/illustrations.js';
import { passName, FREE } from '../programs.js';

export function render(root) {
  const a = getData().active;
  if (!a) { location.hash = '#/'; return; }
  keepAwake(true);
  root.onclick = onClick;
  if (!a.items.length) return renderEmpty(root, a);
  const it = a.items[a.idx];
  const isLast = a.idx === a.items.length - 1;
  const allDone = it.log.length > 0 && it.log.every((s) => s.done);
  const last = exerciseHistory(getData().sessions, it.name).at(-1);
  const pr = bestSet(getData().sessions, it.name);

  root.innerHTML = `
  ${header(a)}
  <div class="s-dots">${a.items.map((x, i) => `<button data-act="goto" data-i="${i}" aria-label="${esc(x.name)}"
    class="${i === a.idx ? 'cur' : ''} ${x.log.length && x.log.every((s) => s.done) ? 'done' : ''}"></button>`).join('')}</div>
  <section class="stack">
    <div class="ex-head">
      <div class="grow stack-s">
        <h1>${esc(it.name)}</h1>
        <div class="ex-meta"><span class="pill">${it.sets} sæt</span><span class="pill">${it.repMin} til ${it.repMax} reps</span><span class="pill">${icon.clock} ${fmtClock(it.rest)}</span>${pr ? `<span class="pill good">${icon.trophy} PR ${fmt(pr.kg)} × ${pr.reps}</span>` : ''}</div>
        <button class="btn small" data-act="swap">${icon.swap}<span>Byt øvelse</span></button>
      </div>
      ${illustrationThumb(it.name, 'illu', it.lib)}
    </div>
    <p class="last">${icon.history}<span>${last ? `Sidst: <strong>${esc(formatSets(last.sets))}</strong>` : 'Første gang. Find en vægt, du kan tage i intervallet.'}</span></p>
    ${badge(it)}
    <div class="sets">
      <div class="set-head"><span></span><span>kg</span><span>reps</span><span></span></div>
      ${it.log.map((s, i) => `
      <div class="set ${s.done ? 'done' : ''}">
        <span class="set-n">${i + 1}</span>
        <input class="input num" inputmode="decimal" enterkeyhint="next" data-f="kg" data-s="${i}" value="${esc(fmt(s.kg))}" placeholder="${esc(fmt(s.hk ?? null))}" aria-label="Sæt ${i + 1} kg">
        <input class="input num" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" data-f="reps" data-s="${i}" value="${s.reps ?? ''}" placeholder="${s.hr ?? ''}" aria-label="Sæt ${i + 1} reps">
        <button class="check ${s.done ? 'on' : ''}" data-act="check" data-s="${i}" aria-label="Sæt ${i + 1} gennemført" aria-pressed="${s.done}">${icon.check}</button>
      </div>`).join('')}
    </div>
    <div class="row between">
      <button class="linkbtn" data-act="addset">+ Ekstra sæt</button>
      ${it.log.length > 1 && !it.log.at(-1).done ? '<button class="linkbtn" data-act="delset">Fjern sidste sæt</button>' : ''}
    </div>
    <div class="row between">
      <button class="linkbtn" data-act="add">+ Tilføj øvelse</button>
      ${it.log.some((s) => s.done) ? '' : '<button class="linkbtn" data-act="remove">Fjern øvelsen</button>'}
    </div>
  </section>
  <div class="s-bottom">
    <div id="timer" class="timer" hidden></div>
    <div class="row gap">
      <button class="btn icon" data-act="prev" aria-label="Forrige øvelse" ${a.idx === 0 ? 'disabled' : ''}>${icon.left}</button>
      ${isLast && a.pass === FREE
        ? `<button class="btn ${allDone ? 'primary' : ''}" data-act="add">${icon.plus} Øvelse</button><button class="btn" data-act="finish">Gem pas</button>`
        : isLast
        ? `<button class="btn ${allDone ? 'primary' : ''}" data-act="finish">Afslut pas</button>`
        : `<button class="btn ${allDone ? 'primary' : ''}" data-act="next"><span class="ellipsis">Næste: ${esc(a.items[a.idx + 1].name)}</span>${icon.right}</button>`}
    </div>
  </div>`;

  root.oninput = onInput;
  root.onfocusin = (e) => { if (e.target.matches('input')) setTimeout(() => e.target.select(), 0); };
  startTimer();
}

// Top: ‹ til menuerne (passet kører videre), titel åbner oversigten, Afslut gemmer.
function header(a) {
  const sub = a.items.length ? `Øvelse ${a.idx + 1} af ${a.items.length} ▾` : 'Vælg dine øvelser undervejs';
  return `<header class="s-top">
    <a class="btn icon ghost" href="#/" aria-label="Til menuerne (passet fortsætter)">${icon.left}</a>
    <button class="grow center s-title-btn" data-act="overview"><strong>${esc(passName(a.pass))}</strong><div class="muted small">${sub}</div></button>
    <button class="btn small primary" data-act="finish">Afslut</button>
  </header>`;
}

function renderEmpty(root, a) {
  root.innerHTML = `
  ${header(a)}
  <div class="card stack center" style="margin-top:24px;padding:28px 20px">
    <span class="icon-tile" style="margin:0 auto">${icon.dumbbell}</span>
    <h2>Træn uden program</h2>
    <p class="muted">Tilføj de øvelser, du laver, én ad gangen. Passet gemmes i historikken som en almindelig træning.</p>
    <button class="btn primary" data-act="add">${icon.plus} Tilføj øvelse</button>
  </div>
  <div id="timer" class="timer" hidden></div>`;
}

export function leave() { keepAwake(false); stopTimer(); }

function badge(it) {
  if (hitTop(it.log, it)) {
    return `<p class="badge">${icon.up} Sæt vægten op næste gang: ${fmt(topKg(it.log.filter((s) => s.done)) + it.inc)} kg</p>`;
  }
  if (it.prog?.type === 'up') return `<p class="badge">${icon.up} Sæt vægten op: ${fmt(it.prog.kg)} kg (sidst ${fmt(it.prog.from)})</p>`;
  if (it.prog?.type === 'down') {
    return `<div class="badge outline col">${icon.down} Under ${it.repMin} reps to pas i træk. Hold vægten, eller sænk 10 %.
      <button class="btn small" data-act="deload">Sænk til ${fmt(it.prog.kg)} kg</button></div>`;
  }
  return '';
}

function onClick(e) {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  const a = getData().active;
  const it = a.items[a.idx];
  const i = Number(b.dataset.s);
  if (act === 'add') return openAddExercise();
  if (act === 'overview') return openOverview();
  if (act === 'remove') return removeCurrent();
  if (act === 'check') return toggleSet(i);
  if (act === 'next' || act === 'prev') return update((d) => { d.active.idx += act === 'next' ? 1 : -1; });
  if (act === 'goto') return update((d) => { d.active.idx = Number(b.dataset.i); });
  if (act === 'addset') return update((d) => { const l = d.active.items[a.idx].log; const p = l.at(-1); l.push({ kg: p?.kg ?? null, reps: p?.reps ?? null, hk: p?.hk ?? null, hr: p?.hr ?? null, done: false }); });
  if (act === 'delset') return update((d) => { d.active.items[a.idx].log.pop(); });
  if (act === 'deload') return update((d) => { d.active.items[a.idx].log.forEach((s) => { if (!s.done) s.kg = it.prog.kg; }); d.active.items[a.idx].prog = null; });
  if (act === 'swap') return openSwap(a.idx);
  if (act === 'illu') return openExerciseInfo(it.name, it.lib);
  if (act === 'finish') return openFinish();
  if (act === 'discard') return openDiscard();
}

function toggleSet(i) {
  const a = getData().active;
  const set = a.items[a.idx].log[i];
  // Tomme felter tager den grå værdi fra sidste gang, så et uændret sæt kun kræver ét tryk.
  const kg = set.kg ?? set.hk ?? null;
  const reps = set.reps || set.hr || null;
  if (!set.done && (kg == null || !reps)) {
    toast('Skriv kg og reps først');
    document.querySelector(`[data-s="${i}"][data-f="${kg == null ? 'kg' : 'reps'}"]`)?.focus();
    return;
  }
  unlockAudio();
  const nowDone = !set.done;
  update((d) => {
    const it = d.active.items[d.active.idx];
    it.log[i].done = nowDone;
    if (nowDone) { it.log[i].kg = kg; it.log[i].reps = reps; }
    const everything = d.active.items.every((x) => x.log.every((s) => s.done));
    if (nowDone && !everything) startRest(d.active, it.rest);
  });
}

function onInput(e) {
  const el = e.target;
  const f = el.dataset.f;
  if (!f) return;
  const i = Number(el.dataset.s);
  let v = parseNum(el.value);
  if (f === 'reps' && v != null) v = Math.max(0, Math.round(v));
  updateQuiet((d) => {
    const log = d.active.items[d.active.idx].log;
    const old = log[i][f];
    log[i][f] = v;
    log[i].typed = log[i].kg != null && log[i].reps > 0;
    // Ændres kg i et sæt, følger de næste ikke-tagne sæt med den samme vægt med.
    if (f === 'kg') {
      for (let j = i + 1; j < log.length; j++) {
        if (log[j].done || log[j].kg !== old) continue;
        log[j].kg = v;
        const other = document.querySelector(`[data-f="kg"][data-s="${j}"]`);
        if (other) other.value = el.value;
      }
    }
  });
}
