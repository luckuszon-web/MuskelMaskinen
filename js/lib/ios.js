// iPhone-bevægelser: swipe fra venstre kant for at gå tilbage, og swipe en række til venstre for at slette.
// Touch-hændelser (passive), så lodret rulning aldrig blokeres.
const W = 88; // bredden på Slet-knappen
let row = null; let back = null; let swallow = false;

const busy = () => document.querySelector('.sheet-backdrop') || document.documentElement.classList.contains('wo-open');
const closeRow = (r) => { r.classList.remove('open'); };

/** isSub(): er vi på en underside? goBack(): gå et skridt tilbage. */
export function initIOS(view, isSub, goBack) {
  document.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    const r = e.target.closest('.swipe-row');
    document.querySelectorAll('.swipe-row.open').forEach((o) => { if (o !== r) { closeRow(o); swallow = true; setTimeout(() => { swallow = false; }, 350); } });
    if (busy()) return;
    if (t.clientX < 24 && isSub()) { back = { x: t.clientX, y: t.clientY, dx: 0, mode: null }; return; }
    if (r && !e.target.closest('.swipe-del')) row = { el: r, main: r.querySelector('.swipe-main'), x: t.clientX, y: t.clientY, dx: 0, mode: null, base: r.classList.contains('open') ? -W : 0 };
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    const g = back ?? row;
    if (!g) return;
    g.dx = t.clientX - g.x;
    const dy = t.clientY - g.y;
    if (!g.mode) {
      if (Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(dy)) g.mode = 'h';
      else if (Math.abs(dy) > 8) { back = null; row = null; return; }
    }
    if (g.mode !== 'h') return;
    if (g === back) {
      view.style.transition = 'none';
      view.style.transform = `translateX(${Math.max(0, g.dx)}px)`;
      view.style.opacity = String(1 - Math.min(0.5, Math.max(0, g.dx) / 600));
    } else {
      g.main.style.transition = 'none';
      g.main.style.transform = `translateX(${Math.min(0, Math.max(-W * 1.5, g.base + g.dx))}px)`;
    }
  }, { passive: true });

  const end = () => {
    if (back) {
      const go = back.mode === 'h' && back.dx > 90;
      // Skift side med det samme (den nye side glider selv ind); ellers fjedrer siden tilbage.
      view.style.transition = go ? 'none' : 'transform 0.22s ease, opacity 0.22s ease';
      view.style.transform = '';
      view.style.opacity = '';
      if (go) goBack();
      requestAnimationFrame(() => requestAnimationFrame(() => { view.style.transition = ''; }));
      back = null;
    }
    if (row) {
      if (row.mode === 'h') {
        row.el.classList.toggle('open', row.base + row.dx < -W / 2);
        swallow = true;
        setTimeout(() => { swallow = false; }, 350);
      }
      row.main.style.transition = '';
      row.main.style.transform = '';
      row = null;
    }
  };
  document.addEventListener('touchend', end, { passive: true });
  document.addEventListener('touchcancel', end, { passive: true });
  // Et klik lige efter et swipe må ikke åbne rækken.
  document.addEventListener('click', (e) => { if (swallow && !e.target.closest('.swipe-del')) { e.preventDefault(); e.stopPropagation(); swallow = false; } }, true);
}
