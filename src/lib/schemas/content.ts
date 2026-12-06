import { z } from 'zod';
import { locales } from '../types/locale.ts';
export const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const day = z.iso.date();
const locale = z.enum(locales);
export const label = z
  .partialRecord(locale, z.string().min(1))
  .refine((x) => Object.keys(x).length > 0);
const text = z.strictObject({
  title: z.string().min(1),
  summary: z.string().min(1),
  body: z.array(z.string()).optional(),
});
const translations = z.partialRecord(locale, text);
const base = {
  id,
  slug: id,
  demo: z.boolean(),
  originalLocale: locale,
  translations,
};
const ids = z.array(id);
export const url = z.url({ protocol: /^https$/ });
export const link = z.strictObject({ label, url });
export const owner = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('studio'), id: z.literal('interweb') }),
  z.strictObject({ type: z.literal('project'), id }),
  z.strictObject({ type: z.literal('person'), id }),
]);
const terms = z.array(z.strictObject({ id, label }));
const media = z.discriminatedUnion('kind', [
  z.strictObject({
    id,
    kind: z.literal('local'),
    src: z.string().regex(/^media\/[\w-]+\.(webp|png|jpe?g|avif)$/),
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
]);
const coverFields = {
  coverUpload: optionalField(
    z.string().regex(/^\/media\/uploads\/[\w.-]+\.(?:avif|jpe?g|png|webp)$/i),
  ),
  coverDescription: optionalField(z.string()),
};
export const projectCovers = z.record(
  id,
  z.strictObject(coverFields).nullish(),
);
const project = z.strictObject({
  ...coverFields,
  created: day.optional(),
  ...base,
  directionIds: ids,
  coverId: id.optional(),
  authorIds: ids,
  memberIds: ids,
  platformIds: ids.default([]),
  featured: z.boolean().default(false),
  notes: z.array(z.strictObject({ date: day, text: label })).default([]),
  links: z.array(link).default([]),
});
function optionalField<T extends z.ZodType>(schema: T) {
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
    translations: z.preprocess((value) => {
      if (!value || typeof value !== 'object' || Array.isArray(value))
        return value;
      // Optional language panels can be serialized even when untouched.
      return Object.fromEntries(
        Object.entries(value).filter(
          ([, entry]) =>
            entry &&
            Object.values(entry).some((v) =>
              Array.isArray(v) ? v.length > 0 : Boolean(v),
            ),
        ),
      );
    }, translations),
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
    sources: z.array(link).default([]),
  })
  .transform((row) => ({ ...row, slug: row.slug ?? row.id }));
const event = z.strictObject({
  ...base,
  date: day,
  directionIds: ids,
  projectIds: ids,
  participants: z.array(z.strictObject({ personId: id, role: label })),
});
const person = z.strictObject({
  ...base,
  avatar: z
    .string()
    .regex(/^media\/[\w-]+\.webp$/)
    .optional(),
  supportUrl: url.optional(),
  directionIds: ids,
  history: z.array(
    z.strictObject({
      date: day,
      type: z.enum(['founded', 'joined', 'left', 'returned', 'changed']),
      directionIds: ids,
    }),
  ),
  links: z.array(link).default([]),
});
const platform = z.strictObject({
  id,
  demo: z.boolean(),
  name: label,
  kind: id,
  owner,
  url: url.optional(),
  opened: day.optional(),
  closed: day.optional(),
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
