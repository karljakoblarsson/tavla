import { test, expect } from '@playwright/test';
import {
  col, cardsIn,
  generateBoardId, gotoBoard,
  addCard, dragTo, touchDragTo, touchDragHold, touchDragEnd,
} from './helpers.js';

// ---------------------------------------------------------------------------
// Drag and Drop — Desktop (mouse)
// ---------------------------------------------------------------------------

test.describe('Drag and Drop - Desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await gotoBoard(page, generateBoardId());
  });

  test('drag a card from one column to another', async ({ page }) => {
    await addCard(page, 'Draggable card', 0);
    await expect(cardsIn(col(page, 0))).toHaveCount(1);

    await dragTo(page, cardsIn(col(page, 0)).first(), col(page, 1));

    await expect(cardsIn(col(page, 1)).filter({ hasText: 'Draggable card' })).toBeVisible({ timeout: 5000 });
    await expect(cardsIn(col(page, 0))).toHaveCount(0);
  });

  test('a drag ghost is visible while dragging', async ({ page }) => {
    await addCard(page, 'Ghost card', 0);
    const firstCard = cardsIn(col(page, 0)).first();
    const box = await firstCard.boundingBox();
    if (!box) throw new Error('Card bounding box not found');

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 5, box.y + 5, { steps: 3 });

    await expect(page.getByLabel('Drag preview')).toBeVisible();
    await page.mouse.up();
  });

  test('reorder cards within the same column', async ({ page }) => {
    await addCard(page, 'First card', 0);
    await addCard(page, 'Second card', 0);
    await expect(cardsIn(col(page, 0))).toHaveCount(2);

    await dragTo(page, cardsIn(col(page, 0)).nth(1), cardsIn(col(page, 0)).first());

    await expect(cardsIn(col(page, 0)).first()).toContainText('Second card', { timeout: 5000 });
  });
});

// ---------------------------------------------------------------------------
// Drag and Drop — Mobile (touch)
// ---------------------------------------------------------------------------

test.describe('Drag and Drop - Mobile', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await gotoBoard(page, generateBoardId());
  });

  test('touch drag moves a card to another column', async ({ page }) => {
    await addCard(page, 'Touch draggable', 0);

    await touchDragTo(page, cardsIn(col(page, 0)).first(), col(page, 1));

    await expect(cardsIn(col(page, 1)).filter({ hasText: 'Touch draggable' })).toBeVisible({ timeout: 5000 });
  });

  test('a drag ghost is visible during a touch drag', async ({ page }) => {
    await addCard(page, 'Ghost on mobile', 0);
    const firstCard = cardsIn(col(page, 0)).first();

    await touchDragHold(firstCard);
    await expect(page.getByLabel('Drag preview')).toBeVisible();
    await touchDragEnd(firstCard);
  });

  test('touch drag reorders cards within the same column', async ({ page }) => {
    await addCard(page, 'Alpha', 0);
    await addCard(page, 'Beta', 0);
    await expect(cardsIn(col(page, 0))).toHaveCount(2);

    await touchDragTo(page, cardsIn(col(page, 0)).nth(1), cardsIn(col(page, 0)).first());

    await expect(cardsIn(col(page, 0)).first()).toContainText('Beta', { timeout: 5000 });
  });
});
