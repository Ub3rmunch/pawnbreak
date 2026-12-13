// Shared steps for the browser tests. They click what a person sees (names, keys).
import type { Page } from '@playwright/test';

/** Opens the app and waits for its fonts, so pictures are stable. */
export async function openApp(page: Page): Promise<void> {
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
}

/** The small Debug button in the header. */
export const debugButton = (page: Page) => page.locator('header').getByRole('button', { name: 'Debug', exact: true });

/** Debug mode on, open a storyboard, debug mode off: lands on that storyboard's screen. */
export async function openStoryboard(page: Page, optionText: string): Promise<void> {
  await debugButton(page).click();
  await page.getByLabel('Open a storyboard position').selectOption({ label: optionText });
  await debugButton(page).click();
}

/** The tile, row or option button whose visible text includes `name`. */
export const tile = (page: Page, name: string | RegExp) => page.locator('main button').filter({ hasText: name }).first();

const KINDS: Record<string, string> = { knight: 'N', bishop: 'B', rook: 'R', queen: 'Q' };
/** A piece tile on the endgame screen, e.g. pieceTile(page, 'Their rook'). */
export const pieceTile = (page: Page, name: string) => {
  const [who, kind] = name.toLowerCase().split(' ');
  return page.locator(`main button[data-a="piece"][data-w="${who === 'your' ? 'me' : 'them'}"][data-k="${KINDS[kind]}"]`);
};
