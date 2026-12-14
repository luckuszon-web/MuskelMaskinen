// Sender én påmindelse ({ kind }) til telefonen. Køres af .github/workflows/paamindelser.yml.
// Teksten vælges først på telefonen (service workeren), ud fra om man har trænet eller vejet sig.
import webpush from 'web-push';
import '../nudges.js';

const N = globalThis.MMNudges;
const cfg = process.env.PUSH_CONFIG;
if (!cfg) { console.log('Ingen PUSH_CONFIG endnu. Slå påmindelser til i appen under Indstillinger.'); process.exit(0); }

let kind = process.env.KIND || '';
if (!kind) {
  const m = /^\S+ (\d+) /.exec(process.env.SCHEDULE || '');
  kind = N.kindFor(new Date(), m ? Number(m[1]) : new Date().getUTCHours());
}
if (!kind) { console.log('Intet på skemaet nu.'); process.exit(0); }

let conf;
try { conf = JSON.parse(cfg); } catch { console.error('PUSH_CONFIG er ikke en gyldig kode. Lav en ny i appen.'); process.exit(1); }
webpush.setVapidDetails('https://luckuszon-web.github.io/MuskelMaskinen/', conf.pub, conf.priv);
try {
  await webpush.sendNotification(conf.s, JSON.stringify({ kind }), { TTL: 6 * 3600, urgency: 'normal' });
  console.log(`Sendt: ${kind}`);
} catch (e) {
  console.error(`Fejl ${e.statusCode ?? ''}: kunne ikke sende.`);
  if (e.statusCode === 404 || e.statusCode === 410) console.error('Abonnementet er udløbet. Tryk Ny kode i appen og opdatér PUSH_CONFIG.');
  process.exit(1);
}
