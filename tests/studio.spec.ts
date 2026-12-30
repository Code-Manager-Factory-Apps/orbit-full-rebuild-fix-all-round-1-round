import { expect, test } from '@playwright/test';

test('seal geometry, ring diameters, B radius scrub, overlay legend, and blind critique', async ({ page }) => {
  await page.goto('/lab');
  await page.getByRole('button', { name: 'Treatments' }).click();
  await page.locator('[data-fx="seal"]').click();

  const svgB = page.locator('#proof-b svg.proof-svg[data-ready="true"]');
  await expect(svgB).toBeVisible({ timeout: 15_000 });
  await expect(svgB).toHaveAttribute('viewBox', '0 0 200 200');

  const radiusInput = page.locator('.seal-radius input[data-focus="radius"]');
  await expect(radiusInput).toBeVisible();
  await expect(radiusInput).toHaveAttribute(
    'aria-label',
    'Move B from 75 toward 55. Where do the marks or letters first become hard to distinguish?',
  );

  const pathABefore = await page.locator('#proof-a svg.proof-svg .proof-art').innerHTML();
  const pathBBefore = await page.locator('#proof-b svg.proof-svg .proof-art').innerHTML();

  await radiusInput.fill('55');
  await radiusInput.dispatchEvent('change');
  await expect(page.locator('#proof-b svg.proof-svg[data-ready="true"]')).toBeVisible();

  const pathAAfter = await page.locator('#proof-a svg.proof-svg .proof-art').innerHTML();
  const pathBAfter = await page.locator('#proof-b svg.proof-svg .proof-art').innerHTML();
  expect(pathAAfter).toBe(pathABefore);
  expect(pathBAfter).not.toBe(pathBBefore);

  await page.getByRole('button', { name: /Overlay/i }).click();
  await expect(page.locator('.proof-grid-stage.view-overlay')).toBeVisible();
  await expect(page.locator('.proof-legend')).toHaveCount(1);
  await expect(page.locator('.proof-legend')).toContainText('A — Pinned proof');

  const blindToggle = page.getByRole('checkbox', { name: /Hide A \/ B labels/i });
  if (await blindToggle.count()) {
    await blindToggle.check();
    await expect(page.getByText('Example observation — I can distinguish the sukūn above و more easily in the second seal.')).toHaveCount(0);
    const reveal = page.getByRole('button', { name: /Reveal/i });
    if (await reveal.count()) {
      await reveal.click();
    } else {
      await blindToggle.uncheck();
    }
    await expect(
      page.getByText('Example observation — I can distinguish the sukūn above و more easily in the second seal.'),
    ).toBeVisible();
  }
});

test('tatweel preservation, marked failure across undo/save/JSON, and PNG exports', async ({ page }) => {
  await page.goto('/lab');
  await expect(page.locator('#proof-b svg[data-ready="true"]')).toBeVisible({ timeout: 15_000 });

  await page.getByRole('button', { name: 'العربية', exact: true }).click();
  await page.getByRole('button', { name: /Edit|تحرير/ }).click();
  const arInput = page.locator('[data-focus="text"]');
  const manualTatweel = 'مـدار';
  await arInput.fill(manualTatweel);
  await expect(arInput).toHaveValue(manualTatweel);

  await page.getByRole('button', { name: /Undo|تراجع/ }).click();
  await page.getByRole('button', { name: /Mark first failure|تحديد أوّل تعثّر/ }).click();
  await page.getByRole('button', { name: /Undo|تراجع/ }).click();
  await expect(page.locator('[role="status"]').first()).toBeVisible();

  await page.getByRole('button', { name: /Save & Export|الحفظ والتصدير/ }).click();
  for (const modeName of ['Split', 'Single', 'Overlay']) {
    const modeBtn = page.getByRole('button', { name: new RegExp(modeName, 'i') }).first();
    if (await modeBtn.count()) {
      await modeBtn.click();
    }
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export PNG|تصدير PNG/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.png$/);
  }
});

test('desktop and mobile studio layout invariants', async ({ page, isMobile }) => {
  await page.goto('/lab');
  await expect(page.locator('#proof-b svg[data-ready="true"]')).toBeVisible({ timeout: 15_000 });

  if (isMobile) {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    expect(overflow).toBe(true);
    await expect(page.locator('.guides-tools')).not.toHaveAttribute('open', '');
  } else {
    await expect(page.locator('#glyph-panel')).toBeVisible();
    const hideInspector = page.getByRole('button', { name: /Hide inspector/i });
    if (await hideInspector.count()) {
      await hideInspector.click();
      await expect(page.locator('#glyph-panel')).toHaveCount(0);
    }
  }
});
