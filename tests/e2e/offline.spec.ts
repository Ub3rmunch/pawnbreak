// Install and offline: the app has what a browser needs to install it, and opens with the network off.
import { test, expect } from '@playwright/test';
import { openApp, tile } from './helpers.ts';

test('opens and finds plans with the network off', async ({ page, context }) => {
  await openApp(page);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); // the service worker now controls the page
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Stuck? Pick the phase.' })).toBeVisible();
  await tile(page, 'Middlegame').click();
  await tile(page, 'Locked centre pawns').click();
  await expect(page.locator('.idea.on .v')).toContainText('reroute');
  expect(await page.evaluate(() => document.fonts.check('850 20px Archivo'))).toBe(true);
});

test('has an install manifest with icons', async ({ page, request }) => {
  await openApp(page);
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(href!)).json();
  expect(manifest.name).toBe('Pawnbreak');
  expect(manifest.display).toBe('standalone');
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok(), icon.src).toBe(true);
});
