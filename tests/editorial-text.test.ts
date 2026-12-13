import { describe, expect, it, vi } from 'vitest';
import { catalog } from '../src/lib/schemas/content';
import { repositories } from '../src/lib/server/repositories/catalog';
import { filtered } from '../src/lib/features/filter';
import { data } from '../src/lib/server/repositories/data';

vi.mock('../src/lib/server/repositories/data', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('../src/lib/server/repositories/data')
    >();
  const db = structuredClone(actual.data);
  // Isolated fixtures only; no demonstration text in editable records or the site.
  db.projects = [
    {
      ...db.projects[0],
      id: 'qa-project',
      slug: 'qa-project',
      originalLocale: 'ru',
      translations: {
        ru: {
          title: 'Проект',
          summary: 'Краткое описание',
          body: ['Редкийтекстпроекта'],
        },
        en: {
          title: 'Project',
          summary: 'Summary',
          body: ['Uniqueprojecttext'],
        },
      },
    },
    ...db.projects,
  ];
  db.publications = [
    {
      id: 'qa-publication',
      slug: 'qa-publication',
      originalLocale: 'ru',
      translations: {
        ru: {
          title: 'Статья',
          summary: 'Краткое описание',
          body: ['Редкийтекстстатьи'],
        },
        en: {
          title: 'Article',
          summary: 'Summary',
          body: ['Uniquearticletext'],
        },
      },
      date: '2026-12-12',
      kindId: db.taxonomy.kinds[0].id,
      categoryId: db.taxonomy.categories[0].id,
      directionIds: [],
      authorIds: [],
      projectIds: ['qa-project'],
      eventIds: [],
      platformIds: [],
      tags: [],
      mediaIds: [],
      sources: [],
      demo: false,
      featured: false,
    },
    ...db.publications,
  ];
  return { ...actual, data: db };
});

describe('full editorial text', () => {
  it('keeps the isolated content schema valid', () => {
    expect(catalog.safeParse(data).success).toBe(true);
  });
  for (const l of ['ru', 'en', 'uk'] as const) {
    it('renders and finds full project and publication text in ' + l, () => {
      const r = repositories(l);
      const projectText =
        l === 'en' ? 'Uniqueprojecttext' : 'Редкийтекстпроекта';
      const articleText =
        l === 'en' ? 'Uniquearticletext' : 'Редкийтекстстатьи';
      expect(r.detail('projects', 'qa-project')?.body).toEqual([projectText]);
      expect(r.detail('chronicle', 'qa-publication')?.body).toEqual([
        articleText,
      ]);
      for (const section of ['projects', 'chronicle', 'archives'] as const) {
        const results = filtered(
          r.list(section).items,
          new URLSearchParams({ q: projectText }),
        );
        expect(results.map((x) => x.path)).toContain('/projects/qa-project/');
      }
      for (const section of ['chronicle', 'archives'] as const) {
        const results = filtered(
          r.list(section).items,
          new URLSearchParams({ q: articleText }),
        );
        expect(results.map((x) => x.path)).toContain(
          '/chronicle/qa-publication/',
        );
      }
    });
  }
});
