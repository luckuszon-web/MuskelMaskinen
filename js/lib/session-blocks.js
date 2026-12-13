// Fælles byggeklodser til Overblik i træningsvinduet og opsummeringen af et gemt pas.
import { esc, icon } from '../ui.js';
import { fmt, fmtDate } from './format.js';
import { muscleSets, pctChange, weekLevel } from './workout-stats.js';
import { libFor } from '../data/library.js';
import { MUSCLES } from '../data/muscles.js';
import { bodyMap } from './bodymap.js';

export const tile = (v, l, extra = '') => `<div class="card wo-stat" ${extra}><div class="stat-big num">${v}</div><div class="lbl">${l}</div></div>`;
export const kgTxt = (v) => `${fmt(Math.round(v))}<span class="stat-unit">kg</span>`;

/** Søjler med volumen pr. øvelse. rows: [{ name, volume, sets }]. */
export function volumeBars(rows) {
  const list = rows.filter((r) => r.volume > 0);
  if (!list.length) return '';
  const max = Math.max(...list.map((r) => r.volume));
  return `<div class="card stack"><h3>Volumen pr. øvelse</h3><div class="vbars">${list.map((r) => `
    <div class="vbar"><div class="row between gap small"><span class="vbar-n">${esc(r.name)}</span><span class="num muted">${r.sets} sæt · ${fmt(Math.round(r.volume))} kg</span></div>
    <i><b style="width:${Math.max(4, (r.volume / max) * 100).toFixed(1)}%"></b></i></div>`).join('')}</div></div>`;
}

/** Sæt pr. muskelgruppe som kropskort og liste. exercises: [{ name, lib, sets: antal }]. */
export function muscleBlock(exercises, title = 'Muskler i dag') {
  const m = muscleSets(exercises.map((e) => ({ lib: libFor(e), sets: e.sets })));
  const keys = Object.keys(m).filter((k) => MUSCLES[k]).sort((a, b) => m[b] - m[a]);
  if (!keys.length) return '';
  const top = m[keys[0]];
  const primary = keys.filter((k) => m[k] >= top / 2);
  return `<div class="card stack"><h3>${title}</h3>${bodyMap(primary, keys)}
    <ul class="mlist">${keys.map((k) => `<li><span>${MUSCLES[k].name}</span><span class="num">${fmt(m[k])} sæt</span></li>`).join('')}</ul>
    <p class="muted small">Primær muskel tæller 1 sæt, hjælpemuskel et halvt.</p></div>`;
}

const pctTxt = (p) => (p == null ? '' : `<span class="pill ${p >= 0 ? 'good' : ''}">${p >= 0 ? '+' : '−'}${fmt(Math.abs(Math.round(p)))} %</span>`);

/** Sammenligning med sidste gang samme pas blev trænet. now/before: { sets, volume }. */
export function compareBlock(now, before, prev) {
  if (!prev || !before?.sets) return '';
  return `<div class="card stack"><div class="row gap"><span class="icon-tile">${icon.history}</span><div class="grow"><h3>Mod sidste gang</h3>
    <p class="muted small">${esc(fmtDate(prev.date))}</p></div></div>
    <div class="cmp"><div><span class="lbl">Volumen</span><strong class="num">${fmt(Math.round(now.volume))} kg</strong>${pctTxt(pctChange(now.volume, before.volume))}<span class="muted small num">før ${fmt(Math.round(before.volume))}</span></div>
    <div><span class="lbl">Sæt</span><strong class="num">${now.sets}</strong>${pctTxt(pctChange(now.sets, before.sets))}<span class="muted small num">før ${before.sets}</span></div></div></div>`;
}

/** Rekorder i passet. prs: [{ name, kg, reps }]. */
export function prBlock(prs) {
  if (!prs.length) return '';
  return `<div class="card stack"><div class="row gap"><span class="icon-tile">${icon.trophy}</span><h3>Nye rekorder</h3></div>
    ${prs.map((p) => `<p>${esc(p.name)}: <strong class="num">${fmt(p.kg)} kg × ${p.reps}</strong></p>`).join('')}</div>`;
}

/** Ugens sæt pr. muskelgruppe. exercises: [{ name, lib, sets }]. Tomt, hvis ugen er tom. */
export function weekBlock(exercises, title = 'Ugens sæt pr. muskel') {
  const m = muscleSets(exercises.map((e) => ({ lib: libFor(e), sets: e.sets })));
  if (!Object.values(m).some((v) => v > 0)) return '';
  const keys = Object.keys(MUSCLES).sort((a, b) => (m[b] ?? 0) - (m[a] ?? 0));
  const list = (ks) => `<ul class="wk-list">${ks.map((k) => `<li class="wk ${weekLevel(m[k] ?? 0)}"><span>${MUSCLES[k].name}</span><b class="num">${fmt(m[k] ?? 0)}</b></li>`).join('')}</ul>`;
  return `<div class="card stack week-block"><h3>${title}</h3>
    ${list(keys.slice(0, 6))}<details class="wk-more"><summary>Vis alle muskler</summary>${list(keys.slice(6))}</details>
    <p class="muted small"><i class="wk-dot ok"></i> Grøn: 10 til 20 sæt om ugen. <i class="wk-dot hi"></i> Gul: over 20.</p></div>`;
}
