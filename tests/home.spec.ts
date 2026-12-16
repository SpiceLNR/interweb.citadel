import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const data = (name: string) =>
  JSON.parse(readFileSync('content/public/' + name + '.json', 'utf8'));
const authors = data('people').filter(
  (p: {
    supportUrl?: string;
    personaStatus?: string;
    showPersonaOnHome?: boolean;
    personaSupport?: string;
  }) =>
    p.personaStatus
      ? p.personaStatus === 'character' &&
        p.showPersonaOnHome &&
        p.personaSupport !== 'off'
      : p.supportUrl,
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
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (await page.locator('.honour-reveal').isVisible())
      await page.locator('.honour-reveal').click();
    const slogan = {
      en: 'We’re all woven into one web',
      ru: 'Мы все в одной сети',
      uk: 'Ми всі сплетені в одну мережу',
    }[lang];
    await expect(page.locator('.hero-type .eyebrow')).toHaveText(slogan!);
    const cards = page.locator('#author-cards ul:not(.copy)');
    await expect(cards.locator('li')).toHaveCount(
      demo ? Math.max(7, authors.length) : authors.length,
    );
    await expect(cards.locator('button:disabled')).toHaveCount(
      demo ? Math.max(0, 7 - authors.length) : 0,
    );
    await expect(
      cards.locator('a.btn[href="https://boosty.to/int3rw3b"]').first(),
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
    expect(layout.gaps).toHaveLength(7);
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

test('seven official medallions are ordered, symmetric and clear of the rose', async ({
  page,
}) => {
  const channels = [
    ['Patreon', 'https://www.patreon.com/cw/INT3RW3B'],
    ['Boosty', 'https://boosty.to/int3rw3b'],
    ['YouTube', 'https://youtube.com/@INT3RW3B'],
    ['Telegram', 'https://t.me/INT3RW3B'],
    ['Twitch', 'https://twitch.tv/INT3RW3B'],
    ['DonationAlerts', 'https://dalink.to/interweb'],
    ['donate.stream', 'https://donate.stream/interweb'],
  ];
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const links = page.locator('.arc a.disc');
  await expect(links).toHaveCount(7);
  for (const [i, [name, url]] of channels.entries()) {
    await expect(links.nth(i)).toHaveAttribute('aria-label', name);
    await expect(links.nth(i)).toHaveAttribute('href', url);
  }
  await expect(links.nth(5).locator('svg')).toHaveAttribute(
    'viewBox',
    '8 14 176 204',
  );
  await expect(links.nth(5).locator('path')).toHaveAttribute(
    'fill-rule',
    'evenodd',
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [320, 390, 640, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    if (await page.locator('.honour-reveal').isVisible())
      await page.locator('.honour-reveal').click();
    const result = await links.evaluateAll((els) => {
      const hero = document.querySelector('.hero')!.getBoundingClientRect();
      const rose = document
        .querySelector('.hero-photo')!
        .getBoundingClientRect();
      const center = rose.x + rose.width / 2;
      const boxes = els.map((el) => el.getBoundingClientRect());
      const centers = boxes.map((b) => [b.x + b.width / 2, b.y + b.height / 2]);
      return {
        fits: boxes.every(
          (b) => b.left >= hero.left + 1 && b.right <= hero.right - 1,
        ),
        sorted: centers.every((p, i) => i === 0 || p[0] > centers[i - 1][0]),
        symmetric: centers.every(
          (p, i) =>
            Math.abs(p[0] + centers[6 - i][0] - 2 * center) < 1 &&
            Math.abs(p[1] - centers[6 - i][1]) < 1,
        ),
        clearance: boxes.every(
          (b, i) =>
            Math.hypot(
              centers[i][0] - center,
              centers[i][1] - rose.y - rose.height / 2,
            ) -
              rose.width / 2 -
              b.width / 2 -
              9 >=
            8,
        ),
        spacing: boxes.every(
          (b, i) =>
            i === 0 ||
            Math.hypot(
              centers[i][0] - centers[i - 1][0],
              centers[i][1] - centers[i - 1][1],
            ) >=
              (b.width + boxes[i - 1].width) / 2 + 10,
        ),
      };
    });
    expect(result, `medallion geometry at ${width}px`).toEqual({
      fits: true,
      sorted: true,
      symmetric: true,
      clearance: true,
      spacing: true,
    });
  }
});
