// Layout at 1440 px (desktop project) and 390 px (phone project): no sideways scroll,
// and the plan board is fully on screen without scrolling.
import { test, expect, type Page } from '@playwright/test';
import { openApp, openStoryboard, tile } from './helpers.ts';

const noSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

test('no sideways scroll on any screen', async ({ page }) => {
  await openApp(page);
  await noSidewaysScroll(page);
  await tile(page, 'Middlegame').click(); await noSidewaysScroll(page);
  await tile(page, 'None of these').click(); await noSidewaysScroll(page);
  await page.locator('#brand').click();
  await tile(page, 'Endgame').click(); await noSidewaysScroll(page);
  await page.locator('#brand').click();
  await tile(page, 'Opening').click(); await noSidewaysScroll(page);
  await page.locator('#brand').click();
  await tile(page, 'Before you move').click(); await page.keyboard.press('y'); await noSidewaysScroll(page);
  for (const name of ['Early middlegame: a shape you know', 'Endgame: rooks and passed pawns']) {
    await openStoryboard(page, name); await noSidewaysScroll(page);
    await page.keyboard.press('h'); await noSidewaysScroll(page);
  }
});

test('the plan board is fully on screen', async ({ page }) => {
  await openApp(page);
  await openStoryboard(page, 'Early middlegame: a shape you know');
  const box = (await page.locator('.bpane .frame').boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
});
