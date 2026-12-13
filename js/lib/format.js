// Tal og datoer på dansk. Datoer gemmes som 'YYYY-MM-DD' (lokal tid); dag-numre bruges til regning.
const nf = new Intl.NumberFormat('da-DK', { maximumFractionDigits: 2 });
const DAY = 864e5;

export const fmt = (n) => (n == null || Number.isNaN(n) ? '' : nf.format(n));
export const fmt1 = (n) => (n == null ? '' : new Intl.NumberFormat('da-DK', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n));
export const fmtSigned = (n, f = fmt1) => (n > 0.0499 ? '+' : n < -0.0499 ? '−' : '±') + f(Math.abs(n));

export function parseNum(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const t = String(v ?? '').trim().replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function todayKey(d = new Date()) {
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export const dayNum = (key) => {
  const [y, m, d] = key.slice(0, 10).split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY);
};
export const keyFromDay = (n) => new Date(n * DAY).toISOString().slice(0, 10);

export function fmtDate(key, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const [y, m, d] = key.slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat('da-DK', opts).format(new Date(y, m - 1, d));
}
export const fmtShort = (key) => fmtDate(key, { day: 'numeric', month: 'short' });

export function fmtClock(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
