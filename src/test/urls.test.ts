import { test, expect } from '@playwright/test';
import { generateBoardId, gotoBoard, addCard, openCardDetail } from './helpers.js';

test.describe('URL Patterns', () => {
  test('navigating to a board ID renders the board', async ({ page }) => {
    const boardId = generateBoardId();
    await page.goto(`/${boardId}`);
    await expect(page.locator('section').first()).toBeVisible();
    expect(page.url()).toContain(boardId);
  });

  test('card detail URL contains board ID and /task/ segment', async ({ page }) => {
    const boardId = generateBoardId();
    await gotoBoard(page, boardId);
    await addCard(page, 'URL test card');
    await openCardDetail(page, 'URL test card');
    expect(page.url()).toContain(boardId);
    expect(page.url()).toMatch(/\/task\//);
  });

  test('back navigation from card detail returns to the board URL', async ({ page }) => {
    const boardId = generateBoardId();
    await gotoBoard(page, boardId);
    await addCard(page, 'Nav card');
    await openCardDetail(page, 'Nav card');
    await page.goBack();
    await expect(page.locator('section').first()).toBeVisible();
    expect(page.url()).toContain(boardId);
    expect(page.url()).not.toMatch(/\/task\//);
  });

  test('root URL shows a board', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('section').first()).toBeVisible({ timeout: 5000 });
  });

  test('visiting a fresh board ID creates an empty board', async ({ page }) => {
    const boardId = generateBoardId();
    await page.goto(`/${boardId}`);
    await page.locator('section').first().waitFor();
    await expect(page.getByRole('article')).toHaveCount(0);
  });
});
