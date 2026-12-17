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
      await expect(left.locator('.ranks li:last-child')).toHaveCSS(
        'border-bottom-color',
        'rgba(0, 0, 0, 0)',
      );
      await expect(right.locator('.ranks li:last-child')).toHaveCSS(
        'border-bottom-color',
        'rgba(0, 0, 0, 0)',
      );
      await expect(left.locator('.sources')).toHaveText('Boosty · Patreon');
      await expect(right.locator('.sources')).toHaveText(
        'DonationAlerts · Donate.Stream',
      );
      if (demo) {
        await expect(left.locator('.occupied')).toHaveCount(5);
        await expect(right.locator('.occupied .amount')).toHaveCount(5);
        await expect(left).toHaveAttribute('data-demo-honours', 'true');
        await expect(right).toHaveAttribute('data-demo-honours', 'true');
        await expect(hero.locator('.honour .empty-note')).toHaveCount(0);
        await expect(right.locator('.occupied .amount').first()).toContainText(
          '₽',
        );
      } else {
        await expect(left.locator('.ranks')).toHaveAttribute(
          'aria-hidden',
          'true',
        );
        await expect(left.locator('.occupied')).toHaveCount(0);
        await expect(right.locator('.occupied')).toHaveCount(0);
        await expect(hero.locator('.honour .empty-note')).toHaveCount(0);
      }
      const geometry = await page.evaluate(() => {
        const box = (s: string) =>
          document.querySelector(s)!.getBoundingClientRect();
        const a = box('.honour-left'),
          b = box('.honour-right'),
          r = box('.hero-photo'),
          h = box('.hero'),
          intro = box('.hero-inner'),
          directions = box('#directions'),
          leftGlass = box('.honour-left .glass'),
          rightGlass = box('.honour-right .glass'),
          leftTail = box('.honour-left .glass-tail'),
          rightTail = box('.honour-right .glass-tail'),
          leftFifth = box('.honour-left .ranks li:last-child'),
          rightFifth = box('.honour-right .ranks li:last-child');
        return {
          desktop: innerWidth > 1000,
          left: a.right,
          right: b.left,
          roseL: r.left,
          roseR: r.right,
          leftTop: leftGlass.top,
          rightTop: rightGlass.top,
          leftGap:
            directions.top - (leftGlass.top + (leftGlass.height * 460) / 470),
          rightGap:
            directions.top - (rightGlass.top + (rightGlass.height * 460) / 470),
          leftTailEnd: h.bottom - leftTail.bottom,
          rightTailEnd: h.bottom - rightTail.bottom,
          tailHidden: leftTail.height === 0 && rightTail.height === 0,
          leftFifthGap: directions.top - leftFifth.bottom,
          rightFifthGap: directions.top - rightFifth.bottom,
          introTop: intro.top,
          introBottom: intro.bottom,
          leftBottom: leftGlass.bottom,
          rightBottom: rightGlass.bottom,
          directionsTop: directions.top,
          directionsBottom: directions.bottom,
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
        expect(geometry.leftGap).toBeGreaterThanOrEqual(-8);
        expect(geometry.rightGap).toBeGreaterThanOrEqual(-8);
        expect(geometry.leftGap).toBeLessThanOrEqual(4);
        expect(geometry.rightGap).toBeLessThanOrEqual(4);
        expect(geometry.leftFifthGap).toBeGreaterThanOrEqual(11);
        expect(geometry.rightFifthGap).toBeGreaterThanOrEqual(11);
        expect(geometry.leftFifthGap).toBeLessThanOrEqual(14);
        expect(geometry.rightFifthGap).toBeLessThanOrEqual(14);
        expect(Math.abs(geometry.leftTailEnd)).toBeLessThanOrEqual(2);
        expect(Math.abs(geometry.rightTailEnd)).toBeLessThanOrEqual(2);
        // A wrapped central title must not leave an empty area below rank V.
        await page.addStyleTag({ content: '.hero h1 em { display: block; }' });
        for (const panel of [left, right]) {
          const fifth = await panel
            .locator('.ranks li:last-child')
            .boundingBox();
          const directions = await hero.locator('#directions').boundingBox();
          expect(fifth).not.toBeNull();
          expect(directions).not.toBeNull();
          const gap = directions!.y - fifth!.y - fifth!.height;
          expect(gap).toBeGreaterThanOrEqual(11);
          expect(gap).toBeLessThanOrEqual(14);
        }
      } else {
        expect(geometry.tailHidden).toBe(true);
        if (!demo) {
          const gaps = await hero
            .locator('.honour')
            .evaluateAll((panels) =>
              panels.map(
                (panel) =>
                  panel.querySelector('.ranks')!.getBoundingClientRect().top -
                  panel.querySelector('.period')!.getBoundingClientRect()
                    .bottom,
              ),
            );
          expect(gaps).toHaveLength(2);
          for (const gap of gaps) {
            expect(gap).toBeGreaterThanOrEqual(0);
            expect(gap).toBeLessThanOrEqual(8);
          }
        }
        expect(geometry.directionsTop).toBeGreaterThanOrEqual(
          geometry.introBottom,
        );
        expect(geometry.leftBottom).toBeLessThanOrEqual(geometry.introTop + 1);
        expect(geometry.rightBottom).toBeLessThanOrEqual(geometry.introTop + 1);
        await expect(hero.locator('.hero-rose')).toBeHidden();
        await expect(hero.locator('.honour-reveal')).toBeVisible();
      }
    },
  );
}

