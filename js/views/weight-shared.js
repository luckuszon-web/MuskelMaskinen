// Fælles for forside og vægtskærm: log vægt-arket og kalorierådet.
import { getData, update } from '../store.js';
import { esc, openSheet, toast } from '../ui.js';
import { fmt, fmtSigned, parseNum, todayKey, dayNum } from '../lib/format.js';
import { advice } from '../lib/bodyweight.js';
import { logWeight } from '../actions.js';

export function openLogWeight(date = todayKey()) {
  const ws = getData().weights;
  const existing = ws.find((w) => w.date === date);
  const prev = existing?.kg ?? ws.at(-1)?.kg;
  openSheet(`<h2>Log vægt</h2>
    <form class="stack">
      <div class="field"><label for="w-kg">Kropsvægt (kg), helst om morgenen</label>
        <input id="w-kg" class="input num big-input" name="kg" inputmode="decimal" value="${esc(fmt(prev))}" autofocus autocomplete="off"></div>
      <div class="field"><label for="w-date">Dato</label><input id="w-date" class="input" type="date" name="date" value="${date}" max="${todayKey()}"></div>
      <button class="btn primary">Gem</button>
    </form>`,
  (act, form, close) => {
    if (act !== 'submit') return;
    const kg = parseNum(form.kg.value);
    if (kg == null || kg < 25 || kg > 300) { toast('Skriv en vægt i kg'); return; }
    close();
    logWeight(form.date.value || todayKey(), Math.round(kg * 100) / 100);
    toast(`${fmt(kg)} kg gemt`);
  });
}

export function adviceCard() {
  const d = getData();
  const a = advice(d.weights, dayNum(todayKey()), d.advice.snoozeUntil);
  if (!a) return '';
  const next = d.goals.kcal + a.delta;
  return `<div class="card advice stack">
    <h3>${esc(a.text)}</h3>
    <p class="muted small">${a.type === 'add' ? 'Dit 7-dages snit er ikke steget de sidste 14 dage.' : 'Du har taget mere end 0,75 kg på om ugen i 2 uger.'}
      Nyt mål: ${fmt(next)} kcal (${fmtSigned(a.delta, fmt)}).</p>
    <div class="row gap"><button class="btn" data-advice="snooze">Ikke nu</button><button class="btn primary" data-advice="accept">Accepter</button></div>
  </div>`;
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-advice]');
  if (!b) return;
  const d = getData();
  const today = dayNum(todayKey());
  const a = advice(d.weights, today, d.advice.snoozeUntil);
  if (!a) return;
  update((x) => {
    if (b.dataset.advice === 'accept') {
      x.goals.kcal += a.delta;
      x.advice.log.push({ date: todayKey(), delta: a.delta, kcal: x.goals.kcal });
      x.advice.snoozeUntil = today + 14; // giv ændringen to uger, før der vurderes igen
    } else {
      x.advice.snoozeUntil = today + 7;
    }
  });
  if (b.dataset.advice === 'accept') toast(`Nyt kaloriemål: ${fmt(getData().goals.kcal)} kcal`);
});
