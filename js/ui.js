// Små fælles UI-hjælpere: escaping, ikoner, bundark og besked.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const svg = (d, size = 24) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const icon = {
  bell: svg('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'),
  dumbbell: svg('<path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12"/>'),
  trophy: svg('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', 20),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 20),
  history: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>', 20),
  meal: svg('<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1-3 4-3 7h3"/>', 20),
  flame: svg('<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 3 2 0-2-1-4 0-6z"/>', 20),
  target: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', 20),
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 22),
  home: svg('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),
  scale: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9a5 5 0 0 1 8 0"/><path d="m12 9 1.5-2"/>'),
  list: svg('<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  check: svg('<path d="M4 12.5 9.5 18 20 6.5"/>', 28),
  swap: svg('<path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7"/>', 22),
  left: svg('<path d="m15 18-6-6 6-6"/>'),
  right: svg('<path d="m9 18 6-6-6-6"/>'),
  x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 22),
  star: svg('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>', 22),
  pencil: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>', 20),
  more: svg('<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>', 22),
  chevdown: svg('<path d="m6 9 6 6 6-6"/>', 22),
  timer: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', 18),
  minus: svg('<path d="M5 12h14"/>', 22),
  up: svg('<path d="M12 19V5M5 12l7-7 7 7"/>', 18),
  down: svg('<path d="M12 5v14M5 12l7 7 7-7"/>', 18),
  trash: svg('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>', 20),
};

/** Bundark (modal). onAct(act, el, close, root) kaldes for klik på [data-act]. */
export function openSheet(html, onAct = () => {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-backdrop';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  let close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); if (!document.querySelector('.sheet-backdrop')) document.documentElement.classList.remove('sheet-open'); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap) return close();
    const a = e.target.closest('[data-act]');
    if (a) onAct(a.dataset.act, a, close, wrap);
  });
  wrap.addEventListener('submit', (e) => { e.preventDefault(); onAct('submit', e.target, close, wrap); });
  document.addEventListener('keydown', onKey);
  // iPhone: tastaturet dækker faste elementer. Følg det synlige område, så knapperne i arket kan nås.
  const vv = window.visualViewport;
  const fit = () => { if (vv) { wrap.style.height = `${vv.height}px`; wrap.style.top = `${vv.offsetTop}px`; } };
  vv?.addEventListener('resize', fit);
  vv?.addEventListener('scroll', fit);
  const close0 = close;
  close = () => { vv?.removeEventListener('resize', fit); vv?.removeEventListener('scroll', fit); close0(); };
  fit();
  swipeDown(wrap.firstElementChild, () => close());
  document.body.append(wrap);
  document.documentElement.classList.add('sheet-open');
  const first = wrap.querySelector('[autofocus]');
  if (first) { first.focus(); first.select?.(); }
  return { close, el: wrap };
}

// Træk arket ned fra toppen (grebet eller overskriften) for at lukke det.
function swipeDown(sheet, close) {
  let y0 = null;
  let dy = 0;
  sheet.addEventListener('pointerdown', (e) => {
    const top = e.clientY - sheet.getBoundingClientRect().top;
    if (e.target.closest('button, input, textarea, a, select') || (top > 48 && !e.target.closest('.full-head'))) return;
    y0 = e.clientY; dy = 0;
    sheet.style.transition = 'none';
  });
  sheet.addEventListener('pointermove', (e) => {
    if (y0 == null) return;
    dy = Math.max(0, e.clientY - y0);
    sheet.style.transform = `translateY(${dy}px)`;
  });
  const end = () => {
    if (y0 == null) return;
    y0 = null;
    sheet.style.transition = 'transform 0.2s';
    sheet.style.transform = '';
    if (dy > 90) close();
  };
  sheet.addEventListener('pointerup', end);
  sheet.addEventListener('pointercancel', end);
}

export function confirmSheet({ title, text = '', ok = 'OK', cancel = 'Annullér' }) {
  return new Promise((resolve) => {
    openSheet(`<h2>${esc(title)}</h2>${text ? `<p class="muted">${esc(text)}</p>` : ''}
      <div class="row gap"><button class="btn" data-act="no">${esc(cancel)}</button><button class="btn primary" data-act="yes">${esc(ok)}</button></div>`,
    (act, _el, close) => { if (act === 'yes' || act === 'no') { close(); resolve(act === 'yes'); } });
  });
}

export function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}

/** Ring med fremskridt (0 til 1). Indholdet vises i midten. */
export function ring(frac, size = 84, inner = '', width = 8) {
  const r = (size - width) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(1, frac)));
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
    <defs><linearGradient id="rg${size}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--accent)"/><stop offset="1" style="stop-color:var(--accent-2)"/></linearGradient></defs>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" style="fill:none;stroke:oklch(1 0 0 / 0.08);stroke-width:${width}"/>
    <circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" style="fill:none;stroke:url(#rg${size});stroke-width:${width};stroke-linecap:round;stroke-dasharray:${c};stroke-dashoffset:${off};--c:${c}"/>
  </svg><div class="ring-val">${inner}</div></div>`;
}
