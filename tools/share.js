// Composes assets/share.png, the 1200 x 630 card shown when the site is linked:
// the hero painting with the name and role over its evening sky.
//
//   node tools/share.js      (needs Playwright's Chromium and Pillow)
import {execFileSync, spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));
const site = 'http://127.0.0.1:4175';
const out = fileURLToPath(new URL('../assets/share.png', import.meta.url));
// A screenshot of pixel art is near a megabyte; a palette of 256 colours keeps
// the look at about a third, small enough for chat previews to show it.
const PALETTE = `import sys
from PIL import Image
art = Image.open(sys.argv[1]).convert('RGB')
art.quantize(256, method=Image.Quantize.MAXCOVERAGE, dither=Image.Dither.NONE).save(sys.argv[1], optimize=True)`;

const CARD = `<!doctype html>
<style>
  @font-face { font-family: Sign; src: url(/assets/fonts/town/BigShoulders-Bold.woff2); }
  @font-face { font-family: Read; src: url(/assets/fonts/town/InstrumentSans-Regular.woff2); }
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: #100c31; color: #f6f3ea; }
  img { position: absolute; bottom: 0; left: -30px; width: 1260px; image-rendering: pixelated; }
  div::before { content: ""; position: absolute; inset: 0; z-index: -1;
    background: radial-gradient(62% 70% at 8% 10%, #100c31 0 55%, transparent 100%); }
  div { position: absolute; inset: 0; z-index: 1; padding: 64px 72px; }
  h1 { margin: 0; font: 132px/.92 Sign; }
  p { margin: 20px 0 0; font: 32px/1.4 Read; }
  p + p { margin-top: 4px; color: #c9c1ee; font-size: 26px; }
</style>
<img src="/assets/canal.webp" alt="">
<div>
  <h1>Ashwin Purohit</h1>
  <p>Senior Software Engineer and acting tech lead</p>
  <p>Java, TypeScript and AWS. Almere, Netherlands.</p>
</div>`;

const server = spawn('node', ['tests/serve.js'], {cwd: root, env: {...process.env, PORT: '4175'}});
try {
  await new Promise(resolve => setTimeout(resolve, 500));
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1200, height: 630}});
  await page.route(`${site}/card`, route => route.fulfill({contentType: 'text/html', body: CARD}));
  await page.goto(`${site}/card`);
  await page.evaluate(() =>
    Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())]),
  );
  await page.screenshot({path: out});
  execFileSync('python3', ['-I', '-c', PALETTE, out]);
  await browser.close();
} finally {
  server.kill();
}
