// Pausetimer. Sluttidspunktet gemmes i passet, så timeren overlever en genindlæsning.
import { getData, updateQuiet } from '../store.js';
import { fmtClock } from '../lib/format.js';
import { alarm } from '../lib/device.js';

let tick = null;

export function startRest(active, seconds) {
  active.restEnd = Date.now() + seconds * 1000;
  active.restTotal = seconds;
}

export function stopTimer() { clearInterval(tick); tick = null; }

export function startTimer() {
  stopTimer();
  draw();
  tick = setInterval(draw, 250);
}

function draw() {
  const el = document.getElementById('timer');
  const a = getData().active;
  if (!el || !a) return stopTimer();
  if (!a.restEnd) { el.hidden = true; return; }
  const left = (a.restEnd - Date.now()) / 1000;
  if (left <= 0) {
    if (!a.restAlarmed) { updateQuiet((d) => { d.active.restAlarmed = true; }); alarm(); }
    el.hidden = false;
    el.classList.add('over');
    el.innerHTML = `<div class="grow"><div class="timer-t">Klar</div><div class="muted small">Pausen er slut, tag næste sæt</div></div>
      <button class="btn small" data-timer="stop">OK</button>`;
    if (left < -6) clear();
    return;
  }
  const pct = a.restTotal ? Math.min(100, (1 - left / a.restTotal) * 100) : 0;
  el.hidden = false;
  el.classList.remove('over');
  el.innerHTML = `<div class="timer-bar" style="width:${pct}%"></div>
    <div class="grow"><div class="timer-t">${fmtClock(left)}</div><div class="muted small">Pause</div></div>
    <button class="btn small" data-timer="add">+15 s</button>
    <button class="btn small" data-timer="stop">Spring over</button>`;
}

function clear() { updateQuiet((d) => { d.active.restEnd = null; d.active.restAlarmed = false; }); draw(); }

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-timer]');
  if (!b) return;
  if (b.dataset.timer === 'stop') return clear();
  updateQuiet((d) => { d.active.restEnd += 15000; d.active.restTotal += 15; d.active.restAlarmed = false; });
  draw();
});
