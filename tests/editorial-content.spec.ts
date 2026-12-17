import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { catalog } from '../src/lib/schemas/content';
import { finance } from '../src/lib/schemas/finance';

const read = (name: string) =>
  JSON.parse(readFileSync('content/public/' + name + '.json', 'utf8'));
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
    ].map((name) => [name, read(name)]),
  ),
);
const accounts = finance.parse(read('finance'));
const demo = process.env.VITE_DEMO_AUTHORS === 'true';

for (const locale of ['en', 'ru', 'uk'] as const) {
  test(`actual edited content (${locale})`, async ({ page }) => {
    test.setTimeout(120000);
    const prefix = locale === 'en' ? './' : './' + locale + '/';
    await page.goto(prefix);
    await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
    const messages = JSON.parse(
      readFileSync('messages/' + locale + '.json', 'utf8'),
    );
    await expect(page.locator('.hero-type .eyebrow')).toHaveText(
      messages.studio,
    );
    const authors = d.people.filter((p) =>
      p.personaStatus
        ? p.personaStatus === 'character' &&
          p.showPersonaOnHome &&
          p.personaSupport !== 'off'
        : p.supportUrl,
    );
    const cards = page.locator('#author-cards ul:not(.copy) .author-card');
    await expect(cards).toHaveCount(
      demo && authors.length ? Math.max(7, authors.length) : authors.length,
    );
    for (const [i, author] of authors.entries()) {
      await expect(cards.nth(i).locator('.author-name')).toHaveAttribute(
        'href',
        new RegExp('/network/people/' + author.slug + '/$'),
      );
      const button = cards.nth(i).locator('a.btn');
      const mode = author.personaSupport;
      if (author.personaStatus && (!mode || mode === 'studio')) {
        await expect(button).toHaveText(messages.support_short);
        await expect(button).toHaveAttribute(
          'href',
          new RegExp(
            (locale === 'en' ? '' : '/' + locale) + '/treasury/#support$',
          ),
        );
      } else {
        const recipient = author.publicCredits.find((c) => c.role === mode);
        const url =
          author.supportUrl ??
          d.people.find((p) => p.id === recipient?.personId)?.supportUrl;
        await expect(button).toHaveAttribute('href', url!);
      }
    }
    const medallions = page.locator('.arc .disc');
    const kinds = [
      'patreon',
      'boosty',
      'youtube',
      'telegram',
      'twitch',
      'donationalerts',
      'donate-stream',
    ];
    await expect(medallions).toHaveCount(kinds.length);
    for (const [i, kind] of kinds.entries()) {
      const expected = d.platforms
        .filter(
          (p) =>
            p.kind === kind &&
            p.owner.type === 'studio' &&
            !p.demo &&
            !p.closed &&
            p.url,
        )
        .at(-1);
      if (expected)
        await expect(medallions.nth(i)).toHaveAttribute('href', expected.url!);
      else await expect(medallions.nth(i)).toHaveAttribute('type', 'button');
    }
    for (const section of [
      'chronicle',
      'projects',
      'network',
      'treasury',
      'archives',
    ]) {
      await page.goto(prefix + section + '/');
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('h1')).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    const paths = [
      ...d.projects.map((p) => 'projects/' + p.slug + '/'),
      ...d.publications.map((p) => 'chronicle/' + p.slug + '/'),
      ...d.people.map((p) => 'network/people/' + p.slug + '/'),
      ...d.events.map((p) => 'archives/events/' + p.slug + '/'),
      ...accounts.goals.map((p) => 'treasury/' + p.slug + '/'),
    ];
    // All detail pages are also checked by check-static.mjs; hydrate a bounded sample here.
    for (const path of paths.slice(0, 12)) {
      const response = await page.goto(prefix + path);
      expect(response?.ok(), path).toBe(true);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute(
        'data-hydrated',
        'true',
      );
    }
  });
}
