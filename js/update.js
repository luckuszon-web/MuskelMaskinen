// "Ny version": sammenligner den kørende kode (VERSION, skrevet af scripts/bump-version.sh) med version.json på serveren.
// Ved start opdaterer appen sig selv (én gang), hvis den kører en gammel kopi og der ikke er et pas i gang.
// Ellers vises beskeden "Ny version · Tryk for at opdatere". Indstillinger har også en knap (hardRefresh).
import { VERSION } from './version.js';
import { getData } from './store.js';

const box = document.getElementById('update');
const TRIED = 'mm-auto-update';
export let serverVersion = null;

async function fetchVersion() {
  const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
  return (await r.json()).version ?? null;
}

export async function checkVersion(atBoot = false) {
  try {
    serverVersion = await fetchVersion();
    if (!serverVersion || serverVersion === VERSION) { sessionStorage.removeItem(TRIED); return; }
    if (atBoot && !getData().active && sessionStorage.getItem(TRIED) !== serverVersion) {
      sessionStorage.setItem(TRIED, serverVersion);
      return hardRefresh();
    }
    box.hidden = false;
  } catch { /* uden net: prøv igen senere */ }
}

/** Fjern service worker og gemte kopier, og hent siden på ny med en ny adresse, så intet gammelt kan bruges. */
export async function hardRefresh() {
  const btn = box.querySelector('button');
  if (btn) btn.textContent = 'Opdaterer …';
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
    if (window.caches) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
  } catch { /* genindlæs alligevel */ }
  location.replace(`${location.pathname}?v=${serverVersion ?? Date.now()}${location.hash}`);
}

export function startUpdateCheck() {
  box.addEventListener('click', hardRefresh);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkVersion(); });
  window.addEventListener('focus', () => checkVersion());
  window.addEventListener('pageshow', (e) => { if (e.persisted) checkVersion(true); });
  setInterval(checkVersion, 5 * 60_000);
  checkVersion(true);
}
