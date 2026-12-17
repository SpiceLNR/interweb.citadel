import { z } from 'zod';
import { day } from './content.ts';
function ranking<
  const S extends
    'boosty' | 'donate-stream' | 'donationalerts' | 'patrons' | 'donors',
>(source: S) {
  return z
    .strictObject({
      source: z.literal(source),
      period: z.literal('all-time'),
      asOf: day.nullable(),
      entries: z
        .array(
          z.strictObject({
            rank: z.number().int().min(1).max(5),
            displayName: z
              .string()
              .min(1)
              .max(60)
              .refine(
                (v) =>
                  v === v.trim() &&
                  !/[@\p{Cc}\p{Cf}]/u.test(v) &&
                  !/https?:\/\/|www\./i.test(v),
              ),
          }),
        )
        .max(5),
    })
    .superRefine((value, ctx) => {
      if (value.entries.length && !value.asOf)
        ctx.addIssue({
          code: 'custom',
          message: 'Ranking requires report date',
        });
      const names = new Set<string>();
      for (const [i, entry] of value.entries.entries()) {
        const name = entry.displayName.toLocaleLowerCase();
        if (entry.rank !== i + 1 || names.has(name))
          ctx.addIssue({
            code: 'custom',
            message: 'Duplicate name or invalid rank',
            path: ['entries', i],
          });
        names.add(name);
      }
    });
}
export const boostyRanking = ranking('boosty');
export const donateStreamRanking = ranking('donate-stream');
export const donationAlertsRanking = ranking('donationalerts');

// Only the final opt-in top five may carry sums. The legacy per-platform
// snapshots stay rank-only and continue to reject payment data.
function combinedRanking<const S extends 'patrons' | 'donors'>(source: S) {
  return z
    .strictObject({
      source: z.literal(source),
      period: z.literal('all-time'),
      coverage: z.enum(['complete', 'partial', 'unavailable']),
      asOf: day.nullable(),
      rateDate: day.nullable(),
      entries: z
        .array(
          z.strictObject({
            rank: z.number().int().min(1).max(5),
            displayName: z
              .string()
              .min(1)
              .max(60)
              .refine(
                (v) =>
                  v === v.trim() &&
                  !/[@\p{Cc}\p{Cf}]/u.test(v) &&
                  !/https?:\/\/|www\./i.test(v) &&
                  !['test', 'тест', 'interweb_test'].includes(
                    v.toLocaleLowerCase(),
                  ),
              ),
            amountMinor: z
              .number()
              .int()
              .positive()
              .max(Number.MAX_SAFE_INTEGER),
          }),
        )
        .max(5),
    })
    .superRefine((value, ctx) => {
      if (
        value.coverage === 'unavailable'
          ? value.asOf !== null ||
            value.rateDate !== null ||
            value.entries.length !== 0
          : value.asOf === null
      ) {
        ctx.addIssue({
          code: 'custom',
          message: 'Inconsistent availability or report date',
        });
      }
      const names = new Set<string>();
      for (const [i, entry] of value.entries.entries()) {
        const name = entry.displayName.normalize('NFC').toLocaleLowerCase();
        if (
          names.has(name) ||
          entry.rank !== i + 1 ||
          (i > 0 && entry.amountMinor > value.entries[i - 1].amountMinor)
        ) {
          ctx.addIssue({
            code: 'custom',
            message: 'Invalid rank, duplicate identity or order',
            path: ['entries', i],
          });
        }
        names.add(name);
      }
    });
}
export const supportHonours = z.strictObject({
  patrons: combinedRanking('patrons'),
  donors: combinedRanking('donors'),
});
export type SupportHonours = z.infer<typeof supportHonours>;
export type HonourSnapshot = SupportHonours['patrons' | 'donors'];
