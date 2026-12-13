// Forside: næste pas som hero, ugering, vægtkurve og hurtig vægtlogning.
import { getData, update } from '../store.js';
import { esc, icon, ring, openSheet } from '../ui.js';
import { fmt, fmt1, fmtSigned, todayKey, dayNum } from '../lib/format.js';
import { nextPass, sessionsThisWeek, progression } from '../lib/training.js';
import { avg7, weeklyChange, series, gainStatus } from '../lib/bodyweight.js';
import { sparkline } from '../lib/chart.js';
import { startSession } from '../actions.js';
import { programById, passName, allPrograms, FREE } from '../programs.js';
import { openLogWeight, adviceCard } from './weight-shared.js';
import { exportData } from './settings.js';
import { weekBlock } from '../lib/session-blocks.js';
import { weekExercises } from '../lib/workout-stats.js';

// Data ligger kun i browseren. Mind om backup, når der er noget at miste, og den sidste er over 14 dage gammel.
function backupCard(d, today) {
  const since = d.lastExport ? today - dayNum(d.lastExport) : Infinity;
  if (d.sessions.length < 2 || since < 14 || (d.backupSnooze ?? 0) > today) return '';
  return `<div class="card stack advice"><div class="row gap"><span class="icon-tile">${icon.history}</span><div><h3>Tag en backup</h3>
    <div class="small muted">${d.lastExport ? `Sidste backup er ${since} dage gammel.` : 'Du har ikke taget en backup endnu.'} Dine data ligger kun i appen på denne telefon.</div></div></div>
    <div class="row gap"><button class="btn" data-act="backup-later">Senere</button><button class="btn primary" data-act="backup">Gem nu</button></div></div>`;
}

function editProgram(prog) {
  openSheet(`<h2>Ret ${esc(prog.name)}</h2><p class="muted small">Vælg det pas, du vil ændre: øvelser, sæt, reps, pause og spring.</p>
    <div class="stack">${prog.passes.map((p) => `<a class="btn" href="#/program/${p.key}" data-act="close">${icon.pencil} ${esc(p.name)}</a>`).join('')}
    <a class="linkbtn" href="#/indstillinger" data-act="close" style="justify-content:center">Alle programmer og byg dit eget</a></div>`,
  (act, _el, close) => { if (act === 'close') close(); });
}

const greeting = (h) => (h < 5 ? 'God nat' : h < 10 ? 'God morgen' : h < 17 ? 'God eftermiddag' : 'God aften');
const minutes = (slots) => Math.max(5, Math.round(slots.reduce((m, s) => m + s.sets * (s.rest + 40), 0) / 60 / 5) * 5);

function hero(d, pass, others) {
  if (d.active) {
    const a = d.active;
    return `<a class="btn-hero" href="#/pas"><span class="hero-kicker">I gang</span>
      <span class="hero-title">${esc(passName(a.pass))}</span>
      <span class="hero-list">${a.items.length ? `Nu: ${esc(a.items[a.idx].name)}` : 'Ingen øvelser endnu'}</span>
      <span class="hero-foot"><span class="hero-meta"><span>${a.items.length ? `Øvelse ${a.idx + 1} af ${a.items.length}` : 'Fortsæt'}</span></span><span class="hero-go">${icon.arrow}</span></span></a>`;
  }
  const slots = d.program[pass];
  return `<button class="btn-hero" data-act="start" data-p="${pass}"><span class="hero-kicker">Næste pas</span>
      <span class="hero-title">${esc(passName(pass))}</span>
      <span class="hero-list">${slots.map((s) => esc(s.name)).join(' · ')}</span>
      <span class="hero-foot"><span class="hero-meta"><span>${slots.length} øvelser</span><span>ca. ${minutes(slots)} min</span></span><span class="hero-go">${icon.arrow}</span></span></button>
    <div class="row between" style="flex-wrap:wrap">
      <button class="linkbtn" data-act="start" data-p="${FREE}">${icon.plus} Fri træning</button>
      <span>${others.map((k) => `<button class="linkbtn" data-act="start" data-p="${k}">Tag ${esc(passName(k))} i stedet</button>`).join('')}</span></div>`;
}

