// Madlog: kalorier og protein i dag. Ét tryk på en madvare tilføjer en portion; eget tal kan skrives direkte.
import { getData, update, uid } from '../store.js';
import { esc, icon, openSheet, toast } from '../ui.js';
import { fmt, parseNum, todayKey, fmtDate } from '../lib/format.js';
import { dayTotals, recentFoods, pruneFood, avgDays } from '../lib/food.js';
import { FOODS } from '../data/foods.js';

const bar = (v, goal, unit, label) => {
  const pct = Math.min(100, goal ? (v / goal) * 100 : 0);
  const left = goal - v;
  return `<div class="fbar"><div class="row between small"><span class="lbl">${label}</span>
    <span class="num"><strong>${fmt(Math.round(v))}</strong> / ${fmt(goal)} ${unit}</span></div>
    <i><b class="${v >= goal ? 'full' : ''}" style="width:${pct.toFixed(1)}%"></b></i>
    <span class="small muted">${left > 0 ? `Mangler ${fmt(Math.round(left))} ${unit}` : 'Målet er nået'}</span></div>`;
};

/** Kort på forsiden: dagens kalorier og protein mod målet. */
export function foodCard(d) {
  const t = dayTotals(d.food[todayKey()]);
  const avg = avgDays(d.food, todayKey());
  return `<div class="card stack food-card"><div class="row between gap"><div class="row gap"><span class="icon-tile">${icon.meal}</span><h3>Mad i dag</h3></div>
    <button class="btn small primary" data-act="food">${icon.plus} Log mad</button></div>
    ${bar(t.k, d.goals.kcal, 'kcal', 'Kalorier')}${bar(t.p, d.goals.protein, 'g', 'Protein')}
    ${avg ? `<p class="small muted">Snit de sidste ${avg.days} dage med log: ${fmt(Math.round(avg.k))} kcal og ${fmt(Math.round(avg.p))} g protein.</p>` : ''}</div>`;
}

const shift = (key, n) => new Date(Date.parse(`${key}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const label = (key) => (key === todayKey() ? 'I dag' : key === shift(todayKey(), -1) ? 'I går' : fmtDate(key));
const item = (f, i) => `<button class="food-item" data-add="${i}"><strong>${esc(f.n)}</strong><span class="small muted num">${fmt(f.k)} kcal · ${fmt(f.p)} g</span></button>`;

export function openFood() {
  let day = todayKey();
  let q = '';
  let choices = [];
  const add = (f) => {
    update((d) => { (d.food[day] ??= []).push({ id: uid(), n: f.n, k: Math.round(f.k), p: Math.round(f.p) }); d.food = pruneFood(d.food, todayKey()); });
    toast(`${f.n} tilføjet`);
  };
  const { el } = openSheet(`<div class="full-head"><h2>Mad</h2><button class="btn small" data-act="close">Luk</button></div>
    <div class="row between food-day"><button class="btn icon ghost" data-act="prev" aria-label="Dagen før">${icon.left}</button>
      <strong data-daylabel></strong><button class="btn icon ghost" data-act="next" aria-label="Dagen efter">${icon.right}</button></div>
    <div class="stack" data-day></div>
    <form class="food-own" data-own><input class="input" name="n" placeholder="Navn (valgfrit)" autocomplete="off">
      <input class="input num" name="k" inputmode="numeric" placeholder="kcal" aria-label="Kalorier">
      <input class="input num" name="p" inputmode="numeric" placeholder="prot. g" aria-label="Protein i gram">
      <button class="btn primary" aria-label="Tilføj">${icon.plus}</button></form>
    <input class="input" type="search" data-q placeholder="Søg, fx kylling eller mælk" autocomplete="off">
    <div class="food-grid" data-grid></div>`,
  (act, b, close) => {
    if (act === 'close') return close();
    if (act === 'prev') { day = shift(day, -1); return draw(); }
    if (act === 'next' && day < todayKey()) { day = shift(day, 1); return draw(); }
    if (act === 'del') { update((d) => { d.food[day] = (d.food[day] ?? []).filter((e) => e.id !== b.dataset.id); }); return draw(); }
    if (act === 'submit') {
      const k = parseNum(b.k.value);
      const p = parseNum(b.p.value) ?? 0;
      if (k == null || k <= 0) { toast('Skriv kalorier'); return; }
      add({ n: b.n.value.trim() || 'Andet', k, p });
      b.reset();
      draw();
    }
  });
  el.querySelector('.sheet').classList.add('full');
  el.querySelector('[data-q]').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); grid(); });
  el.querySelector('[data-grid]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (b) { add(choices[Number(b.dataset.add)]); draw(); }
  });

  function grid() {
    const recent = recentFoods(getData().food, todayKey());
    const names = new Set(recent.map((f) => f.n.toLowerCase()));
    const all = [...recent, ...FOODS.filter((f) => !names.has(f.n.toLowerCase()))];
    choices = q ? all.filter((f) => f.n.toLowerCase().includes(q)) : all;
    const head = !q && recent.length ? `<p class="lbl food-sub">Senest brugt</p>${choices.slice(0, recent.length).map(item).join('')}<p class="lbl food-sub">Almindelige madvarer</p>` : '';
    el.querySelector('[data-grid]').innerHTML = (head ? head + choices.slice(recent.length).map((f, i) => item(f, i + recent.length)).join('') : choices.map(item).join(''))
      || '<p class="muted small">Ingen fundet. Skriv kcal og protein ovenfor.</p>';
  }
  function draw() {
    const d = getData();
    const list = d.food[day] ?? [];
    const t = dayTotals(list);
    el.querySelector('[data-daylabel]').textContent = label(day);
    el.querySelector('[data-act="next"]').disabled = day >= todayKey();
    el.querySelector('[data-day]').innerHTML = `${bar(t.k, d.goals.kcal, 'kcal', 'Kalorier')}${bar(t.p, d.goals.protein, 'g', 'Protein')}
      ${list.length ? `<ul class="food-list">${list.map((e) => `<li><span class="grow">${esc(e.n)}</span><span class="small muted num">${fmt(e.k)} kcal · ${fmt(e.p)} g</span>
        <button class="btn icon ghost" data-act="del" data-id="${e.id}" aria-label="Fjern ${esc(e.n)}">${icon.x}</button></li>`).join('')}</ul>` : '<p class="muted small">Intet logget endnu. Tryk på en madvare nedenfor.</p>'}`;
    grid();
  }
  draw();
}
