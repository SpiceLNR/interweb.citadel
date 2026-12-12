import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { catalog } from '../src/lib/schemas/content';
import { memberRole, projectRoles } from '../src/lib/features/community';
import { translated } from '../src/lib/i18n/content';

const read = (name: string) =>
  JSON.parse(readFileSync('content/public/' + name + '.json', 'utf8'));
const data = catalog.parse(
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
    ].map((name) => [name, read(name)]),
  ),
);
for (const locale of ['en', 'ru', 'uk'] as const) {
  test(`community directory, roles and personal pages (${locale})`, async ({
    page,
  }) => {
    const prefix = locale === 'en' ? './' : './' + locale + '/';
    const messages = JSON.parse(
      readFileSync('messages/' + locale + '.json', 'utf8'),
    );
    await page.goto(prefix + 'network/');
    await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
    await expect(page.locator('a.person')).toHaveCount(data.people.length);
    if (!data.people.length) return;
    const first = data.people[0];
    const role = memberRole(first.history);
    await page.locator('.browse-bar button').click();
    await page.locator('.filter-panel select').selectOption(role);
    const expected = data.people.filter(
      (p) => memberRole(p.history) === role,
    ).length;
    await expect(page.locator('a.person')).toHaveCount(expected);
    await expect(page).toHaveURL(new RegExp('role=' + role));
    await page.reload();
    await expect(page.locator('a.person')).toHaveCount(expected);
    await page
      .locator('a.person[href$="/network/people/' + first.slug + '/"]')
      .click();
    await expect(page.locator('h1')).toHaveText(
      translated(first.translations, locale, first.originalLocale).title,
    );
    await expect(page.locator('.page-heading .eyebrow')).toContainText(
      messages[role],
    );
    const bio =
      translated(first.translations, locale, first.originalLocale).body ?? [];
    for (const p of bio)
      await expect(
        page.locator('.bodycopy').filter({ hasText: p }),
      ).toBeVisible();
    for (const project of data.projects.filter(
      (p) => projectRoles(p, first.id).length,
    )) {
      const row = page.locator(
        '.record-row[href$="/projects/' + project.slug + '/"]',
      );
      for (const relation of projectRoles(project, first.id))
        await expect(row.locator('.relationship')).toContainText(
          messages[relation],
        );
    }
    if (first.supportUrl)
      await expect(page.locator('.page-heading a.btn.primary')).toHaveAttribute(
        'href',
        first.supportUrl,
      );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
