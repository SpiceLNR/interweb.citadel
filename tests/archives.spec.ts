import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { catalog } from '../src/lib/schemas/content';
import { translated } from '../src/lib/i18n/content';
const read = (n: string) =>
  JSON.parse(readFileSync('content/public/' + n + '.json', 'utf8'));
const d = catalog.parse(
  Object.fromEntries(
    [
      'projects',
      'publications',
      'events',
      'people',
      'directions',
      'media',
      'platforms',
      'taxonomy',
    ].map((n) => [n, read(n)]),
  ),
);
const counts = {
  project: d.projects.filter((p) => !p.demo && p.created).length,
  membership: d.people
    .filter((p) => !p.demo)
    .reduce((n, p) => n + p.history.length, 0),
  event: d.events.filter((p) => !p.demo).length,
  publication: d.publications.filter((p) => !p.demo).length,
};
for (const l of ['en', 'ru', 'uk'] as const) {
  test(
    'archive timeline, filter persistence, search and links (' + l + ')',
    async ({ page }) => {
      const messages = JSON.parse(
        readFileSync('messages/' + l + '.json', 'utf8'),
      );
      const prefix = l === 'en' ? './' : './' + l + '/';
      await page.goto(prefix + 'archives/');
      await expect(page.locator('html')).toHaveAttribute(
        'data-hydrated',
        'true',
      );
      const records = page.locator('.archive-record');
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      await expect(records).toHaveCount(total);
      const days = await records
        .locator('time')
        .evaluateAll((els) => els.map((el) => el.getAttribute('datetime')));
      expect(days).toEqual([...days].sort().reverse());
      if (!total) return;
      for (const [type, count] of Object.entries(counts)) {
        if (!count) continue;
        const tab = page.getByRole('button', {
          name: messages['archive_' + type],
          exact: true,
        });
        await tab.focus();
        await page.keyboard.press('Enter');
        await expect(tab).toHaveAttribute('aria-pressed', 'true');
        await expect(records).toHaveCount(count);
        await expect(page).toHaveURL(new RegExp('archive_type=' + type));
        await page.reload();
        await expect(records).toHaveCount(count);
      }
      await page
        .getByRole('button', { name: messages.reset, exact: true })
        .click();
      await expect(records).toHaveCount(total);
      await page.getByRole('searchbox').fill('no-record-qa-000000');
      await expect(records).toHaveCount(0);
      await page.getByRole('searchbox').fill('');
      await expect(records).toHaveCount(total);
      await page
        .getByRole('button', { name: messages.filters, exact: true })
        .click();
      await page
        .getByRole('combobox', { name: messages.year, exact: true })
        .selectOption(days[0]!.slice(0, 4));
      await expect(records).toHaveCount(
        days.filter((day) => day!.startsWith(days[0]!.slice(0, 4))).length,
      );
      await page.getByLabel(messages.from, { exact: true }).fill(days[0]!);
      await expect(records).toHaveCount(
        days.filter((day) => day === days[0]).length,
      );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const href = await records.first().getAttribute('href');
      await records.first().click();
      await expect(page).toHaveURL(new URL(href!, page.url()).href);
      await expect(page.locator('h1')).toBeVisible();
      for (const e of d.events.filter((e) => !e.demo)) {
        await page.goto(prefix + 'archives/events/' + e.slug + '/');
        for (const paragraph of translated(e.translations, l, e.originalLocale)
          .body ?? [])
          await expect(
            page.locator('.bodycopy').filter({ hasText: paragraph }),
          ).toBeVisible();
        for (const p of d.projects.filter((p) => e.projectIds.includes(p.id))) {
          await expect(
            page.locator('.record-row[href$="/projects/' + p.slug + '/"]'),
          ).toBeVisible();
          await page.goto(prefix + 'projects/' + p.slug + '/');
          await expect(
            page.locator(
              '.record-row[href$="/archives/events/' + e.slug + '/"]',
            ),
          ).toBeVisible();
          await page.goto(prefix + 'archives/events/' + e.slug + '/');
        }
      }
    },
  );
}
