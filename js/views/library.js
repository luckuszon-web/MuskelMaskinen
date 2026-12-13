// Øvelsesgalleriet: alle øvelser i biblioteket med søgning og kategorier.
import { mountPicker } from './exercise-picker.js';
import { LIBRARY } from '../data/library.js';

export function render(root) {
  root.innerHTML = `<h1>Øvelser</h1>
    <p class="muted small" style="margin:6px 0 12px">${LIBRARY.length} øvelser. Tryk på en øvelse for at se muskler og teknik.</p>
    <div id="picker"></div>`;
  mountPicker(root.querySelector('#picker'), { mode: 'browse', keepSearch: true });
}
