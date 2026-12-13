// Looks: each screen must match its approved picture, so a change nobody meant shows up.
// After a deliberate design change, update them: scripts/docker-e2e.sh looks --update-snapshots (see README).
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
  await tile(page, 'Open file against two pawns').click();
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

test('opening', async ({ page }) => {
  await tile(page, 'Opening').click();
  await page.mouse.move(0, 0); // the click leaves the mouse over plan text, which would light up squares
  await shot(page, 'opening');
});

test('opening, last idea', async ({ page }) => {
  await tile(page, 'Opening').click();
  await page.keyboard.press('6');
  await page.mouse.move(0, 0);
  await shot(page, 'opening-last');
});

test('before you move: a yes', async ({ page }) => {
  await tile(page, 'Before you move').click();
  await page.keyboard.press('n');
  await page.keyboard.press('y');
  await shot(page, 'checklist-yes');
});

test('before you move: the end', async ({ page }) => {
  await tile(page, 'Before you move').click();
  for (const k of ['n', 'n', 'n', 'n']) await page.keyboard.press(k);
  await shot(page, 'checklist-end');
});

test('hovering a board word lights its squares', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'phones have no hover');
  await openStoryboard(page, STORYBOARDS[0]);
  await page.locator('.idea.on .term').first().hover();
  await shot(page, 'hover-term');
});

test('empty history', async ({ page }) => {
  await page.locator('header').getByRole('button', { name: 'History' }).click();
  await shot(page, 'history-empty');
});
