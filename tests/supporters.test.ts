import { expect, it } from 'vitest';
import { publicNames } from '../src/lib/supporters';
it('keeps spaces, distinct case, emoji and first appearance', () => {
  expect(publicNames(' Luna ,  Добрый Котёнок,\nLuna,, luna, 🦋,')).toEqual([
    'Luna',
    'Добрый Котёнок',
    'luna',
    '🦋',
  ]);
});
it('ignores an empty CMS field', () => {
  for (const v of [undefined, null, '', ', ,\n'])
    expect(publicNames(v)).toEqual([]);
});
