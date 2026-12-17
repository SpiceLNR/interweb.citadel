import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { finance, goalProgress } from '../src/lib/schemas/finance';
const data = finance.parse(
  JSON.parse(readFileSync('content/public/finance.json', 'utf8')),
);
const platforms = JSON.parse(
  readFileSync('content/public/platforms.json', 'utf8'),
) as {
  kind: string;
  owner: { type: string };
  demo: boolean;
  closed?: string;
  url?: string;
}[];
const authors = JSON.parse(
  readFileSync('content/public/people.json', 'utf8'),
) as { demo: boolean; supportUrl?: string }[];
for (const locale of ['en', 'ru', 'uk']) {
  test(`treasury distinguishes goal progress and continuing support (${locale})`, async ({
    page,
  }) => {
    const prefix = locale === 'en' ? './' : './' + locale + '/';
    await page.goto(prefix + 'treasury/');
    await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
    for (const kind of [
      'patreon',
      'boosty',
      'donationalerts',
      'donate-stream',
    ]) {
      const p = platforms
        .filter(
          (p) =>
            p.kind === kind &&
            p.owner.type === 'studio' &&
            !p.demo &&
            !p.closed &&
            p.url,
        )
        .at(-1);
      if (p)
        await expect(
          page.locator('.support-links a[href="' + p.url + '"]'),
        ).toHaveCount(1);
    }
    await expect(page.locator('.support-people .support-person')).toHaveCount(
      authors.filter((a) => !a.demo && a.supportUrl).length,
    );
    for (const g of data.goals) {
      await page.goto(prefix + 'treasury/' + g.slug + '/');
      const progress = goalProgress(data, g.id)!;
      if ('received' in progress && progress.received !== undefined) {
        await expect(page.locator('progress')).toHaveAttribute(
          'max',
          String(g.targetMinor),
        );
        await expect(page.locator('progress')).toHaveAttribute(
          'value',
          String(Math.min(progress.received, g.targetMinor)),
        );
        await expect(page.locator('.funding-source')).toBeVisible();
        if (progress.source === 'boosty')
          await expect(page.locator('.funding-source')).toContainText('Boosty');
      } else {
        await expect(page.locator('progress')).toHaveCount(0);
        await expect(page.locator('.funding-source')).toBeVisible();
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  });
}
