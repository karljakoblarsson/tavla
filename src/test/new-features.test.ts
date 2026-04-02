import { test, expect } from '@playwright/test';
import {
  col, subtasks,
  generateBoardId, gotoBoard,
  addCard, openCardDetail, openMenu, addSubtask,
} from './helpers.js';

// ---------------------------------------------------------------------------
// Feature 1 — Edit card title in card detail
// ---------------------------------------------------------------------------

test.describe('Card Detail — Edit Title', () => {
  test.beforeEach(async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await addCard(page, 'Original Title');
    await openCardDetail(page, 'Original Title');
  });

  test('clicking the h1 title switches it to an editable input', async ({ page }) => {
    await page.getByRole('heading', { level: 1, name: /original title/i }).click();
    await expect(page.getByRole('textbox', { name: /task title/i })).toBeVisible();
  });

  test('editing title and pressing Enter saves it', async ({ page }) => {
    await page.getByRole('heading', { level: 1, name: /original title/i }).click();
    await page.getByRole('textbox', { name: /task title/i }).fill('Updated Title');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: /updated title/i })).toBeVisible();
  });

  test('edited title persists after navigating back and returning', async ({ page }) => {
    await page.getByRole('heading', { level: 1, name: /original title/i }).click();
    await page.getByRole('textbox', { name: /task title/i }).fill('Persisted Title');
    await page.keyboard.press('Enter');
    await page.goBack();
    await openCardDetail(page, 'Persisted Title');
    await expect(page.getByRole('heading', { level: 1, name: /persisted title/i })).toBeVisible();
  });

  test('pressing Escape cancels title edit without closing the modal', async ({ page }) => {
    await page.getByRole('heading', { level: 1, name: /original title/i }).click();
    await page.getByRole('textbox', { name: /task title/i }).fill('Cancelled');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { level: 1, name: /original title/i })).toBeVisible();
    // Modal is still open (URL still contains /task/)
    expect(page.url()).toContain('/task/');
  });

  test('updated title appears in the board after navigating back', async ({ page }) => {
    await page.getByRole('heading', { level: 1, name: /original title/i }).click();
    await page.getByRole('textbox', { name: /task title/i }).fill('Header Title');
    await page.keyboard.press('Enter');
    await page.goBack();
    await expect(page.getByRole('article').filter({ hasText: 'Header Title' })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Feature 2 — Subtask drag-and-drop (comprehensive)
// ---------------------------------------------------------------------------

test.describe('Subtasks — Drag to Reorder (Fix)', () => {
  test.beforeEach(async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await addCard(page, 'Reorder card');
    await openCardDetail(page, 'Reorder card');
    await addSubtask(page, 'Alpha');
    await addSubtask(page, 'Beta');
    await addSubtask(page, 'Gamma');
  });

  test('drag last subtask to first position', async ({ page }) => {
    await page.evaluate(() => {
      const list = document.querySelector('[aria-label="Subtasks"]')!;
      const items = [...list.querySelectorAll('li[draggable]')];
      const source = items[2]; // Gamma
      const target = items[0]; // Alpha

      source.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }));
      target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true }));
      target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true }));
      source.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true }));
    });

    await expect(subtasks(page).nth(0)).toContainText('Gamma', { timeout: 5000 });
    await expect(subtasks(page).nth(1)).toContainText('Alpha', { timeout: 2000 });
    await expect(subtasks(page).nth(2)).toContainText('Beta', { timeout: 2000 });
  });

  test('drag first subtask to end of list via end drop zone', async ({ page }) => {
    await page.evaluate(() => {
      const list = document.querySelector('[aria-label="Subtasks"]')!;
      const items = [...list.querySelectorAll('li[draggable]')];
      const source = items[0]; // Alpha
      const endZone = list.querySelector('[data-end-drop-zone]') ?? list;

      source.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }));
      endZone.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true }));
      endZone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true }));
      source.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true }));
    });

    await expect(subtasks(page).nth(0)).toContainText('Beta', { timeout: 5000 });
    await expect(subtasks(page).nth(1)).toContainText('Gamma', { timeout: 2000 });
    await expect(subtasks(page).nth(2)).toContainText('Alpha', { timeout: 2000 });
  });

  test('drag middle subtask to first position', async ({ page }) => {
    await page.evaluate(() => {
      const list = document.querySelector('[aria-label="Subtasks"]')!;
      const items = [...list.querySelectorAll('li[draggable]')];
      const source = items[1]; // Beta
      const target = items[0]; // Alpha

      source.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }));
      target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true }));
      target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true }));
      source.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true }));
    });

    await expect(subtasks(page).nth(0)).toContainText('Beta', { timeout: 5000 });
    await expect(subtasks(page).nth(1)).toContainText('Alpha', { timeout: 2000 });
    await expect(subtasks(page).nth(2)).toContainText('Gamma', { timeout: 2000 });
  });
});

