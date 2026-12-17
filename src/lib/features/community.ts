import type { Catalog } from '../schemas/content';
export type MemberRole = 'founder' | 'member' | 'former' | 'author';
type Person = Catalog['people'][number];

/** Only explicit membership events establish membership. A direction change
 * does not make an author a member or change their current status. */
export function memberRole(history: Person['history']): MemberRole {
  const events = history.filter((h) => h.type !== 'changed');
  const latest = events.reduce<(typeof events)[number] | undefined>(
    (last, event) => (!last || event.date >= last.date ? event : last),
    undefined,
  );
  if (!latest) return 'author';
  if (latest.type === 'left') return 'former';
  return events.some((h) => h.type === 'founded') ? 'founder' : 'member';
}
export function projectRoles(
  project: Pick<Catalog['projects'][number], 'authorIds' | 'memberIds'>,
  personId: string,
) {
  return [
    ...(project.authorIds.includes(personId)
      ? ['project_author' as const]
      : []),
    ...(project.memberIds.includes(personId)
      ? ['project_member' as const]
      : []),
  ];
}
