import { createSignal } from 'solid-js';

export const [isDragging, setIsDragging] = createSignal(false);
export const [isDragArmed, setIsDragArmed] = createSignal(false);
export const [ghostPos, setGhostPos] = createSignal({ x: 0, y: 0 });
export const [dragTitle, setDragTitle] = createSignal('');
export const [dragTaskId, setDragTaskId] = createSignal<string | null>(null);
export const [dragColumnId, setDragColumnId] = createSignal<string | null>(null);

let longPressTimer: ReturnType<typeof setTimeout> | null = null;

export interface DropTarget {
  columnId: string;
  beforeTaskId: string | null; // null = drop at end of column
}
export const [dropTarget, setDropTarget] = createSignal<DropTarget | null>(null);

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
      setDropTarget(calcDropTarget(ev.clientX, ev.clientY));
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
  // Cancel any in-flight long-press timer
  if (longPressTimer !== null) {
    clearTimeout(longPressTimer);
    longPressTimer = null;
  }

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
  setIsDragArmed(false);

  // Arm drag after a long-press hold; before this fires the browser can scroll freely
  longPressTimer = setTimeout(() => {
    longPressTimer = null;
    setIsDragArmed(true);
    // Haptic feedback where supported
    navigator.vibrate?.(40);
  }, 300);
}

export function updateTouchDrag(touch: Touch) {
  if (!currentDrag) return;
  const dx = touch.clientX - currentDrag.startX;
  const dy = touch.clientY - currentDrag.startY;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // If the user moves significantly before arming, treat as scroll — cancel drag
  if (!isDragArmed()) {
    if (dist > 10) cancelTouchDrag();
    return;
  }

  // Armed — small movement threshold to activate
  if (!currentDrag.active && dist > 3) {
    currentDrag.active = true;
    setIsDragging(true);
  }
  if (currentDrag.active) {
    setGhostPos({ x: touch.clientX, y: touch.clientY });
    setDropTarget(calcDropTarget(touch.clientX, touch.clientY));
  }
}

export function endTouchDrag(touch: Touch, moveTask: MoveTaskFn) {
  if (longPressTimer !== null) {
    clearTimeout(longPressTimer);
    longPressTimer = null;
  }
  if (currentDrag?.active) {
    handleDrop(touch.clientX, touch.clientY, moveTask);
  }
  endDrag();
}

/** Cancel a pending long-press without committing any drop. */
export function cancelTouchDrag() {
  if (longPressTimer !== null) {
    clearTimeout(longPressTimer);
    longPressTimer = null;
  }
  endDrag();
}

function endDrag() {
  currentDrag = null;
  setIsDragging(false);
  setDragTaskId(null);
  setDragColumnId(null);
  setDropTarget(null);
}

/**
 * Find the column section that best matches the drop position (x, y).
 * Uses bounding rect checks to avoid any DOM mutations during drag events.
 */
function findTargetSection(x: number, y: number): Element | null {
  const sections = Array.from(document.querySelectorAll('section[data-column-id]'));
  if (sections.length === 0) return null;

  // First: find a section whose rect contains (x, y)
  for (const section of sections) {
    const rect = section.getBoundingClientRect();
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
      return section;
    }
  }

  // Fallback: closest section by center distance (handles out-of-bounds touch coords)
  let closestSection: Element | null = null;
  let closestDist = Infinity;
  for (const section of sections) {
    const rect = section.getBoundingClientRect();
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

function calcDropTarget(x: number, y: number): DropTarget | null {
  if (!currentDrag) return null;

  const section = findTargetSection(x, y);
  if (!section) return null;

  const targetColumnId = section.getAttribute('data-column-id');
  if (!targetColumnId) return null;

  const articles = Array.from(section.querySelectorAll('article[data-task-id]'));
  let beforeTaskId: string | null = null;

  for (const article of articles) {
    if (article.getAttribute('data-task-id') === currentDrag.taskId) continue;
    const rect = article.getBoundingClientRect();
    if (y <= rect.top + rect.height / 2) {
      beforeTaskId = article.getAttribute('data-task-id');
      break;
    }
  }

  return { columnId: targetColumnId, beforeTaskId };
}

function handleDrop(x: number, y: number, moveTask: MoveTaskFn) {
  if (!currentDrag) return;

  const target = calcDropTarget(x, y);
  if (!target) return;

  const section = document.querySelector(`section[data-column-id="${target.columnId}"]`);
  if (!section) return;

  const articles = Array.from(section.querySelectorAll('article[data-task-id]'));
  let targetOrder: number;

  if (articles.length === 0) {
    targetOrder = 0;
  } else if (target.beforeTaskId) {
    const insertBefore = section.querySelector(`article[data-task-id="${target.beforeTaskId}"]`);
    const beforeOrder = parseFloat(insertBefore?.getAttribute('data-order') || '0');
    targetOrder = beforeOrder - 0.5;
  } else {
    const lastArticle = articles[articles.length - 1];
    const lastOrder = parseFloat(lastArticle.getAttribute('data-order') || '0');
    targetOrder = lastOrder + 1;
  }

  moveTask(currentDrag.taskId, target.columnId, targetOrder);
}
