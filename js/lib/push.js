// Påmindelser med web push. Appen har ingen server: GitHub-jobbet (.github/workflows/paamindelser.yml) sender
// en tom "træning" eller "vejning" efter skemaet, og service workeren vælger teksten ud fra status her.
import '../../nudges.js';
import { getData, update } from '../store.js';
import { nextPass, sortedSessions } from './training.js';
import { programById, passName } from '../programs.js';

const N = globalThis.MMNudges;
export const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const standalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

/** Det lille udtræk, service workeren bruger: datoer for de seneste pas og vejninger, næste pas og om et pas kører. */
export function statusOf(d) {
  const keys = programById(d.activeProgram).passes.map((p) => p.key);
  return {
    sessions: sortedSessions(d.sessions).slice(-20).map((s) => s.date),
    weighs: d.weights.slice(-20).map((w) => w.date),
    next: passName(nextPass(d.sessions, keys)),
    active: !!d.active,
  };
}

let timer = null;
/** Gem status i en cache, som service workeren kan læse (den kan ikke læse localStorage). */
export function writeStatus() {
  if (!('caches' in window)) return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    try { await (await caches.open('mm-status')).put('status.json', new Response(JSON.stringify(statusOf(getData())))); } catch { /* ingen cache */ }
  }, 400);
}

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Slå til: spørg om lov, lav et nyt nøglepar og et abonnement. Returnerer koden til GitHub-hemmeligheden PUSH_CONFIG. */
export async function enablePush() {
  if (await Notification.requestPermission() !== 'granted') throw new Error('Notifikationer er ikke tilladt. Slå dem til under Indstillinger, Notifikationer, MuskelMaskinen.');
  const reg = await navigator.serviceWorker.ready;
  await (await reg.pushManager.getSubscription())?.unsubscribe();
  const keys = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  const pub = b64url(await crypto.subtle.exportKey('raw', keys.publicKey));
  const priv = (await crypto.subtle.exportKey('jwk', keys.privateKey)).d;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pub });
  update((d) => { d.push = { on: true, since: new Date().toISOString() }; });
  writeStatus();
  return JSON.stringify({ s: sub.toJSON(), pub, priv });
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.ready;
  await (await reg.pushManager.getSubscription())?.unsubscribe();
  update((d) => { d.push = null; });
}

/** Vis en påmindelse med det samme på telefonen (uden GitHub), så man kan se, hvordan den ser ud. */
export async function testPush(kind) {
  if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') throw new Error('Notifikationer er ikke tilladt.');
  const n = N.pick(kind, statusOf(getData()), new Date(), Math.random());
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification(n.title, { body: n.body, tag: n.tag, icon: 'icons/icon-192.png', data: { url: n.url } });
}

export const scheduleText = () => N.SCHEDULE.map((s) => `${s.kind === 'train' ? 'Træning' : 'Vejning'}: ${s.days.map((x) => ['søn', 'man', 'tirs', 'ons', 'tors', 'fre', 'lør'][x]).sort((a, b) => order(a) - order(b)).join(', ')} kl. ${s.hour}`);
const order = (n) => ['man', 'tirs', 'ons', 'tors', 'fre', 'lør', 'søn'].indexOf(n);
