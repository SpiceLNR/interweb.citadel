import { expect, test } from '@playwright/test';
const demo = process.env.VITE_DEMO_HONOURS === 'true';
for (const locale of ['en', 'ru', 'uk'] as const) {
  test(
    'honour windows preserve rose and contain five honest places (' +
      locale +
      ')',
    async ({ page }) => {
      await page.goto(locale === 'en' ? './' : './' + locale + '/');
      const hero = page.locator('.hero');
      const left = hero.locator('.honour-left .honour');
      const right = hero.locator('.honour-right .honour');
      await expect(left).toBeVisible();
      await expect(right).toBeVisible();
      await expect(left.locator('.ranks li')).toHaveCount(5);
      await expect(right.locator('.ranks li')).toHaveCount(5);
      await expect(left.locator('.sources')).toHaveText('Boosty · Patreon');
      await expect(right.locator('.sources')).toHaveText(
        'DonationAlerts · Donate.Stream',
      );
      if (demo) {
        await expect(left.locator('.occupied')).toHaveCount(5);
        await expect(right.locator('.occupied .amount')).toHaveCount(5);
        await expect(left.locator('[data-demo-honours]')).toBeVisible();
        await expect(right.locator('.occupied .amount').first()).toContainText(
          '₽',
        );
      } else {
        await expect(left.locator('.ranks')).toHaveAttribute(
          'aria-hidden',
          'true',
        );
        await expect(left.locator('.occupied')).toHaveCount(0);
      }
      await expect(right.locator('.empty-note')).toBeVisible();
      const geometry = await page.evaluate(() => {
        const box = (s: string) =>
          document.querySelector(s)!.getBoundingClientRect();
        const a = box('.honour-left'),
          b = box('.honour-right'),
          r = box('.hero-photo'),
          h = box('.hero'),
          intro = box('.hero-inner');
        return {
          desktop: innerWidth > 1000,
          left: a.right,
          right: b.left,
          roseL: r.left,
          roseR: r.right,
          leftTop: a.top,
          rightTop: b.top,
          introBottom: intro.bottom,
          heroLeft: h.left,
          heroRight: h.right,
          allInside:
            a.left >= h.left &&
            b.right <= h.right &&
            document.documentElement.scrollWidth <= innerWidth,
          delta: Math.abs((h.left + h.right) / 2 - (r.left + r.right) / 2),
        };
      });
      expect(geometry.allInside).toBe(true);
      expect(geometry.delta).toBeLessThan(2);
      if (geometry.desktop) {
        expect(geometry.left).toBeLessThan(geometry.roseL);
        expect(geometry.right).toBeGreaterThan(geometry.roseR);
        expect(Math.abs(geometry.rightTop - geometry.leftTop)).toBeLessThan(10);
      } else {
        expect(geometry.leftTop).toBeGreaterThan(geometry.introBottom - 1);
        expect(geometry.rightTop).toBeGreaterThan(geometry.introBottom - 1);
      }
    },
  );
}
