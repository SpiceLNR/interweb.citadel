import * as m from '../paraglide/messages.js';
import type en from '../../../messages/en.json';
import type { Locale } from '../types/locale.ts';
export type Key = keyof typeof en;
export const ui = (l: Locale, k: Key) => m[k]({}, { locale: l });
