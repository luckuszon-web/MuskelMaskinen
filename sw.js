// Service worker: appen virker uden net i fitnesscentret.
// Netværk først (så opdateringer altid kommer med), ellers den gemte kopi.
importScripts('nudges.js');
const CACHE = 'mm-v13';
const SHELL = [
  './', 'index.html', 'nudges.js', 'js/lib/push.js', 'js/views/settings-push.js', 'js/views/food.js', 'js/lib/food.js', 'js/data/foods.js', 'manifest.webmanifest', 'css/base.css', 'css/components.css', 'css/views.css', 'css/workout.css', 'css/ios.css', 'js/lib/ios.js', 'fonts/manrope.woff2', 'fonts/sora.woff2', 'icons/icon.svg', 'icons/icon-180.png',
  'js/main.js', 'js/update.js', 'js/version.js', 'js/store.js', 'js/program.js', 'js/ui.js', 'js/actions.js',
  'js/lib/format.js', 'js/lib/training.js', 'js/lib/bodyweight.js', 'js/lib/chart.js', 'js/lib/device.js',
  'js/views/home.js', 'js/views/session-sheets.js', 'js/lib/workout-stats.js', 'js/lib/session-blocks.js', 'js/lib/program-from-session.js', 'js/views/session-summary.js', 'js/lib/barbell.js', 'js/workout/tools.js', 'js/data/ratings.js',
  'js/workout/panel.js', 'js/workout/cards.js', 'js/workout/stepper.js', 'js/workout/notes.js', 'js/workout/bubble.js',
  'js/workout/menu.js', 'js/workout/add.js', 'js/workout/overview.js',
  'js/views/weight.js', 'js/views/weight-shared.js', 'js/views/history.js', 'js/views/session-detail.js',
  'js/views/exercise.js', 'js/views/settings.js', 'js/views/program-editor.js', 'js/lib/illustrations.js', 'js/lib/bodymap.js', 'js/programs.js',
  'js/data/muscles.js', 'js/data/library.js', 'js/data/exercises-lower.js', 'js/data/exercises-upper.js',
  'js/views/exercise-info.js', 'js/views/exercise-picker.js', 'js/views/library.js', 'js/views/library-detail.js',
  'js/views/program-builder.js', 'js/views/pass-picker.js', 'js/views/settings-programs.js',
  ...'0122 0138 0042 0028 0025 0118 0099 0018 0224 0004 0087 0093 0129 0127 0205 0281 0117 0119 0061'.split(' ').flatMap((i) => [`img/oevelser/${i}-1.svg`, `img/oevelser/${i}-2.svg`]),
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== 'mm-status').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.endsWith('version.json')) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true })) ?? (req.mode === 'navigate' ? caches.match('index.html') : Response.error())),
  );
});

// Påmindelser: GitHub sender kun hvilken slags ({ kind }). Teksten vælges her ud fra appens status (mm-status).
self.addEventListener('push', (e) => {
  let kind = 'train';
  try { kind = e.data?.json()?.kind || kind; } catch { /* tom besked */ }
  e.waitUntil((async () => {
    let st = null;
    try { st = await (await (await caches.open('mm-status')).match('status.json'))?.json(); } catch { /* ingen status endnu */ }
    const n = self.MMNudges.pick(kind, st, new Date(), Math.random());
    await self.registration.showNotification(n.title, { body: n.body, tag: n.tag, icon: 'icons/icon-192.png', data: { url: n.url } });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = all.find((x) => x.url.startsWith(self.registration.scope));
    if (c) { await c.focus(); return c.navigate(url).catch(() => {}); }
    return self.clients.openWindow(url);
  })());
});
