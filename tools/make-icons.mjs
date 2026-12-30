// Draws the app icon and launch screen from the game's own artwork into assets/.
// Needs Playwright: npx --yes -p playwright node tools/make-icons.mjs
import { createRequire } from 'node:module';
import { BASKETS, CATS, basketBack, basketFront, catArt } from '../web/art.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const sky = '<rect width="1024" height="1024" fill="#12444c"/><circle cx="512" cy="440" r="350" fill="#f9e7b4"/><circle cx="300" cy="300" r="46" fill="#ecd394"/><circle cx="730" cy="270" r="62" fill="#ecd394"/><path d="M0 800l190-120 170 120h120l150-110 170 110h224v224H0Z" fill="#0c3239"/>';
const cat = (scale, y) => `<g transform="translate(512 ${y}) scale(${scale})">${basketBack(BASKETS[0])}<g transform="translate(0 -16) scale(.86)">${catArt(CATS[0])}</g>${basketFront(BASKETS[0])}</g>`;
const plain = '<rect width="1024" height="1024" fill="#12444c"/>';
const files = {
  'icon-only': [1024, sky + cat(7.4, 540)],
  'icon-background': [1024, sky],
  'icon-foreground': [1024, cat(5, 525)], // Android trims the edges, so this stays in the middle
  splash: [2732, plain + cat(2.6, 512)],
  'splash-dark': [2732, plain + cat(2.6, 512)],
};
const browser = await chromium.launch();
for (const [name, [size, art]] of Object.entries(files)) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0;background:transparent}svg{display:block}</style><svg width="${size}" height="${size}" viewBox="0 0 1024 1024">${art}</svg>`);
  await page.screenshot({ path: new URL(`../assets/${name}.png`, import.meta.url).pathname, omitBackground: name === 'icon-foreground' });
  await page.close();
}
await browser.close();
