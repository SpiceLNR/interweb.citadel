import type { Handle } from '@sveltejs/kit/hooks';
import { language } from '#lib/types/locale.ts';
export const handle: Handle = ({ event, resolve }) =>
  resolve(event, {
    transformPageChunk: ({ html }) =>
      html.replace('%locale%', language(event.params.lang)),
  });
