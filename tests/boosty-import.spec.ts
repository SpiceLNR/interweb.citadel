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
  await page.locator('#private-approval').check();
  await page.locator('#private-prepare').click();
  const empty = JSON.parse(await page.locator('#private-json').inputValue());
  expect(empty.coverage).toBe('complete');
  expect(empty.entries).toEqual([]);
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
  await page
    .getByLabel('Участник также согласен на публикацию общей суммы')
    .check();
  await page
    .getByLabel(
      'Код объединения аккаунтов (необязательно, только после проверки)',
    )
    .fill('approved-id');
  await page.locator('#private-approval').check();
  await page.locator('#private-prepare').click();
  const privateJson = JSON.parse(
    await page.locator('#private-json').inputValue(),
  );
  expect(privateJson.entries).toEqual([
    {
      displayName: 'Public Test',
      amountMinor: 5000,
      publishAmount: true,
      identityKey: 'approved-id',
    },
  ]);
  expect(JSON.stringify(privateJson)).not.toMatch(
    /qa@example|Private Test|email/,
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
  await expect(page.locator('#private-output')).toBeHidden();
  await expect(page.locator('#private-json')).toHaveValue('');
  await expect(page.locator('#candidates')).toHaveText('');
});
