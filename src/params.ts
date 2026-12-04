import { defineParams } from '@sveltejs/kit/params';
import { locales } from '#lib/types/locale.ts';
export const params = defineParams({
  secondary: (v: string) => locales.find((l) => l !== 'en' && l === v),
});
