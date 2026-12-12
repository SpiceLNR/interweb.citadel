import { test, expect } from '@playwright/test';

for (const locale of ['en', 'ru', 'uk']) {
  test(`direction medallions fit the narrow home page (${locale})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(locale === 'en' ? './' : `./${locale}/`);
    await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const medallions = page.locator('#directions .window');
    await expect(medallions).toHaveCount(4);
    const geometry = await medallions.evaluateAll((links) => {
      const hero = document
        .querySelector('.folio .hero')!
        .getBoundingClientRect();
      const strip = document
        .querySelector('#directions')!
        .getBoundingClientRect();
      const bounds = links.map((link) => ({
        cell: link.getBoundingClientRect(),
        label: link.querySelector('span')!.getBoundingClientRect(),
      }));
      return {
        sameRow: bounds.every(
          ({ cell }) => Math.abs(cell.top - bounds[0].cell.top) < 1,
        ),
        labelsFit: bounds.every(
          ({ cell, label }) =>
            label.left >= cell.left && label.right <= cell.right,
        ),
        centered:
          Math.abs(strip.left - hero.left - (hero.right - strip.right)) < 1,
        insideHero: strip.left > hero.left && strip.right < hero.right,
        noPageOverflow: document.documentElement.scrollWidth <= innerWidth,
      };
    });
    expect(geometry).toEqual({
      sameRow: true,
      labelsFit: true,
      centered: true,
      insideHero: true,
      noPageOverflow: true,
    });
  });
}
