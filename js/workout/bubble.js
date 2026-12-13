// Quick-timer som flydende boble med nedtællingsring. Ligger over alt, kan trækkes rundt og lægger sig mod
// nærmeste sidekant. Tryk åbner en lille menu. Sluttiden ligger i active.timer, så den overlever genindlæsning.
import { getData, updateQuiet, subscribe } from '../store.js';
import { icon } from '../ui.js';
import { fmtClock } from '../lib/format.js';
import { alarm } from '../lib/device.js';

const SIZE = 72;
const R = 31;
const C = 2 * Math.PI * R;
let el;
let menu;

export const newTimer = (sec) => ({ end: Date.now() + sec * 1000, total: sec, paused: null, alarmed: false });

export function startQuick(sec) {
  if (!getData().active) return;
  updateQuiet((d) => { d.active.timer = newTimer(sec); });
  draw();
}

export function initBubble() {
  el = document.createElement('button');
  el.className = 'bubble';
  el.hidden = true;
  el.setAttribute('aria-label', 'Pausetimer, tryk for valg');
  el.innerHTML = `<svg viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true"><circle cx="36" cy="36" r="${R}" style="fill:none;stroke:oklch(1 0 0 / 0.12);stroke-width:5"/>
    <circle class="bubble-arc" cx="36" cy="36" r="${R}" style="fill:none;stroke:var(--accent);stroke-width:5;stroke-linecap:round;stroke-dasharray:${C}"/></svg><span class="bubble-t"></span>`;
  menu = document.createElement('div');
  menu.className = 'bubble-menu';
  menu.hidden = true;
  document.body.append(el, menu);
  drag();
  menu.addEventListener('click', onMenu);
  document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target) && !el.contains(e.target)) menu.hidden = true; });
  subscribe(draw);
  setInterval(draw, 250);
  draw();
}

const left = (t) => (t.paused != null ? t.paused : t.end - Date.now()) / 1000;

function draw() {
  const t = getData().active?.timer;
  if (!t) { el.hidden = true; menu.hidden = true; return; }
  if (el.hidden) { el.hidden = false; place(); }
  const l = left(t);
  const done = l <= 0;
  if (done && !t.alarmed) { updateQuiet((d) => { d.active.timer.alarmed = true; }); alarm(); }
  if (l < -10) { stopTimer(); return; }
  el.classList.toggle('done', done);
  el.classList.toggle('paused', t.paused != null);
  el.querySelector('.bubble-t').textContent = done ? 'Klar' : fmtClock(Math.ceil(l));
  el.querySelector('.bubble-arc').style.strokeDashoffset = String(done ? 0 : C * (1 - Math.max(0, l) / t.total));
}

function stopTimer() {
  updateQuiet((d) => { if (d.active) d.active.timer = null; });
  menu.hidden = true;
  draw();
}

function onMenu(e) {
  const b = e.target.closest('[data-b]');
  if (!b) return;
  const act = b.dataset.b;
  if (act === 'stop') return stopTimer();
  updateQuiet((d) => {
    const t = d.active.timer;
    if (act === 'pause') { if (t.paused != null) { t.end = Date.now() + t.paused; t.paused = null; } else t.paused = t.end - Date.now(); return; }
    const ms = act === 'plus' ? 15000 : -15000;
    if (t.paused != null) t.paused = Math.max(1000, t.paused + ms); else t.end = Math.max(Date.now() + 1000, t.end + ms);
    t.total = Math.max(15, t.total + ms / 1000);
    t.alarmed = false;
  });
  draw();
  openMenu();
}

function openMenu() {
  const t = getData().active?.timer;
  if (!t) return;
  if (left(t) <= 0) return stopTimer();
  menu.innerHTML = `<button data-b="minus">−15 s</button><button data-b="plus">+15 s</button>
    <button data-b="pause">${t.paused != null ? 'Fortsæt' : 'Pause'}</button><button data-b="stop">${icon.x} Stop</button>`;
  menu.hidden = false;
  const r = el.getBoundingClientRect();
  const w = menu.offsetWidth;
  const onLeft = r.left < innerWidth / 2;
  menu.style.left = `${onLeft ? r.right + 8 : r.left - w - 8}px`;
  menu.style.top = `${Math.min(innerHeight - menu.offsetHeight - 8, Math.max(8, r.top))}px`;
}

// Placering i px fra venstre/top. Standard: højre kant, lidt over midten.
function place(pos = getData().bubblePos) {
  const x = pos ? Math.min(Math.max(8, pos.x), innerWidth - SIZE - 8) : innerWidth - SIZE - 12;
  const y = pos ? Math.min(Math.max(50, pos.y), innerHeight - SIZE - 100) : innerHeight * 0.32;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
}

function drag() {
  let start = null;
  let moved = false;
  el.addEventListener('pointerdown', (e) => {
    start = { x: e.clientX, y: e.clientY, l: el.offsetLeft, t: el.offsetTop };
    moved = false;
    el.setPointerCapture(e.pointerId);
    el.classList.add('dragging');
  });
  el.addEventListener('pointermove', (e) => {
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    moved = true;
    menu.hidden = true;
    el.style.left = `${start.l + dx}px`;
    el.style.top = `${start.t + dy}px`;
  });
  const end = () => {
    if (!start) return;
    start = null;
    el.classList.remove('dragging');
    if (!moved) return menu.hidden ? openMenu() : (menu.hidden = true);
    const x = el.offsetLeft + SIZE / 2 < innerWidth / 2 ? 8 : innerWidth - SIZE - 8;
    const pos = { x, y: el.offsetTop };
    updateQuiet((d) => { d.bubblePos = pos; });
    place(pos);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  addEventListener('resize', () => { if (!el.hidden) place(); });
}