// ---------------------------------------------------------------------------
// Feature 3 — Column width slider
// ---------------------------------------------------------------------------

test.describe('Menu — Column Width Slider', () => {
  test('column width slider is visible in the menu', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await openMenu(page);
    await expect(page.getByRole('slider', { name: /column width/i })).toBeVisible();
  });

  test('columns default to the standard width', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    const width = await col(page, 0).evaluate(el => el.getBoundingClientRect().width);
    expect(width).toBeGreaterThan(240);
    expect(width).toBeLessThan(360);
  });

  test('increasing the slider value makes columns wider', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    const before = await col(page, 0).evaluate(el => el.getBoundingClientRect().width);

    await openMenu(page);
    const slider = page.getByRole('slider', { name: /column width/i });
    // Move slider to max
    await slider.fill('440');
    const vp = page.viewportSize()!;
    await page.mouse.click(vp.width - 5, vp.height / 2); // close menu

    const after = await col(page, 0).evaluate(el => el.getBoundingClientRect().width);
    expect(after).toBeGreaterThan(before + 50);
  });
});

test.describe('Column Width — Mobile cap at 70vw', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('columns do not exceed 70% of viewport width on mobile', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    const colWidth = await col(page, 0).evaluate(el => el.getBoundingClientRect().width);
    expect(colWidth).toBeLessThanOrEqual(390 * 0.7 + 2); // +2 for rounding
  });
});

// ---------------------------------------------------------------------------
// Feature 4 — Card detail dialog takes up more space
// ---------------------------------------------------------------------------

test.describe('Card Detail — Dialog Size', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('card detail dialog is at least 500px wide on desktop', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await addCard(page, 'Wide dialog card');
    await openCardDetail(page, 'Wide dialog card');

    // The modal inner container
    const modalWidth = await page.locator('div.bg-white.rounded.shadow-2xl').first()
      .evaluate(el => el.getBoundingClientRect().width);
    expect(modalWidth).toBeGreaterThan(500);
  });

  test('description textarea has enough height for at least 6 rows by default', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await addCard(page, 'Tall textarea');
    await openCardDetail(page, 'Tall textarea');

    const h = await page.getByRole('textbox', { name: /description/i })
      .evaluate(el => el.getBoundingClientRect().height);
    expect(h).toBeGreaterThan(100); // ≈ 6+ rows
  });

  test('description textarea grows when content is added', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await addCard(page, 'Growing textarea');
    await openCardDetail(page, 'Growing textarea');

    const textarea = page.getByRole('textbox', { name: /description/i });
    // Click to focus (triggers onFocus → setEditingDesc(true), keeps textarea visible while typing)
    await textarea.click();
    const before = await textarea.evaluate(el => el.getBoundingClientRect().height);

    await textarea.fill(
      'Line 1\nLine 2\nLine 3\nLine 4\nLine 5\nLine 6\nLine 7\nLine 8\nLine 9\nLine 10'
    );

    const after = await textarea.evaluate(el => el.getBoundingClientRect().height);
    expect(after).toBeGreaterThan(before);
  });
});

