// Røgtest i en rigtig browser (iPhone-størrelse, mørkt tema): alle skærme åbnes, et pas gennemføres,
// og testen fejler ved konsolfejl eller vandret scroll. Kør: node tests/smoke.mjs  (skærmbilleder i tests/shots/)
import { chromium, devices } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { demoData } from './demo-data.js';

const root = new URL('..', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html';
  try { res.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' }); res.end(await readFile(join(root, p))); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
const shots = join(root, 'tests/shots');
await mkdir(shots, { recursive: true });

const quick = process.argv.includes('--hurtig');
const sizes = quick ? [['se', devices['iPhone SE']]] : [['se', devices['iPhone SE']], ['14', devices['iPhone 14']], ['pc', { viewport: { width: 1280, height: 800 } }]];
const errors = [];
process.on('exit', (code) => { if (code && errors.length) console.error('Fundet før fejlen:\n' + errors.join('\n')); });
const browser = await chromium.launch();

// Syntetisk finger-swipe (appens bevægelser lytter på touch-hændelser).
async function swipe(page, selector, x0, dx, y0 = null) {
  await page.evaluate(({ selector, x0, dx, y0 }) => {
    const el = document.querySelector(selector);
    const r = el.getBoundingClientRect();
    const y = y0 ?? r.top + r.height / 2;
    const t = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
    el.dispatchEvent(new TouchEvent('touchstart', { touches: [t(x0)], bubbles: true }));
    for (let i = 1; i <= 6; i++) el.dispatchEvent(new TouchEvent('touchmove', { touches: [t(x0 + (dx * i) / 6)], bubbles: true }));
    el.dispatchEvent(new TouchEvent('touchend', { touches: [], bubbles: true }));
  }, { selector, x0, dx, y0 });
}

async function check(page, name, tag) {
  await page.waitForTimeout(700);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (over > 0) errors.push(`${tag}/${name}: ${over}px vandret overløb`);
  await page.screenshot({ path: join(shots, `${tag}-${name}.png`), fullPage: false });
}

for (const [tag, dev] of sizes) {
  const ctx = await browser.newContext({ ...dev, locale: 'da-DK', timezoneId: 'Europe/Copenhagen' });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-13T09:00:00+01:00'));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${tag} konsol: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`${tag} fejl: ${e.message}`));
  await page.addInitScript((d) => { if (!localStorage.getItem('muskelmaskinen:v1')) localStorage.setItem('muskelmaskinen:v1', JSON.stringify(d)); }, demoData());

  await page.goto(base);
  await page.locator('.hero-title', { hasText: 'Pas' }).waitFor();
  await check(page, 'forside', tag);

  // Træningsvinduet: åbner oven på appen, bundmenuen er synlig, − og + virker, ✓ starter timerboblen.
  await page.locator('.btn-hero').click();
  await page.locator('.wo .wset').first().waitFor();
  if (!(await page.locator('.wo .last').innerText()).includes('Sidst:')) errors.push(`${tag}: mangler "Sidst"`);
  if (!(await page.locator('#nav').isVisible())) errors.push(`${tag}: bundmenuen er skjult under træning`);
  await page.locator('.wo-card.open .stp-b[data-f="kg"][data-d="1"][data-s="0"]').click();
  await page.locator('.wo-card.open .stp-b[data-f="reps"][data-d="1"][data-s="0"]').click();
  const kgv = await page.locator('.wo-card.open input[data-f="kg"][data-s="0"]').inputValue();
  const repv = await page.locator('.wo-card.open input[data-f="reps"][data-s="0"]').inputValue();
  if (kgv !== '85' || repv !== '8') errors.push(`${tag}: − og + gav ${kgv} kg × ${repv} (ventet 85 × 8)`);
  await page.locator('.wo-card.open [data-act="check"]').first().click();
  await page.locator('.bubble:not([hidden])').waitFor();
  await check(page, 'pas', tag);
  await page.locator('.wo-card.open [data-act="info"]').click();
  await page.locator('.illu-large img').first().waitFor();
  await check(page, 'tegning', tag);
  await page.locator('.sheet [data-act="close"]').last().click();
  await page.locator('.wo-card.open [data-act="more"]').click();
  await page.locator('.sheet [data-act="swap"]').click();
  await check(page, 'byt', tag);
  await page.locator('.sheet-backdrop').click({ position: { x: 10, y: 10 } });
  // Quick-timer: start, træk boblen til venstre kant, stop via menuen.
  await page.locator('[data-quick="90"]').click();
  await page.locator('.bubble .bubble-t', { hasText: '1:30' }).waitFor();
  const bb = await page.locator('.bubble').boundingBox();
  await page.mouse.move(bb.x + 36, bb.y + 36);
  await page.mouse.down();
  await page.mouse.move(60, 300, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(350);
  if ((await page.locator('.bubble').boundingBox()).x > 20) errors.push(`${tag}: timerboblen lagde sig ikke mod venstre kant`);
  await page.locator('.bubble').click();
  await page.locator('.bubble-menu [data-b="stop"]').click();
  await page.locator('.bubble').waitFor({ state: 'hidden' });
  // Opvarmning: tre sæt før arbejdssættene; et taget opvarmningssæt starter ikke pausen og tæller ikke.
  await page.locator('.wo-card.open [data-act="warm"]').click();
  if (await page.locator('.wo-card.open .wset.warm').count() !== 3) errors.push(`${tag}: forventede 3 opvarmningssæt`);
  await page.locator('.wo-card.open .wset.warm [data-act="check"]').first().click();
  await page.waitForTimeout(300);
  if (await page.locator('.bubble').isVisible()) errors.push(`${tag}: opvarmningssæt startede pausen`);
  await page.locator('.wo-card.open [data-status]', { hasText: '1 af 3' }).waitFor();
  await check(page, 'opvarmning', tag);
  // Skiveregner på en stangøvelse.
  await page.locator('.wo-card.open [data-act="plates"]').click();
  await page.locator('.sheet .plates-viz .plate').first().waitFor();
  await page.locator('.sheet', { hasText: 'Pr. side' }).waitFor();
  await check(page, 'skiver', tag);
  await page.locator('.sheet [data-act="close"]').click();
  // Overblik: tal, sammenligning, volumen og muskler.
  await page.locator('.wo [data-tab="ov"]').click();
  await page.getByText('Volumen pr. øvelse').waitFor();
  await page.getByText('Muskler i dag').waitFor();
  await page.getByText('Mod sidste gang').waitFor();
  await check(page, 'overblik', tag);
  await page.locator('.wo [data-tab="ex"]').click();
  // Minimér, åbn igen fra mini-bjælken, og swipe ned.
  await page.locator('.wo [data-act="min"]').click();
  await page.locator('.wo-mini').waitFor();
  await page.locator('.wo-mini').click();
  await page.locator('.wo').waitFor();
  const hb = await page.locator('.wo-head .wo-title').boundingBox();
  await page.mouse.move(hb.x + 10, hb.y + 5);
  await page.mouse.down();
  await page.mouse.move(hb.x + 10, hb.y + 200, { steps: 8 });
  await page.mouse.up();
  await page.locator('.wo-mini').waitFor();
  await page.locator('#nav a.live').click();
  await page.locator('.wo-card[data-i="1"] [data-act="toggle"]').click();
  await page.locator('.wo-card[data-i="1"].open [data-act="check"]').first().click();
  await page.locator('.wo [data-act="finish"]').click();
  await page.locator('.sheet [data-act="save"]').click();
  await page.getByText('Godt gået').waitFor();
  await page.getByText('Muskler i dag').waitFor();
  if (await page.getByText('42,5 × 8').count()) errors.push(`${tag}: opvarmningssæt kom med i historikken`);
  await check(page, 'afsluttet', tag);

  for (const [hash, name] of [['#/vaegt', 'vaegt'], ['#/historik', 'historik'], ['#/oevelse/Squat', 'oevelse'], ['#/indstillinger', 'indstillinger'], ['#/program/A', 'program']]) {
    await page.goto(base + hash);
    await page.locator('h1').first().waitFor();
    await check(page, name, tag);
  }
  // iPhone-bevægelser: swipe fra venstre kant går tilbage; swipe en række til venstre viser Slet.
  await page.goto(base + '#/historik');
  await page.locator('.swipe-row a').first().click();
  await page.locator('#view [data-act="edit"]').waitFor();
  await swipe(page, '#view', 5, 200, 300);
  await page.waitForFunction(() => location.hash === '#/historik');
  await page.locator('.swipe-row').first().waitFor();
  const before = await page.locator('.swipe-row').count();
  const rb = await page.locator('.swipe-row').first().boundingBox();
  await swipe(page, '.swipe-row', rb.x + rb.width - 20, -150);
  await page.locator('.swipe-row.open').waitFor();
  await check(page, 'swipe-slet', tag);
  await page.locator('.swipe-row.open .swipe-del').click();
  await page.locator('.sheet [data-act="yes"]').click();
  await page.waitForFunction((n) => document.querySelectorAll('.swipe-row').length === n - 1, before);
  // Tryk på den aktive fane ruller til toppen.
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.locator('#nav a[href="#/historik"]').click();
  await page.waitForFunction(() => window.scrollY === 0);
  // Skift til Upper / Lower og se, at forsiden foreslår Upper.
  await page.goto(base + '#/indstillinger');
  await page.locator('[data-prog="ul"]').click();
  await check(page, 'programmer', tag);
  await page.goto(base + '#/');
  await page.locator('.hero-title', { hasText: 'Upper' }).waitFor();
  await page.locator('.btn-hero').click();
  await page.locator('.wo-card', { hasText: 'Bænkpres' }).first().waitFor();
  await page.locator('.wo [data-act="finish"]').click();
  await page.locator('.sheet [data-act="discard"]').click();
  await page.locator('.sheet [data-act="yes"]').click();
  // Vælg program direkte på forsiden.
  await page.locator('.prog-seg [data-prog="pp"]').click();
  await page.locator('.hero-title', { hasText: 'Push' }).waitFor();
  await check(page, 'forside-program', tag);
  await page.goto(base + '#/program/PL');
  await page.locator('h1', { hasText: 'Pull' }).waitFor();

  // Øvelsesgalleri: søg, åbn en øvelse med muskelkort og tips.
  await page.goto(base + '#/bibliotek');
  await page.locator('.pick-row').first().waitFor();
  await check(page, 'galleri', tag);
  await page.locator('input[type=search]').fill('baglår');
  await page.locator('.pick-row', { hasText: 'Rumænsk dødløft' }).click();
  await page.locator('.bodymap').waitFor();
  await check(page, 'galleri-oevelse', tag);

  // Byg eget program: ét pas, kryds tre øvelser af, gem.
  await page.goto(base + '#/nyt-program');
  await page.locator('#pb-name').fill('Testprogram');
  await page.locator('.seg [data-n="1"]').click();
  for (const id of ['squat', 'baenkpres', 'pullups']) await page.locator(`[data-toggle="${id}"]`).first().click();
  await check(page, 'byg', tag);
  await page.locator('.pick-thumb[data-info="squat"]').first().click();
  await page.locator('.sheet .bodymap').waitFor();
  await page.locator('.sheet [data-act="close"]').last().click();
  await page.locator('[data-act="save"]').click();
  await page.locator('.hero-title', { hasText: 'Testprogram' }).waitFor();
  await page.locator('.btn-hero').click();
  await page.locator('.wo-card.open [data-act="info"]').click();
  await page.locator('.sheet .tips').waitFor();
  await check(page, 'pas-info', tag);
  await page.locator('.sheet [data-act="close"]').last().click();
  await page.locator('.wo [data-act="finish"]').click();
  await page.locator('.sheet [data-act="discard"]').click();
  await page.locator('.sheet [data-act="yes"]').click();

  // Ny version på serveren: beskeden skal vises og kunne trykkes på.
  if (await page.locator('#update').isVisible()) errors.push(`${tag}: opdateringsbesked vises uden ny version`);
  await page.route('**/version.json*', (r) => r.fulfill({ contentType: 'application/json', body: '{"version":"ny"}' }));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.locator('#update').waitFor({ state: 'visible' });
  await check(page, 'opdatering', tag);
  await Promise.all([page.waitForURL(/\?v=ny/, { waitUntil: 'commit' }), page.locator('#update button').click()]);
  // Ved start med en gammel kopi opdaterer appen sig selv én gang, og viser så beskeden (ingen løkke).
  await page.waitForLoadState();
  await page.goto(base + '#/historik');
  await page.evaluate(() => sessionStorage.clear());
  await page.reload({ waitUntil: 'commit' }).catch(() => {}); // appen skifter selv adresse midt i genindlæsningen
  await page.waitForURL(/\?v=ny/, { waitUntil: 'commit' });
  await page.locator('#update').waitFor({ state: 'visible' });
  await page.unroute('**/version.json*');

  // Som hjemmeskærmsapp: siden skal være mindst skærmhøj, så bundmenuen sidder i bund.
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
  await page.goto(base + '#/');
  await page.reload();
  await page.locator('.btn-hero').waitFor();
  const fits = await page.evaluate(() => document.getElementById('view').offsetHeight > screen.height);
  if (!fits) errors.push(`${tag}: siden er lavere end skærmen som hjemmeskærmsapp`);

  // Fri træning: tilføj øvelse fra biblioteket, tag et sæt, gem, ret og slet.
  await page.goto(base + '#/');
  await page.locator('[data-p="FRI"]').click();
  await page.getByText('Tilføj din første øvelse').waitFor();
  await check(page, 'fri-tom', tag);
  await page.locator('.wo-empty [data-act="add"]').click();
  await page.locator('.sheet [data-toggle="squat"]').first().click();
  await page.locator('.sheet [data-toggle="baenkpres"]').first().click();
  await page.locator('.sheet [data-act="addsel"]', { hasText: 'Tilføj 2 øvelser' }).waitFor();
  await check(page, 'tilfoej', tag);
  await page.locator('.sheet [data-act="addsel"]').click();
  await page.locator('.wo-card').nth(1).waitFor();
  // Supersæt: squat og bænkpres skiftes; pausen starter først efter begge.
  await page.locator('.wo-card[data-i="0"] [data-act="more"]').click();
  await page.locator('.sheet [data-act="ss"]').click();
  await page.locator('.wo-card.ss').nth(1).waitFor();
  await page.locator('.wo-card[data-i="0"].open [data-act="check"]').first().click();
  await page.locator('.wo-card[data-i="1"].open').waitFor();
  await page.waitForTimeout(300);
  if (await page.locator('.bubble').isVisible()) errors.push(`${tag}: pausen startede midt i supersættet`);
  await check(page, 'supersaet', tag);
  await page.locator('.wo-card[data-i="1"].open [data-act="check"]').first().click();
  await page.locator('.bubble:not([hidden])').waitFor();
  await page.locator('.wo-card[data-i="0"].open').waitFor();
  await page.locator('.bubble').click();
  await page.locator('.bubble-menu [data-b="stop"]').click();
  // Vælgeren kan altid lukkes.
  await page.locator('.wo-addmore').click();
  await page.locator('.sheet [data-act="close"]').click();
  await page.locator('.sheet').waitFor({ state: 'detached' });
  await page.locator('.wo-addmore').click();
  await page.locator('.sheet input[name=n]').fill('Kettlebell swing');
  await page.locator('.sheet form[data-own] button').click();
  await page.locator('.wo-card.open', { hasText: 'Kettlebell swing' }).waitFor();
  await page.locator('.wo-card.open input[data-f="kg"]').first().fill('16');
  await page.locator('.wo-card.open input[data-f="reps"]').first().fill('15');
  // Tilbage til en tidligere øvelse, og ud i appen med bundmenuen, mens passet kører.
  await page.locator('.wo-card[data-i="0"] [data-act="toggle"]').click();
  await page.locator('.wo-card[data-i="0"].open [data-act="check"]').nth(1).click();
  await page.locator('#nav a[href="#/historik"]').click();
  await page.locator('.wo-mini').waitFor();
  await check(page, 'igang-fane', tag);
  await page.locator('.wo-mini').click();
  await page.locator('.wo [data-act="finish"]').click();
  await page.getByText('4 af').first().waitFor();
  await page.locator('.sheet [data-act="save"]').click();
  await page.getByText('Godt gået').waitFor();
  // Gem den frie træning som program og gør det aktivt.
  await page.locator('[data-act="saveprog"]').click();
  await page.locator('.sheet input[name=n]').fill('Mit kettlebellpas');
  await page.locator('.sheet button[type=submit]').click();
  await page.locator('.sheet [data-act="yes"]').click();
  await page.getByText('Mit kettlebellpas er valgt').waitFor();
  await page.locator('[data-act="edit"]').click();
  await page.locator('[data-f="reps"][data-e="2"]').first().fill('20');
  await page.locator('[data-f="reps"][data-e="2"]').first().dispatchEvent('change');
  await check(page, 'ret-pas', tag);
  await page.locator('[data-act="edit"]').click();
  await page.getByText('16 × 20').waitFor();
  await page.locator('[data-act="edit"]').click();
  await page.locator('[data-act="del"]').click();
  await page.locator('.sheet [data-act="yes"]').click();
  await page.locator('h1', { hasText: 'Historik' }).waitFor();
  await page.goto(base + '#/bibliotek');
  await page.getByText('Senest brugt').waitFor();
  await page.locator('[data-star="rdl"]').first().click();
  await page.getByText('★ Favoritter').first().waitFor();
  await check(page, 'galleri-liste', tag);
  await page.goto(base + '#/bibliotek/rdl');
  await page.locator('.ratings').waitFor();
  await check(page, 'galleri-karakter', tag);
  await page.goto(base + '#/oevelse/Squat');
  await page.locator('.ex-note [data-note-open]').click();
  await page.locator('.ex-note textarea').fill('Stang i hak 5');
  await page.reload();
  await page.locator('.ex-note textarea').waitFor();
  if (await page.locator('.ex-note textarea').inputValue() !== 'Stang i hak 5') errors.push(`${tag}: noten blev ikke gemt`);
  await page.goto(base + '#/');
  await page.getByText('Mit kettlebellpas').first().waitFor();
  await page.getByText('Ugens sæt pr. muskel').waitFor();
  // Madlog: et tryk på en madvare, eget tal, fjern, i går og tilbage.
  await page.locator('[data-act="food"]').click();
  await page.locator('.sheet .food-item', { hasText: 'Whey 1 scoop' }).click();
  await page.locator('.food-list li', { hasText: 'Whey 1 scoop' }).waitFor();
  await page.locator('.sheet [data-own] [name=n]').fill('Sengetidsshake');
  await page.locator('.sheet [data-own] [name=k]').fill('800');
  await page.locator('.sheet [data-own] [name=p]').fill('32');
  await page.locator('.sheet [data-own] button').click();
  await page.locator('.sheet', { hasText: 'Mangler 2.080 kcal' }).waitFor();
  await page.locator('.sheet .food-item', { hasText: 'Sengetidsshake' }).first().waitFor();
  await page.locator('.sheet [data-q]').fill('kylling');
  if (await page.locator('.sheet .food-item').count() !== 1) errors.push(`${tag}: søgning i mad viste forkerte madvarer`);
  await page.locator('.sheet [data-q]').blur();
  await page.locator('.sheet').evaluate((s) => { s.scrollTop = 0; });
  await check(page, 'mad', tag);
  await page.locator('.food-list [data-act="del"]').first().click();
  await page.locator('.sheet', { hasText: 'Mangler 2.200 kcal' }).waitFor();
  await page.locator('.sheet [data-act="prev"]').click();
  await page.locator('.sheet [data-daylabel]', { hasText: 'I går' }).waitFor();
  await page.locator('.sheet [data-act="next"]').click();
  await page.locator('.sheet [data-act="close"]').click();
  await page.locator('.food-card', { hasText: 'Mangler 2.200 kcal' }).waitFor();
  await check(page, 'eget-program', tag);
  await page.locator('[data-act="editprog"]').click();
  await page.locator('.sheet a[href^="#/program/"]').first().click();
  await page.getByText('Vælg øvelser fra biblioteket').waitFor();

  await page.goto(base + '#/indstillinger');
  await page.locator('[data-plate="25"][aria-pressed="true"]').click();
  await page.locator('[data-plate="25"][aria-pressed="false"]').waitFor();
  await page.locator('h3', { hasText: 'Påmindelser' }).scrollIntoViewIfNeeded();
  await page.getByText(/Træning: man, ons, fre, søn kl. 17/).waitFor();
  await page.locator('[data-push="on"]').waitFor();
  await check(page, 'paamindelser', tag);
  await page.goto(base + '#/vaegt');
  await page.locator('[data-act="log"]').click();
  await page.locator('#w-kg').fill('75,3');
  await page.locator('.sheet [data-act="step"][data-d="0.1"]').click();
  await page.locator('#w-time').fill('18:30');
  await page.locator('.sheet [data-act="fast"][data-h="1.5"]').click();
  await check(page, 'vaegt-log', tag);
  await page.locator('.sheet .btn.primary').click();
  await page.getByText('75,4 kg').first().waitFor();
  await page.getByText('18:30 · spist 1 til 2 t før').first().waitFor();
  await check(page, 'vaegt-efter', tag);
  await ctx.close();
}

await browser.close();
server.close();
if (errors.length) { console.error('FEJL:\n' + errors.join('\n')); process.exit(1); }
console.log(`OK: ${sizes.length} skærmstørrelse(r), skærmbilleder i tests/shots/`);
