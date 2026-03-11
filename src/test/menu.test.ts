import { test, expect } from '@playwright/test';
import { generateBoardId, gotoBoard, openMenu, onlineUsers } from './helpers.js';

// ---------------------------------------------------------------------------
// Menu — Share and Online Users
// ---------------------------------------------------------------------------

test.describe('Menu', () => {
  let boardId: string;

  test.beforeEach(async ({ page }) => {
    boardId = generateBoardId();
    await gotoBoard(page, boardId);
  });

  test('open menu via the menu button', async ({ page }) => {
    await openMenu(page);
    await expect(page.getByRole('navigation')).toBeVisible();
  });

  test('close menu by clicking outside it', async ({ page }) => {
    await openMenu(page);
    const vp = page.viewportSize()!;
    await page.mouse.click(vp.width - 5, vp.height / 2);
    await expect(page.getByRole('navigation')).not.toBeVisible();
  });

  test('share button is visible inside the menu', async ({ page }) => {
    await openMenu(page);
    await expect(page.getByRole('button', { name: /share/i })).toBeVisible();
  });

  test('share button copies the board URL to the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openMenu(page);
    await page.getByRole('button', { name: /share/i }).click();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain(boardId);
  });

  test('share URL displayed after clicking share contains the board ID', async ({ page }) => {
    await openMenu(page);
    await page.getByRole('button', { name: /share/i }).click();
    // URL may appear in a readonly textbox, output element, or aria-labelled element
    const shareDisplay = page.getByRole('textbox', { name: /share url/i })
      .or(page.locator('[aria-label="Share URL"]'))
      .or(page.locator('output'));
    await expect(shareDisplay).toContainText(boardId);
  });

  test('current user appears in the online users list', async ({ page }) => {
    await openMenu(page);
    await expect(onlineUsers(page)).toHaveCount(1);
  });

  test('current user is marked with a "(you)" indicator', async ({ page }) => {
    await openMenu(page);
    await expect(page.getByText(/\(you\)/i)).toBeVisible();
  });

  test('user avatars have a non-transparent background color', async ({ page }) => {
    await openMenu(page);
    const avatar = onlineUsers(page).first().getByRole('img');
    await expect(avatar).toBeVisible();
    const bg = await avatar.evaluate(el => getComputedStyle(el).backgroundColor);
    expect(bg).not.toBe('');
    expect(bg).not.toBe('rgba(0, 0, 0, 0)');
  });
});

// ---------------------------------------------------------------------------
// Menu — Desktop layout
// ---------------------------------------------------------------------------

test.describe('Menu - Desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('menu is fully functional on a desktop viewport', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await openMenu(page);
    await expect(page.getByRole('navigation')).toBeVisible();
    await expect(page.getByRole('button', { name: /share/i })).toBeVisible();
    await expect(page.getByRole('list', { name: /online users/i })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Menu — Mobile layout
// ---------------------------------------------------------------------------

test.describe('Menu - Mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('menu is fully functional on a mobile viewport', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await openMenu(page);
    await expect(page.getByRole('navigation')).toBeVisible();
    await expect(page.getByRole('button', { name: /share/i })).toBeVisible();
    await expect(page.getByRole('list', { name: /online users/i })).toBeVisible();
  });

  test('tapping outside the menu closes it on mobile', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await openMenu(page);
    await page.mouse.click(5, page.viewportSize()!.height / 2);
    await expect(page.getByRole('navigation')).not.toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Responsive UI
// ---------------------------------------------------------------------------

test.describe('Responsive UI - Desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('all columns are visible side by side on a wide viewport', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await expect(page.locator('section').first()).toBeVisible();
    await expect(page.locator('section').last()).toBeVisible();
  });
});

test.describe('Responsive UI - Mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('board is usable on a mobile viewport', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await expect(page.locator('section').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /menu/i })).toBeVisible();
  });

  test('add card works via tap on mobile', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await page.locator('section').first().getByRole('button', { name: /add card/i }).tap();
    await page.getByRole('textbox', { name: /card title/i }).fill('Mobile card');
    await page.getByRole('button', { name: /^add$/i }).tap();
    await expect(page.getByRole('article').filter({ hasText: 'Mobile card' })).toBeVisible();
  });

  test('card detail is accessible by tapping a card on mobile', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await page.locator('section').first().getByRole('button', { name: /add card/i }).tap();
    await page.getByRole('textbox', { name: /card title/i }).fill('Detail card');
    await page.getByRole('button', { name: /^add$/i }).tap();
    await page.getByRole('article').filter({ hasText: 'Detail card' }).tap();
    await page.waitForURL(/\/task\//);
    await expect(page.getByRole('heading', { name: 'Detail card' })).toBeVisible();
  });
});
