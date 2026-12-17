import { z } from 'zod';
import { locales } from '../types/locale.ts';
export const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const day = z.iso.date();
const locale = z.enum(locales);
// CMS optional language inputs may be submitted as empty strings or null.
function nonemptyFields(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(
    Object.entries(value).filter(
      ([, v]) => v !== '' && v !== null && v !== undefined,
    ),
  );
}
export const label = z.preprocess(
  nonemptyFields,
  z
    .partialRecord(locale, z.string().min(1))
    .refine((x) => Object.keys(x).length > 0),
);

const text = z.strictObject({
  title: z.string().min(1),
  summary: z.string().min(1),
  body: optionalField(z.array(z.string())),
});
const translations = z.preprocess(
  (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      return value;
    // Entirely blank language panels are omitted; a partial translation still fails validation.
    return Object.fromEntries(
      Object.entries(value)
        .filter(
          ([, entry]) =>
            entry &&
            (typeof entry !== 'object' ||
              Object.values(entry).some((v) =>
                Array.isArray(v) ? v.some(Boolean) : Boolean(v),
              )),
        )
        .map(([key, entry]) => [key, nonemptyFields(entry)]),
    );
  },
  z.partialRecord(locale, text),
);

const base = {
  id,
  slug: optionalField(id),
  demo: z.boolean().default(false),
  originalLocale: locale,
  translations,
};
function list<T extends z.ZodType>(schema: T) {
  return z.preprocess((value) => (value == null ? [] : value), z.array(schema));
}
const ids = list(id);

export const url = z.url({ protocol: /^https$/ });
export const link = z.strictObject({ label, url });
export const owner = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('studio'), id: z.literal('interweb') }),
  z.strictObject({ type: z.literal('project'), id }),
  z.strictObject({ type: z.literal('person'), id }),
]);
const terms = z.array(z.strictObject({ id, label }));
const localMediaPath = z
  .string()
  .regex(/^media\/(?:uploads\/)?[\w.-]+\.(webp|png|jpe?g|avif)$/i);
const uploadPath = z
  .string()
  .regex(/^\/media\/uploads\/[\w.-]+\.(?:avif|jpe?g|png|webp)$/i);
const media = z.preprocess(
  (value) => {
    const clean = nonemptyFields(value);
    if (!clean || typeof clean !== 'object' || Array.isArray(clean))
      return clean;
    const row = { ...clean } as Record<string, unknown>;
    // A file selected in the CMS replaces the local path; it never overrides remote/video data.
    if (row.kind === 'local' && row.upload !== undefined) {
      const upload = uploadPath.safeParse(row.upload);
      if (upload.success) {
        row.src = upload.data.slice(1);
        delete row.upload;
      }
    }
    return row;
  },
  z.discriminatedUnion('kind', [
    z.strictObject({
      id,
      kind: z.literal('local'),
      src: localMediaPath,
      alt: label,
    }),
    z.strictObject({ id, kind: z.literal('remote'), src: url, alt: label }),
    z.strictObject({
      id,
      kind: z.literal('embed'),
      provider: z.enum(['youtube', 'vimeo']),
      videoId: z.string().regex(/^[\w-]+$/),
      alt: label,
    }),
  ]),
);
const coverFields = {
  coverUpload: optionalField(uploadPath),
  coverDescription: optionalField(z.string()),
};
export const projectCovers = z.record(
  id,
  z.strictObject(coverFields).nullish(),
);
const project = z
  .strictObject({
    ...coverFields,
    created: optionalField(day),
    ...base,
    directionIds: ids,
    coverId: optionalField(id),
    authorIds: ids,
    memberIds: ids,
    platformIds: ids.default([]),
    featured: z.boolean().default(false),
    notes: list(z.strictObject({ date: day, text: label })),
    links: list(link),
  })
  .transform((row) => ({ ...row, slug: row.slug ?? row.id }));
export function optionalField<T extends z.ZodType>(schema: T) {
  return z.preprocess(
    (value) => (value === '' || value === null ? undefined : value),
    schema.optional(),
  );
}
const publication = z
  .strictObject({
    ...base,
    slug: optionalField(id),
    demo: z.boolean().default(false),
    ...coverFields,
    date: day,
    kindId: id,
    categoryId: id,
    tags: ids.default([]),
    coverId: optionalField(id),
    mediaIds: ids.default([]),
    directionIds: ids.default([]),
    authorIds: ids.default([]),
    projectIds: ids.default([]),
    eventIds: ids.default([]),
    platformIds: ids.default([]),
    featured: z.boolean().default(false),
    sources: list(link),
  })
  .transform((row) => ({ ...row, slug: row.slug ?? row.id }));
const event = z
  .strictObject({
    ...base,
    date: day,
    directionIds: ids,
    projectIds: ids,
    participants: list(z.strictObject({ personId: id, role: label })),
  })
  .transform((row) => ({ ...row, slug: row.slug ?? row.id }));
const person = z
  .strictObject({
    ...base,
    personaStatus: optionalField(
      z.preprocess(
        // Older CMS records used activity labels to identify characters.
        (value) =>
          ['stage_active', 'stage_break', 'stage_graduated'].includes(
            String(value),
          )
            ? 'character'
            : value,
        z.enum(['character', 'stage_archive']),
      ),
    ),
    publicCredits: list(
      z.strictObject({
        personId: id,
        role: z.enum([
          'stage_owner',
          'stage_performer',
          'stage_artist',
          'stage_rigger',
          'stage_writer',
        ]),
      }),
    ),
    showPersonaOnHome: optionalField(z.boolean()),
    personaSupport: optionalField(
      z.enum(['studio', 'custom', 'off', 'stage_owner', 'stage_performer']),
    ),
    avatar: optionalField(localMediaPath),
    avatarUpload: optionalField(uploadPath),
    supportUrl: optionalField(url),
    directionIds: ids,
    history: list(
      z.strictObject({
        date: day,
        type: z.enum(['founded', 'joined', 'left', 'returned', 'changed']),
        directionIds: ids,
      }),
    ),
    links: list(link),
  })
  .transform((row) => ({ ...row, slug: row.slug ?? row.id }));
const platform = z.strictObject({
  id,
  demo: z.boolean().default(false),
  name: label,
  kind: id,
  owner,
  url: optionalField(url),
  opened: optionalField(day),
  closed: optionalField(day),
});
export const catalog = z.strictObject({
  projects: z.array(project),
  publications: z.array(publication),
  events: z.array(event),
  people: z.array(person),
  directions: z.array(z.strictObject({ id, translations })),
  media: z.array(media),
  platforms: z.array(platform),
  taxonomy: z.strictObject({ kinds: terms, categories: terms, tags: terms }),
});
export type Catalog = z.infer<typeof catalog>;
export type Label = z.infer<typeof label>;
export type Translations = z.infer<typeof translations>;
