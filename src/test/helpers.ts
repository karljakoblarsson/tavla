import { expect, Page, Browser, Locator } from '@playwright/test';

// ---------------------------------------------------------------------------
// Selector primitives
//
// No CSS classes are used — Tailwind utility classes are implementation
// details and change freely.
//
// Semantic contract:
//   - Board columns  →  <section> elements (one per column, in document order)
//   - Cards          →  <article> elements inside a column section
//   - Drag ghost     →  any element with aria-label="Drag preview"
//   - User avatars   →  role="img" inside each online-user list item
//   - Everything else → ARIA roles, accessible names, and visible text
// ---------------------------------------------------------------------------

/** The nth column section (0-indexed). */
export const col = (page: Page, n: number): Locator =>
  page.locator('section').nth(n);

/** All card articles inside a column. */
export const cardsIn = (column: Locator): Locator =>
  column.getByRole('article');

/** The h2 heading of a column. */
export const headingOf = (column: Locator): Locator =>
  column.getByRole('heading', { level: 2 });

/** Locate a card anywhere on the board by its title text. */
export const card = (page: Page, title: string): Locator =>
  page.getByRole('article').filter({ hasText: title });

/** All list items in the subtasks list (call from a card detail page). */
export const subtasks = (page: Page): Locator =>
  page.getByRole('list', { name: /subtasks/i }).getByRole('listitem');

/** All list items in the online-users list (call after openMenu). */
export const onlineUsers = (page: Page): Locator =>
  page.getByRole('list', { name: /online users/i }).getByRole('listitem');

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------

export function generateBoardId(): string {
  return Math.random().toString(36).substring(2, 15);
}

/**
 * Navigate to a board as its creator: sets the pending-init flag so default
 * columns are created, then waits until the first column is visible.
 */
export async function gotoBoard(page: Page, boardId: string): Promise<void> {
  // Mark this board for initialization before the app scripts run.
  // addInitScript fires before page scripts on every navigation, so the flag
  // is always present even if the page reloads mid-test.
  await page.addInitScript(({ id, key }) => {
    try {
      const raw = localStorage.getItem(key);
      const list: string[] = raw ? JSON.parse(raw) : [];
      if (!list.includes(id)) list.push(id);
      localStorage.setItem(key, JSON.stringify(list));
    } catch { /* ignore */ }
  }, { id: boardId, key: 'tavla-pending-init' });
  await page.goto(`/${boardId}`);
  await page.locator('section').first().waitFor();
}

/**
 * Navigate to an existing board as a joining peer: does NOT set the init flag,
 * so no default columns are created locally — data arrives via WebRTC sync.
 */
export async function joinBoard(page: Page, boardId: string): Promise<void> {
  await page.goto(`/${boardId}`);
  await page.locator('section').first().waitFor({ timeout: 15000 });
}

/** Reload the page and wait until the board is interactive again. */
export async function reloadBoard(page: Page): Promise<void> {
  await page.reload();
  await page.locator('section').first().waitFor();
}

/** Open the board menu (the nav drawer) and wait for it to appear. */
export async function openMenu(page: Page): Promise<void> {
  await page.getByRole('button', { name: /menu/i }).click();
  await page.getByRole('navigation').waitFor();
}

// ---------------------------------------------------------------------------
// Multi-client helpers
// ---------------------------------------------------------------------------

/** Open a fresh browser context + page on a given board. */
export async function openClient(browser: Browser, boardId: string, touch = false, isCreator = true) {
  const context = await browser.newContext({ hasTouch: touch });
  const page = await context.newPage();
  if (isCreator) {
    await gotoBoard(page, boardId);
  } else {
    await joinBoard(page, boardId);
  }
  return { context, page };
}

/**
 * Open two fresh clients on the same new board and wait for WebRTC peers
 * to connect before returning.
 * Client A creates the board (gets default columns), client B joins and
 * receives the columns via WebRTC sync.
 */
export async function openTwoClients(browser: Browser) {
  const boardId = generateBoardId();
  const A = await openClient(browser, boardId, false, true);
  const B = await openClient(browser, boardId, false, false);
  await waitForPeerSync(A.page);
  return { boardId, A, B };
}

/**
 * Wait long enough for WebRTC peer discovery and initial Y.js sync to
 * complete between two clients on the same board.
 */
export async function waitForPeerSync(page: Page): Promise<void> {
  await page.waitForTimeout(3000);
}

// ---------------------------------------------------------------------------
// Card CRUD
// ---------------------------------------------------------------------------

