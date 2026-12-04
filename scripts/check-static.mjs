import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
const base = process.env.BASE_PATH || '';
const root = path.resolve('build');
const files = await readdir(root, { recursive: true });
const pages = files.filter((f) => f.endsWith('.html'));
if (!pages.length) throw Error('No HTML pages in build');
for (const file of pages) {
  const src = await readFile(path.join(root, file), 'utf8');
  const page = new URL(
    base + '/' + file.replace(/index\.html$/, ''),
    'https://citadel.invalid',
  );
  for (const match of src.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = new URL(match[1].replaceAll('&amp;', '&'), page);
    if (target.origin !== page.origin) continue;
    if (base && !target.pathname.startsWith(base + '/'))
      throw Error(file + ' points outside ' + base + ': ' + target.pathname);
    const rel = decodeURIComponent(target.pathname.slice(base.length));
    const resolved = path.join(
      root,
      rel,
      rel.endsWith('/') ? 'index.html' : '',
    );
    if (!(await stat(resolved).catch(() => null))?.isFile())
      throw Error(file + ' links to missing ' + rel);
  }
}
console.log(pages.length + ' HTML pages checked, all local targets resolved');
