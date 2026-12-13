// Tal i sætrækkerne: skriv, eller brug − og +. Hold knappen nede for at gentage (hurtigere og hurtigere).
import { getData, updateQuiet } from '../store.js';
import { fmt, parseNum } from '../lib/format.js';
import { countedSets } from '../lib/workout-stats.js';

/** Gem en værdi uden at tegne vinduet igen. raw er tekst (fra feltet) eller tal (fra − og +). */
export function setVal(cardEl, i, s, f, raw, fromInput = false) {
  let v = typeof raw === 'number' ? raw : parseNum(raw);
  if (f === 'reps' && v != null) v = Math.max(0, Math.round(v));
  updateQuiet((d) => {
    const it = d.active.items[i];
    const log = it.log;
    const old = log[s][f];
    log[s][f] = v;
    log[s].typed = log[s].kg != null && log[s].reps > 0;
    // Ændres kg i et sæt, følger de næste ikke-tagne sæt med samme vægt med.
    if (f === 'kg') {
      for (let j = s + 1; j < log.length; j++) {
        if (log[j].done || log[j].w || log[j].kg !== old) continue;
        log[j].kg = v;
        log[j].typed = log[j].kg != null && log[j].reps > 0;
        const other = cardEl.querySelector(`input[data-f="kg"][data-s="${j}"]`);
        if (other) { other.value = fmt(v); fit(other); }
      }
    }
    const st = cardEl.querySelector('[data-status]');
    if (st) st.textContent = `${countedSets(it).length} af ${log.filter((x) => !x.w).length} sæt`;
  });
  const input = cardEl.querySelector(`input[data-f="${f}"][data-s="${s}"]`);
  if (input && !fromInput) input.value = f === 'kg' ? fmt(v) : String(v ?? '');
  if (input) fit(input);
}

/** Lange tal (42,5 eller 102,5) får mindre skrift, så de kan ses på en lille skærm. */
export const lenOf = (txt) => Math.min(6, String(txt ?? '').length);
export function fit(el) { el.dataset.len = lenOf(el.value || el.placeholder); }

/** − eller + : kg i øvelsens spring, reps én ad gangen. Starter fra den grå værdi, hvis feltet er tomt. */
export function stepVal(cardEl, i, s, f, dir) {
  const it = getData().active.items[i];
  const set = it.log[s];
  const base = set[f] ?? (f === 'kg' ? set.hk : set.hr) ?? 0;
  const step = f === 'kg' ? (it.inc || 2.5) : 1;
  const v = Math.max(0, Math.round((base + dir * step) * 100) / 100);
  setVal(cardEl, i, s, f, v);
  navigator.vibrate?.(5);
}

let timer = null;
/** Kør fn nu, og gentag mens fingeren holdes nede. */
export function startRepeat(fn) {
  stop();
  fn();
  let delay = 380;
  const again = () => { fn(); delay = Math.max(60, delay * 0.8); timer = setTimeout(again, delay); };
  timer = setTimeout(again, delay);
  const end = () => { stop(); ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach((ev) => window.removeEventListener(ev, end, true)); };
  ['pointerup', 'pointercancel', 'blur'].forEach((ev) => window.addEventListener(ev, end, true));
}
function stop() { clearTimeout(timer); timer = null; }
