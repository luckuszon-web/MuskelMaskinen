// "Ny version": sammenligner den kørende kode (VERSION, skrevet af scripts/bump-version.sh) med version.json på serveren.
// Fordi vi sammenligner med koden selv, opdages det også, når telefonen har startet en gammel kopi af appen.
import { VERSION } from './version.js';

const box = document.getElementById('update');

export async function checkVersion() {
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    const v = (await r.json()).version;
    if (v && v !== VERSION) box.hidden = false;
  } catch { /* uden net: prøv igen senere */ }
}

/** Ryd gemte kopier og hent alt på ny, så den nye version helt sikkert bliver brugt. */
async function refresh() {
  box.querySelector('button').textContent = 'Opdaterer …';
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    await reg?.update();
    if (window.caches) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
  } catch { /* genindlæs alligevel */ }
  location.reload();
}

export function startUpdateCheck() {
  box.addEventListener('click', refresh);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkVersion(); });
  window.addEventListener('focus', checkVersion);
  window.addEventListener('pageshow', checkVersion);
  setInterval(checkVersion, 5 * 60_000);
  checkVersion();
}
