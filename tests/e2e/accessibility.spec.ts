// Accessibility: axe-core checks each screen for missing labels and colour contrast under WCAG AA.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openApp, openStoryboard, tile } from './helpers.ts';

async function noViolations(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const summary = result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length}x) e.g. ${v.nodes[0]?.html.slice(0, 120)}`);
  expect(summary).toEqual([]);
}

test.beforeEach(async ({ page }) => { await openApp(page); });

test('home', async ({ page }) => { await noViolations(page); });
test('middlegame', async ({ page }) => { await tile(page, 'Middlegame').click(); await noViolations(page); });
test('side sheet', async ({ page }) => { await tile(page, 'Middlegame').click(); await tile(page, 'Lone d-pawn').click(); await noViolations(page); });
test('questions', async ({ page }) => { await tile(page, 'Middlegame').click(); await tile(page, 'None of these').click(); await noViolations(page); });
test('endgame', async ({ page }) => { await tile(page, 'Endgame').click(); await tile(page, 'I have one').click(); await noViolations(page); });
test('plans', async ({ page }) => { await openStoryboard(page, 'Early middlegame: a shape you know'); await noViolations(page); });
test('plans with steps', async ({ page }) => { await openStoryboard(page, 'Early middlegame: a shape you know'); await page.keyboard.press('h'); await noViolations(page); });
test('opening', async ({ page }) => { await tile(page, 'Opening').click(); await noViolations(page); });
test('before you move', async ({ page }) => {
  await tile(page, 'Before you move').click();
  await page.keyboard.press('y');
  await noViolations(page);
  for (const k of ['Enter', 'n', 'n', 'n']) await page.keyboard.press(k);
  await noViolations(page);
});
test('history', async ({ page }) => {
  await openStoryboard(page, 'Early middlegame: a shape you know');
  await page.locator('header').getByRole('button', { name: 'History' }).click();
  await noViolations(page);
});
