// The 9 phase 5 storyboards, walked by clicks the way a person would.
// Each must reach its plans in no more clicks than the approved prototype took.
import { test, expect } from '@playwright/test';
import { openApp, tile, pieceTile } from './helpers.ts';

type Step = string | { piece: string } | { answer: [question: string, answer: string] };

const STORYBOARDS: { name: string; steps: Step[]; first: string; context: string }[] = [
  { name: 'MG1 a shape you know', steps: ['Middlegame', 'Open file against two pawns', 'I have the open file'], first: 'Minority attack', context: 'You have the open file, they have two pawns' },
  { name: 'MG2 your lone d-pawn', steps: ['Middlegame', 'Lone centre pawn', 'The lone pawn is mine'], first: 'Keep pieces on', context: 'Your lone centre pawn' },
  { name: 'MG3 no picture fits', steps: ['Middlegame', 'None of these', { answer: ['The centre pawns are', 'Half-open'] }, { answer: ['Is there a file with only their pawn on it?', 'Yes'] }, { answer: ['Whose pawns are further up the board?', 'Theirs'] }, 'Show me plans'], first: 'only their pawn', context: 'Your description' },
  { name: 'MG4 locked pawn chain', steps: ['Middlegame', 'Chain aimed at the queenside', 'Their chain points at me'], first: 'beside your king', context: 'Their chain aims at your queenside' },
  { name: 'MG5 c-file rooks', steps: ['Middlegame', 'Two centre pawns against one', 'I have the two'], first: 'half-open file', context: 'You have two centre pawns, they have one' },
  { name: 'MG6 a pawn nobody can stop', steps: ['Middlegame', 'None of these', { answer: ['Does anyone have a pawn nobody can stop?', 'Mine'] }, { answer: ['Whose pawns are further up the board?', 'Theirs'] }, 'Show me plans'], first: 'passed pawn', context: 'Your description' },
  { name: 'EG1 rooks and passed pawns', steps: ['Endgame', 'We both have one', { piece: 'Your rook' }, { piece: 'Their rook' }, 'Show me plans'], first: 'Rook behind', context: 'You: rook. Them: rook, passed pawn: both' },
  { name: 'EG2 knight against bishop', steps: ['Endgame', { piece: 'Your knight' }, { piece: 'Their bishop' }, 'Show me plans'], first: 'king', context: 'You: knight. Them: bishop' },
  { name: 'EG3 rook and minor, level', steps: ['Endgame', { piece: 'Your rook' }, { piece: 'Your knight' }, { piece: 'Their rook' }, { piece: 'Their knight' }, 'Show me plans'], first: '7th rank', context: 'You: rook + knight. Them: rook + knight' },
];

for (const s of STORYBOARDS) {
  test(`${s.name}: reaches its plans in ${s.steps.length} clicks`, async ({ page }) => {
    await openApp(page);
    for (const step of s.steps) {
      if (typeof step === 'string') await tile(page, step).click();
      else if ('piece' in step) await pieceTile(page, step.piece).click();
      else await page.getByRole('group', { name: step.answer[0] }).getByRole('button', { name: step.answer[1], exact: true }).click();
    }
    const first = page.locator('.idea.on .v');
    await expect(first).toBeVisible();
    await expect(first).toContainText(new RegExp(s.first, 'i'));
    await expect(page.locator('#trail')).toContainText(s.context);
    await expect(page.locator('.bpane svg').first()).toBeVisible();
  });
}

test('History records each opened plan, and "Did it help?" sticks', async ({ page }) => {
  await openApp(page);
  await tile(page, 'Middlegame').click();
  await tile(page, 'Locked centre pawns').click();
  await page.locator('header').getByRole('button', { name: 'History' }).click();
  await expect(page.locator('.list .row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Yes', exact: true }).click();
  await page.reload();
  await page.locator('header').getByRole('button', { name: 'History' }).click();
  await expect(page.getByRole('button', { name: 'Yes', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Open' }).click();
  await expect(page.locator('.idea.on .v')).toContainText('reroute');
});

test('Export saves History as a JSON file', async ({ page }) => {
  await openApp(page);
  await tile(page, 'Middlegame').click();
  await tile(page, 'Locked centre pawns').click();
  await page.locator('header').getByRole('button', { name: 'History' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export/ }).click()]);
  expect(download.suggestedFilename()).toMatch(/^pawnbreak-history-\d{4}-\d\d-\d\d\.json$/);
  const data = JSON.parse(await (await download.createReadStream()).toArray().then((c) => Buffer.concat(c).toString()));
  expect(data.app).toBe('Pawnbreak');
  expect(data.history).toHaveLength(1);
  expect(data.history[0].first).toContain('reroute');
});

test('a plan seen 4 times shrinks to its verdict', async ({ page }) => {
  await openApp(page);
  for (let i = 0; i < 5; i++) {
    await page.locator('#brand').click();
    await tile(page, 'Middlegame').click();
    await tile(page, 'Locked centre pawns').click();
  }
  await expect(page.locator('.seen')).toHaveText("You've seen this 4 times.");
  await page.getByRole('button', { name: 'Why, and when to wait' }).click();
  await expect(page.locator('.why')).toBeVisible();
});
