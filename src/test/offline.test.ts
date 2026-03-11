import { test, expect, Page } from '@playwright/test';
import {
  col, cardsIn,
  generateBoardId, gotoBoard, reloadBoard, openClient,
  addCard, dragCard,
} from './helpers.js';

// ---------------------------------------------------------------------------
// Offline and Persistence
// ---------------------------------------------------------------------------

test.describe('Offline and Persistence', () => {
  test('cards persist after page reload', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await addCard(page, 'Persistent card');
    await page.waitForTimeout(1000); // allow IndexedDB write to settle
    await reloadBoard(page);
    await expect(page.getByRole('article').filter({ hasText: 'Persistent card' })).toBeVisible();
  });

  test('card column persists after reload', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await addCard(page, 'State persistent', 0);
    await dragCard(page, 'State persistent', 1);

    await page.waitForTimeout(1000);
    await reloadBoard(page);

    await expect(cardsIn(col(page, 1)).filter({ hasText: 'State persistent' })).toBeVisible();
  });

  test('card added while offline is saved locally and survives reconnect', async ({ page, context }) => {
    await gotoBoard(page, generateBoardId());
    await page.waitForTimeout(1000);

    await context.setOffline(true);
    await addCard(page, 'Offline card');
    await expect(page.getByRole('article').filter({ hasText: 'Offline card' })).toBeVisible();

    await context.setOffline(false);
    await expect(page.getByRole('article').filter({ hasText: 'Offline card' })).toBeVisible();
  });

  test('offline edits on B sync to A when B reconnects', async ({ browser }) => {
    test.setTimeout(90000);
    const boardId = generateBoardId();

    const A = await openClient(browser, boardId);
    const B = await openClient(browser, boardId);
    await A.page.waitForTimeout(3000);

    // Confirm live sync is working before going offline
    await addCard(A.page, 'Online card A');
    await expect(B.page.getByRole('article').filter({ hasText: 'Online card A' })).toBeVisible({ timeout: 15000 });

    // B goes offline and makes a local edit
    await B.context.setOffline(true);
    await addCard(B.page, 'Offline card B');
    await expect(B.page.getByRole('article').filter({ hasText: 'Offline card B' })).toBeVisible();

    // A adds a card while B is offline
    await addCard(A.page, 'Card added while B offline');

    // B reconnects — Y.js should merge both sides
    await B.context.setOffline(false);

    await expect(A.page.getByRole('article').filter({ hasText: 'Offline card B' })).toBeVisible({ timeout: 20000 });
    await expect(B.page.getByRole('article').filter({ hasText: 'Card added while B offline' })).toBeVisible({ timeout: 20000 });

    await A.context.close();
    await B.context.close();
  });

  test('three clients edit while offline and all changes merge on reconnect', async ({ browser }) => {
    test.setTimeout(90000);
    const boardId = generateBoardId();

    const A = await openClient(browser, boardId);
    const B = await openClient(browser, boardId);
    const C = await openClient(browser, boardId);
    await A.page.waitForTimeout(3000);

    await A.context.setOffline(true);
    await B.context.setOffline(true);
    await C.context.setOffline(true);

    await addCard(A.page, 'Card from A');
    await addCard(B.page, 'Card from B');
    await addCard(C.page, 'Card from C');

    await A.context.setOffline(false);
    await B.context.setOffline(false);
    await C.context.setOffline(false);

    const allTitles: [string, Page][] = [
      ['Card from A', A.page], ['Card from B', A.page], ['Card from C', A.page],
      ['Card from A', B.page], ['Card from B', B.page], ['Card from C', B.page],
      ['Card from A', C.page], ['Card from B', C.page], ['Card from C', C.page],
    ];
    for (const [title, pg] of allTitles) {
      await expect(pg.getByRole('article').filter({ hasText: title })).toBeVisible({ timeout: 30000 });
    }

    await A.context.close();
    await B.context.close();
    await C.context.close();
  });
});

// ---------------------------------------------------------------------------
// Service Worker
// ---------------------------------------------------------------------------

test.describe('Service Worker', () => {
  test('service worker is registered', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    const registered = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      return (await navigator.serviceWorker.getRegistrations()).length > 0;
    });
    expect(registered).toBe(true);
  });

  test('app loads from cache while offline', async ({ page, context }) => {
    await gotoBoard(page, generateBoardId());
    await page.waitForTimeout(3000); // let the SW cache assets

    await context.setOffline(true);
    await page.reload();

    await expect(page.locator('section').first()).toBeVisible({ timeout: 10000 });
    await context.setOffline(false);
  });
});
