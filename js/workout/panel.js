// Træningsvinduet: ligger oven på appen, når et pas er i gang. Stort (fylder ned til bundmenuen) eller som
// mini-bjælke over bundmenuen. Bundmenuen er altid synlig. Faner: Øvelser og Overblik.
import { getData, subscribe } from '../store.js';
import { esc, icon } from '../ui.js';
import { fmtClock } from '../lib/format.js';
import { passName } from '../programs.js';
import { keepAwake, unlockAudio } from '../lib/device.js';
import { totals, fmtElapsed } from '../lib/workout-stats.js';
import { cardsHtml, onCardsClick, onCardsInput, onStepDown } from './cards.js';
import { overviewHtml } from './overview.js';
import { openAddExercises } from './add.js';
import { openFinish } from '../views/session-sheets.js';
import { startQuick } from './bubble.js';

const st = { open: false, tab: 'ex' };
let panel;
let mini;

export const isOpen = () => st.open;

export function initWorkout() {
  panel = Object.assign(document.createElement('section'), { className: 'wo', hidden: true });
  panel.setAttribute('aria-label', 'Igangværende træning');
  mini = Object.assign(document.createElement('button'), { className: 'wo-mini', hidden: true });
  mini.addEventListener('click', openWorkout);
  document.body.append(panel, mini);
  panel.addEventListener('click', onClick);
  panel.addEventListener('input', onCardsInput);
  panel.addEventListener('pointerdown', onStepDown);
  panel.addEventListener('focusin', (e) => { if (e.target.matches('input.num')) setTimeout(() => e.target.select(), 0); });
  swipeToMinimize();
  // Bundmenuen minimerer vinduet, så man kan bruge resten af appen imens.
  document.getElementById('nav').addEventListener('click', (e) => { if (e.target.closest('a') && !e.target.closest('[href="#/pas"]')) minimize(false); });
  subscribe(draw);
  setInterval(tickElapsed, 1000);
  draw();
}

export function openWorkout() {
  if (!getData().active) return;
  st.open = true;
  draw();
}

export function minimize(goHome = true) {
  st.open = false;
  if (goHome && location.hash === '#/pas') location.hash = '#/';
  draw();
}

function draw() {
  const a = getData().active;
  keepAwake(!!a);
  if (!a) st.open = false;
  document.documentElement.classList.toggle('wo-open', st.open);
  document.body.classList.toggle('has-active', !!a && !st.open);
  mini.hidden = !a || st.open;
  panel.hidden = !st.open;
  if (!a) return;
  const t = totals(a);
  if (!st.open) {
    mini.innerHTML = `<span class="active-dot"></span><span class="grow"><strong>${esc(passName(a.pass))}</strong><br>
      <span class="small"><span data-elapsed></span> · ${t.sets} sæt${a.items[a.idx] ? ` · ${esc(a.items[a.idx].name)}` : ''}</span></span>${icon.up}`;
    tickElapsed();
    return;
  }
  const body = panel.querySelector('.wo-body');
  const y = body ? body.scrollTop : 0;
  const timers = getData().timers;
  panel.innerHTML = `
    <div class="wo-grip" data-grip aria-hidden="true"></div>
    <header class="wo-head" data-grip>
      <div class="grow"><strong class="wo-title">${esc(passName(a.pass))}</strong>
        <div class="muted small"><span data-elapsed></span> · ${t.sets} sæt · ${t.exercises} ${t.exercises === 1 ? 'øvelse' : 'øvelser'}</div></div>
      <button class="btn icon ghost" data-act="min" aria-label="Minimér">${icon.chevdown}</button>
    </header>
    <div class="seg wo-tabs" role="tablist">
      <button role="tab" data-tab="ex" class="${st.tab === 'ex' ? 'on' : ''}" aria-selected="${st.tab === 'ex'}">Øvelser</button>
      <button role="tab" data-tab="ov" class="${st.tab === 'ov' ? 'on' : ''}" aria-selected="${st.tab === 'ov'}">Overblik</button>
    </div>
    <div class="wo-body">${st.tab === 'ex' ? cardsHtml(a) : overviewHtml(a)}</div>
    <footer class="wo-foot">
      ${timers.map((s) => `<button class="btn small wo-quick" data-quick="${s}" aria-label="Start pause ${fmtClock(s)}">${icon.timer}${fmtClock(s)}</button>`).join('')}
      <button class="btn small" data-act="add">${icon.plus}Øvelse</button>
      <button class="btn small primary" data-act="finish">Afslut</button>
    </footer>`;
  panel.querySelector('.wo-body').scrollTop = y;
  tickElapsed();
}

function onClick(e) {
  const q = e.target.closest('[data-quick]');
  if (q) { unlockAudio(); return startQuick(Number(q.dataset.quick)); }
  const tab = e.target.closest('[data-tab]');
  if (tab) { st.tab = tab.dataset.tab; panel.querySelector('.wo-body').scrollTop = 0; return draw(); }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  if (b.dataset.act === 'min') return minimize();
  if (b.dataset.act === 'add') return openAddExercises();
  if (b.dataset.act === 'finish') return openFinish();
  onCardsClick(e, b);
}

// Tid siden start, i vinduet, mini-bjælken og bundmenuen.
export function tickElapsed() {
  const a = getData().active;
  if (!a) return;
  const txt = fmtElapsed(Date.now() - new Date(a.startedAt).getTime());
  document.querySelectorAll('[data-elapsed]').forEach((el) => { el.textContent = txt; });
}

// Swipe ned på grebet eller toppen minimerer vinduet.
function swipeToMinimize() {
  let y0 = null;
  let dy = 0;
  panel.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('[data-grip]') || e.target.closest('button')) return;
    y0 = e.clientY; dy = 0;
    panel.setPointerCapture(e.pointerId);
    panel.style.transition = 'none';
  });
  panel.addEventListener('pointermove', (e) => {
    if (y0 == null) return;
    dy = Math.max(0, e.clientY - y0);
    panel.style.transform = `translateY(${dy}px)`;
  });
  const end = () => {
    if (y0 == null) return;
    y0 = null;
    panel.style.transition = '';
    panel.style.transform = '';
    if (dy > 90) minimize();
  };
  panel.addEventListener('pointerup', end);
  panel.addEventListener('pointercancel', end);
}
