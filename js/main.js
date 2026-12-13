// Opstart: router (hash), bundmenu, ny-version-bjælke og service worker.
import { subscribe } from './store.js';
import { icon } from './ui.js';
import * as home from './views/home.js';
import * as session from './views/session.js';
import * as weight from './views/weight.js';
import * as history from './views/history.js';
import * as detail from './views/session-detail.js';
import * as exercise from './views/exercise.js';
import * as settings from './views/settings.js';
import * as programEditor from './views/program-editor.js';

const routes = [
  [/^#\/?$/, home, 'home'],
  [/^#\/pas$/, session, null],
  [/^#\/vaegt$/, weight, 'vaegt'],
  [/^#\/historik$/, history, 'historik'],
  [/^#\/historik\/([^/]+)$/, detail, 'historik'],
  [/^#\/oevelse\/(.+)$/, exercise, 'historik'],
  [/^#\/indstillinger$/, settings, 'indstillinger'],
  [/^#\/program\/([A-Z]+)$/, programEditor, 'indstillinger'],
];

const tabs = [
  ['home', '#/', 'Træn', icon.home],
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
  view.onclick = view.oninput = view.onchange = view.onfocusin = null;
  match.mod.render(view, ...match.params);
  if (hash !== lastHash) window.scrollTo(0, 0);
  lastHash = hash;
}

window.addEventListener('hashchange', render);
subscribe(render);
render();

// Ny version: version.json læses ved start og igen, når appen kommer i forgrunden.
let firstVersion = null;
async function checkVersion() {
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    const v = (await r.json()).version;
    if (!firstVersion) firstVersion = v;
    else if (v && v !== firstVersion) document.getElementById('update').hidden = false;
  } catch { /* uden net: prøv igen senere */ }
}
document.getElementById('update').addEventListener('click', () => location.reload());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkVersion(); });
checkVersion();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {});
