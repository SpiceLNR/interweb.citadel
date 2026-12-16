import { accounts, data } from './data.ts';
import { ledger, goalProgress } from '../../schemas/finance.ts';
import type { Locale } from '../../types/locale.ts';
import type { Card } from '../../types/views.ts';
import { label, translated } from '../../i18n/content.ts';
import { ui } from '../../i18n/ui.ts';
export function ownerView(
  o: { type: 'project' | 'person' | 'studio'; id: string },
  l: Locale,
) {
  const row =
    o.type === 'person'
      ? data.people.find((x) => x.id === o.id)
      : o.type === 'project'
        ? data.projects.find((x) => x.id === o.id)
        : undefined;
  return row
    ? {
        title: translated(row.translations, l, row.originalLocale).title,
        path:
          (o.type === 'person' ? '/network/people/' : '/projects/') +
          row.slug +
          '/',
      }
    : { title: 'Interweb', path: '/' };
}
export function goals(l: Locale) {
  return accounts.goals.map((g) => {
    const item: Card = {
      id: g.id,
      path: '/treasury/' + g.slug + '/',
      title: label(g.title, l),
      summary: label(g.purpose, l),
      lang: l,
      badge:
        ownerView(g.owner, l).title + (g.closed ? ' · ' + ui(l, 'closed') : ''),
      direction: '',
      demo: false,
      facets: {},
      funding: goalProgress(accounts, g.id),
    };
    return { item, owner: g.owner };
  });
}
export function goalDetail(l: Locale, slug: string) {
  const g = accounts.goals.find((x) => x.slug === slug);
  if (!g) return;
  const report = ledger(accounts, g.id)!;
  return {
    title: label(g.title, l),
    purpose: label(g.purpose, l),
    owner: ownerView(g.owner, l),
    currency: g.currency,
    target: g.targetMinor,
    progress: goalProgress(accounts, g.id)!,
    created: g.created,
    closed: g.closed,
    reported: g.reported,
    report: {
      ...report,
      rows: report.rows.map((r) => ({
        date: r.date,
        type: r.type,
        origin: r.origin,
        verification: r.verification,
        amount: r.amountMinor,
        purpose: label(r.purpose, l),
      })),
    },
    history: g.history.map((h) => ({ date: h.date, text: label(h.note, l) })),
    links: g.links.map((a) => ({ url: a.url, label: label(a.label, l) })),
    related: goals(l)
      .filter((x) => g.relatedGoalIds.includes(x.item.id))
      .map((x) => x.item),
  };
}

export function supportOptions(l: Locale) {
  const kinds = ['patreon', 'boosty', 'donationalerts', 'donate-stream'];
  return {
    platforms: kinds.flatMap((kind) =>
      data.platforms
        .filter(
          (p) =>
            p.kind === kind &&
            p.owner.type === 'studio' &&
            !p.demo &&
            !p.closed &&
            p.url,
        )
        .slice(-1)
        .map((p) => ({ title: label(p.name, l), url: p.url! })),
    ),
    authors: data.people
      .filter((p) => !p.personaStatus && p.supportUrl && !p.demo)
      .map((p) => ({
        title: translated(p.translations, l, p.originalLocale).title,
        path: '/network/people/' + p.slug + '/',
        url: p.supportUrl!,
      })),
  };
}
