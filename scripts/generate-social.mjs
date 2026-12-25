// Draws the social card from the hero scene. Run `npm run social:generate` after changing the headline or the scene.
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fleetRing } from '../src/brand/fleet.mjs';

const read = (path, encoding) => readFile(new URL(`../${path}`, import.meta.url), encoding);
const [tokens, logo, font] = await Promise.all([
  read('src/design/tokens.css', 'utf8'),
  read('public/images/opsmaru-logo.svg', 'base64'),
  read('node_modules/@fontsource/host-grotesk/files/host-grotesk-latin-600-normal.woff2', 'base64'),
]);
const { defs, body } = fleetRing('card-');

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html data-theme="light"><head><style>
    @font-face { font-family: "Host Grotesk"; src: url(data:font/woff2;base64,${font}); font-weight: 600; }
    ${tokens}
    html { color-scheme: light; }
    body { position: relative; width: 1200px; height: 630px; margin: 0; overflow: hidden; background: var(--page); color: var(--ink); font: 600 36px "Host Grotesk", sans-serif; letter-spacing: -0.03em; }
    .brand { position: absolute; top: 56px; left: 64px; display: flex; align-items: center; gap: 16px; }
    h1 { position: absolute; top: 200px; left: 64px; width: 420px; margin: 0; font-size: 74px; line-height: 1.02; letter-spacing: -0.04em; }
    svg { position: absolute; top: 0; left: 0; }
    .scene-shadow { fill: #1b2a5718; }
    .scene-shadow.deep { fill: #1b2a5733; }
  </style></head><body>
    <svg width="1200" height="630" fill="none"><defs>${defs}</defs><g transform="translate(838 322) scale(.66)">${body}</g></svg>
    <div class="brand"><img src="data:image/svg+xml;base64,${logo}" width="54" height="54" alt="">Opsmaru</div>
    <h1>Run every machine as one fleet.</h1>
  </body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: fileURLToPath(new URL('../public/images/social-card.png', import.meta.url)) });
} finally {
  await browser.close();
}
