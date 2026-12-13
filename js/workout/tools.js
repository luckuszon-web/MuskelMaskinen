// Værktøjer i et åbent øvelseskort: opvarmningssæt og skiveregner (kun stangøvelser).
import { getData, update } from '../store.js';
import { icon, toast, openSheet } from '../ui.js';
import { fmt, parseNum } from '../lib/format.js';
import { libFor } from '../data/library.js';
import { warmupSets, platesFor } from '../lib/barbell.js';

export const isBarbell = (it) => libFor(it)?.eq === 'Stang';
const workKg = (it) => { const s = it.log.find((x) => !x.w && !x.done) ?? it.log.find((x) => !x.w); return s ? s.kg ?? s.hk ?? null : null; };

export function toolsHtml(it) {
  const warm = it.log.some((s) => s.w)
    ? '<button class="linkbtn" data-act="unwarm">Fjern opvarmning</button>'
    : `<button class="linkbtn" data-act="warm">${icon.flame} Opvarmning</button>`;
  return `<span class="row gap wo-tools">${warm}${isBarbell(it) ? '<button class="linkbtn" data-act="plates">Skiver</button>' : ''}</span>`;
}

/** Returnerer true, hvis handlingen var et værktøj. */
export function onToolsClick(act, i) {
  const d = getData();
  const it = d.active.items[i];
  if (act === 'warm') {
    const kg = workKg(it);
    if (!kg) { toast('Skriv arbejdsvægten først'); return true; }
    update((x) => { x.active.items[i].log.unshift(...warmupSets(kg, isBarbell(it) ? x.bar : 0)); });
    return true;
  }
  if (act === 'unwarm') { update((x) => { const l = x.active.items[i].log; x.active.items[i].log = l.filter((s) => !s.w); }); return true; }
  if (act === 'plates') { openPlates(workKg(it) ?? d.bar); return true; }
  return false;
}

function vizHtml(kg) {
  const { bar, plates } = getData();
  const r = platesFor(kg, bar, plates);
  if (r.under) return `<p class="muted center">Under stangens vægt (${fmt(bar)} kg).</p>`;
  const side = r.perSide.map((p) => `<span class="plate ${p >= 15 ? 'big' : ''}" style="height:${Math.round(34 + p * 3.4)}px">${fmt(p)}</span>`);
  return `<div class="plates-viz" aria-hidden="true"><span class="bar-end"></span>${side.join('')}</div>
    <p class="center"><strong>Pr. side:</strong> ${r.perSide.length ? r.perSide.map(fmt).join(' + ') : 'ingen skiver'} kg</p>
    ${r.rest > 0 ? `<p class="muted small center">Kan ikke ramme præcis med dine skiver: mangler ${fmt(r.rest)} kg pr. side.</p>` : ''}`;
}

export function openPlates(start) {
  let kg = start;
  const draw = (wrap) => { wrap.querySelector('[data-viz]').innerHTML = vizHtml(kg); wrap.querySelector('[data-kg]').value = fmt(kg); };
  const { el } = openSheet(`<h2>Skiver på stangen</h2><p class="muted small">Stang ${fmt(getData().bar)} kg. Ret stang og skiver under Indstillinger.</p>
    <div class="stp"><button class="stp-b" data-act="pm" data-d="-2.5" aria-label="Minus 2,5 kg">${icon.minus}</button>
      <input class="input num" inputmode="decimal" data-kg aria-label="Samlet vægt i kg">
      <button class="stp-b" data-act="pm" data-d="2.5" aria-label="Plus 2,5 kg">${icon.plus}</button></div>
    <div data-viz></div><button class="btn" data-act="close">Luk</button>`,
  (act, b, close, wrap) => {
    if (act === 'close') return close();
    if (act === 'pm') { kg = Math.max(0, kg + Number(b.dataset.d)); draw(wrap); }
  });
  el.querySelector('[data-kg]').addEventListener('input', (e) => {
    const v = parseNum(e.target.value);
    if (v != null && v >= 0) { kg = v; el.querySelector('[data-viz]').innerHTML = vizHtml(kg); }
  });
  draw(el);
}
