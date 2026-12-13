// Looks: each screen must match its approved picture. The pictures were first captured from
// the approved prototype v10.15 (PROTOTYPE=1 npm run e2e:update -- looks), so the port had to match it.
// After a deliberate design change, update them: npm run e2e:update (see README).
import { test, expect, type Page } from '@playwright/test';
import { openApp, openStoryboard, tile, pieceTile } from './helpers.ts';

const shot = (page: Page, name: string) => expect(page).toHaveScreenshot(name + '.png', { fullPage: true });

test.beforeEach(async ({ page }) => { await openApp(page); });

test('home', async ({ page }) => { await shot(page, 'home'); });

test('middlegame shapes', async ({ page }) => {
  await tile(page, 'Middlegame').click();
  await shot(page, 'middlegame');
});

test('side sheet', async ({ page }) => {
  await tile(page, 'Middlegame').click();
  await tile(page, 'c-file against c+d').click();
  await shot(page, 'side-sheet');
});

test('describe the pawns', async ({ page }) => {
  await tile(page, 'Middlegame').click();
  await tile(page, 'None of these').click();
  await shot(page, 'questions');
});

test('endgame screen with pieces picked', async ({ page }) => {
  await tile(page, 'Endgame').click();
  await tile(page, 'I have one').click();
  await pieceTile(page, 'Your rook').click();
  await pieceTile(page, 'Their rook').click();
  await pieceTile(page, 'Their rook').click();
  await page.mouse.move(0, 0);
  await shot(page, 'endgame');
});

test('bishops question', async ({ page }) => {
  await tile(page, 'Endgame').click();
  await pieceTile(page, 'Your bishop').click();
  await pieceTile(page, 'Their bishop').click();
  await page.getByRole('button', { name: /Show me plans/ }).click();
  await shot(page, 'bishops-sheet');
});

const STORYBOARDS = [
  'Early middlegame: a shape you know', 'Early middlegame: your lone d-pawn', 'Early middlegame: no picture fits',
  'Late middlegame: locked pawn chain', 'Late middlegame: a plan you have seen before', 'Late middlegame: a pawn nobody can stop',
  'Endgame: rooks and passed pawns', 'Endgame: your knight against a bishop', 'Endgame: rook and minor piece, level',
];
STORYBOARDS.forEach((name, i) => {
  test(`storyboard ${i + 1}: ${name}`, async ({ page }) => {
    await openStoryboard(page, name);
    if (await page.getByRole('button', { name: /Show me plans/ }).isVisible()) {
      await page.getByRole('button', { name: /Show me plans/ }).click();
    }
    await page.mouse.move(0, 0);
    await shot(page, `storyboard-${i + 1}`);
  });
});

test('how steps', async ({ page }) => {
  await openStoryboard(page, STORYBOARDS[0]);
  await page.keyboard.press('h');
  await page.keyboard.press('ArrowRight');
  await page.mouse.move(0, 0);
  await shot(page, 'how-steps');
});

test('second plan picked', async ({ page }) => {
  await openStoryboard(page, STORYBOARDS[6]);
  await page.keyboard.press('ArrowRight');
  await shot(page, 'second-plan');
});

test('learn', async ({ page }) => {
  await page.locator('header').getByRole('button', { name: 'Learn' }).click();
  await shot(page, 'learn');
});

test('learn one shape', async ({ page }) => {
  await page.locator('header').getByRole('button', { name: 'Learn' }).click();
  await tile(page, 'Lone d-pawn').click();
  await shot(page, 'learn-shape');
});

test('empty history', async ({ page }) => {
  await page.locator('header').getByRole('button', { name: 'History' }).click();
  await shot(page, 'history-empty');
});
