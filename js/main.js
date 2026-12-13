// Opstart: router (hash), bundmenu, ny-version-bjælke og service worker.
import { subscribe, getData } from './store.js';
import { passName } from './programs.js';
import { icon, esc } from './ui.js';
import { startUpdateCheck } from './update.js';
import * as home from './views/home.js';
import * as session from './views/session.js';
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
  [/^#\/pas$/, session, null],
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
  document.body.classList.toggle('in-session', match.tab === null);
  nav.innerHTML = tabs.map(([id, href, label, ic]) =>
    `<a href="${href}" class="${id === match.tab ? 'active' : ''}" ${id === match.tab ? 'aria-current="page"' : ''}>${ic}<span>${label}</span></a>`).join('');
  activePill(match.tab !== null && match.tab !== 'home'); // forsiden viser passet i det store felt
  view.onclick = view.oninput = view.onchange = view.onfocusin = null;
  match.mod.render(view, ...match.params);
  if (hash !== lastHash) {
    window.scrollTo(0, 0);
    view.classList.remove('enter');
    void view.offsetWidth;
    view.classList.add('enter');
    clearTimeout(render.t);
    render.t = setTimeout(() => view.classList.remove('enter'), 1200);
  }
  lastHash = hash;
}

// Lille fane over bundmenuen, når et pas er i gang og man er gået til menuerne.
const pill = document.createElement('a');
pill.className = 'active-pill';
pill.href = '#/pas';
document.body.append(pill);
function activePill(show) {
  const a = getData().active;
  const on = show && !!a;
  pill.hidden = !on;
  document.body.classList.toggle('has-active', on);
  if (!on) return;
  const it = a.items[a.idx];
  pill.innerHTML = `<span class="active-dot"></span><span class="grow"><strong>Igangværende træning</strong><br>
    <span class="small">${esc(passName(a.pass))}${it ? ` · ${esc(it.name)}` : ''}</span></span>${icon.right}`;
}

window.addEventListener('hashchange', render);
subscribe(render);
render();

startUpdateCheck();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {});
