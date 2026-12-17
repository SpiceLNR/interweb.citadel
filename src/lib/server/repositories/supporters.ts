import { z } from 'zod';
import list from '../../../../content/public/supporters.json';
import { publicNames } from '../../supporters.ts';

export const supporters = publicNames(
  z.object({ names: z.string().nullish() }).parse(list).names,
);
