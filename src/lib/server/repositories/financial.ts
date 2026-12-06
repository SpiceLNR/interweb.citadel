import { accounts, data } from './data.ts';
import { ledger } from '../../schemas/finance.ts';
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
    const report = ledger(accounts, g.id)!;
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
      funding: report.known
        ? {
            received: g.boostyReceivedMinor ?? report.receipts,
            target: g.targetMinor,
            currency: g.currency,
          }
        : undefined,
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
    received: g.boostyReceivedMinor ?? report.receipts,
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
