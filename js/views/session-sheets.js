// Bundark under et pas: byt øvelse, afslut og afbryd.
import { getData, update } from '../store.js';
import { esc, openSheet, confirmSheet, toast } from '../ui.js';
import { makeItem, finishSession, finishedSets } from '../actions.js';
import { illustrationLarge } from '../lib/illustrations.js';

export function openSwap(idx) {
  const a = getData().active;
  const it = a.items[idx];
  openSheet(`<h2>Byt ${esc(it.name)}</h2>
    ${it.alts.length ? `<div class="stack">${it.alts.map((n) => `<button class="btn" data-act="pick" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
    <form class="row gap"><input class="input grow" name="n" placeholder="Anden øvelse" autocomplete="off"><button class="btn small primary">Brug</button></form>
    <label class="row gap check-row"><input type="checkbox" name="keep"> Brug også næste gang</label>`,
  (act, el, close, root) => {
    const name = act === 'pick' ? el.dataset.n : act === 'submit' ? el.n.value.trim() : null;
    if (!name) return;
    const keep = root.querySelector('[name=keep]').checked;
    close();
    swap(idx, name, keep);
  });
}

function swap(idx, name, keep) {
  update((d) => {
    const it = d.active.items[idx];
    const slot = d.program[d.active.pass].find((s) => s.id === it.slotId) ?? { ...it, id: it.slotId, alts: it.alts };
    const anyDone = it.log.some((s) => s.done);
    const fresh = makeItem(d.sessions, slot, name);
    d.active.items[idx] = anyDone ? { ...fresh, log: it.log, prog: null } : fresh;
    if (keep && slot.name !== name && d.program[d.active.pass].includes(slot)) {
      slot.alts = [slot.name, ...(slot.alts ?? [])].filter((n) => n !== name);
      slot.name = name;
    }
  });
  toast(`Byttet til ${name}`);
}

export function openFinish() {
  const a = getData().active;
  const done = a.items.reduce((n, it) => n + finishedSets(it).length, 0);
  const planned = a.items.reduce((n, it) => n + it.log.length, 0);
  if (!done) {
    openSheet(`<h2>Ingen sæt er krydset af</h2><p class="muted">Kryds sættene af, så de bliver gemt.</p>
      <div class="row gap"><button class="btn" data-act="discard">Kassér pas</button><button class="btn primary" data-act="close">Fortsæt</button></div>`,
    (act, _el, close) => { close(); if (act === 'discard') discard(); });
    return;
  }
  openSheet(`<h2>Afslut og gem pas?</h2><p class="muted">${done} af ${planned} sæt er taget. Kun afkrydsede sæt gemmes.</p>
    <div class="row gap"><button class="btn" data-act="close">Fortsæt</button><button class="btn primary" data-act="save">Gem pas</button></div>`,
  (act, _el, close) => {
    close();
    if (act !== 'save') return;
    const id = finishSession();
    sessionStorage.setItem('mm-just-finished', id);
    location.hash = `#/historik/${id}`;
  });
}

export async function openDiscard() {
  if (await confirmSheet({ title: 'Afbryd passet?', text: 'Det, du har logget i dette pas, slettes.', ok: 'Kassér pas', cancel: 'Fortsæt' })) discard();
}

function discard() {
  update((d) => { d.active = null; });
  location.hash = '#/';
}

export function openIllustration(name) {
  openSheet(`<h2>${esc(name)}</h2>${illustrationLarge(name)}<button class="btn" data-act="close">Luk</button>`, (act, _el, close) => close());
}
