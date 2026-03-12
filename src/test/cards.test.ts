import { test, expect } from '@playwright/test';
import {
  col, cardsIn, subtasks,
  generateBoardId, gotoBoard,
  addCard, openCardDetail, removeCard, removeCardViaMenu,
  setCardDescription, setCardStatus, addSubtask, removeSubtask,
} from './helpers.js';

// ---------------------------------------------------------------------------
// Cards — Basic Operations
// ---------------------------------------------------------------------------

test.describe('Cards - Basic Operations', () => {
  test.beforeEach(async ({ page }) => {
    await gotoBoard(page, generateBoardId());
  });

  test('add a card and verify it appears in the column', async ({ page }) => {
    await addCard(page, 'Build login page');
    await expect(page.getByRole('article').filter({ hasText: 'Build login page' })).toBeVisible();
  });

  test('add multiple cards to the same column', async ({ page }) => {
    await addCard(page, 'Task A');
    await addCard(page, 'Task B');
    await addCard(page, 'Task C');
    await expect(page.getByRole('article')).toHaveCount(3);
  });

  test('empty card title is rejected — submit button is disabled', async ({ page }) => {
    await col(page, 0).getByRole('button', { name: /add card/i }).click();
    await expect(page.getByRole('button', { name: /^add$/i })).toBeDisabled();
  });

  test('pressing Escape cancels adding a card', async ({ page }) => {
    await col(page, 0).getByRole('button', { name: /add card/i }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('textbox', { name: /card title/i })).not.toBeVisible();
  });

  test('remove a card via the delete button in card detail', async ({ page }) => {
    await addCard(page, 'Delete me');
    await removeCard(page, 'Delete me');
    await expect(page.getByRole('article').filter({ hasText: 'Delete me' })).not.toBeVisible();
  });

  test('remove a card via the card context menu', async ({ page }) => {
    await addCard(page, 'Remove via menu');
    await removeCardViaMenu(page, 'Remove via menu');
    await expect(page.getByRole('article').filter({ hasText: 'Remove via menu' })).not.toBeVisible();
  });

  test('change card state via the status selector in card detail', async ({ page }) => {
    await addCard(page, 'Change state');
    await openCardDetail(page, 'Change state');
    await setCardStatus(page, 1);
    await page.goBack();
    await expect(cardsIn(col(page, 1)).filter({ hasText: 'Change state' })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Cards — Description
// ---------------------------------------------------------------------------

test.describe('Cards - Description', () => {
  test.beforeEach(async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await addCard(page, 'Card with description');
    await openCardDetail(page, 'Card with description');
  });

  test('add a description to a card', async ({ page }) => {
    await setCardDescription(page, 'This is the description');
    await page.getByRole('button', { name: /^edit$/i }).click();
    await expect(page.getByRole('textbox', { name: /description/i })).toHaveValue('This is the description');
  });

  test('edit an existing description', async ({ page }) => {
    await setCardDescription(page, 'Initial description');
    await setCardDescription(page, 'Updated description');
    await page.getByRole('button', { name: /^edit$/i }).click();
    await expect(page.getByRole('textbox', { name: /description/i })).toHaveValue('Updated description');
  });

  test('description persists after navigating away and back', async ({ page }) => {
    await setCardDescription(page, 'Persisted description');
    await page.goBack();
    await openCardDetail(page, 'Card with description');
    await page.getByRole('button', { name: /^edit$/i }).click();
    await expect(page.getByRole('textbox', { name: /description/i })).toHaveValue('Persisted description');
  });

  test('description supports interactive markdown checkboxes', async ({ page }) => {
    await setCardDescription(page, '- [ ] Todo item\n- [x] Done item');
    // After setCardDescription blurs and goes to preview mode
    // Note: no subtasks in this test context, so all checkboxes are from description
    await expect(page.locator('input[type="checkbox"]').nth(0)).not.toBeChecked();
    await expect(page.locator('input[type="checkbox"]').nth(1)).toBeChecked();
  });

  test('clicking a description checkbox toggles it', async ({ page }) => {
    await setCardDescription(page, '- [ ] Toggle this');
    await page.locator('input[type="checkbox"]').first().check();
    // Switch to edit mode to verify the source changed
    await page.getByRole('button', { name: /^edit$/i }).click();
    await expect(page.getByRole('textbox', { name: /description/i })).toHaveValue(
      /- \[x\] Toggle this/
    );
  });
});

// ---------------------------------------------------------------------------
// Cards — Subtasks
// ---------------------------------------------------------------------------

test.describe('Cards - Subtasks', () => {
  test.beforeEach(async ({ page }) => {
    await gotoBoard(page, generateBoardId());
    await addCard(page, 'Card with subtasks');
    await openCardDetail(page, 'Card with subtasks');
  });

  test('add a subtask', async ({ page }) => {
    await addSubtask(page, 'Subtask 1');
    await expect(subtasks(page).filter({ hasText: 'Subtask 1' })).toBeVisible();
  });

  test('add multiple subtasks', async ({ page }) => {
    await addSubtask(page, 'Subtask A');
    await addSubtask(page, 'Subtask B');
    await expect(subtasks(page)).toHaveCount(2);
  });

  test('check a subtask marks it as done', async ({ page }) => {
    await addSubtask(page, 'Checkable subtask');
    await page.getByRole('checkbox', { name: 'Checkable subtask' }).check();
    await expect(page.getByRole('checkbox', { name: 'Checkable subtask' })).toBeChecked();
  });

  test('uncheck a subtask marks it as not done', async ({ page }) => {
    await addSubtask(page, 'Toggle subtask');
    await page.getByRole('checkbox', { name: 'Toggle subtask' }).check();
    await page.getByRole('checkbox', { name: 'Toggle subtask' }).uncheck();
    await expect(page.getByRole('checkbox', { name: 'Toggle subtask' })).not.toBeChecked();
  });

  test('remove a subtask', async ({ page }) => {
    await addSubtask(page, 'Remove me');
    await removeSubtask(page, 'Remove me');
    await expect(subtasks(page)).toHaveCount(0);
  });

  test('subtask progress is shown on the card in board view', async ({ page }) => {
    await addSubtask(page, 'Sub 1');
    await addSubtask(page, 'Sub 2');
    await page.getByRole('checkbox', { name: 'Sub 1' }).check();
    await page.goBack();
    // Card shows progress like "1 / 2" or "1/2"
    await expect(page.getByRole('article').filter({ hasText: 'Card with subtasks' })).toContainText('1');
  });

  test('drag to reorder subtasks changes order', async ({ page }) => {
    await addSubtask(page, 'Alpha');
    await addSubtask(page, 'Beta');
    await addSubtask(page, 'Gamma');

    // Simulate HTML5 drag events to reorder subtasks
    // Playwright's mouse-based drag doesn't trigger HTML5 drag events,
    // so we dispatch them manually via evaluate
    await page.evaluate(() => {
      const list = document.querySelector('[aria-label="Subtasks"]')!;
      const items = list.querySelectorAll('li');
      const source = items[0]; // Alpha
      const target = items[2]; // Gamma

      source.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }));
      target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true }));
      target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true }));
      source.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true }));
    });

    // Alpha should now be before Gamma but after Beta
    await expect(subtasks(page).nth(0)).toContainText('Beta', { timeout: 5000 });
    await expect(subtasks(page).nth(1)).toContainText('Alpha', { timeout: 2000 });
    await expect(subtasks(page).nth(2)).toContainText('Gamma', { timeout: 2000 });
  });
});
