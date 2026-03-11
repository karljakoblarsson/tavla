import { test, expect } from '@playwright/test';
import { generateBoardId, gotoBoard, openMenu } from './helpers.js';

test.describe('Multiple Boards and Recent Lists', () => {
  test('each visited board is tracked in the menu', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await gotoBoard(page, generateBoardId());

    await openMenu(page);
    await expect(
      page.getByRole('list', { name: /recent boards|your boards/i }).getByRole('link'),
    ).toHaveCount(2);
  });

  test('create a new board from the menu', async ({ page, context }) => {
    await gotoBoard(page, generateBoardId());
    await openMenu(page);

    const [newPage] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('link', { name: /new board/i }).click(),
    ]);

    await newPage.waitForLoadState();
    await expect(newPage.locator('section').first()).toBeVisible();
  });

  test('click a recent board in the menu navigates to it', async ({ page }) => {
    const id1 = generateBoardId();
    await gotoBoard(page, id1);
    await gotoBoard(page, generateBoardId());

    await openMenu(page);
    await page.getByRole('list', { name: /recent boards|your boards/i })
      .getByRole('link')
      .filter({ hasText: id1 })
      .click();

    expect(page.url()).toContain(id1);
  });

  test('forgetting a board removes it from the recent list', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await gotoBoard(page, generateBoardId());

    await openMenu(page);
    const recentList = page.getByRole('list', { name: /recent boards|your boards/i });
    await expect(recentList.getByRole('link')).toHaveCount(2);

    await recentList.getByRole('button', { name: /forget/i }).first().click();
    await expect(recentList.getByRole('link')).toHaveCount(1);
  });

  test('board name set in menu shows up in the recent list', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await openMenu(page);
    await page.getByRole('textbox', { name: /board name/i }).fill('My Project Board');
    await page.keyboard.press('Tab');

    await expect(
      page.getByRole('list', { name: /recent boards|your boards/i })
        .getByRole('link')
        .filter({ hasText: 'My Project Board' }),
    ).toBeVisible();
  });
});
