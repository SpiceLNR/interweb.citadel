import { z } from 'zod';
import { id, day, owner, label, link, optionalField } from './content.ts';
function list<T extends z.ZodType>(schema: T) {
  return z.preprocess((value) => (value == null ? [] : value), z.array(schema));
}
const money = z.number().int().positive().safe();
const currency = z.string().regex(/^[A-Z]{3}$/);
const goal = z
  .strictObject({
    id,
    slug: optionalField(id),
    owner,
    title: label,
    purpose: label,
    currency,
    targetMinor: money,
    boostyReceivedMinor: optionalField(z.number().int().nonnegative().safe()),
    created: day,
    reported: optionalField(day),
    closed: optionalField(day),
    links: list(link),
    relatedGoalIds: list(id),
    history: list(z.strictObject({ date: day, note: label })),
  })
  .transform((row) => ({ ...row, slug: row.slug ?? row.id }));
const operation = z.strictObject({
  id,
  date: day,
  currency,
  amountMinor: money,
  type: z.enum(['receipt', 'expense']),
  origin: z.enum(['manual', 'integration']),
  verification: z.enum(['confirmed', 'estimate']),
  purpose: label,
  allocations: z
    .array(z.strictObject({ goalId: id, amountMinor: money }))
    .min(1),
});
export const finance = z
  .strictObject({ goals: z.array(goal), operations: z.array(operation) })
  .superRefine((data, ctx) => {
    const issue = (message: string) =>
      ctx.addIssue({ code: 'custom', message });
    const gs = new Map(data.goals.map((g) => [g.id, g]));
    for (const ids of [
      data.goals.map((g) => g.id),
      data.goals.map((g) => g.slug),
      data.operations.map((o) => o.id),
    ])
      if (new Set(ids).size !== ids.length)
        issue('Duplicate finance identifier');
    for (const g of data.goals) {
      if (
        (g.closed && g.closed < g.created) ||
        (g.reported && g.reported < g.created)
      )
        issue('Invalid goal dates');
      if (g.boostyReceivedMinor !== undefined && !g.reported)
        issue('Boosty progress must have a report date');
      if (g.relatedGoalIds.some((x) => x === g.id || !gs.has(x)))
        issue('Unresolved related goal');
    }
    for (const o of data.operations) {
      if (
        new Set(o.allocations.map((a) => a.goalId)).size !==
          o.allocations.length ||
        o.allocations.reduce((s, a) => s + a.amountMinor, 0) > o.amountMinor
      )
        issue('Invalid allocation total');
      for (const a of o.allocations) {
        const g = gs.get(a.goalId);
        if (!g || g.currency !== o.currency || g.created > o.date)
          issue('Invalid goal allocation');
      }
    }
  });
export type Finance = z.infer<typeof finance>;
export function ledger(data: Finance, goalId: string) {
  const g = data.goals.find((x) => x.id === goalId);
  if (!g) return;
  const rows = data.operations
    .flatMap((o) =>
      o.allocations
        .filter((a) => a.goalId === g.id)
        .map((a) => ({ ...o, amountMinor: a.amountMinor })),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  const sum = (kind: 'receipt' | 'expense') =>
    rows
      .filter((r) => r.type === kind && r.verification === 'confirmed')
      .reduce((s, r) => s + r.amountMinor, 0);
  const receipts = sum('receipt'),
    expenses = sum('expense');
  return {
    rows,
    known: Boolean(
      rows.some((r) => r.verification === 'confirmed') ||
      (g.reported && g.boostyReceivedMinor === undefined),
    ),
    receipts,
    expenses,
    balance: receipts - expenses,
    remaining: Math.max(0, g.targetMinor - receipts),
  };
}

/** Progress and the separately published ledger describe different sources.
 * Never add Boosty totals to individual operations, which may overlap. */
export function goalProgress(data: Finance, goalId: string) {
  const g = data.goals.find((x) => x.id === goalId);
  if (!g) return;
  const report = ledger(data, goalId)!;
  const receipts = report.rows.filter(
    (r) => r.type === 'receipt' && r.verification === 'confirmed',
  );
  const base = { target: g.targetMinor, currency: g.currency };
  if (g.boostyReceivedMinor !== undefined)
    return {
      ...base,
      received: g.boostyReceivedMinor,
      source: 'boosty' as const,
      asOf: g.reported,
    };
  if (receipts.length || g.reported)
    return {
      ...base,
      received: report.receipts,
      source: 'ledger' as const,
      asOf: [g.reported, ...receipts.map((r) => r.date)]
        .filter(Boolean)
        .sort()
        .at(-1),
    };
  return base;
}
