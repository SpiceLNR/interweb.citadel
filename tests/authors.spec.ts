import { test, expect } from '@playwright/test';

test('author strip has fixed speed and a seamless join', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const rail = page.locator('#author-cards');
  const track = rail.locator('.author-track');
  if (
    !(await rail.evaluate(
      (el) =>
        el.querySelector('ul')!.children.length > 1 &&
        el.querySelector('ul')!.scrollWidth > el.clientWidth,
    ))
  ) {
    await expect(rail).not.toHaveClass(/moving/);
    expect(await track.evaluate((el) => el.getAnimations().length)).toBe(0);
    return;
  }
  await expect(rail).toHaveClass(/moving/);
  await expect
    .poll(() => track.evaluate((el) => el.getAnimations().length))
    .toBe(1);
  const result = await track.evaluate(async (el) => {
    const animation = el.getAnimations()[0];
    const length = el.querySelector('ul')!.getBoundingClientRect().width;
    const duration = Number(animation.effect!.getTiming().duration);
    animation.pause();
    await animation.ready;
    animation.currentTime = 100;
    const start = el.getBoundingClientRect().left;
    animation.currentTime = 1100;
    const after = el.getBoundingClientRect().left;
    animation.currentTime = duration - 10;
    const beforeJoin = el
      .querySelector('ul.copy li')!
      .getBoundingClientRect().left;
    animation.currentTime = duration + 10;
    const afterJoin = el
      .querySelector('ul:not(.copy) li')!
      .getBoundingClientRect().left;
    return {
      speed: length / (duration / 1000),
      movement: start - after,
      join: beforeJoin - afterJoin,
    };
  });
  expect(result.speed).toBeCloseTo(34, 2);
  expect(result.movement).toBeCloseTo(34, 1);
  expect(Math.abs(result.join)).toBeLessThan(1.5);
  await expect(rail.locator('ul.copy')).toHaveAttribute('aria-hidden', 'true');
  await expect(rail.locator('ul.copy a').first()).toHaveAttribute(
    'tabindex',
    '-1',
  );
});

test('author strip shows the scrollbar on interaction and resumes from the same position', async ({
  page,
  isMobile,
  browserName,
}) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const rail = page.locator('#author-cards');
  const track = rail.locator('.author-track');
  await rail.scrollIntoViewIfNeeded();
  await expect(page.locator('.author-playback')).toHaveCount(0);
  if (
    !(await rail.evaluate(
      (el) =>
        el.querySelector('ul')!.children.length > 1 &&
        el.querySelector('ul')!.scrollWidth > el.clientWidth,
    ))
  ) {
    await expect(rail).not.toHaveClass(/moving/);
    return;
  }
  await expect(rail).toHaveClass(/moving/);
  await expect(rail).not.toHaveClass(/show-scrollbar/);
  await expect
    .poll(() => track.evaluate((el) => el.getAnimations().length))
    .toBe(1);
  await track.evaluate(async (el) => {
    const animation = el.getAnimations()[0];
    animation.pause();
    await animation.ready;
    animation.currentTime =
      Number(animation.effect!.getTiming().duration) - 1000;
  });
  const expectSingleList = async () => {
    await expect(rail.locator('ul.copy')).toHaveCount(0);
    const extra = await rail.evaluate(
      (el) => el.scrollWidth - el.querySelector('ul')!.offsetWidth,
    );
    expect(Math.abs(extra)).toBeLessThanOrEqual(1);
  };
  if (!isMobile) {
    await rail.hover();
    await expect(rail).not.toHaveClass(/moving/);
    await expect(rail).toHaveClass(/show-scrollbar/);
    await expectSingleList();
    expect(await rail.evaluate((el) => el.scrollLeft)).toBe(0);
    const scroll = await rail.evaluate((el) => {
      el.scrollLeft += 80;
      return {
        left: el.scrollLeft,
        width: el.querySelector('ul')!.getBoundingClientRect().width,
      };
    });
    await page.mouse.move(0, 0);
    await expect(rail).toHaveClass(/moving/);
    await expect(rail).not.toHaveClass(/show-scrollbar/);
    await expect
      .poll(() => track.evaluate((el) => el.getAnimations().length))
      .toBe(1);
    const offset = await track.evaluate(
      (el) => (Number(el.getAnimations()[0].currentTime) * 34) / 1000,
    );
    expect(Math.abs(offset - (scroll.left % scroll.width))).toBeLessThan(15);
  } else {
    const box = (await rail.boundingBox())!;
    const x = box.x + box.width * 0.8;
    const y = box.y + 5;
    if (browserName === 'chromium') {
      const session = await page.context().newCDPSession(page);
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y }],
      });
      for (let i = 1; i <= 6; i++) {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: x - (box.width * 0.55 * i) / 6, y }],
        });
        await page.waitForTimeout(25);
      }
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
      await expect
        .poll(() => rail.evaluate((el) => el.scrollLeft))
        .toBeGreaterThan(20);
      await session.detach();
    } else {
      await page.touchscreen.tap(x, y);
    }
    await expect(rail).not.toHaveClass(/moving/);
    await expect(rail).toHaveClass(/show-scrollbar/);
    await expectSingleList();
    await expect(rail).toHaveClass(/moving/, { timeout: 12000 });
    await expect(rail.locator('ul.copy')).toHaveCount(1);
    await expect(rail).not.toHaveClass(/show-scrollbar/);
  }
});