export function render(root) {
  const d = getData();
  const prog = programById(d.activeProgram);
  const keys = prog.passes.map((p) => p.key);
  const pass = nextPass(d.sessions, keys);
  const week = sessionsThisWeek(d.sessions);
  const today = dayNum(todayKey());
  const avg = avg7(d.weights, today);
  const change = weeklyChange(d.weights, today);
  const st = gainStatus(change);
  const loggedToday = d.weights.some((w) => w.date === todayKey());
  const ups = d.active ? [] : d.program[pass].map((s) => ({ s, p: progression(d.sessions, s) })).filter((x) => x.p?.type === 'up');
  const now = new Date();
  const dateTxt = now.toLocaleDateString('da-DK', { weekday: 'long', day: 'numeric', month: 'long' });

  root.innerHTML = `
  <header class="home-head"><div><div class="date">${esc(dateTxt)}</div><h1>${greeting(now.getHours())}</h1></div>
    <a class="brand-mark" href="#/indstillinger" aria-label="Indstillinger"><img src="icons/icon.svg" alt=""></a></header>
  <div class="stack">
    ${d.active ? '' : `<div class="row gap"><div class="seg prog-seg grow" role="radiogroup" aria-label="Vælg program">${allPrograms().map((p) =>
      `<button role="radio" aria-checked="${p.id === prog.id}" data-prog="${p.id}" class="${p.id === prog.id ? 'on' : ''}">${esc(p.name.replace(/ \/ /g, '/'))}</button>`).join('')}</div>
      <button class="btn icon" data-act="editprog" aria-label="Ret ${esc(prog.name)}">${icon.pencil}</button></div>`}
    ${hero(d, pass, keys.filter((k) => k !== pass))}

    <div class="stat-grid">
      <a class="card link" href="#/historik"><div class="lbl">Pas denne uge</div>
        <div class="week-row">${ring(week / 3, 62, `<strong class="num" style="font-size:20px">${week}</strong>`, 7)}
          <div class="small muted">${week >= 3 ? 'Ugens mål<br>er nået' : `${3 - week} pas<br>til målet`}</div></div>
        <div class="week-days" aria-label="${week} af 3 pas">${[1, 2, 3].map((i) => `<i class="${i <= week ? 'on' : ''}"></i>`).join('')}</div></a>
      <a class="card link" href="#/vaegt"><div class="lbl">Vægt, 7 dage</div>
        <div class="stat-big num">${avg != null ? fmt1(avg) : '–'}${avg != null ? '<span class="stat-unit">kg</span>' : ''}</div>
        ${change != null ? `<span class="pill ${st === 'mål' ? 'good' : ''}" style="align-self:flex-start">${fmtSigned(change)} kg/uge</span>` : '<span class="small muted">Vej dig et par gange om ugen</span>'}
        ${sparkline(series(d.weights, today - 27, today).avg)}</a>
    </div>
    <button class="btn ${loggedToday ? '' : 'primary'}" data-act="weigh">${icon.scale} ${loggedToday ? 'Log en måling mere' : 'Log vægt i dag'}</button>

    ${ups.length ? `<div class="card stack"><div class="row gap"><span class="icon-tile">${icon.up}</span><div><h3>Klar til mere vægt</h3><div class="small muted">Du ramte toppen sidste gang</div></div></div>
      <div class="up-list">${ups.map((x) => `<div class="up-item"><span class="grow">${esc(x.s.name)}</span><span class="pill good num">${fmt(x.p.kg)} kg</span></div>`).join('')}</div></div>` : ''}
    ${weekBlock(weekExercises(d.sessions, todayKey()))}
    ${backupCard(d, today)}
    ${adviceCard()}
    <a class="card link goal-row" href="#/vaegt">
      <div><span class="icon-tile">${icon.flame}</span><div><div class="lbl">Kalorier</div><strong class="num">${fmt(d.goals.kcal)}</strong></div></div>
      <div><span class="icon-tile">${icon.target}</span><div><div class="lbl">Protein</div><strong class="num">${fmt(d.goals.protein)} g</strong></div></div>
    </a>
  </div>`;

  root.onclick = (e) => {
    const pick = e.target.closest('[data-prog]');
    if (pick) return update((x) => { x.activeProgram = pick.dataset.prog; });
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'start') startSession(b.dataset.p);
    if (b.dataset.act === 'weigh') openLogWeight();
    if (b.dataset.act === 'editprog') editProgram(prog);
    if (b.dataset.act === 'backup') exportData();
    if (b.dataset.act === 'backup-later') update((x) => { x.backupSnooze = today + 7; });
  };
}
