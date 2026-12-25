// Repaints assets/lab-*.webp, the stills that stand in for the live drawings
// without JavaScript and on paper. Each is the drawing's own composed frame for
// reduced motion, at 620 x 440.
//
//   node tools/lab-stills.js      (needs Playwright's Chromium)
import {writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));
const site = 'http://127.0.0.1:4174';
const server = spawn('node', ['tests/serve.js'], {cwd: root, env: {...process.env, PORT: '4174'}});

// Where each drawing lives, and what to press so that it has something to show.
const STILLS = [
  {name: 'circuit', path: '/', view: '[data-lab="circuit"]'},
  {name: 'garden', path: '/', view: '[data-scene="garden"]', file: 'garden.webp'},
  {name: 'slits', path: '/', view: '[data-lab="slits"]'},
  {name: 'loop', path: '/', view: '[data-lab="loop"]'},
  {name: 'conveyor', path: '/work/', view: '[data-toy="conveyor"]', press: ['send', 'send']},
];

try {
  await new Promise(resolve => setTimeout(resolve, 500));
  const browser = await chromium.launch();
  // Wide enough for a 6 column exhibit, whose view is then scaled to 620 px.
  const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
  // The double slit scatters its hits at random; seeded, every run paints the same.
  await page.addInitScript(() => {
    let seed = 1;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  });
  for (const {name, path, view, press = [], file = `lab-${name}.webp`} of STILLS) {
    await page.goto(site + path);
    const element = page.locator(view);
    await element.evaluate(node => (node.style.width = '620px'));
    await element.scrollIntoViewIfNeeded();
    const exhibit = page.locator('.exhibit', {has: element});
    for (const act of press) await exhibit.locator(`[data-act="${act}"]`).click();
    await page.waitForTimeout(600);
    const data = await element.locator('canvas').evaluate(canvas => canvas.toDataURL('image/webp', 1));
    writeFileSync(new URL(`../assets/${file}`, import.meta.url), Buffer.from(data.split(',')[1], 'base64'));
    console.log(`assets/${file}`);
  }
  await browser.close();
} finally {
  server.kill();
}
