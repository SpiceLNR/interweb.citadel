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

test('author strip pauses, scrolls and resumes from the current position', async ({
  page,
  isMobile,
  browserName,
}) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const rail = page.locator('#author-cards');
  const track = rail.locator('.author-track');
  await rail.scrollIntoViewIfNeeded();
  const pause = page.getByRole('button', { name: 'Pause author animation' });
  if (
    !(await rail.evaluate(
      (el) =>
        el.querySelector('ul')!.children.length > 1 &&
        el.querySelector('ul')!.scrollWidth > el.clientWidth,
    ))
  ) {
    await expect(pause).toHaveCount(0);
    return;
  }
  await expect(pause).toBeVisible();
  await expect
    .poll(() => track.evaluate((el) => el.getAnimations().length))
    .toBe(1);
  if (!isMobile) {
    await rail.hover();
    await expect
      .poll(() => track.evaluate((el) => el.getAnimations()[0].playState))
      .toBe('paused');
    const start = await track.evaluate(
      (el) => el.getAnimations()[0].currentTime,
    );
    await page.waitForTimeout(120);
    expect(
      await track.evaluate((el) => el.getAnimations()[0].currentTime),
    ).toEqual(start);
    await page.mouse.move(0, 0);
    await expect
      .poll(() => track.evaluate((el) => el.getAnimations()[0].playState))
      .toBe('running');
  }
  const before = await track.evaluate(async (el) => {
    const animation = el.getAnimations()[0];
    animation.pause();
    await animation.ready;
    animation.currentTime =
      Number(animation.effect!.getTiming().duration) - 1000;
    return (
      el.querySelector('ul.copy li')!.getBoundingClientRect().left -
      el.parentElement!.getBoundingClientRect().left
    );
  });
  await pause.click();
  const resume = page.getByRole('button', { name: 'Resume author animation' });
  await expect(resume).toBeVisible();
  await expect(rail).not.toHaveClass(/moving/);
  await expect(rail).toHaveCSS('overflow-x', 'auto');
  const after = await rail
    .locator('ul.copy li')
    .first()
    .evaluate(
      (el) =>
        el.getBoundingClientRect().left -
        el.closest('#author-cards')!.getBoundingClientRect().left,
    );
  expect(Math.abs(before - after)).toBeLessThan(2);
  const scroll = await rail.evaluate((el) => {
    el.scrollLeft += 80;
    return {
      left: el.scrollLeft,
      width: el.querySelector('ul')!.getBoundingClientRect().width,
    };
  });
  await resume.click();
  await expect(rail).toHaveClass(/moving/);
  await expect
    .poll(() => track.evaluate((el) => el.getAnimations().length))
    .toBe(1);
  const offset = await track.evaluate(
    (el) => (Number(el.getAnimations()[0].currentTime) * 34) / 1000,
  );
  expect(Math.abs(offset - (scroll.left % scroll.width))).toBeLessThan(15);
  if (isMobile) {
    const box = (await rail.boundingBox())!;
    const x = box.x + box.width * 0.8;
    const y = box.y + box.height / 2;
    const initial = await track.evaluate(
      (el) =>
        ((Number(el.getAnimations()[0].currentTime) * 34) / 1000) %
        el.querySelector('ul')!.getBoundingClientRect().width,
    );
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
        .toBeGreaterThan(initial + 20);
      await session.detach();
    } else {
      // WebKit's touch API supports tapping, with native scroll checked separately.
      await page.touchscreen.tap(x, y);
    }
    await expect(resume).toBeVisible();
    await expect(rail).not.toHaveClass(/moving/);
  }
  if (!isMobile) {
    await page.keyboard.press('Tab');
    const authorLink = rail.locator('ul:not(.copy) .author-name').first();
    await authorLink.focus();
    await expect(resume).toBeVisible();
    await expect(authorLink).toBeFocused();
    await expect(rail).not.toHaveClass(/moving/);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect
    .poll(() => track.evaluate((el) => el.getAnimations().length))
    .toBe(0);
  await expect(rail.locator('ul.copy')).toHaveCount(0);
  await expect(rail).toHaveCSS('overflow-x', 'auto');
});

test('reduced-motion users can deliberately enable author animation', async ({
  page,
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
  const start = page.getByRole('button', { name: 'Start author animation' });
  await expect(start).toBeVisible();
  await expect(rail).not.toHaveClass(/moving/);
  expect(await track.evaluate((el) => el.getAnimations().length)).toBe(0);
  await start.click();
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
  await page.reload();
  await expect(rail).toHaveClass(/moving/);
  await page.getByRole('button', { name: 'Pause author animation' }).click();
  await expect(
    page.getByRole('button', { name: 'Resume author animation' }),
  ).toBeVisible();
  await expect(rail).not.toHaveClass(/moving/);
  await expect
    .poll(() => track.evaluate((el) => el.getAnimations().length))
    .toBe(0);
  await page.reload();
  await expect(start).toBeVisible();
  await expect(rail).not.toHaveClass(/moving/);
});
