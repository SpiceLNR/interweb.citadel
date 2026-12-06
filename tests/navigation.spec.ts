import { test, expect, type Page } from '@playwright/test';
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}
test('project, founder and locale-specific links', async ({ page }) => {
  await open(page, './uk/projects/soundbimba/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  await page.getByRole('button', { name: 'Мова' }).click();
  await page.getByRole('menuitem', { name: 'Русский' }).click();
  await expect(page).toHaveURL(/ru\/projects\/soundbimba\//);
  await page.reload();
  await page.getByRole('link', { name: /Spice$/ }).click();
  await expect(page.locator('h1')).toHaveText('Spice');
  await expect(page.locator('.page-heading img.avatar')).toHaveJSProperty(
    'naturalWidth',
    460,
  );
  await expect(page.locator('.page-heading .btn.primary')).toHaveAttribute(
    'href',
    'https://boosty.to/int3rw3b',
  );
  await page.locator('a[href$="/treasury/boosty-841972/"]').click();
  await expect(page.locator('progress')).toHaveAttribute('max', /^[1-9]\d*$/);
});
test('project search, direction, language switch, reload and back', async ({
  page,
}) => {
  await open(page, './projects/');
  await page.getByRole('searchbox').fill('SoundBimba');
  await expect(page.locator('.story')).toHaveCount(1);
  await page.getByRole('button', { name: 'Development', exact: true }).click();
  await expect(page).toHaveURL(/direction=development/);
  await page.reload();
  await expect(page.locator('.story')).toHaveCount(1);
  await page.goBack();
  await expect(page).not.toHaveURL(/direction=development/);
  await page.getByRole('button', { name: 'Language' }).click();
  await page.getByRole('menuitem', { name: 'Русский' }).click();
  await expect(page).toHaveURL(/ru\/projects\/\?q=SoundBimba/i);
  await expect(page.locator('.story')).toHaveCount(1);
});
test('navigation, archive text search and treasury', async ({
  page,
  isMobile,
}) => {
  await open(page, './');
  await expect(page.locator('h1')).toContainText('Interweb');
  await expect(
    page.locator('.folio-records a[href$="/projects/soundbimba/"] .cover img'),
  ).toBeVisible();
  await expect(page.locator('.folio-records.plate-frame')).toBeVisible();
  await expect(page.locator('.hero #directions .window')).toHaveCount(4);
  await expect(page.locator('#support-authors .author-name')).toHaveText(
    'Spice',
  );
  const layout = await page.locator('.folio').evaluate((folio) => {
    const hero = folio.querySelector('.hero')!.getBoundingClientRect();
    const development = folio
      .querySelector('.window.development')!
      .getBoundingClientRect();
    const workshop = folio
      .querySelector('.window.workshop')!
      .getBoundingClientRect();
    const motto = folio
      .querySelector('.hero-type time')!
      .getBoundingClientRect();
    const author = folio.querySelector('.author-card')!.getBoundingClientRect();
    const support = folio
      .querySelector('#support-authors')!
      .getBoundingClientRect();
    return {
      symmetric:
        Math.abs(development.left + workshop.right - hero.left - hero.right) <
          2 && Math.abs(development.top - workshop.top) < 2,
      directionsBelowMotto: development.top >= motto.bottom,
      authorIsCompact: author.width <= 305,
      supportBelow:
        support.top >= hero.bottom && Math.abs(support.width - hero.width) < 1,
    };
  });
  expect(layout.symmetric).toBe(true);
  expect(layout.supportBelow).toBe(true);
  expect(layout.directionsBelowMotto).toBe(true);
  expect(layout.authorIsCompact).toBe(true);
  await expect(
    page.locator(
      '.hero a[href$="/projects/"], .hero a[href$="/chronicle/"], .treasury-seal',
    ),
  ).toHaveCount(0);
  await expect(
    page.locator('.folio-records a[href$="/chronicle/"]'),
  ).toBeVisible();
  await expect(
    page.locator('.folio-events:empty, .folio-records:empty'),
  ).toHaveCount(0);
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
  await page.getByRole('searchbox').fill('no-such-archive-item');
  await expect(page.locator('.empty')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await open(page, './treasury/');
  await expect(
    page.locator('a[href$="/treasury/boosty-841972/"]'),
  ).toBeVisible();
});

test('project launches are searchable Chronicle entries', async ({ page }) => {
  await open(page, './ru/chronicle/');
  const card = page.locator(
    '.story.plate-frame[href$="/projects/soundbimba/"]',
  );
  await expect(card).toBeVisible();
  await page.getByRole('searchbox').fill('SoundBimba');
  await expect(card).toBeVisible();
  await expect(
    page.locator('.story[href$="/projects/hydra-music/"]'),
  ).toHaveCount(0);
  await card.click();
  await expect(page.locator('h1')).toHaveText('SoundBimba');
});
