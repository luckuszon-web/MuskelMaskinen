// Forside: start næste pas, pas denne uge, kropsvægt og hurtig vægtlogning.
import { getData, update } from '../store.js';
import { esc, icon } from '../ui.js';
import { fmt, fmt1, fmtSigned, todayKey, dayNum } from '../lib/format.js';
import { nextPass, sessionsThisWeek, progression } from '../lib/training.js';
import { avg7, weeklyChange } from '../lib/bodyweight.js';
import { startSession } from '../actions.js';
import { programById, passName, allPrograms } from '../programs.js';
import { openLogWeight, adviceCard } from './weight-shared.js';

export function render(root) {
  const d = getData();
  const prog = programById(d.activeProgram);
  const keys = prog.passes.map((p) => p.key);
  const pass = nextPass(d.sessions, keys);
  const others = keys.filter((k) => k !== pass);
  const week = sessionsThisWeek(d.sessions);
  const today = dayNum(todayKey());
  const avg = avg7(d.weights, today);
  const change = weeklyChange(d.weights, today);
  const todays = d.weights.find((w) => w.date === todayKey());
  const ups = d.program[pass].map((s) => ({ s, p: progression(d.sessions, s) })).filter((x) => x.p?.type === 'up');

  root.innerHTML = `
  <div class="brand"><img src="icons/icon.svg" alt="">MuskelMaskinen</div>
  <div class="stack">
    ${d.active
      ? `<a class="btn-hero" href="#/pas"><strong>Fortsæt ${esc(passName(d.active.pass))}</strong><span>Øvelse ${d.active.idx + 1} af ${d.active.items.length}</span></a>`
      : `<div class="seg prog-seg" role="radiogroup" aria-label="Vælg program">${allPrograms().map((p) =>
          `<button role="radio" aria-checked="${p.id === prog.id}" data-prog="${p.id}" class="${p.id === prog.id ? 'on' : ''}">${esc(p.name.replace(/ \/ /g, '/'))}</button>`).join('')}</div>
        <button class="btn-hero" data-act="start" data-p="${pass}"><strong>Start ${esc(passName(pass))}</strong>
          <span>${d.program[pass].map((s) => esc(s.name)).join(' · ')}</span></button>
        <div class="row" style="justify-content:flex-end">
          <span>${others.map((k) => `<button class="linkbtn" data-act="start" data-p="${k}">Tag ${esc(passName(k))} i stedet</button>`).join('')}</span></div>`}
    ${!d.active && ups.length ? `<div class="chips">${ups.map((x) => `<span class="badge">${icon.up} ${esc(x.s.name)} ${fmt(x.p.kg)} kg</span>`).join('')}</div>` : ''}

    <div class="card row gap">
      <div class="grow"><div class="lbl">Pas denne uge</div><div class="row gap"><span class="big">${week}</span><span class="muted">af 3</span></div></div>
      <div class="dots" aria-label="${week} af 3 pas">${[1, 2, 3, 4].map((i) => `<i class="${i <= week ? 'on' : ''} ${i === 3 ? 'goal' : ''}"></i>`).join('')}</div>
    </div>

    <div class="card stack">
      <div class="row between gap">
        <div><div class="lbl">Kropsvægt, 7-dages snit</div>
          <div class="row gap"><span class="big">${avg != null ? fmt1(avg) : 'ingen'}</span>${avg != null ? '<span class="muted">kg</span>' : ''}</div></div>
        ${change != null ? `<div class="right"><div class="lbl">Siden sidste uge</div><div class="delta">${fmtSigned(change)} kg</div></div>` : ''}
      </div>
      <button class="btn ${todays ? '' : 'primary'}" data-act="weigh">${todays ? `Logget i dag: ${fmt(todays.kg)} kg · Ret` : 'Log vægt i dag'}</button>
    </div>
    ${adviceCard()}
    <a class="card link row between gap" href="#/vaegt"><span class="muted">Mål</span><strong>${fmt(d.goals.kcal)} kcal · ${fmt(d.goals.protein)} g protein</strong></a>
  </div>`;

  root.onclick = (e) => {
    const pick = e.target.closest('[data-prog]');
    if (pick) return update((x) => { x.activeProgram = pick.dataset.prog; });
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'start') startSession(b.dataset.p);
    if (b.dataset.act === 'weigh') openLogWeight();
  };
  root.oninput = null;
}