// ---------------------------------------------------------------------------
// Feature 5 — Board background CSS setting
// ---------------------------------------------------------------------------

test.describe('Menu — Board Background', () => {
  test('background CSS input is visible in the menu', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await openMenu(page);
    await expect(page.getByRole('textbox', { name: /background/i })).toBeVisible();
  });

  test('entering background CSS applies it to the board', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await openMenu(page);
    const input = page.getByRole('textbox', { name: /background/i });
    await input.fill('background-color: rgb(255, 0, 0)');
    await input.blur();
    const vp = page.viewportSize()!;
    await page.mouse.click(vp.width - 5, vp.height / 2);
    await page.getByRole('navigation').waitFor({ state: 'hidden' });

    const bg = await page.locator('[aria-label="Board"]')
      .evaluate(el => getComputedStyle(el).backgroundColor);
    expect(bg).toBe('rgb(255, 0, 0)');
  });

  test('board has a visible default background (image or color)', async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    const { bgColor, bgImage } = await page.locator('[aria-label="Board"]').evaluate(el => ({
      bgColor: getComputedStyle(el).backgroundColor,
      bgImage: getComputedStyle(el).backgroundImage,
    }));
    // Default background should be non-transparent color OR a background-image
    const hasColor = bgColor !== 'rgba(0, 0, 0, 0)';
    const hasImage = bgImage !== 'none' && bgImage !== '';
    expect(hasColor || hasImage).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Feature 6 — Inline card title edit in board view
// ---------------------------------------------------------------------------

test.describe('Board View — Inline Card Title Edit', () => {
  test.beforeEach(async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await addCard(page, 'Inline Edit Me');
  });

  test('clicking the card title button opens an inline editor', async ({ page }) => {
    // The title renders as a button inside the card article
    await page.getByRole('article').filter({ hasText: 'Inline Edit Me' })
      .getByRole('button', { name: 'Inline Edit Me' }).click();
    await expect(page.getByRole('textbox', { name: /card title/i })).toBeVisible();
  });

  test('inline title edit does not navigate to card detail', async ({ page }) => {
    await page.getByRole('article').filter({ hasText: 'Inline Edit Me' })
      .getByRole('button', { name: 'Inline Edit Me' }).click();
    expect(page.url()).not.toContain('/task/');
  });

  test('typing a new title and pressing Enter saves it', async ({ page }) => {
    await page.getByRole('article').filter({ hasText: 'Inline Edit Me' })
      .getByRole('button', { name: 'Inline Edit Me' }).click();
    await page.getByRole('textbox', { name: /card title/i }).fill('Renamed Title');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('article').filter({ hasText: 'Renamed Title' })
      .getByRole('button', { name: 'Renamed Title' })).toBeVisible();
  });

  test('pressing Escape cancels inline title edit', async ({ page }) => {
    await page.getByRole('article').filter({ hasText: 'Inline Edit Me' })
      .getByRole('button', { name: 'Inline Edit Me' }).click();
    await page.getByRole('textbox', { name: /card title/i }).fill('Unwanted Title');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('article').filter({ hasText: 'Inline Edit Me' })
      .getByRole('button', { name: 'Inline Edit Me' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: /card title/i })).not.toBeVisible();
  });

  test('clicking card bottom padding navigates to detail', async ({ page }) => {
    const article = page.getByRole('article').filter({ hasText: 'Inline Edit Me' });
    const box = await article.boundingBox();
    if (box) {
      // Bottom padding area is outside the title button
      await page.mouse.click(box.x + box.width / 2, box.y + box.height - 4);
    }
    await page.waitForURL(/\/task\//, { timeout: 5000 });
    expect(page.url()).toContain('/task/');
  });
});