/** Add a card to the nth column (0-indexed). */
export async function addCard(page: Page, title: string, columnIndex = 0): Promise<void> {
  await col(page, columnIndex).getByRole('button', { name: /add card/i }).click();
  await page.getByRole('textbox', { name: /card title/i }).fill(title);
  await page.getByRole('button', { name: /^add$/i }).click();
}

/**
 * Navigate to a card's detail view.
 * Clicks in the bottom padding of the card (outside the title button area)
 * so inline-title-edit doesn't intercept the click.
 */
export async function openCardDetail(page: Page, title: string): Promise<void> {
  const cardEl = card(page, title);
  const box = await cardEl.boundingBox();
  if (!box) throw new Error(`openCardDetail: card "${title}" not found`);
  // Click 4px from the bottom edge — inside the py-2 bottom padding, not on the title button
  await page.mouse.click(box.x + box.width / 2, box.y + box.height - 4);
  await page.waitForURL(/\/task\//);
}

/**
 * Delete a card via its detail view and navigate back to the board.
 */
export async function removeCard(page: Page, title: string): Promise<void> {
  await openCardDetail(page, title);
  await page.getByRole('button', { name: /delete card/i }).click();
  await page.getByRole('dialog').getByRole('button', { name: /delete/i }).click();
  await page.goBack();
}

/**
 * Delete a card via the task detail modal.
 * Navigates to the card detail, clicks Delete card, confirms.
 */
export async function removeCardViaMenu(page: Page, title: string): Promise<void> {
  await openCardDetail(page, title);
  await page.getByRole('button', { name: /delete card/i }).click();
  await page.getByRole('dialog').getByRole('button', { name: /delete/i }).click();
}

/**
 * Mouse-drag a card (by title) to the nth column and wait for it to land.
 */
export async function dragCard(page: Page, title: string, toColumnIndex: number): Promise<void> {
  await dragTo(page, card(page, title), col(page, toColumnIndex));
  await expect(cardsIn(col(page, toColumnIndex)).filter({ hasText: title })).toBeVisible({ timeout: 5000 });
}

/**
 * Touch-drag a card (by title) to the nth column and wait for it to land.
 */
export async function touchDragCard(page: Page, title: string, toColumnIndex: number): Promise<void> {
  await touchDragTo(page, card(page, title), col(page, toColumnIndex));
  await expect(cardsIn(col(page, toColumnIndex)).filter({ hasText: title })).toBeVisible({ timeout: 5000 });
}

// ---------------------------------------------------------------------------
// Card detail helpers (call while already on the card detail page)
// ---------------------------------------------------------------------------

/** Fill the description field and blur to save. */
export async function setCardDescription(page: Page, description: string): Promise<void> {
  const textarea = page.getByRole('textbox', { name: /description/i });
  // If description has content, the textarea is hidden (preview mode) — click Edit first
  if (!await textarea.isVisible()) {
    await page.getByRole('button', { name: /^edit$/i }).click();
  }
  await textarea.fill(description);
  await page.keyboard.press('Tab');
}

/**
 * Select a status/column by index in the status combobox.
 * Index 0 = first column, 1 = second, etc.
 */
export async function setCardStatus(page: Page, statusIndex: number): Promise<void> {
  await page.getByRole('combobox', { name: /status/i }).selectOption({ index: statusIndex });
}

/** Add a subtask with the given label. */
export async function addSubtask(page: Page, label: string): Promise<void> {
  await page.getByRole('textbox', { name: /add subtask/i }).fill(label);
  await page.getByRole('button', { name: /add subtask/i }).click();
}

/** Remove the subtask with the given label. */
export async function removeSubtask(page: Page, label: string): Promise<void> {
  await subtasks(page)
    .filter({ hasText: label })
    .getByRole('button', { name: /remove subtask/i })
    .click();
}

// ---------------------------------------------------------------------------
// Column CRUD
// ---------------------------------------------------------------------------

/** Add a new column with the given name. */
export async function addColumn(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: /add column/i }).click();
  await page.getByRole('textbox', { name: /column name/i }).fill(name);
  await page.getByRole('button', { name: /^add$/i }).click();
}

/** Rename a column by double-clicking its heading. */
export async function renameColumn(page: Page, columnIndex: number, newName: string): Promise<void> {
  await headingOf(col(page, columnIndex)).dblclick();
  await page.getByRole('textbox', { name: /column name/i }).clear();
  await page.getByRole('textbox', { name: /column name/i }).fill(newName);
  await page.keyboard.press('Enter');
}

/** Open the column management modal via the board menu. */
export async function openColumnsPage(page: Page): Promise<void> {
  await openMenu(page);
  await page.getByRole('link', { name: /manage columns/i }).click();
  await page.waitForURL(/\/columns/);
}

