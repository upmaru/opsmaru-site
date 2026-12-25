// Writes the logo and the browser icons from src/brand/opsmaru.mjs. Run with `npm run logo`.
// Run `npm run social:generate` afterwards, because the social card carries the logo.
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { opsmaruSvg } from '../src/brand/opsmaru.mjs';

const write = (path, data) => writeFileSync(new URL(`../public/${path}`, import.meta.url), data);
const mark = opsmaruSvg('o');
const small = opsmaruSvg('o', { small: true });
write('images/opsmaru-logo.svg', `${mark}\n`);
write('favicon.svg', `${small}\n`);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const render = async (svg, size, { scale = 1, ground = 'transparent' } = {}) => {
    await page.setViewportSize({ width: size, height: size });
    const inner = Math.round(size * scale);
    await page.setContent(`<style>*{margin:0}body{width:${size}px;height:${size}px;display:grid;place-items:center;background:${ground}}svg{width:${inner}px;height:${inner}px;display:block}</style>${svg}`);
    return page.screenshot({ omitBackground: ground === 'transparent' });
  };
  // Phones round the corners and show no transparency.
  write('apple-touch-icon.png', await render(mark, 180, { scale: 0.8, ground: '#0e131f' }));

  // favicon.ico holds PNGs at 16, 32 and 48.
  const sizes = [16, 32, 48];
  const images = [];
  for (const size of sizes) images.push(await render(small, size));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  images.forEach((image, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(sizes[i], at);
    head.writeUInt8(sizes[i], at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(image.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += image.length;
  });
  write('favicon.ico', Buffer.concat([head, ...images]));
} finally {
  await browser.close();
}
