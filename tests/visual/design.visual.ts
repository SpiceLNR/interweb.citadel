import { expect, test } from '@playwright/test';

const sizes = [320, 390, 1280];
const locales = ['en', 'ru', 'uk'];
const cases = [
  ...sizes.flatMap((width) =>
    locales.map((locale) => ({ width, locale, path: '', name: 'home' })),
  ),
  ...[390, 1280].flatMap((width) =>
    [
      ['chronicle/', 'chronicle'],
      ['projects/', 'projects'],
      ['projects/soundbimba/', 'project'],
      ['network/', 'community'],
      ['archives/', 'archives'],
      ['network/people/spicelnr/', 'profile'],
      ['treasury/', 'treasury'],
      ['treasury/boosty-841972/', 'fundraiser'],
    ].map(([path, name]) => ({ width, locale: 'ru', path, name })),
  ),
];

for (const { width, locale, path, name } of cases) {
  test.describe(`${width} ${locale} ${name}`, () => {
    test.use({
      viewport: { width, height: 900 },
      // Desktop snapshots use a half-resolution raster to limit repository size.
      deviceScaleFactor: width === 1280 ? 0.5 : 1,
    });
    test('approved design', async ({ page }) => {
      await page.goto(`${locale === 'en' ? './' : `./${locale}/`}${path}`);
      await expect(page.locator('html')).toHaveAttribute(
        'data-hydrated',
        'true',
      );
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((image) => image.decode()));
      });
      await expect(page.locator('h1')).toBeVisible();
      if (name === 'home') {
        await expect(page.locator('#directions .window')).toHaveCount(4);
        await expect(
          page.locator('#author-cards ul:not(.copy) li'),
        ).toHaveCount(7);
        const track = page.locator('#author-cards .author-track');
        await expect
          .poll(() => track.evaluate((el) => el.getAnimations().length))
          .toBe(1);
        await track.evaluate(async (el) => {
          const motion = el.getAnimations()[0];
          motion.pause();
          await motion.ready;
          motion.currentTime = 0;
          // Keep the snapshot at the same phase if ResizeObserver restarts motion.
          (el as HTMLElement).style.setProperty(
            'transform',
            'translateX(0)',
            'important',
          );
        });
      }
      await expect(page).toHaveScreenshot(`${width}-${locale}-${name}.png`, {
        fullPage: true,
      });
    });
  });
}