/** Rename a column via the column management page. */
export async function renameColumnViaMenu(page: Page, columnIndex: number, newName: string): Promise<void> {
  await openColumnsPage(page);
  const inputs = page.getByRole('textbox', { name: /column name/i });
  await inputs.nth(columnIndex).fill(newName);
  await page.keyboard.press('Enter');
  await page.goBack();
}

/** Delete a column via the column management page and confirm. */
export async function deleteColumn(page: Page, columnIndex: number): Promise<void> {
  await openColumnsPage(page);
  const deleteButtons = page.getByRole('button', { name: /delete column/i });
  await deleteButtons.nth(columnIndex).click();
  await page.getByRole('dialog').getByRole('button', { name: /delete/i }).click();
  await page.goBack();
}

// ---------------------------------------------------------------------------
// Drag primitives
// ---------------------------------------------------------------------------

/**
 * Mouse drag from `source` to `target`.
 * Moves gradually so drag-start and drag-over events fire correctly.
 */
export async function dragTo(page: Page, source: Locator, target: Locator): Promise<void> {
  const src = await source.boundingBox();
  const tgt = await target.boundingBox();
  if (!src || !tgt) throw new Error('dragTo: could not get bounding boxes');

  const sx = src.x + src.width / 2;
  const sy = src.y + src.height / 2;
  const tx = tgt.x + tgt.width / 2;
  const ty = tgt.y + tgt.height / 2;

  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + 5, sy + 5, { steps: 3 }); // nudge to trigger dragstart
  await page.mouse.move(tx, ty, { steps: 20 });
  await page.mouse.up();
}

/**
 * Touch drag from `source` to `target`.
 * Dispatches touchstart → touchmove (10 steps) → touchend on the source element.
 */
export async function touchDragTo(_page: Page, source: Locator, target: Locator): Promise<void> {
  const src = await source.boundingBox();
  const tgt = await target.boundingBox();
  if (!src || !tgt) throw new Error('touchDragTo: could not get bounding boxes');

  const sx = src.x + src.width / 2;
  const sy = src.y + src.height / 2;
  const tx = tgt.x + tgt.width / 2;
  const ty = tgt.y + tgt.height / 2;

  await source.evaluate(
    (el, { sx, sy, tx, ty }) => {
      const mk = (x: number, y: number): Touch =>
        new Touch({ identifier: Date.now(), target: el, clientX: x, clientY: y });

      el.dispatchEvent(new TouchEvent('touchstart', {
        bubbles: true, cancelable: true,
        touches: [mk(sx, sy)], changedTouches: [mk(sx, sy)],
      }));

      const steps = 10;
      for (let i = 1; i <= steps; i++) {
        const x = sx + ((tx - sx) * i) / steps;
        const y = sy + ((ty - sy) * i) / steps;
        el.dispatchEvent(new TouchEvent('touchmove', {
          bubbles: true, cancelable: true,
          touches: [mk(x, y)], changedTouches: [mk(x, y)],
        }));
      }

      el.dispatchEvent(new TouchEvent('touchend', {
        bubbles: true, cancelable: true,
        touches: [], changedTouches: [mk(tx, ty)],
      }));
    },
    { sx, sy, tx, ty },
  );
}

/**
 * Begin a touch drag on `source` and hold — dispatches touchstart + one
 * touchmove so the drag ghost appears, but does NOT end the drag.
 */
export async function touchDragHold(source: Locator): Promise<void> {
  const src = await source.boundingBox();
  if (!src) throw new Error('touchDragHold: could not get bounding box');

  const sx = src.x + src.width / 2;
  const sy = src.y + src.height / 2;

  await source.evaluate(
    (el, { sx, sy }) => {
      const mk = (x: number, y: number): Touch =>
        new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
      el.dispatchEvent(new TouchEvent('touchstart', {
        bubbles: true, cancelable: true,
        touches: [mk(sx, sy)], changedTouches: [mk(sx, sy)],
      }));
      el.dispatchEvent(new TouchEvent('touchmove', {
        bubbles: true, cancelable: true,
        touches: [mk(sx + 5, sy + 5)], changedTouches: [mk(sx + 5, sy + 5)],
      }));
    },
    { sx, sy },
  );
}

/** End an in-progress touch drag (touchend with no remaining touches). */
export async function touchDragEnd(source: Locator): Promise<void> {
  await source.evaluate(el => {
    el.dispatchEvent(new TouchEvent('touchend', {
      bubbles: true, cancelable: true, touches: [], changedTouches: [],
    }));
  });
}
