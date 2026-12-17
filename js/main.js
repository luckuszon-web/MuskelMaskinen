// Opstart: router (hash), bundmenu, ny-version-bjælke og service worker.
import { subscribe, getData } from './store.js';
import { writeStatus } from './lib/push.js';
import { initWorkout, openWorkout, tickElapsed } from './workout/panel.js';
import { initBubble } from './workout/bubble.js';
import { icon } from './ui.js';
import { startUpdateCheck } from './update.js';
import { initIOS } from './lib/ios.js';
import * as home from './views/home.js';
import * as weight from './views/weight.js';
import * as history from './views/history.js';
import * as detail from './views/session-detail.js';
import * as exercise from './views/exercise.js';
import * as settings from './views/settings.js';
import * as programEditor from './views/program-editor.js';
import * as library from './views/library.js';
import * as libraryDetail from './views/library-detail.js';
import * as builder from './views/program-builder.js';
import * as passPicker from './views/pass-picker.js';

const routes = [
  [/^#\/?$/, home, 'home'],
  [/^#\/pas$/, home, 'home'], // åbner træningsvinduet oven på forsiden
  [/^#\/vaegt$/, weight, 'vaegt'],
  [/^#\/historik$/, history, 'historik'],
  [/^#\/historik\/([^/]+)$/, detail, 'historik'],
  [/^#\/oevelse\/(.+)$/, exercise, 'historik'],
  [/^#\/indstillinger$/, settings, 'indstillinger'],
  [/^#\/program\/([A-Za-z0-9]+)$/, programEditor, 'indstillinger'],
  [/^#\/bibliotek$/, library, 'bibliotek'],
  [/^#\/bibliotek\/([a-z0-9]+)$/, libraryDetail, 'bibliotek'],
  [/^#\/nyt-program$/, builder, null],
  [/^#\/vaelg\/([A-Za-z0-9]+)$/, passPicker, null],
];

const tabs = [
  ['home', '#/', 'Træn', icon.home],
  ['bibliotek', '#/bibliotek', 'Øvelser', icon.dumbbell],
  ['vaegt', '#/vaegt', 'Vægt', icon.scale],
  ['historik', '#/historik', 'Historik', icon.list],
  ['indstillinger', '#/indstillinger', 'Indstillinger', icon.gear],
];

const view = document.getElementById('view');
const nav = document.getElementById('nav');
let current = null;
let lastHash = null;
const scrollPos = new Map();
let fromTab = false;
let subPage = false;

function render() {
  const hash = location.hash || '#/';
  let match = null;
  for (const [re, mod, tab] of routes) {
    const m = hash.match(re);
    if (m) { match = { mod, tab, params: m.slice(1).map(decodeURIComponent) }; break; }
  }
  if (!match) { location.hash = '#/'; return; }
  if (current && current !== match.mod) current.leave?.();
  current = match.mod;
  nav.hidden = match.tab === null;
  subPage = !tabs.some(([, href]) => href === hash || (hash === '#/pas' && href === '#/')) && hash !== '#/';
  // Når et pas er i gang, hedder første fane "Træning" med lysende prik og tid, og den åbner træningsvinduet.
  const live = !!getData().active;
  nav.innerHTML = tabs.map(([id, href, label, ic]) => {
    const train = id === 'home' && live;
    return `<a href="${train ? '#/pas' : href}" class="${id === match.tab ? 'active' : ''} ${train ? 'live' : ''}" ${id === match.tab ? 'aria-current="page"' : ''}>${ic}<span>${train ? 'Træning' : label}</span>${train ? '<i class="live-badge" data-elapsed></i>' : ''}</a>`;
  }).join('');
  tickElapsed();
  view.onclick = view.oninput = view.onchange = view.onfocusin = null;
  match.mod.render(view, ...match.params);
  if (hash === '#/pas') openWorkout();
  if (hash !== lastHash) {
    // Som i iPhone-apps: tilbage til en liste husker, hvor man var. Tryk på en fane starter fra toppen.
    const y = fromTab ? 0 : scrollPos.get(hash) ?? 0;
    fromTab = false;
    requestAnimationFrame(() => window.scrollTo(0, y));
    view.classList.remove('enter');
    void view.offsetWidth;
    view.classList.add('enter');
    clearTimeout(render.t);
    render.t = setTimeout(() => view.classList.remove('enter'), 1200);
  }
  if (hash !== lastHash) {
    if (trail.at(-2) === hash) trail.pop();
    else if (tabs.some(([, href]) => href === hash)) trail.splice(0, trail.length, hash);
    else trail.push(hash);
  }
  lastHash = hash;
}

window.addEventListener('hashchange', () => { if (lastHash) scrollPos.set(lastHash, window.scrollY); render(); });
// Tryk på den aktive fane: rul til toppen. Tryk på en fane: start fra toppen af den.
nav.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  if (a.getAttribute('href') === (location.hash || '#/')) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  fromTab = true;
  scrollPos.delete(a.getAttribute('href'));
});
// Appens egen tilbage-sti (browserens historik kan pege andre steder hen i en hjemmeskærmsapp).
const trail = [];
initIOS(view, () => subPage, () => {
  const tab = tabs.find(([id]) => id === routes.find(([re]) => re.test(location.hash))?.[2]);
  location.hash = trail.at(-2) ?? tab?.[1] ?? '#/';
});
subscribe(render);
subscribe(writeStatus);
writeStatus();
initWorkout();
initBubble();
render();

startUpdateCheck();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {});
