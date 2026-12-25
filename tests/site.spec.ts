import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function overflowingElements(page: Page) {
  return page.locator('body').evaluate((body) => {
    const width = document.documentElement.clientWidth;
    return [...body.querySelectorAll('header *, main *, footer *')].filter((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && (rect.right > width + 1 || rect.left < -1)
        && !element.closest('.sr-only')
        // The hero drawing runs past the edges of small screens by design. Its labels must not.
        && (!element.closest('.scene') || element.closest('.callout'));
    }).map((element) => `${element.tagName}.${element.getAttribute('class')}`);
  });
}

test('landing page has correct metadata and loads without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  expect(response?.headers()['x-content-type-options']).toBe('nosniff');
  await expect(page).toHaveTitle('Opsmaru | Run every machine as one fleet');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://opsmaru.dev/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Run every machine as one fleet.');
  await page.evaluate(() => document.fonts.ready);
  expect(errors).toEqual([]);
});

test('Macus moved to upmaru.com', async ({ page, request }) => {
  for (const path of ['/macus', '/macus.html']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(301);
    expect(response.headers().location, path).toBe('https://upmaru.com/products/macus');
  }
  await page.goto('/');
  await expect(page.locator('a[href*="opsmaru.dev/macus"], a[href^="/macus"]')).toHaveCount(0);
  const machines = page.locator('#machines');
  await expect(machines.getByRole('link', { name: /^Macus/ })).toHaveAttribute('href', 'https://upmaru.com/products/macus');
  await expect(machines.getByRole('link', { name: /^Omacus/ })).toHaveAttribute('href', 'https://upmaru.com/products/omacus');
});

test('page says plainly that Opsmaru cannot be used yet', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status')).toContainText('You can’t use Opsmaru yet.');
  await expect(page.locator('figcaption')).toContainText('hasn’t been built yet');
  await expect(page.getByRole('heading', { name: 'Planned cloud providers' })).toBeVisible();
  // The central repository is private, so a link to it would be broken for visitors.
  await expect(page.locator('a[href="https://github.com/upmaru/opsmaru"], a[href^="https://github.com/upmaru/opsmaru/"]')).toHaveCount(0);
});

test('theme follows the system until you choose one', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Use light theme' }).click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Use dark theme' }).click();
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(html).toHaveAttribute('data-theme', 'light');
});

test('animation can be paused and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const flow = page.locator('.scene .flow').first();
  const state = () => flow.evaluate((element) => getComputedStyle(element).animationPlayState);
  expect(await state()).toBe('running');
  await page.getByRole('button', { name: 'Pause animation' }).click();
  expect(await state()).toBe('paused');
  await page.getByRole('button', { name: 'Play animation' }).click();
  expect(await state()).toBe('running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await flow.evaluate((element) => getComputedStyle(element).animationName)).toBe('none');
});

test('one light passes clockwise between the machines in the logo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const lights = page.locator('.relay .light');
  await expect(lights).toHaveCount(3);
  // Left end, fold, right end, then the left end again.
  const opacities = (time?: number) => lights.evaluateAll((elements, at) => elements.map((element) => {
    if (at !== undefined) for (const animation of element.getAnimations()) { animation.pause(); animation.currentTime = at; }
    return Math.round(Number(getComputedStyle(element).opacity));
  }), time);
  expect(await opacities(300)).toEqual([1, 0, 0]);
  expect(await opacities(1500)).toEqual([0, 1, 0]);
  expect(await opacities(2700)).toEqual([0, 0, 1]);
  expect(await opacities(3900)).toEqual([1, 0, 0]);
  await page.reload();
  await page.getByRole('button', { name: 'Pause animation' }).click();
  expect(await lights.evaluateAll((elements) => elements.map((element) => getComputedStyle(element).animationPlayState))).toEqual(['paused', 'paused', 'paused']);
  // With reduced motion, every light stays on.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await opacities()).toEqual([1, 1, 1]);
});

// One test per width, so they can run at the same time.
for (const width of [320, 390, 768, 901, 1024, 1241, 1440, 1920]) {
  test(`layout fits and text stays readable at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    expect(await overflowingElements(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const small = await page.locator('main section p:not(.callout), main section li').evaluateAll((elements) => elements
      .filter((element) => parseFloat(getComputedStyle(element).fontSize) < 16)
      .map((element) => element.textContent?.trim().slice(0, 40)));
    expect(small).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('home.png'), fullPage: true });
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  for (const path of ['/', '/not-a-real-page']) {
    test(`meets WCAG AA checks on ${path} in the ${colorScheme} theme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

test('serves a real 404 page', async ({ page }) => {
  const response = await page.goto('/not-a-real-page');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('We couldn’t find that page');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await page.getByRole('link', { name: 'Go to the Opsmaru home page' }).click();
  await expect(page).toHaveURL('/');
});

test('internal links and assets resolve', async ({ page, request }) => {
  await page.goto('/');
  const anchors = await page.locator('a[href^="#"], a[href^="/#"]').evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute('href')!.replace(/^\/?#/, '')))]);
  expect(anchors.length).toBeGreaterThan(3);
  for (const id of anchors) await expect(page.locator(`[id="${id}"]`), `#${id}`).toHaveCount(1);
  const images = await page.locator('img').evaluateAll((elements) => [...new Set(elements.map((element) => element.getAttribute('src')!))]);
  for (const path of [...images, '/theme.js', '/favicon.svg', '/favicon.ico', '/apple-touch-icon.png', '/images/social-card.png', '/robots.txt', '/sitemap.xml']) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test('content is readable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL, colorScheme: 'dark' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Run every machine as one fleet.');
  await expect(page.locator('#status')).toBeVisible();
  // Controls that need a script stay hidden, and the tokens still follow the system theme.
  await expect(page.locator('[data-theme-switch], [data-motion-switch]').filter({ visible: true })).toHaveCount(0);
  expect(await page.locator('body').evaluate((body) => getComputedStyle(body).backgroundColor)).toBe('rgb(14, 19, 31)');
  await context.close();
});
