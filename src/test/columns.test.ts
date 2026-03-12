import { test, expect } from '@playwright/test';
import {
  col, cardsIn, headingOf,
  generateBoardId, gotoBoard,
  addCard, addColumn, renameColumn, renameColumnViaMenu, deleteColumn, openColumnsPage,
} from './helpers.js';

test.describe('Columns', () => {
  test.beforeEach(async ({ page }) => {
    await gotoBoard(page, generateBoardId());
  });

  test('board has default columns on first load', async ({ page }) => {
    await expect(page.locator('section')).toHaveCount(3);
  });

  test('add a new column', async ({ page }) => {
    const initial = await page.locator('section').count();
    await addColumn(page, 'Review');
    await expect(page.locator('section')).toHaveCount(initial + 1);
    await expect(page.getByRole('heading', { name: 'Review', level: 2 })).toBeVisible();
  });

  test('rename a column by double-clicking its heading', async ({ page }) => {
    await renameColumn(page, 0, 'Renamed Column');
    await expect(headingOf(col(page, 0))).toHaveText('Renamed Column');
  });

  test('rename a column via the column options menu', async ({ page }) => {
    await renameColumnViaMenu(page, 0, 'Via Menu');
    await expect(headingOf(col(page, 0))).toHaveText('Via Menu');
  });

  test('remove an empty column', async ({ page }) => {
    const initial = await page.locator('section').count();
    await deleteColumn(page, 0);
    await expect(page.locator('section')).toHaveCount(initial - 1);
  });

  test('deleting a column with cards shows a confirmation dialog', async ({ page }) => {
    await addCard(page, 'Orphan card', 0);
    await openColumnsPage(page);
    await page.getByRole('button', { name: /delete column/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: /delete/i }).click();
    await page.goBack();
    // Card must survive in the remaining board
    await expect(page.getByRole('article').filter({ hasText: 'Orphan card' })).toBeVisible();
  });

  test('add a column and immediately add a card to it', async ({ page }) => {
    await addColumn(page, 'New Column');
    const newCol = page.locator('section').last();
    await newCol.getByRole('button', { name: /add card/i }).click();
    await page.getByRole('textbox', { name: /card title/i }).fill('Card in new column');
    await page.getByRole('button', { name: /^add$/i }).click();
    await expect(cardsIn(newCol).filter({ hasText: 'Card in new column' })).toBeVisible();
  });

  test('renaming a column keeps its cards in place', async ({ page }) => {
    await addCard(page, 'Stays here', 0);
    await renameColumn(page, 0, 'Renamed with cards');
    await expect(cardsIn(col(page, 0)).filter({ hasText: 'Stays here' })).toBeVisible();
  });
});
