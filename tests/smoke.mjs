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
const browser = await chromium.launch();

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

  await page.locator('.btn-hero').click();
  await page.locator('.set').first().waitFor();
  if (!(await page.locator('.last').innerText()).startsWith('Sidst:')) errors.push(`${tag}: mangler "Sidst"`);
  await page.locator('[data-act="check"]').first().click();
  await page.locator('#timer:not([hidden])').waitFor();
  await check(page, 'pas', tag);
  await page.locator('.illu').click();
  await page.locator('.illu-large img').first().waitFor();
  await check(page, 'tegning', tag);
  await page.locator('.sheet [data-act="close"]').last().click();
  await page.locator('[data-act="swap"]').click();
  await check(page, 'byt', tag);
  await page.locator('.sheet-backdrop').click({ position: { x: 10, y: 10 } });
  await page.locator('[data-act="next"]').click();
  await page.locator('[data-act="check"]').first().click();
  await page.locator('.s-top [data-act="finish"]').click();
  await page.locator('.sheet [data-act="save"]').click();
  await page.getByText('Godt gået').waitFor();
  await check(page, 'afsluttet', tag);

  for (const [hash, name] of [['#/vaegt', 'vaegt'], ['#/historik', 'historik'], ['#/oevelse/Squat', 'oevelse'], ['#/indstillinger', 'indstillinger'], ['#/program/A', 'program']]) {
    await page.goto(base + hash);
    await page.locator('h1').first().waitFor();
    await check(page, name, tag);
  }
  // Skift til Upper / Lower og se, at forsiden foreslår Upper.
  await page.goto(base + '#/indstillinger');
  await page.locator('[data-prog="ul"]').click();
  await check(page, 'programmer', tag);
  await page.goto(base + '#/');
  await page.locator('.hero-title', { hasText: 'Upper' }).waitFor();
  await page.locator('.btn-hero').click();
  await page.getByText('Bænkpres').first().waitFor();
  await page.locator('.s-top [data-act="finish"]').click();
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
  await page.locator('.illu').click();
  await page.locator('.sheet .tips').waitFor();
  await check(page, 'pas-info', tag);
  await page.locator('.sheet [data-act="close"]').last().click();
  await page.locator('.s-top [data-act="finish"]').click();
  await page.locator('.sheet [data-act="discard"]').click();
  await page.locator('.sheet [data-act="yes"]').click();

  // Ny version på serveren: beskeden skal vises og kunne trykkes på.
  if (await page.locator('#update').isVisible()) errors.push(`${tag}: opdateringsbesked vises uden ny version`);
  await page.route('**/version.json*', (r) => r.fulfill({ contentType: 'application/json', body: '{"version":"ny"}' }));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.locator('#update').waitFor({ state: 'visible' });
  await check(page, 'opdatering', tag);
  await Promise.all([page.waitForURL(/\?v=ny/), page.locator('#update button').click()]);
  // Ved start med en gammel kopi opdaterer appen sig selv én gang, og viser så beskeden (ingen løkke).
  await page.goto(base + '#/historik');
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await page.waitForURL(/\?v=ny/);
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
  await page.getByText('Træn uden program').waitFor();
  await check(page, 'fri-tom', tag);
  await page.locator('[data-act="add"]').first().click();
  await page.locator('.sheet [data-toggle="squat"]').first().click();
  await page.locator('.set').first().waitFor();
  await page.locator('[data-act="check"]').first().click();
  await page.locator('[data-act="add"]').first().click();
  await page.locator('.sheet input[name=n]').fill('Kettlebell swing');
  await page.locator('.sheet .btn.primary').click();
  await page.locator('h1', { hasText: 'Kettlebell swing' }).waitFor();
  await page.locator('[data-f="kg"]').first().fill('16');
  await page.locator('[data-f="reps"]').first().fill('15');
  // Tilbage til en tidligere øvelse via oversigten, og ud til menuerne med fanen "Igangværende træning".
  await page.locator('[data-act="overview"]').click();
  await page.locator('.sheet [data-act="go"][data-i="0"]').click();
  await page.locator('h1', { hasText: 'Squat' }).waitFor();
  await page.locator('.s-top a[href="#/"]').click();
  await page.locator('.btn-hero', { hasText: 'Fri træning' }).waitFor();
  await page.goto(base + '#/historik');
  await page.locator('.active-pill').waitFor();
  await check(page, 'igang-fane', tag);
  await page.locator('.active-pill').click();
  await page.locator('h1', { hasText: 'Squat' }).waitFor();
  await page.locator('.s-top [data-act="finish"]').click();
  await page.getByText('2 af').first().waitFor();
  await page.locator('.sheet [data-act="save"]').click();
  await page.getByText('Godt gået').waitFor();
  await page.locator('[data-act="edit"]').click();
  await page.locator('[data-f="reps"][data-e="1"]').first().fill('20');
  await page.locator('[data-f="reps"][data-e="1"]').first().dispatchEvent('change');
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
  await page.goto(base + '#/');
  await page.locator('[data-act="editprog"]').click();
  await page.locator('.sheet a[href^="#/program/"]').first().click();
  await page.getByText('Vælg øvelser fra biblioteket').waitFor();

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
