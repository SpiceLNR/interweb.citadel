import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import tailwind from '@tailwindcss/vite';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { readFileSync } from 'node:fs';
const base = process.env.BASE_PATH || '';
const dynamic: Record<string, string> = {
  chronicle: 'publications',
  projects: 'projects',
  'network/people': 'people',
  'archives/events': 'events',
  directions: 'directions',
  treasury: 'finance',
};
export default defineConfig({
  define: { 'import.meta.env.PUBLIC_BASE_PATH': JSON.stringify(base) },
  plugins: [
    paraglideVitePlugin({
      project: './project.inlang',
      outdir: './src/lib/paraglide',
      strategy: ['baseLocale'],
      emitTsDeclarations: true,
      outputStructure: 'locale-modules',
    }),
    tailwind(),
    sveltekit({
      adapter: adapter(),
      paths: { base: base as `/${string}` | '' },
      prerender: {
        handleUnseenRoutes({ routes, message }) {
          for (const r of routes) {
            const section = r
              .replace('/[[lang=secondary]]/', '')
              .replace('/[slug]', '');
            const file = dynamic[section];
            if (!file) throw Error(message);
            const data = JSON.parse(
              readFileSync('content/public/' + file + '.json', 'utf8'),
            );
            if ((file === 'finance' ? data.goals : data).length)
              throw Error(message);
          }
        },
      },
    }),
  ],
});
