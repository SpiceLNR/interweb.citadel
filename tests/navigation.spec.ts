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
  await expect(
    page.locator('#author-cards ul:not(.copy) li:first-child .author-name'),
  ).toHaveText('Spice');
  const layout = await page.locator('.folio').evaluate((folio) => {
    const hero = folio.querySelector('.hero')!.getBoundingClientRect();
    const windows = [...folio.querySelectorAll('.window')].map((window) =>
      window.getBoundingClientRect(),
    );
    const development = windows[0];
    const motto = folio
      .querySelector('.hero-type time')!
      .getBoundingClientRect();
    const author = folio.querySelector('.author-card')!.getBoundingClientRect();
    const support = folio
      .querySelector('#support-authors')!
      .getBoundingClientRect();
    return {
      sameRow: windows.every(
        (window) => Math.abs(window.top - development.top) < 2,
      ),
      directionsBelowMotto: development.top >= motto.bottom,
      authorIsCompact: author.width <= 210,
      supportBelow:
        support.top >= hero.bottom && Math.abs(support.width - hero.width) < 1,
    };
  });
  expect(layout.sameRow).toBe(true);
  expect(layout.supportBelow).toBe(true);
  expect(layout.directionsBelowMotto).toBe(true);
  expect(layout.authorIsCompact).toBe(true);
  const authorStrip = page.locator('#author-cards');
  const overflowing = await authorStrip.evaluate(
    (el) => el.querySelector('ul')!.offsetWidth > el.clientWidth + 1,
  );
  if (process.env.VITE_DEMO_AUTHORS === 'true') expect(overflowing).toBe(true);
  if (overflowing) {
    await expect(authorStrip).toHaveClass(/moving/);
    const track = authorStrip.locator('.author-track');
    const start = await track.evaluate((el) => el.getBoundingClientRect().left);
    await expect
      .poll(() => track.evaluate((el) => el.getBoundingClientRect().left))
      .toBeLessThan(start - 2);
    await page.getByRole('button', { name: 'Pause author animation' }).click();
    await expect(authorStrip).not.toHaveClass(/moving/);
    await expect(authorStrip.locator('ul.copy')).toHaveCount(1);
    await expect(authorStrip).toHaveCSS('overflow-x', 'auto');
    await page.getByRole('button', { name: 'Resume author animation' }).click();
    await expect(authorStrip).toHaveClass(/moving/);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(track).toHaveCSS('animation-name', 'none');
    await expect(authorStrip).toHaveCSS('overflow-x', 'auto');
    await expect(authorStrip.locator('ul.copy')).toBeHidden();
    await expect(
      page.getByRole('button', { name: 'Start author animation' }),
    ).toBeVisible();
  } else {
    await expect(authorStrip).not.toHaveClass(/moving/);
    await expect(page.locator('.author-playback')).toHaveCount(0);
  }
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
