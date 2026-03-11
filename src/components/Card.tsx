import { createSignal, Show } from 'solid-js';
import { useNavigate } from '@tanstack/solid-router';
import { Task } from '../store/types';
import { useBoard } from '../store/context';
import { startDrag, startTouchDrag, updateTouchDrag, endTouchDrag, isDragging } from './dragState';

interface CardProps {
  task: Task;
  boardId: string;
}

export default function Card(props: CardProps) {
  const board = useBoard();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [confirmDelete, setConfirmDelete] = createSignal(false);

  const subtaskCount = () => props.task.subtasks.length;
  const doneCount = () => props.task.subtasks.filter(s => s.done).length;

  function handleClick(e: MouseEvent) {
    if (isDragging()) return;
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('[role="menu"]')) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigate as any)({ to: '/$boardId/task/$taskId', params: { boardId: props.boardId, taskId: props.task.id } });
  }

  function handleMouseDown(e: MouseEvent) {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('[role="menu"]')) return;
    if (e.button !== 0) return;
    startDrag(e, props.task.id, props.task.columnId, props.task.title, board.moveTask);
  }

  function handleTouchStart(e: TouchEvent) {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('[role="menu"]')) return;
    const touch = e.touches[0];
    startTouchDrag(touch, props.task.id, props.task.columnId, props.task.title);
  }

  function handleTouchMove(e: TouchEvent) {
    if (e.touches.length > 0) {
      updateTouchDrag(e.touches[0]);
    }
  }

  function handleTouchEnd(e: TouchEvent) {
    const touch = e.changedTouches[0];
    if (touch) {
      endTouchDrag(touch, board.moveTask);
    }
  }

  function handleDeleteClick() {
    setMenuOpen(false);
    setConfirmDelete(true);
  }

  function confirmDeleteCard() {
    board.removeTask(props.task.id);
    setConfirmDelete(false);
  }

  return (
    <>
      <article
        data-task-id={props.task.id}
        data-order={props.task.order}
        onClick={handleClick}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        class="relative px-4 py-3 cursor-pointer select-none touch-none bg-white rounded border border-gray-200 border-l-4 border-l-brand shadow-sm hover:shadow-md transition-shadow"
      >
        <div class="flex items-start justify-between gap-1">
          <span class="font-condensed font-bold text-black text-sm leading-tight flex-1">
            {props.task.title}
          </span>
          <button
            aria-label="Card options"
            onClick={(e) => { e.stopPropagation(); setMenuOpen(v => !v); }}
            class="bg-transparent border-none cursor-pointer px-0.5 text-sm leading-none text-gray-400 shrink-0 hover:text-brand"
          >
            ⋮
          </button>
        </div>

        <Show when={subtaskCount() > 0}>
          <div class="text-xs text-brand font-bold mt-1">
            {doneCount()}/{subtaskCount()} done
          </div>
        </Show>

        <Show when={menuOpen()}>
          <div
            role="menu"
            class="absolute top-7 right-1 bg-white border border-gray-200 border-l-2 border-l-brand shadow-lg z-[100] min-w-[110px] rounded-sm"
          >
            <button
              role="menuitem"
              onClick={(e) => { e.stopPropagation(); handleDeleteClick(); }}
              class="block w-full px-3 py-2 bg-transparent border-none cursor-pointer text-left text-brand text-sm font-bold hover:bg-brand hover:text-white"
            >
              Delete
            </button>
          </div>
          {/* Click outside to close menu */}
          <div
            class="fixed inset-0 z-[99]"
            onClick={(e) => { e.stopPropagation(); setMenuOpen(false); }}
          />
        </Show>
      </article>

      <Show when={confirmDelete()}>
        <dialog
          open
          class="fixed inset-0 m-auto p-5 bg-white border-l-4 border-l-brand rounded shadow-2xl z-[1000] max-w-sm w-[90%]"
        >
          <h2 class="font-condensed font-black text-black text-xl uppercase mb-2">Delete card?</h2>
          <p class="text-sm text-gray-500 mb-4">
            This action cannot be undone.
          </p>
          <div class="flex gap-2 justify-end">
            <button
              onClick={() => setConfirmDelete(false)}
              class="px-3 py-1 border border-gray-200 rounded bg-white cursor-pointer text-sm text-gray-600"
            >
              Cancel
            </button>
            <button
              onClick={confirmDeleteCard}
              class="px-3 py-1 rounded border-none bg-brand text-white cursor-pointer text-sm font-bold"
            >
              Delete
            </button>
          </div>
        </dialog>
        <div
          class="fixed inset-0 bg-black/40 z-[999]"
          onClick={() => setConfirmDelete(false)}
        />
      </Show>
    </>
  );
}
