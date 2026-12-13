// Noter pr. øvelse (fx "sæde i hul 4"). Gemmes på øvelsens navn i data.notes og vises næste gang.
import { getData, updateQuiet } from '../store.js';
import { esc, icon } from '../ui.js';

export function noteHtml(name) {
  const n = getData().notes[name] ?? '';
  if (!n) return `<button class="linkbtn note-add" data-note-open="${esc(name)}">${icon.pencil} Tilføj note</button>`;
  return `<label class="note">${icon.pencil}<textarea class="input" rows="1" data-note="${esc(name)}" placeholder="Note til øvelsen, fx sæde i hul 4">${esc(n)}</textarea></label>`;
}

function save(el) {
  const name = el.dataset.note;
  const v = el.value.trim();
  updateQuiet((d) => { if (v) d.notes[name] = v; else delete d.notes[name]; });
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-note-open]');
  if (!b) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = `<label class="note">${icon.pencil}<textarea class="input" rows="1" data-note="${esc(b.dataset.noteOpen)}" placeholder="Fx sæde i hul 4"></textarea></label>`;
  const label = wrap.firstElementChild;
  b.replaceWith(label);
  label.querySelector('textarea').focus();
});

document.addEventListener('input', (e) => { if (e.target.matches('textarea[data-note]')) save(e.target); });
