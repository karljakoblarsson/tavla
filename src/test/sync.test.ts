import { test, expect } from '@playwright/test';
import {
  col, cardsIn, headingOf, onlineUsers,
  openTwoClients,
  addCard, openCardDetail, removeCard,
  setCardDescription, addSubtask,
  addColumn, renameColumn, openMenu, dragTo,
} from './helpers.js';

test.describe('Multi-client Sync', () => {
  test.setTimeout(60000);

  test('card added on A appears on B', async ({ browser }) => {
    const { A, B } = await openTwoClients(browser);

    await addCard(A.page, 'Synced card');
    await expect(B.page.getByRole('article').filter({ hasText: 'Synced card' })).toBeVisible({ timeout: 15000 });

    await A.context.close();
    await B.context.close();
  });

  test('card deleted on A disappears on B', async ({ browser }) => {
    const { A, B } = await openTwoClients(browser);

    await addCard(A.page, 'Delete sync');
    await expect(B.page.getByRole('article').filter({ hasText: 'Delete sync' })).toBeVisible({ timeout: 15000 });

    await removeCard(A.page, 'Delete sync');
    await expect(B.page.getByRole('article').filter({ hasText: 'Delete sync' })).not.toBeVisible({ timeout: 10000 });

    await A.context.close();
    await B.context.close();
  });

  test('card moved to another column on A syncs to B', async ({ browser }) => {
    const { A, B } = await openTwoClients(browser);

    await addCard(A.page, 'State sync card');
    await expect(B.page.getByRole('article').filter({ hasText: 'State sync card' })).toBeVisible({ timeout: 15000 });

    await dragTo(A.page, cardsIn(col(A.page, 0)).first(), col(A.page, 1));
    await expect(cardsIn(col(B.page, 1)).filter({ hasText: 'State sync card' })).toBeVisible({ timeout: 15000 });

    await A.context.close();
    await B.context.close();
  });

  test('card description edited on A syncs to B', async ({ browser }) => {
    const { A, B } = await openTwoClients(browser);

    await addCard(A.page, 'Desc sync card');
    await expect(B.page.getByRole('article').filter({ hasText: 'Desc sync card' })).toBeVisible({ timeout: 15000 });

    await openCardDetail(A.page, 'Desc sync card');
    await setCardDescription(A.page, 'Synced description');

    await openCardDetail(B.page, 'Desc sync card');
    // Wait for description to sync, then switch to edit mode to verify the value
    await B.page.getByRole('button', { name: /^edit$/i }).waitFor({ timeout: 10000 });
    await B.page.getByRole('button', { name: /^edit$/i }).click();
    await expect(B.page.getByRole('textbox', { name: /description/i })).toHaveValue('Synced description');

    await A.context.close();
    await B.context.close();
  });

  test('subtask added on A syncs to B', async ({ browser }) => {
    const { A, B } = await openTwoClients(browser);

    await addCard(A.page, 'Subtask sync card');
    await expect(B.page.getByRole('article').filter({ hasText: 'Subtask sync card' })).toBeVisible({ timeout: 15000 });

    await openCardDetail(A.page, 'Subtask sync card');
    await addSubtask(A.page, 'Synced subtask');

    await openCardDetail(B.page, 'Subtask sync card');
    await expect(B.page.getByRole('checkbox', { name: 'Synced subtask' })).toBeVisible({ timeout: 10000 });

    await A.context.close();
    await B.context.close();
  });

  test('new column added on A appears on B', async ({ browser }) => {
    const { A, B } = await openTwoClients(browser);

    await addColumn(A.page, 'Synced Column');
    await expect(B.page.getByRole('heading', { name: 'Synced Column', level: 2 })).toBeVisible({ timeout: 15000 });

    await A.context.close();
    await B.context.close();
  });

  test('column renamed on A updates on B', async ({ browser }) => {
    const { A, B } = await openTwoClients(browser);

    await renameColumn(A.page, 0, 'Renamed Sync');
    await expect(headingOf(col(B.page, 0))).toHaveText('Renamed Sync', { timeout: 15000 });

    await A.context.close();
    await B.context.close();
  });

  test('both clients see each other in the online users list', async ({ browser }) => {
    const { A, B } = await openTwoClients(browser);
    await A.page.waitForTimeout(2000); // extra time for awareness to propagate

    await openMenu(A.page);
    await expect(onlineUsers(A.page)).toHaveCount(2, { timeout: 10000 });

    await openMenu(B.page);
    await expect(onlineUsers(B.page)).toHaveCount(2, { timeout: 10000 });

    await A.context.close();
    await B.context.close();
  });
});
