// Indstillinger: påmindelser om træning og vejning (web push via GitHub). Slå til giver en kode til GitHub.
import { getData } from '../store.js';
import { esc, icon, toast, openSheet, confirmSheet } from '../ui.js';
import { supported, standalone, enablePush, disablePush, testPush, scheduleText } from '../lib/push.js';

const SECRET_URL = 'https://github.com/luckuszon-web/MuskelMaskinen/settings/secrets/actions/new';

export function pushHtml() {
  const on = getData().push?.on;
  const when = `<ul class="muted small push-when">${scheduleText().map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
  if (!supported() || (!standalone() && /iPhone|iPad/.test(navigator.userAgent))) {
    return `<div class="card stack"><h3>Påmindelser</h3>
      <p class="muted small">Notifikationer virker kun, når appen er lagt på hjemmeskærmen: tryk Del, Føj til hjemmeskærm, og åbn appen derfra. Kræver iOS 16.4 eller nyere.</p>${when}</div>`;
  }
  return `<div class="card stack" data-push-card><h3>Påmindelser</h3>
    <p class="muted small">${on ? 'Slået til. Teksten passer til din uge: har du trænet, får du ros i stedet for pres.' : 'Pres og motivation til træning og en påmindelse om at veje dig.'}</p>${when}
    ${on ? `<div class="row gap"><button class="btn grow" data-push="test-train">Test træning</button><button class="btn grow" data-push="test-weigh">Test vejning</button></div>
      <div class="row gap"><button class="btn grow" data-push="on">Ny kode</button><button class="btn ghost grow" data-push="off">Slå fra</button></div>`
    : `<button class="btn primary" data-push="on">${icon.bell} Slå påmindelser til</button>`}</div>`;
}

function showCode(code) {
  openSheet(`<h2>Sidste skridt</h2>
    <ol class="push-steps"><li>Tryk <strong>Kopiér kode</strong>.</li>
      <li>Tryk <strong>Åbn GitHub</strong>. Skriv <strong>PUSH_CONFIG</strong> i Name, sæt koden ind i Secret, og tryk Add secret.</li>
      <li>Færdig. Første påmindelse kommer efter skemaet.</li></ol>
    <p class="muted small">Koden er din nøgle til påmindelserne. Del den ikke med andre og læg den ikke i chat. Findes PUSH_CONFIG allerede, så ret den i stedet.</p>
    <div class="stack"><button class="btn primary" data-act="copy">Kopiér kode</button>
      <a class="btn" href="${SECRET_URL}" target="_blank" rel="noopener">Åbn GitHub</a>
      <button class="btn ghost" data-act="close">Luk</button></div>`,
  async (act, _el, close) => {
    if (act === 'close') return close();
    if (act === 'copy') {
      try { await navigator.clipboard.writeText(code); toast('Koden er kopieret'); } catch { toast('Kunne ikke kopiere'); }
    }
  });
}

/** Returnerer true, hvis klikket hørte til påmindelser. */
export async function pushClick(e) {
  const b = e.target.closest('[data-push]');
  if (!b) return false;
  const act = b.dataset.push;
  try {
    if (act === 'on') showCode(await enablePush());
    if (act === 'off' && await confirmSheet({ title: 'Slå påmindelser fra?', text: 'Telefonen stopper med at modtage dem. Du kan slette PUSH_CONFIG på GitHub bagefter.', ok: 'Slå fra' })) {
      await disablePush();
      toast('Påmindelser er slået fra');
    }
    if (act.startsWith('test-')) await testPush(act.slice(5));
  } catch (err) { toast(err.message || 'Det lykkedes ikke'); }
  return true;
}
