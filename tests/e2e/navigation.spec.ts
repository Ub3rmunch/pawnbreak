// The browser's own Back and Forward buttons move between screens, never between
// plans or steps on one screen, and never off the site.
import { test, expect } from '@playwright/test';
import { openApp, tile } from './helpers.ts';

const heading = (page: import('@playwright/test').Page) => page.locator('main h1, main h2').first();

test('Back and Forward move between screens', async ({ page }) => {
  await openApp(page);
  await tile(page, 'Middlegame').click();
  await tile(page, 'None of these').click();
  await expect(heading(page)).toHaveText('Describe the pawns');
  await page.goBack();
  await expect(heading(page)).toHaveText('Which shape are your pawns in?');
  await page.goBack();
  await expect(heading(page)).toHaveText('Stuck? Pick the phase.');
  await page.goForward();
  await expect(heading(page)).toHaveText('Which shape are your pawns in?');
});

test('switching plans or questions on one screen adds no Back step', async ({ page }) => {
  await openApp(page);
  await tile(page, 'Opening').click();
  await page.keyboard.press('3');
  await page.keyboard.press('5');
  await page.goBack();
  await expect(heading(page)).toHaveText('Stuck? Pick the phase.');
  await tile(page, 'Before you move').click();
  await page.keyboard.press('n');
  await page.keyboard.press('n');
  await page.goBack();
  await expect(heading(page)).toHaveText('Stuck? Pick the phase.');
});

test('answers survive Back and Forward', async ({ page }) => {
  await openApp(page);
  await tile(page, 'Middlegame').click();
  await tile(page, 'None of these').click();
  await page.getByRole('button', { name: /Open/ }).first().click();
  await page.getByRole('button', { name: /Show me plans/ }).click();
  await page.goBack();
  await expect(page.getByRole('button', { name: /Open/ }).first()).toHaveClass(/on/);
});

test('a reload keeps the screen', async ({ page }) => {
  await openApp(page);
  await tile(page, 'Endgame').click();
  await page.reload();
  await expect(heading(page)).toContainText('left on the board');
});
