import { test, expect, type Page } from '@playwright/test';
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}
test('project, author, guest and locale-specific article links', async ({
  page,
}) => {
  await open(page, './uk/projects/signal-atlas/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  await page.getByRole('link', { name: /Як намалювати звук/ }).click();
  await expect(page).toHaveURL(/uk\/chronicle\/signal-atlas-notes\//);
  await page.getByRole('button', { name: 'Мова' }).click();
  await page.getByRole('menuitem', { name: 'Русский' }).click();
  await expect(page).toHaveURL(/ru\/chronicle\/signal-atlas-notes\//);
  await page.reload();
  await expect(page.locator('h1')).toHaveText(
    'Как нарисовать звук в Signal Atlas',
  );
  await page.getByRole('link', { name: /Orin Reed/ }).click();
  await expect(page.locator('h1')).toHaveText('Orin Reed');
});
test('filter changes, language switch, reload and back', async ({ page }) => {
  await open(page, './chronicle/');
  await page.getByRole('button', { name: 'Media', exact: true }).click();
  await expect(page.locator('.story')).toHaveCount(1);
  await expect(page).toHaveURL(/direction=media/);
  await page.reload();
  await expect(page.locator('.story')).toHaveCount(1);
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Publication type').selectOption('field-notes');
  await expect(
    page.getByRole('heading', { name: 'No matching records' }),
  ).toBeVisible();
  await page.goBack();
  await expect(page.locator('.story')).toHaveCount(1);
  await page.getByRole('button', { name: 'Language' }).click();
  await page.getByRole('menuitem', { name: 'Русский' }).click();
  await expect(page).toHaveURL(/ru\/chronicle\/\?direction=media/);
  await expect(page.locator('.story')).toHaveCount(1);
});
test('navigation, archive text search and treasury', async ({
  page,
  isMobile,
}) => {
  await open(page, './');
  await expect(page.locator('h1')).toContainText('Interweb');
  await expect
    .poll(() =>
      page
        .locator('.hero-photo img')
        .evaluate((i: HTMLImageElement) => i.naturalWidth),
    )
    .toBeGreaterThan(0);
  if (isMobile) {
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page
      .getByRole('dialog')
      .getByRole('link', { name: 'Archives' })
      .click();
  } else {
    await page
      .locator('.desktop-nav')
      .getByRole('link', { name: 'Archives' })
      .click();
  }
  await page.getByRole('searchbox').fill('ellipse');
  await expect(page.locator('.record-row')).toHaveCount(1);
  await expect(page.locator('.record-row')).toContainText('Signal Atlas');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await open(page, './treasury/');
  await expect(
    page.getByRole('heading', { name: 'No reports published yet' }),
  ).toBeVisible();
});
