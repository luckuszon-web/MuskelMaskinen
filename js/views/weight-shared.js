// Fælles for forside og vægtskærm: log vægt-arket og kalorierådet.
import { getData, update } from '../store.js';
import { esc, icon, openSheet, toast } from '../ui.js';
import { fmt, fmt1, fmtSigned, parseNum, todayKey, dayNum } from '../lib/format.js';
import { advice, FAST_OPTIONS } from '../lib/bodyweight.js';
import { logWeight } from '../actions.js';

const nowTime = () => new Date().toTimeString().slice(0, 5);

/** Log eller ret en vægtmåling. Uden id oprettes en ny (default: nu og samme måltidsvalg som sidst). */
export function openLogWeight(id = null) {
  const d = getData();
  const existing = id ? d.weights.find((w) => w.id === id) : null;
  const prev = existing?.kg ?? d.weights.at(-1)?.kg ?? 75;
  let fastH = existing ? existing.fastH : (d.lastFastH ?? 10);
  const chips = () => FAST_OPTIONS.map((o) => `<button type="button" class="chip ${o.h === fastH ? 'on' : ''}" data-act="fast" data-h="${o.h}" aria-pressed="${o.h === fastH}">${esc(o.label)}</button>`).join('');
  openSheet(`<h2>${existing ? 'Ret måling' : 'Log vægt'}</h2>
    <form class="stack">
      <div class="stepper">
        <button type="button" class="btn" data-act="step" data-d="-0.1" aria-label="Minus 0,1 kg">${icon.minus}</button>
        <input id="w-kg" class="input num big-input center" name="kg" inputmode="decimal" value="${esc(fmt1(prev))}" aria-label="Kropsvægt i kg" autocomplete="off">
        <button type="button" class="btn" data-act="step" data-d="0.1" aria-label="Plus 0,1 kg">${icon.plus}</button>
      </div>
      <div class="row gap">
        <div class="field grow"><label for="w-date">Dato</label><input id="w-date" class="input" type="date" name="date" value="${existing?.date ?? todayKey()}" max="${todayKey()}"></div>
        <div class="field grow"><label for="w-time">Tidspunkt</label><input id="w-time" class="input" type="time" name="time" value="${existing?.time ?? nowTime()}"></div>
      </div>
      <div class="field"><label>Sidst du spiste</label><div class="chips fast-chips" id="w-fast">${chips()}</div></div>
      <p class="small muted">${icon.meal} Mest præcist om morgenen, fastende og efter toilettet. Vejer du flere gange samme dag, tæller den mest fastende måling.</p>
      <button class="btn primary">Gem</button>
    </form>`,
  (act, el, close, wrap) => {
    const input = wrap.querySelector('#w-kg');
    if (act === 'step') {
      const v = (parseNum(input.value) ?? prev) + Number(el.dataset.d);
      input.value = fmt1(Math.round(v * 10) / 10);
      return;
    }
    if (act === 'fast') {
      fastH = Number(el.dataset.h);
      wrap.querySelector('#w-fast').innerHTML = chips();
      return;
    }
    if (act !== 'submit') return;
    const kg = parseNum(el.kg.value);
    if (kg == null || kg < 25 || kg > 300) { toast('Skriv en vægt i kg'); return; }
    close();
    logWeight({ id, date: el.date.value || todayKey(), time: el.time.value || null, kg: Math.round(kg * 100) / 100, fastH });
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
