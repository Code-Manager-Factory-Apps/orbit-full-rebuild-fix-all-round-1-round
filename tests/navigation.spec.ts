import { expect, test } from '@playwright/test';
import { lessons } from '../features/lessons/data';

test('all four routes load directly, refresh, and keep page identity', async ({ page }) => {
  for (const [path, title] of [
    ['/en', 'English'],
    ['/ar', 'العربية'],
    ['/mix', 'Bilingual'],
    ['/lab', 'Practice'],
  ] as const) {
    await page.goto(path);
    await expect(page.locator('.nav a[aria-current="page"]')).toHaveAttribute('href', path);
    await expect(page.locator('#page')).toBeVisible();
    await expect(page.locator('#page')).toContainText(title);
    await page.reload();
    await expect(page.locator('.nav a[aria-current="page"]')).toHaveAttribute('href', path);
  }
});

test('root redirects to lab and browser back/forward follows real routes', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/lab$/);
  await page.locator('.nav a[href="/en"]').click();
  await expect(page).toHaveURL(/\/en$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/lab$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/en$/);
});

test('all 12 lesson presets and brief openers hand off focus and return it on Back', async ({ page }) => {
  for (const mode of ['en', 'ar', 'mix'] as const) {
    await page.goto(`/${mode}`);
    const modeLessons = lessons.filter((lesson) => lesson.mode === mode);
    expect(modeLessons).toHaveLength(4);

    for (const lesson of modeLessons) {
      const opener = page.locator(`[data-opener="${lesson.id}"]`);
      await expect(opener).toBeVisible();
      await opener.click();
      await expect(page).toHaveURL(/\/lab$/);
      await expect(page.locator('.studio')).toBeVisible();
      await expect(page.locator('#proof-b svg[data-ready="true"]')).toBeVisible({ timeout: 15_000 });

      const focusTarget = lesson.preset.focus;
      if (focusTarget) {
        await expect(page.locator(`[data-focus="${focusTarget}"]:focus`)).toHaveCount(1);
      }

      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`/${mode}$`));
      await expect(page.locator(`[data-opener="${lesson.id}"]`)).toBeFocused();
    }

    for (const pos of ['top', 'bottom'] as const) {
      const briefOpener = page.locator(`[data-opener="brief-${mode}-${pos}"]`);
      await expect(briefOpener).toBeVisible();
      await briefOpener.click();
      await expect(page).toHaveURL(/\/lab$/);
      await expect(page.locator('#proof-b svg[data-ready="true"]')).toBeVisible({ timeout: 15_000 });
      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`/${mode}$`));
      await expect(page.locator(`[data-opener="brief-${mode}-${pos}"]`)).toBeFocused();
    }
  }
});

test('resource pages keep distinct scripts and clean visible reference rows', async ({ page }) => {
  await page.goto('/en');
  await expect(page.locator('.lesson-specimens')).toContainText('WAVE');
  await expect(page.locator('.lesson-specimens')).not.toContainText('WAVE · Doors 7–9 pm');
  await expect(page.locator('body')).not.toContainText('HTTP 200');
  await expect(page.locator('body')).not.toContainText('HEAD');

  await page.goto('/ar');
  await expect(page.locator('.lesson-contexts')).toContainText('مِلْح');
  await expect(page.locator('.lesson-book')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('body')).not.toContainText('HTTP 200');
  await expect(page.locator('body')).not.toContainText('HEAD');

  await page.goto('/mix');
  await expect(page.locator('.mix-sign-study')).toContainText('B-12');
  await expect(page.locator('.lesson-narrow-tests bdi[dir="ltr"]').first()).toContainText('B-12');
});
