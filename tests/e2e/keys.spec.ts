// Every keyboard path from the UI spec still works.
import { test, expect } from '@playwright/test';
import { openApp, pieceTile } from './helpers.ts';

test.beforeEach(async ({ page }) => { await openApp(page); });
const verdict = (page: import('@playwright/test').Page) => page.locator('.idea.on .v');

test('middlegame: M, a shape number, a side number, arrows, H, Esc', async ({ page }) => {
  await page.keyboard.press('m');
  await expect(page.getByRole('heading', { name: 'Which shape are your pawns in?' })).toBeVisible();
  await page.keyboard.press('2');
  await expect(page.getByRole('dialog', { name: 'Which side are you on?' })).toBeVisible();
  await page.keyboard.press('1');
  await expect(verdict(page)).toContainText('Minority attack');
  await page.keyboard.press('ArrowRight');
  await expect(verdict(page)).toContainText('weak pawn');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('h');
  await expect(page.locator('.cap')).toContainText('Step 1 of 3');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.cap')).toContainText('Step 2 of 3');
  await page.keyboard.press('h');
  await expect(page.locator('.steps')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Which shape are your pawns in?' })).toBeVisible();
});

test('a single-side shape opens plans straight away (key 6)', async ({ page }) => {
  await page.keyboard.press('m');
  await page.keyboard.press('6');
  await expect(verdict(page)).toContainText('reroute');
});

test('describe the pawns: 0 then Enter', async ({ page }) => {
  await page.keyboard.press('m');
  await page.keyboard.press('0');
  await expect(page.getByRole('heading', { name: 'Describe the pawns' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(verdict(page)).toBeVisible();
});

test('endgame: E, B for both passers, 3 and 7 for rooks, Enter', async ({ page }) => {
  await page.keyboard.press('e');
  await page.keyboard.press('b');
  await expect(page.locator('main button[aria-pressed="true"]')).toContainText('We both have one');
  await page.keyboard.press('3');
  await page.keyboard.press('7');
  await page.locator('h2').click(); // move focus off the piece tile, so Enter means "Show me plans"
  await page.keyboard.press('Enter');
  await expect(verdict(page)).toContainText('rook behind');
});

test('endgame: tapping a tile cycles 0, 1, 2, 0', async ({ page }) => {
  await page.keyboard.press('e');
  const knight = pieceTile(page, 'Your knight');
  await page.keyboard.press('1');
  await expect(knight).toHaveAccessibleName('Your 1 knight');
  await page.keyboard.press('1');
  await expect(knight).toHaveAccessibleName('Your 2 knights');
  await page.keyboard.press('1');
  await expect(knight).toHaveAccessibleName(/^Your Knight\s+\(none\)$/);
});

test('endgame: bishop against bishop asks about square colours, 2 picks opposite', async ({ page }) => {
  await page.keyboard.press('e');
  await page.keyboard.press('2');
  await page.keyboard.press('6');
  await page.locator('h2').click();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Are the bishops on the same colour squares?' })).toBeVisible();
  await page.keyboard.press('2');
  await expect(page.locator('#trail')).toContainText('You: bishop. Them: bishop');
  await expect(verdict(page)).toContainText(/opposite/i);
});

test('endgame: 0 for no pawns, queen against bare king', async ({ page }) => {
  await page.keyboard.press('e');
  await page.keyboard.press('0');
  await page.keyboard.press('4');
  await page.locator('h2').click();
  await page.keyboard.press('Enter');
  await expect(verdict(page)).toContainText('Queen vs bare king');
});

test('Tab stays inside an open sheet', async ({ page }) => {
  await page.keyboard.press('m');
  await page.keyboard.press('1');
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('.sheet'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('opening: O opens the ideas, number keys pick one, M on the last goes to Middlegame', async ({ page }) => {
  await page.keyboard.press('o');
  await expect(verdict(page)).toContainText('centre');
  await page.keyboard.press('6');
  await expect(verdict(page)).toContainText('opening is over');
  await page.keyboard.press('m');
  await expect(page.getByRole('heading', { name: 'Which shape are your pawns in?' })).toBeVisible();
});

test('before you move: C, N skips on, Y shows what to do, Enter goes on, the end says you need a plan', async ({ page }) => {
  await page.keyboard.press('c');
  await expect(page.locator('.ck h2')).toContainText('last move');
  await page.keyboard.press('n');
  await expect(page.locator('.ck .ckn')).toHaveText('Question 2 of 4');
  await page.keyboard.press('y');
  await expect(page.locator('.todo')).toContainText('Move it, guard it');
  await page.keyboard.press('Enter');
  await expect(page.locator('.ck .ckn')).toHaveText('Question 3 of 4');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.ck .ckn')).toHaveText('Question 2 of 4');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('n');
  await page.keyboard.press('n');
  await expect(page.locator('.ck.end')).toContainText('Deal with what you found first');
  await page.keyboard.press('r');
  for (const k of ['n', 'n', 'n', 'n']) await page.keyboard.press(k);
  await expect(page.locator('.ck.end')).toContainText('You need a plan');
});
