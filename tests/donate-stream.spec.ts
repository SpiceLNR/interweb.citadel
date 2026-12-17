import { test, expect } from '@playwright/test';
import {
  renderedWidgetRows,
  rankRows,
} from '../scripts/donate-stream-widget.mjs';

const letters = (value: string) =>
  [...value].map((c) => '<span class="anim-letter">' + c + '</span>').join('');
const row = (name: string, amount: string) =>
  '<div><span>' +
  letters(name) +
  '</span><span> — </span><span>' +
  letters(amount) +
  '</span></div>';

test('rendered widget reader: isolated DOM fixture, live addition and removal, unknown layout fails closed', async ({
  page,
}) => {
  await page.setContent('<main></main>');
  expect(await page.evaluate(renderedWidgetRows)).toEqual({
    state: 'empty',
    rows: [],
  });
  await page.setContent(
    '<main>' +
      row('Тест', '100₽') +
      row('QA-Alpha', '250₽') +
      row('QA-Beta', '500₽') +
      '</main>',
  );
  const result = await page.evaluate(renderedWidgetRows);
  expect(result.state).toBe('visible');
  expect(rankRows(result.rows)).toEqual([
    { name: 'QA-Beta', amountMinor: 50000 },
    { name: 'QA-Alpha', amountMinor: 25000 },
  ]);
  await page.setContent('<main>' + row('QA-Alpha', '250₽') + '</main>');
  expect(rankRows((await page.evaluate(renderedWidgetRows)).rows)).toEqual([
    { name: 'QA-Alpha', amountMinor: 25000 },
  ]);
  await page.setContent(
    '<main><div><span>' + letters('unexpected') + '</span></div></main>',
  );
  expect((await page.evaluate(renderedWidgetRows)).state).toBe('unknown');
});
