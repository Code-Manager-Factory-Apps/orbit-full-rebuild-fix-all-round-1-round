import { expect, test } from '@playwright/test';

const ROUTES = ['en', 'ar', 'mix', 'lab'] as const;

test('zero console/page errors, zero failed asset requests, and matched after screenshots', async ({ page }, testInfo) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedAssets: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(String(err));
  });
  page.on('response', (res) => {
    if (res.status() >= 400) failedAssets.push(`${res.status()} ${res.url()}`);
  });

  const width = testInfo.project.name.includes('mobile') ? 375 : 1280;
  const height = testInfo.project.name.includes('mobile') ? 812 : 720;
  await page.setViewportSize({ width, height });

  for (const route of ROUTES) {
    await page.goto(`/${route}`);
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const readySvgs = page.locator('svg.proof-svg[data-ready="true"]');
    if (await readySvgs.count()) {
      await expect(readySvgs.first()).toBeVisible({ timeout: 15_000 });
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    expect(overflow).toBe(true);

    await page.screenshot({ path: `evidence/after/${route}-${width}.png`, fullPage: false });
  }

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(failedAssets).toEqual([]);
});
