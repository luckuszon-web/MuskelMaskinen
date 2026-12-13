// Laver PNG-ikoner (iPhone-hjemmeskærm og Android) ud fra icons/icon.svg. Kør: node scripts/icons.mjs
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const svg = readFileSync(new URL('../icons/icon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch();
for (const [size, square] of [[180, true], [192, false], [512, false]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // iPhone runder selv hjørnerne, så 180-ikonet fylder hele firkanten.
  const s = square ? svg.replace('rx="112"', 'rx="0"') : svg;
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{width:${size}px;height:${size}px;display:block}</style>${s}`);
  await page.screenshot({ path: new URL(`../icons/icon-${size}.png`, import.meta.url).pathname, omitBackground: true });
}
await browser.close();
