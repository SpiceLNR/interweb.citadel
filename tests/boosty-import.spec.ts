import { test, expect } from '@playwright/test';
import { columns } from '../static/tools/boosty-import/parser.mjs';
const header = columns.join(';');
const sample = [
  '2026-12-12',
  'qa-support',
  'Private Test',
  'qa@example.invalid',
  '50',
  '40',
  '',
  '',
  '',
  '',
  '',
  '',
  '',
  '',
  '',
  '',
].join(';');
test('Boosty isolated importer: empty CSV, explicit mapping, privacy and reset', async ({
  page,
}) => {
  const requests: string[] = [];
  await page.goto('./tools/boosty-import/');
  page.on('request', (req) => requests.push(req.url()));
  const input = page.locator('#file');
  await input.setInputFiles({
    name: 'stat-all.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('\uFEFF' + header + '\n'),
  });
  await expect(page.locator('#status')).toContainText('0 операций');
  await expect(page.locator('#mapping')).toBeHidden();
  await input.setInputFiles({
    name: 'stat-all.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(header + '\n' + sample),
  });
  await expect(page.locator('#mapping')).toBeVisible();
  await page.locator('#calculate').click();
  await expect(page.locator('#calc-status')).toContainText('подтвердите');
  await page.locator('#amount').selectOption('money');
  await page.locator('#types select').selectOption('add');
  await page.locator('#confirmed').check();
  await page.locator('#calculate').click();
  await expect(page.locator('#results')).toBeVisible();
  await page.getByLabel('Разрешённый публичный псевдоним').fill('Public Test');
  await page.getByLabel('Разрешено включить в рейтинг').check();
  await page.locator('#approval').check();
  await page.locator('#prepare').click();
  await expect(page.locator('#output')).toBeVisible();
  const json = JSON.parse(await page.locator('#json').inputValue());
  expect(json.entries).toEqual([{ rank: 1, displayName: 'Public Test' }]);
  expect(JSON.stringify(json)).not.toMatch(
    /qa@example|Private Test|amount|email/,
  );
  expect(requests).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.locator('#clear').click();
  await expect(page.locator('#output')).toBeHidden();
  await expect(page.locator('#json')).toHaveValue('');
  await expect(page.locator('#candidates')).toHaveText('');
});
