import { test, expect, type Page } from '@playwright/test';

const routes = [
  '',
  'chronicle/',
  'projects/',
  'projects/soundbimba/',
  'network/',
  'network/people/spicelnr/',
  'treasury/',
  'treasury/boosty-841972/',
  'archives/',
  'directions/development/',
];
const labels = {
  en: { menu: 'Menu', filters: 'Filters', language: 'Language' },
  ru: { menu: 'Меню', filters: 'Фильтры', language: 'Язык' },
  uk: { menu: 'Меню', filters: 'Фільтри', language: 'Мова' },
};

async function magnify(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  await page.evaluate(async () => {
    document.documentElement.style.fontSize = '200%';
    await document.fonts.ready;
  });
  await expect(page.locator('html')).toHaveCSS('font-size', '32px');
}

async function insideViewport(page: Page) {
  const geometry = await page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth - innerWidth;
    const clipped: string[] = [];
    // Check real text ranges, including content clipped by an ancestor.
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const el = node.parentElement;
      if (
        !el ||
        !node.textContent?.trim() ||
        el.closest(
          'script,style,[aria-hidden="true"],.copy,.skip,.author-viewport',
        )
      )
        continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (!rect.width || !rect.height) continue;
        let bad = rect.left < -1 || rect.right > innerWidth + 1;
        for (
          let parent: HTMLElement | null = el;
          parent && parent !== document.body;
          parent = parent.parentElement
        ) {
          const box = parent.getBoundingClientRect();
          if (
            ['clip', 'hidden', 'scroll', 'auto'].includes(
              getComputedStyle(parent).overflowX,
            ) &&
            (rect.left < box.left - 1 || rect.right > box.right + 1)
          )
            bad = true;
        }
        if (bad) {
          clipped.push(node.textContent.trim());
          break;
        }
      }
    }
    return { overflow: Math.max(0, overflow), clipped };
  });
  expect(geometry).toEqual({ overflow: 0, clipped: [] });
}

for (const locale of ['en', 'ru', 'uk'] as const) {
  test(`text reflow 200% (${locale})`, async ({ page, isMobile }) => {
    test.setTimeout(120_000);
    const prefix = locale === 'en' ? './' : `./${locale}/`;
    const widths =
      isMobile || (page.viewportSize()?.width ?? 1280) < 641
        ? [320, 390]
        : [768, 1280];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of routes) {
        await test.step(`${width}px ${route || 'home'}`, async () => {
          await page.goto(prefix + route);
          await magnify(page);
          await insideViewport(page);
          if (route === '') {
            const medallions = page.locator('#directions .window');
            await expect(medallions).toHaveCount(4);
            expect(
              await medallions.evaluateAll((links) =>
                links.every((link) => {
                  const cell = link.getBoundingClientRect();
                  const label = link
                    .querySelector('span')!
                    .getBoundingClientRect();
                  return (
                    label.left >= cell.left - 1 && label.right <= cell.right + 1
                  );
                }),
              ),
            ).toBe(true);
            const author = page
              .locator('#author-cards ul:not(.copy) .author-card')
              .first();
            expect(
              await author.evaluate(
                (el) =>
                  el.getBoundingClientRect().width <=
                  document.querySelector('#author-cards')!.clientWidth + 1,
              ),
            ).toBe(true);
            await expect(author.locator('a.btn')).toBeVisible();
          }
        });
      }
    }
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(prefix);
    await magnify(page);
    const menu = page.getByRole('button', {
      name: labels[locale].menu,
      exact: true,
    });
    await menu.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await insideViewport(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(menu).toBeFocused();
    await page
      .getByRole('button', { name: labels[locale].language, exact: true })
      .click();
    await expect(page.getByRole('menuitem', { name: 'English' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.goto(prefix + 'chronicle/');
    await magnify(page);
    await page
      .getByRole('button', { name: labels[locale].filters, exact: true })
      .click();
    await expect(page.locator('.filter-panel')).toBeVisible();
    await insideViewport(page);
  });
}
