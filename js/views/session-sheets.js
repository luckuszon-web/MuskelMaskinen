// Bundark under et pas: byt øvelse, afslut og afbryd.
import { getData, update } from '../store.js';
import { esc, openSheet, confirmSheet, toast } from '../ui.js';
import { makeItem, finishSession, finishedSets, addExercise } from '../actions.js';
import { mountPicker } from './exercise-picker.js';
import { LIBRARY, libFind } from '../data/library.js';
import { findLib } from './exercise-info.js';

export function openSwap(idx) {
  const a = getData().active;
  const it = a.items[idx];
  const cur = findLib(it.name, it.lib);
  const similar = cur ? LIBRARY.filter((e) => e.id !== cur.id && !it.alts.includes(e.name) && e.p.some((m) => cur.p.includes(m))).slice(0, 8) : [];
  openSheet(`<h2>Byt ${esc(it.name)}</h2>
    ${it.alts.length ? `<div class="stack">${it.alts.map((n) => `<button class="btn" data-act="pick" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
    ${similar.length ? `<p class="muted small">Andre øvelser til de samme muskler</p>
      <div class="chips">${similar.map((e) => `<button class="chip" data-act="pick" data-n="${esc(e.name)}">${esc(e.name)}</button>`).join('')}</div>` : ''}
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
    const slot = (d.program[d.active.pass] ?? []).find((s) => s.id === it.slotId) ?? { ...it, id: it.slotId, alts: it.alts };
    const anyDone = it.log.some((s) => s.done);
    const fresh = makeItem(d.sessions, slot, name);
    d.active.items[idx] = anyDone ? { ...fresh, log: it.log, prog: null } : fresh;
    if (keep && slot.name !== name && (d.program[d.active.pass] ?? []).includes(slot)) {
      slot.alts = [slot.name, ...(slot.alts ?? [])].filter((n) => n !== name);
      slot.name = name;
      slot.lib = libFind(name)?.id ?? null;
    }
  });
  toast(`Byttet til ${name}`);
}

export function openAddExercise() {
  const { close, el } = openSheet(`<h2>Tilføj øvelse</h2>
    <form class="row gap"><input class="input grow" name="n" placeholder="Eget navn på øvelse" autocomplete="off"><button class="btn small primary">Tilføj</button></form>
    <div class="stack" id="add-pk"></div>`,
  (act, form, closeIt) => {
    if (act !== 'submit' || !form.n.value.trim()) return;
    closeIt();
    addExercise(null, form.n.value.trim());
  });
  mountPicker(el.querySelector('#add-pk'), {
    mode: 'pick',
    onToggle: (id) => { close(); addExercise(LIBRARY.find((x) => x.id === id)); },
  });
}

export async function removeCurrent() {
  const a = getData().active;
  if (!await confirmSheet({ title: `Fjern ${a.items[a.idx].name}?`, text: 'Kun fra dette pas.', ok: 'Fjern' })) return;
  update((d) => {
    d.active.items.splice(d.active.idx, 1);
    d.active.idx = Math.max(0, Math.min(d.active.idx, d.active.items.length - 1));
  });
}

export function openFinish() {
  const a = getData().active;
  const done = a.items.reduce((n, it) => n + finishedSets(it).length, 0);
  const planned = a.items.reduce((n, it) => n + it.log.length, 0);
  if (!done) {
    openSheet(`<h2>Intet at gemme endnu</h2><p class="muted">Skriv kg og reps i et sæt (eller tryk ✓), så bliver det gemt.</p>
      <div class="stack"><button class="btn primary" data-act="close">Fortsæt træningen</button><button class="btn ghost" data-act="discard">Kassér pas</button></div>`,
    (act, _el, close) => { close(); if (act === 'discard') openDiscard(); });
    return;
  }
  openSheet(`<h2>Gem passet?</h2><p class="muted">${done} af ${planned} sæt gemmes: dem, der er krydset af eller udfyldt med kg og reps.</p>
    <div class="stack"><button class="btn primary" data-act="save">Gem pas</button><button class="btn" data-act="close">Fortsæt træningen</button>
    <button class="btn ghost" data-act="discard">Kassér pas</button></div>`,
  (act, _el, close) => {
    close();
    if (act === 'discard') return openDiscard();
    if (act !== 'save') return;
    const id = finishSession();
    sessionStorage.setItem('mm-just-finished', id);
    location.hash = `#/historik/${id}`;
  });
}

/** Oversigt over passets øvelser: hop til en tidligere øvelse, eller tilføj en ny. */
export function openOverview() {
  const a = getData().active;
  openSheet(`<h2>${a.items.length} øvelser</h2>
    <div class="list">${a.items.map((it, i) => {
      const n = finishedSets(it).length;
      return `<button class="item plain ov-row ${i === a.idx ? 'cur' : ''}" data-act="go" data-i="${i}">
        <span class="set-n">${i + 1}</span><span class="grow"><strong>${esc(it.name)}</strong><br><span class="muted small">${n} af ${it.log.length} sæt</span></span>
        ${n && n >= it.log.length ? '<span class="pill good">Færdig</span>' : ''}</button>`;
    }).join('')}</div>
    <button class="btn" data-act="add">+ Tilføj øvelse</button>`,
  (act, el, close) => {
    if (act === 'go') { close(); update((d) => { d.active.idx = Number(el.dataset.i); }); }
    if (act === 'add') { close(); openAddExercise(); }
  });
}

export async function openDiscard() {
  if (await confirmSheet({ title: 'Afbryd passet?', text: 'Det, du har logget i dette pas, slettes.', ok: 'Kassér pas', cancel: 'Fortsæt' })) discard();
}

function discard() {
  update((d) => { d.active = null; });
  location.hash = '#/';
}

