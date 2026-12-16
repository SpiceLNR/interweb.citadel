import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  widgetUrl,
  renderedWidgetRows,
  rankRows,
  approvedNames,
  publicSnapshot,
} from './donate-stream-widget.mjs';

// Explicit opt-in. No browser traces, screenshot output, raw rows or credentials persisted.
async function run() {
  const raw = process.env.DONATE_STREAM_WIDGET_URL ?? '';
  if (!raw) {
    console.log('Donate.Stream: secret not configured; skipped.');
    return;
  }
  const url = widgetUrl(raw);
  const approvals = approvedNames(
    process.env.DONATE_STREAM_APPROVED_NAMES ?? '',
  );
  const ranked = await readWidget(url);
  if (!ranked) return;
  console.log('Donate.Stream: visible rows parsed successfully.');
  if (process.env.DONATE_STREAM_TOP_CONFIRMED !== 'true') {
    console.log(
      'Donate.Stream: verify all-time top settings before exporting; diagnostic only.',
    );
    return;
  }
  const snapshot = publicSnapshot(
    ranked,
    approvals,
    new Date().toISOString().slice(0, 10),
  );
  if (!snapshot.entries.length) {
    console.log('Donate.Stream: no approved names; no ranking changed.');
    return;
  }
  const directory = process.env.DONATE_STREAM_OUTPUT_DIR;
  if (!directory) throw Error('missing output directory');
  await mkdir(directory, { recursive: true });
  await writeFile(
    join(directory, 'donate-stream-ranking.json'),
    JSON.stringify(snapshot, null, 2) + '\n',
    { flag: 'wx' },
  );
  console.log(
    'Donate.Stream: approved rank-only snapshot prepared; no content files changed.',
  );
}
export async function readWidget(url) {
  const browser = await chromium.launch({
    headless: true,
    env: { PATH: process.env.PATH, HOME: process.env.HOME, LANG: 'C.UTF-8' },
  });
  try {
    const context = await browser.newContext({
      acceptDownloads: false,
      serviceWorkers: 'block',
    });
    // Only the official service is allowed to receive requests from this isolated reader.
    await context.route('**/*', async (route) => {
      const dest = new URL(route.request().url());
      if (
        dest.protocol === 'https:' &&
        (dest.hostname === 'donate.stream' ||
          dest.hostname.endsWith('.donate.stream'))
      )
        await route.continue();
      else await route.abort();
    });
    const page = await context.newPage();
    const response = await page.goto(url.href, {
      waitUntil: 'domcontentloaded',
      timeout: 25000,
    });
    if (
      !response?.ok() ||
      new URL(page.url()).origin !== url.origin ||
      new URL(page.url()).pathname !== url.pathname
    )
      throw Error('widget unavailable');
    try {
      await page
        .locator('span.anim-letter')
        .first()
        .waitFor({ state: 'visible', timeout: 10000 });
    } catch {
      console.log(
        'Donate.Stream: empty or unavailable widget; no ranking changed.',
      );
      return;
    }
    const parsed = await page.evaluate(renderedWidgetRows);
    if (parsed.state !== 'visible') throw Error('unknown widget structure');
    const ranked = rankRows(parsed.rows);
    if (!ranked.length) {
      console.log(
        'Donate.Stream: no verified non-test rows; no ranking changed.',
      );
      return;
    }
    return ranked;
  } finally {
    await browser.close();
  }
}
// Do not print exceptions, navigation URLs, console logs or raw donor information.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  run().catch(() => {
    console.error(
      'Donate.Stream: check failed safely; the last approved ranking is unchanged.',
    );
    process.exitCode = 1;
  });
