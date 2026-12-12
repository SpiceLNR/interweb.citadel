import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const data = (name: string) =>
  JSON.parse(readFileSync('content/public/' + name + '.json', 'utf8'));
const authors = data('people').filter(
  (p: { supportUrl?: string }) => p.supportUrl,
);
const projects: { slug: string; featured: boolean; created?: string }[] =
  data('projects');
const demo = process.env.VITE_DEMO_AUTHORS === 'true';
for (const [lang, label] of Object.entries({
  en: 'Support',
  ru: 'Поддержать',
  uk: 'Підтримати',
})) {
  test(lang + ' | home, support and Chronicle', async ({ page }) => {
    const prefix = lang === 'en' ? './' : './' + lang + '/';
    await page.goto(prefix);
    await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const cards = page.locator('#author-cards ul:not(.copy)');
    await expect(cards.locator('li')).toHaveCount(
      demo ? Math.max(7, authors.length) : authors.length,
    );
    await expect(cards.locator('button:disabled')).toHaveCount(
      demo ? Math.max(0, 7 - authors.length) : 0,
    );
    await expect(
      cards.locator('a.btn[href="https://boosty.to/int3rw3b"]'),
    ).toHaveText(label);
    const layout = await page.evaluate(() => {
      const rose = document
        .querySelector('.hero-photo')!
        .getBoundingClientRect();
      const gaps = Array.from(document.querySelectorAll('.arc .disc'), (el) => {
        const b = el.getBoundingClientRect();
        return (
          Math.hypot(
            b.x + b.width / 2 - rose.x - rose.width / 2,
            b.y + b.height / 2 - rose.y - rose.height / 2,
          ) -
          rose.width / 2 -
          b.width / 2 -
          9
        );
      });
      const intro = document
        .querySelector('.support-heading')!
        .getBoundingClientRect();
      const strip = document
        .querySelector('#author-cards')!
        .getBoundingClientRect();
      return {
        gaps,
        separate: strip.left >= intro.right || strip.top >= intro.bottom,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    expect(layout.overflow).toBeLessThanOrEqual(0);
    expect(layout.separate).toBe(true);
    expect(layout.gaps).toHaveLength(5);
    for (const gap of layout.gaps) expect(Math.abs(gap - 10)).toBeLessThan(2);
    for (const project of projects.filter((p) => p.created && p.featured)) {
      const card = page.locator(
        '.folio-records .story.plate-frame[href$="/projects/' +
          project.slug +
          '/"]',
      );
      await expect(card).toHaveCount(1);
      await card.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          card
            .locator('.cover img')
            .evaluate((img: HTMLImageElement) => img.naturalWidth),
        )
        .toBeGreaterThan(0);
    }
    await page.locator('.folio-records .section-link').click();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page).toHaveURL(
      new URL(prefix + 'chronicle/', test.info().project.use.baseURL).href,
    );
    for (const project of projects.filter((p) => p.created)) {
      await expect(
        page.locator(
          '.story.plate-frame[href$="/projects/' + project.slug + '/"]',
        ),
      ).toHaveCount(1);
    }
  });
}