test('author strip autoplays with reduced motion and can be stopped by keyboard', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const rail = page.locator('#author-cards');
  const track = rail.locator('.author-track');
  if (
    !(await rail.evaluate(
      (el) =>
        el.querySelector('ul')!.children.length > 1 &&
        el.querySelector('ul')!.scrollWidth > el.clientWidth,
    ))
  ) {
    await expect(rail).not.toHaveClass(/moving/);
    expect(await track.evaluate((el) => el.getAnimations().length)).toBe(0);
    return;
  }
  await expect(rail).toHaveClass(/moving/);
  await expect
    .poll(() => track.evaluate((el) => el.getAnimations().length))
    .toBe(1);
  const before = await track.evaluate((el) => el.getBoundingClientRect().left);
  await expect
    .poll(() => track.evaluate((el) => el.getBoundingClientRect().left))
    .toBeLessThan(before - 2);
  expect(
    await page.evaluate(
      () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    ),
  ).toBe(true);
  if (!isMobile) {
    await page.keyboard.press('Tab');
    await rail.focus();
    await expect(rail).toBeFocused();
    await expect(rail).not.toHaveClass(/moving/);
    await expect(rail.locator('ul.copy')).toHaveCount(0);
    await page.keyboard.press('Space');
    await page.locator('.brand').first().focus();
    await expect(rail).not.toHaveClass(/moving/);
    await expect(rail).not.toHaveClass(/show-scrollbar/);
    await rail.focus();
    await page.keyboard.press('Space');
    await page.locator('.brand').first().focus();
    await expect(rail).toHaveClass(/moving/);
  }
});

test('a fast swipe stays manual until the finger lifts, including a pause at the edge', async ({
  page,
  browserName,
  isMobile,
}) => {
  test.skip(!isMobile || browserName !== 'chromium');
  await page.goto('./ru/');
  const rail = page.locator('#author-cards');
  await rail.scrollIntoViewIfNeeded();
  if ((await rail.locator('ul:first-child li').count()) < 2) return;
  await expect(rail).toHaveClass(/moving/);
  const button = rail.locator('ul:first-child a.btn').first();
  const box = (await button.boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const move = (dx: number) =>
    session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x + dx, y }],
    });
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y }],
  });
  for (const dx of [-32, -80, -130]) await move(dx);
  await expect
    .poll(() => rail.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(40);
  await page.waitForTimeout(1800);
  await expect(rail).not.toHaveClass(/moving/, { timeout: 300 });
  await expect(rail.locator('ul.copy')).toHaveCount(0);
  const position = await rail.evaluate((el) => el.scrollLeft);
  for (const dx of [-90, -50, -10]) await move(dx);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
  await session.detach();
  await expect
    .poll(() => rail.evaluate((el) => el.scrollLeft))
    .toBeLessThan(position - 20);
  await expect(rail).toHaveClass(/moving/);
});
