import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { catalog } from '../src/lib/schemas/content';
import { finance, ledger } from '../src/lib/schemas/finance';
import { validate } from '../src/lib/server/repositories/validate';

const read = (name: string) =>
  JSON.parse(
    readFileSync('tests/visual/fixtures/public/' + name + '.json', 'utf8'),
  );
const raw = () =>
  Object.fromEntries(
    [
      'projects',
      'publications',
      'events',
      'people',
      'directions',
      'media',
      'platforms',
      'taxonomy',
    ].map((name) => [name, read(name)]),
  );
const base = (id: string) => ({
  id,
  slug: '',
  demo: false,
  originalLocale: 'ru',
  translations: {
    ru: {
      title: 'Тестовый материал',
      summary: 'Только изолированная проверка формы',
      body: null,
    },
    en: { title: '', summary: '', body: [] },
    uk: null,
  },
});

describe('CMS records — isolated form-shaped fixtures', () => {
  it('adds linked records, uploaded images and an independent funding goal without editing JSON schemas', () => {
    const records = raw();
    records.people.push({
      ...base('qa-author'),
      avatarUpload: '/media/uploads/avatar-qa.png',
      avatar: null,
      supportUrl: 'https://example.com/support',
      directionIds: ['development'],
      history: null,
      links: [],
    });
    records.projects.push({
      ...base('qa-project'),
      created: '2026-12-12',
      directionIds: ['development'],
      authorIds: ['qa-author'],
      memberIds: null,
      platformIds: ['qa-platform'],
      coverUpload: '/media/uploads/project-qa.webp',
      coverDescription: 'Обложка',
      coverId: '',
      featured: true,
    });
    records.platforms.push({
      id: 'qa-platform',
      name: { ru: 'Тестовая площадка', uk: '', en: null },
      kind: 'qa-platform',
      owner: { type: 'project', id: 'qa-project' },
      url: 'https://example.com',
      opened: '',
      closed: null,
    });
    records.events.push({
      ...base('qa-event'),
      date: '2026-12-12',
      directionIds: [],
      projectIds: ['qa-project'],
      participants: [{ personId: 'qa-author', role: { ru: 'Автор', en: '' } }],
    });
    records.media.push({
      id: 'qa-image',
      kind: 'local',
      upload: '/media/uploads/image-qa.png',
      src: '',
      provider: '',
      videoId: null,
      alt: { ru: 'Изображение', en: '' },
    });
    records.publications.push({
      ...base('qa-publication'),
      date: '2026-12-12',
      kindId: 'field-notes',
      categoryId: 'journal',
      projectIds: ['qa-project'],
      authorIds: ['qa-author'],
      eventIds: ['qa-event'],
      mediaIds: ['qa-image'],
      platformIds: ['qa-platform'],
      coverId: 'qa-image',
      featured: true,
    });
    const db = catalog.parse(records);
    expect(db.people.at(-1)).toMatchObject({
      id: 'qa-author',
      slug: 'qa-author',
      avatarUpload: '/media/uploads/avatar-qa.png',
      history: [],
      translations: { ru: { title: 'Тестовый материал' } },
    });
    expect(Object.keys(db.people.at(-1)!.translations)).toEqual(['ru']);
    expect(db.media.at(-1)).toMatchObject({
      src: 'media/uploads/image-qa.png',
      alt: { ru: 'Изображение' },
    });
    expect(db.projects.at(-1)).toMatchObject({
      slug: 'qa-project',
      authorIds: ['qa-author'],
      memberIds: [],
    });
    expect(db.publications.at(-1)).toMatchObject({
      slug: 'qa-publication',
      eventIds: ['qa-event'],
    });
    const funding = read('finance');
    funding.goals.push({
      id: 'qa-goal',
      slug: '',
      owner: { type: 'person', id: 'qa-author' },
      title: { ru: 'Сбор', en: '' },
      purpose: { ru: 'Цель' },
      currency: 'RUB',
      targetMinor: 10000,
      created: '2026-12-12',
      reported: '',
      closed: null,
      boostyReceivedMinor: null,
      links: [],
      relatedGoalIds: null,
      history: [],
    });
    funding.operations.push({
      id: 'qa-operation',
      date: '2026-12-12',
      currency: 'RUB',
      type: 'receipt',
      origin: 'manual',
      verification: 'confirmed',
      purpose: { ru: 'Поступление' },
      amountMinor: 5000,
      allocations: [{ goalId: 'qa-goal', amountMinor: 5000 }],
    });
    const accounts = finance.parse(funding);
    expect(() => validate(db, accounts)).not.toThrow();
    expect(ledger(accounts, 'qa-goal')).toMatchObject({
      receipts: 5000,
      remaining: 5000,
    });
  });
  it('rejects invalid or incomplete forms instead of silently publishing them', () => {
    const records = raw();
    records.people.push({
      ...base('qa-author'),
      translations: { ru: { title: 'Только заголовок', summary: '' } },
      directionIds: [],
      history: [],
      links: [],
    });
    expect(catalog.safeParse(records).success).toBe(false);
    const incomplete = raw();
    incomplete.people.push({
      ...base('qa-author'),
      translations: { en: { title: 'English', summary: 'Missing Russian' } },
      directionIds: [],
      history: [],
    });
    expect(() =>
      validate(catalog.parse(incomplete), finance.parse(read('finance'))),
    ).toThrow(/Missing original text/);
    const wrong = raw();
    wrong.projects.push({
      ...base('qa-project'),
      authorIds: ['unknown-person'],
      directionIds: [],
      memberIds: [],
    });
    expect(() =>
      validate(catalog.parse(wrong), finance.parse(read('finance'))),
    ).toThrow(/Unresolved authorIds/);
    const unsafe = raw();
    unsafe.people.push({
      ...base('qa-author'),
      avatarUpload: '/media/uploads/../../private.png',
      directionIds: [],
      history: [],
    });
    expect(catalog.safeParse(unsafe).success).toBe(false);
  });
});
