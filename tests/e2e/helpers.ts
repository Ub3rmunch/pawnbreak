// Shared steps for the browser tests. They click what a person sees (names, keys),
// so the same steps also drive the old prototype (tests/reference/prototype).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';

const root = join(import.meta.dirname, '..', '..');

/** Opens the app. With PROTOTYPE=1 it opens the approved prototype instead, to capture the look reference. */
export async function openApp(page: Page): Promise<void> {
  if (process.env.PROTOTYPE) {
    await page.route('http://prototype.test/**', (route) => {
      const path = new URL(route.request().url()).pathname;
      const file = path === '/' ? join(root, 'tests/reference/prototype/index.html') : join(root, 'public', path);
      return route.fulfill({ body: readFileSync(file), contentType: path === '/' ? 'text/html' : 'font/woff2' });
    });
    await page.goto('http://prototype.test/');
  } else {
    await page.goto('./');
  }
  await page.evaluate(() => document.fonts.ready);
}

/** Debug mode on, open a storyboard, debug mode off: lands on that storyboard's screen. */
export async function openStoryboard(page: Page, optionText: string): Promise<void> {
  await page.getByRole('button', { name: /Debug mode/ }).click();
  await page.getByLabel('Open a storyboard position').selectOption({ label: optionText });
  await page.getByRole('button', { name: 'Debug mode: on' }).click();
}

/** The tile, row or option button whose visible text includes `name`. */
export const tile = (page: Page, name: string | RegExp) => page.locator('main button').filter({ hasText: name }).first();

const KINDS: Record<string, string> = { knight: 'N', bishop: 'B', rook: 'R', queen: 'Q' };
/** A piece tile on the endgame screen, e.g. pieceTile(page, 'Their rook'). */
export const pieceTile = (page: Page, name: string) => {
  const [who, kind] = name.toLowerCase().split(' ');
  return page.locator(`main button[data-a="piece"][data-w="${who === 'your' ? 'me' : 'them'}"][data-k="${KINDS[kind]}"]`);
};
