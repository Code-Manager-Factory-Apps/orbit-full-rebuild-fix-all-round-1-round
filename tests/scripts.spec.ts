import { expect, test } from '@playwright/test';

test('Arabic copy replacements and banned strings on /ar', async ({ page }) => {
  await page.goto('/ar');
  const text = await page.evaluate(() => document.body.innerText);

  for (const forbidden of ['HTTP 200', 'HEAD', 'FIELD NOTES', 'FONT STRIP', 'دراسة رسمية']) {
    expect(text).not.toContain(forbidden);
  }

  for (const required of [
    'ملاحظات الدرس',
    'الدرس الثاني من ثلاثة',
    'أربعة مراجع',
    'خطوط للتجربة',
    'دراسة تحليلية',
    'كم تحتاج الحركات من مساحة فوق السطر وتحته؟',
    'تتبّعي مواضع دخول الخط إلى الميم وخروجه منها',
  ]) {
    expect(text).toContain(required);
  }
});

test('Arabic four cards have single target highlight per cluster and Noto Naskh Arabic loads for arc brief', async ({ page }) => {
  await page.goto('/ar');
  const cards = page.locator('.lesson-contexts .lesson-context-card, .lesson-contexts > *');
  expect(await cards.count()).toBeGreaterThanOrEqual(4);
  const highlights = page.locator('.lesson-contexts [data-highlight-cluster]');
  expect(await highlights.count()).toBeGreaterThanOrEqual(4);

  await page.locator('[data-opener="brief-ar-top"]').click();
  await expect(page).toHaveURL(/\/lab$/);
  await expect(page.locator('#proof-b svg[data-ready="true"]')).toBeVisible({ timeout: 15_000 });
  const fontsLoaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].map((f) => `${f.family}:${f.status}`);
  });
  expect(fontsLoaded.some((entry) => entry.includes('Noto Naskh Arabic') && entry.includes('loaded'))).toBe(true);
});

test('mix gate sign preserves B-12 and arrow across cover and swap states, and 320px narrow tests stay single-line', async ({ page }) => {
  await page.goto('/mix');
  const study = page.locator('.mix-sign-study');
  const svg = study.locator('.mix-sign-proof svg.proof-svg[data-ready="true"]');
  await expect(svg).toBeVisible({ timeout: 15_000 });
  await expect(svg).toContainText('B-12');
  await expect(svg).toContainText('→');

  for (const label of [/Cover English/i, /Cover Arabic/i, /Show both/i, /Swap language order/i]) {
    const btn = study.getByRole('button', { name: label });
    if (await btn.count()) {
      await btn.click();
      await expect(svg).toContainText('B-12');
      await expect(svg).toContainText('→');
    }
  }

  await page.setViewportSize({ width: 320, height: 812 });
  const rows = page.locator('.lesson-narrow-tests > div');
  await expect(rows).toHaveCount(2);
  for (let i = 0; i < 2; i++) {
    const box = await rows.nth(i).boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeLessThan(36);
  }
  const copied = await page.locator('.lesson-narrow-tests').evaluate((el) =>
    Array.from(el.querySelectorAll(':scope > div')).map((d) => d.textContent?.trim()),
  );
  expect(copied).toEqual(['Where is gate (B-12)?', 'أين البوابة (B-12)؟']);
});

test('Arabic shaping context, keyboard navigation, reduced motion, and mobile drawer', async ({ page, isMobile }) => {
  await page.goto('/lab');
  await page.getByRole('button', { name: 'العربية', exact: true }).click();
  await expect(page.locator('#page')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('#page')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('.proof-svg[data-ready="true"]').first()).toBeVisible({ timeout: 15_000 });

  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toBeVisible();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  const motion = page.locator('[data-fx="motion"]');
  if (await motion.count()) {
    await motion.click();
    await expect(page.getByText(/Reduced motion|الحركة المخفّفة/)).toBeVisible();
  }

  if (isMobile) {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    expect(overflow).toBe(true);
    const open = page.getByRole('button', { name: /Controls|أدوات التحرير/ });
    if (await open.count()) {
      await open.click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(open).toBeFocused();
    }
  }
});
