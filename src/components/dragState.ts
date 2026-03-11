import { createSignal } from 'solid-js';

export const [isDragging, setIsDragging] = createSignal(false);
export const [ghostPos, setGhostPos] = createSignal({ x: 0, y: 0 });
export const [dragTitle, setDragTitle] = createSignal('');
export const [dragTaskId, setDragTaskId] = createSignal<string | null>(null);
export const [dragColumnId, setDragColumnId] = createSignal<string | null>(null);

interface DragState {
  taskId: string;
  columnId: string;
  title: string;
  startX: number;
  startY: number;
  active: boolean;
}

let currentDrag: DragState | null = null;

export function getDragState() {
  return currentDrag;
}

type MoveTaskFn = (taskId: string, targetColumnId: string, targetOrder?: number) => void;

export function startDrag(
  e: MouseEvent | Touch,
  taskId: string,
  columnId: string,
  title: string,
  moveTask: MoveTaskFn,
) {
  const clientX = e.clientX;
  const clientY = e.clientY;

  currentDrag = {
    taskId,
    columnId,
    title,
    startX: clientX,
    startY: clientY,
    active: false,
  };

  setDragTaskId(taskId);
  setDragColumnId(columnId);
  setDragTitle(title);
  setGhostPos({ x: clientX, y: clientY });

  const onMove = (ev: MouseEvent) => {
    if (!currentDrag) return;
    const dx = ev.clientX - currentDrag.startX;
    const dy = ev.clientY - currentDrag.startY;
    if (!currentDrag.active && Math.sqrt(dx * dx + dy * dy) > 5) {
      currentDrag.active = true;
      setIsDragging(true);
    }
    if (currentDrag.active) {
      setGhostPos({ x: ev.clientX, y: ev.clientY });
    }
  };

  const onUp = (ev: MouseEvent) => {
    if (currentDrag?.active) {
      handleDrop(ev.clientX, ev.clientY, moveTask);
    }
    endDrag();
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
  };

  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
}

export function startTouchDrag(
  touch: Touch,
  taskId: string,
  columnId: string,
  title: string,
  _moveTask?: MoveTaskFn,
) {
  currentDrag = {
    taskId,
    columnId,
    title,
    startX: touch.clientX,
    startY: touch.clientY,
    active: false,
  };

  setDragTaskId(taskId);
  setDragColumnId(columnId);
  setDragTitle(title);
  setGhostPos({ x: touch.clientX, y: touch.clientY });
}

export function updateTouchDrag(touch: Touch) {
  if (!currentDrag) return;
  const dx = touch.clientX - currentDrag.startX;
  const dy = touch.clientY - currentDrag.startY;
  if (!currentDrag.active && Math.sqrt(dx * dx + dy * dy) > 5) {
    currentDrag.active = true;
    setIsDragging(true);
  }
  if (currentDrag.active) {
    setGhostPos({ x: touch.clientX, y: touch.clientY });
  }
}

export function endTouchDrag(touch: Touch, moveTask: MoveTaskFn) {
  if (currentDrag?.active) {
    handleDrop(touch.clientX, touch.clientY, moveTask);
  }
  endDrag();
}

function endDrag() {
  currentDrag = null;
  setIsDragging(false);
  setDragTaskId(null);
  setDragColumnId(null);
}

/**
 * Find the column section that best matches the drop position (x, y).
 * Handles coordinates outside the viewport by using scroll-adjusted rects.
 */
function findTargetSection(x: number, y: number): Element | null {
  // First try direct hit test (works for in-viewport elements)
  const ghost = document.querySelector('[aria-label="Drag preview"]') as HTMLElement | null;
  if (ghost) ghost.style.display = 'none';

  let el = document.elementFromPoint(x, y);

  if (ghost) ghost.style.display = '';

  if (el) {
    const section = el.closest('section[data-column-id]');
    if (section) return section;
  }

  // Fallback: iterate all sections and find the closest by bounding rect
  // This handles touch drags where coordinates may be outside viewport
  const sections = Array.from(document.querySelectorAll('section[data-column-id]'));
  if (sections.length === 0) return null;

  let closestSection: Element | null = null;
  let closestDist = Infinity;

  for (const section of sections) {
    const rect = section.getBoundingClientRect();
    // Check if x,y is within the section's rect (including off-screen)
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
      return section;
    }
    // Calculate distance to center of section
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
    if (dist < closestDist) {
      closestDist = dist;
      closestSection = section;
    }
  }

  return closestSection;
}

function handleDrop(x: number, y: number, moveTask: MoveTaskFn) {
  if (!currentDrag) return;

  const section = findTargetSection(x, y);
  if (!section) return;

  // Get column id from data attribute
  const targetColumnId = section.getAttribute('data-column-id');
  if (!targetColumnId) return;

  // Find nearest article (card) to determine insertion position
  const articles = Array.from(section.querySelectorAll('article[data-task-id]'));

  let targetOrder: number | undefined;

  if (articles.length === 0) {
    targetOrder = 0;
  } else {
    // Find where to insert based on y coordinate relative to cards
    // Skip the card being dragged when finding insertion point
    let insertBefore: Element | null = null;
    for (const article of articles) {
      if (article.getAttribute('data-task-id') === currentDrag.taskId) continue;
      const rect = article.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (y <= midY) {
        insertBefore = article;
        break;
      }
    }

    if (insertBefore) {
      const beforeOrder = parseFloat(insertBefore.getAttribute('data-order') || '0');
      targetOrder = beforeOrder - 0.5;
    } else {
      const lastArticle = articles[articles.length - 1];
      const lastOrder = parseFloat(lastArticle.getAttribute('data-order') || '0');
      targetOrder = lastOrder + 1;
    }
  }

  moveTask(currentDrag.taskId, targetColumnId, targetOrder);
}
