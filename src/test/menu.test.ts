import { test, expect } from '@playwright/test';
import { generateBoardId, gotoBoard, openMenu, onlineUsers, addCard, openCardDetail, addSubtask } from './helpers.js';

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

  test('copy link button is visible inside the menu', async ({ page }) => {
    await openMenu(page);
    await expect(page.getByRole('button', { name: /copy link/i })).toBeVisible();
  });

  test('copy link button copies the board URL to the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openMenu(page);
    await page.getByRole('button', { name: /copy link/i }).click();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain(boardId);
  });

  test('share URL displayed in the menu contains the board ID', async ({ page }) => {
    await openMenu(page);
    // URL is always displayed as a link in the share section
    await expect(page.getByRole('navigation').locator(`a[href*="${boardId}"]`).first()).toBeVisible();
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
    await expect(page.getByRole('button', { name: /copy link/i })).toBeVisible();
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
    await expect(page.getByRole('button', { name: /copy link/i })).toBeVisible();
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

// ---------------------------------------------------------------------------
// Menu — Subtask list setting
// ---------------------------------------------------------------------------

test.describe('Menu — Subtask list setting', () => {
  test('list subtasks on cards toggle is visible in menu', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await openMenu(page);
    await expect(page.getByRole('checkbox', { name: /list subtasks on cards/i })).toBeVisible();
  });

  test('enabling list subtasks shows subtask checkboxes on cards', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await addCard(page, 'Card with subs');
    await openCardDetail(page, 'Card with subs');
    await addSubtask(page, 'Sub A');
    await addSubtask(page, 'Sub B');
    await page.goBack();

    await openMenu(page);
    await page.getByRole('checkbox', { name: /list subtasks on cards/i }).check();
    await page.mouse.click(5, page.viewportSize()!.height / 2);

    const cardEl = page.getByRole('article').filter({ hasText: 'Card with subs' });
    await expect(cardEl.getByRole('checkbox', { name: 'Sub A' })).toBeVisible();
    await expect(cardEl.getByRole('checkbox', { name: 'Sub B' })).toBeVisible();
  });

  test('subtask can be checked from card view and persists in detail', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await addCard(page, 'Card for check');
    await openCardDetail(page, 'Card for check');
    await addSubtask(page, 'Check from card');
    await page.goBack();

    await openMenu(page);
    await page.getByRole('checkbox', { name: /list subtasks on cards/i }).check();
    await page.mouse.click(5, page.viewportSize()!.height / 2);

    const cardEl = page.getByRole('article').filter({ hasText: 'Card for check' });
    await cardEl.getByRole('checkbox', { name: 'Check from card' }).check();
    await expect(cardEl.getByRole('checkbox', { name: 'Check from card' })).toBeChecked();

    // Verify it persists in detail view — click bottom padding to avoid title button
    await openCardDetail(page, 'Card for check');
    // In detail view, scope to the subtasks list to avoid ambiguity
    await expect(page.getByRole('list', { name: /subtasks/i }).getByRole('checkbox', { name: 'Check from card' })).toBeChecked();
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
    // Tap in the bottom padding of the card to avoid the inline-edit title button
    const cardEl = page.getByRole('article').filter({ hasText: 'Detail card' });
    const box = await cardEl.boundingBox();
    if (box) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height - 4);
    await page.waitForURL(/\/task\//);
    await expect(page.getByRole('heading', { name: 'Detail card' })).toBeVisible();
  });
});
