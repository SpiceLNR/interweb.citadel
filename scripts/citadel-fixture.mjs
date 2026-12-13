import {
  cpSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  symlinkSync,
} from 'node:fs';
import { join } from 'node:path';

// Freeze editable records and hero copy, not the actual design or UI code.
export function prepareFixture(root, fixture, includeTests = false) {
  for (const name of [
    'src',
    'static',
    'messages',
    'project.inlang',
    'package.json',
    'vite.config.ts',
    'tsconfig.json',
    ...(includeTests
      ? [
          'scripts',
          'tests',
          'playwright.config.ts',
          'playwright.cross.config.ts',
        ]
      : []),
  ]) {
    cpSync(join(root, name), join(fixture, name), {
      recursive: true,
      filter: (path) =>
        !path.includes('/project.inlang/cache') &&
        !path.includes('/src/lib/paraglide') &&
        !path.includes('/tests/visual-runtime') &&
        !path.includes('/tests/visual/__screenshots__'),
    });
  }
  const homeCopy = JSON.parse(
    readFileSync(join(root, 'tests/visual/fixtures/home-copy.json'), 'utf8'),
  );
  for (const [locale, copy] of Object.entries(homeCopy)) {
    const file = join(fixture, 'messages', locale + '.json');
    const messages = JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(
      file,
      JSON.stringify({ ...messages, ...copy }, null, 2) + '\n',
    );
  }
  mkdirSync(join(fixture, 'content'), { recursive: true });
  cpSync(
    join(root, 'tests/visual/fixtures/public'),
    join(fixture, 'content/public'),
    { recursive: true },
  );
  symlinkSync(join(root, 'node_modules'), join(fixture, 'node_modules'), 'dir');
}