const anchors = async (page: import('@playwright/test').Page) =>
  page.evaluate(() =>
    ['.hero-inner', '.hero-type h1', '.hero-type time', '#directions'].map(
      (s) => {
        const r = document.querySelector(s)!.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height];
      },
    ),
  );

for (const locale of ['en', 'ru', 'uk'] as const) {
  test(`mobile shutters open on click and each 10-second timer (${locale})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    await page.goto(locale === 'en' ? './' : './' + locale + '/');
    await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
    await page.evaluate(() => document.fonts.ready);
    const gallery = page.locator('.hero-gallery');
    const patrons = page.locator('#honour-panel-patrons');
    const donors = page.locator('#honour-panel-donors');
    const rose = page.locator('.hero-rose');
    const gate = page.locator('.honour-reveal');
    const butterfly = page.locator('.rose-control');
    await expect(gallery).toHaveAttribute('data-honours-state', 'rankings');
    await expect(patrons).toBeVisible();
    await expect(donors).toBeVisible();
    await expect(rose).toBeHidden();
    await expect(patrons.locator('.ranks li')).toHaveCount(5);
    await expect(donors.locator('.ranks li')).toHaveCount(5);
    const before = await anchors(page);
    await page.clock.fastForward(8000);
    await expect(gallery).toHaveAttribute('data-honours-state', 'rankings');
    await page.clock.fastForward(2000);
    await expect(gallery).toHaveAttribute('data-honours-state', 'rose');
    await expect(rose).toBeVisible();
    await expect(patrons).toBeHidden();
    await expect(donors).toBeHidden();
    await expect(page.locator('.arc .disc').first()).toBeVisible();
    expect(await anchors(page)).toEqual(before);
    await butterfly.click();
    await expect(gallery).toHaveAttribute('data-honours-state', 'rankings');
    await page.clock.fastForward(8000);
    await expect(gallery).toHaveAttribute('data-honours-state', 'rankings');
    await page.clock.fastForward(2000);
    await expect(gallery).toHaveAttribute('data-honours-state', 'rose');
    await butterfly.focus();
    await page.keyboard.press('Enter');
    await expect(gate).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(butterfly).toBeFocused();
    expect(await anchors(page)).toEqual(before);
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(gate).toBeHidden();
    await expect(butterfly).toBeHidden();
    await expect(rose).toBeVisible();
    await expect(patrons).toBeVisible();
    await expect(donors).toBeVisible();
  });
}

test('both shutters slide in opposite directions without moving the title or sections', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./ru/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  await page.evaluate(() => document.fonts.ready);
  const left = page.locator('.honour-left');
  const right = page.locator('.honour-right');
  const before = await anchors(page);
  const l = (await left.boundingBox())!.x;
  const r = (await right.boundingBox())!.x;
  await page.locator('.honour-reveal').click();
  await expect
    .poll(async () => (await left.boundingBox())?.x ?? -1000)
    .toBeLessThan(l - 10);
  await expect
    .poll(async () => (await right.boundingBox())?.x ?? 1000)
    .toBeGreaterThan(r + 10);
  await expect(left).toBeHidden();
  await expect(right).toBeHidden();
  await expect(page.locator('.hero-rose')).toBeVisible();
  expect(await anchors(page)).toEqual(before);
  await page.locator('.rose-control').click();
  await expect(left).toBeVisible();
  await expect(right).toBeVisible();
  await expect
    .poll(async () => Math.abs((await left.boundingBox())!.x - l))
    .toBeLessThan(1);
  expect(await anchors(page)).toEqual(before);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
