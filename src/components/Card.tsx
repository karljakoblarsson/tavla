import { createSignal, Show, For, onMount, onCleanup } from 'solid-js';
import { useNavigate } from '@tanstack/solid-router';
import { Task } from '../store/types';
import { useBoard } from '../store/context';
import { startDrag, startTouchDrag, updateTouchDrag, endTouchDrag, cancelTouchDrag, isDragging, isDragArmed, dragTaskId } from './dragState';
import { showSubtasksOnCards } from '../store/settings';

interface CardProps {
  task: Task;
  boardId: string;
}

export default function Card(props: CardProps) {
  const board = useBoard();
  const navigate = useNavigate();
  const [editingTitle, setEditingTitle] = createSignal(false);
  const [titleValue, setTitleValue] = createSignal('');
  let articleRef: HTMLElement | undefined;

  const subtaskCount = () => props.task.subtasks.length;
  const doneCount = () => props.task.subtasks.filter(s => s.done).length;

  function handleTitleButtonClick(e: MouseEvent) {
    e.stopPropagation();
    if (isDragging()) return;
    setTitleValue(props.task.title);
    setEditingTitle(true);
  }

  function saveTitleEdit() {
    const val = titleValue().trim();
    if (val && val !== props.task.title) {
      board.updateTask(props.task.id, { title: val });
    }
    setEditingTitle(false);
  }

  function handleTitleInputKeyDown(e: KeyboardEvent) {
    e.stopPropagation();
    if (e.key === 'Enter') saveTitleEdit();
    if (e.key === 'Escape') { setTitleValue(props.task.title); setEditingTitle(false); }
  }

  function handleClick(e: MouseEvent) {
    if (isDragging()) return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    if (target.closest('input[type="checkbox"]')) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigate as any)({ to: '/$boardId/task/$taskId', params: { boardId: props.boardId, taskId: props.task.id } });
  }

  function handleMouseDown(e: MouseEvent) {
    const target = e.target as HTMLElement;
    if (target.closest('button') && !target.closest('[data-title-edit]')) return;
    if (e.button !== 0) return;
    startDrag(e, props.task.id, props.task.columnId, props.task.title, board.moveTask);
  }

  function handleTouchStart(e: TouchEvent) {
    const target = e.target as HTMLElement;
    if (target.closest('button') && !target.closest('[data-title-edit]')) return;
    const touch = e.touches[0];
    startTouchDrag(touch, props.task.id, props.task.columnId, props.task.title);
  }

  function handleTouchEnd(e: TouchEvent) {
    const touch = e.changedTouches[0];
    if (touch) {
      endTouchDrag(touch, board.moveTask);
    }
  }

  function handleTouchCancel() {
    cancelTouchDrag();
  }

  onMount(() => {
    if (!articleRef) return;
    // Non-passive listener so we can call e.preventDefault() to block scroll
    // once the long-press drag is armed.
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      updateTouchDrag(e.touches[0]);
      // Prevent the browser from scrolling once drag is armed or active
      if (isDragArmed() || isDragging()) e.preventDefault();
    };
    articleRef.addEventListener('touchmove', onTouchMove, { passive: false });
    onCleanup(() => articleRef!.removeEventListener('touchmove', onTouchMove));
  });

  const isBeingDragged = () => isDragging() && dragTaskId() === props.task.id;

  return (
    <article
      ref={articleRef}
      data-task-id={props.task.id}
      data-order={props.task.order}
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      class="relative cursor-pointer select-none rounded border-2 transition-all"
      classList={{
        'px-3 py-2 bg-white border-gray-200 border-l-4 border-l-brand-300 shadow-sm hover:shadow-md': !isBeingDragged(),
        'h-10 border-dashed border-gray-300 bg-gray-100 shadow-none pointer-events-none': isBeingDragged(),
      }}
    >
      <Show when={!isBeingDragged()}>
        <div class="flex items-start gap-1">
          <Show
            when={editingTitle()}
            fallback={
              <button
                data-title-edit
                onClick={handleTitleButtonClick}
                class="font-condensed font-bold text-black text-sm leading-tight flex-1 text-left bg-transparent border-none cursor-text p-0 hover:text-brand transition-colors"
              >
                {props.task.title}
              </button>
            }
          >
            <input
              aria-label="Card title"
              value={titleValue()}
              onInput={(e) => setTitleValue(e.currentTarget.value)}
              onKeyDown={handleTitleInputKeyDown}
              onBlur={saveTitleEdit}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              ref={(el) => { if (el) setTimeout(() => { el.focus(); el.select(); }, 0); }}
              class="font-condensed font-bold text-black text-sm leading-tight flex-1 border-b border-brand bg-transparent outline-none w-full"
            />
          </Show>
        </div>

        <Show when={subtaskCount() > 0}>
          <Show
            when={showSubtasksOnCards()}
            fallback={
              <div class="text-xs text-brand-400 font-bold mt-1">
                {doneCount()}/{subtaskCount()} done
              </div>
            }
          >
            <ul class="mt-1.5 flex flex-col gap-0.5 list-none p-0 m-0">
              <For each={props.task.subtasks}>
                {(subtask) => (
                  <li class="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      aria-label={subtask.label}
                      checked={subtask.done}
                      onChange={(e) => {
                        e.stopPropagation();
                        board.updateSubtask(props.task.id, subtask.id, { done: e.currentTarget.checked });
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      class="w-3.5 h-3.5 shrink-0 accent-brand cursor-pointer"
                    />
                    <span class={`text-xs font-condensed leading-tight ${subtask.done ? 'line-through text-gray-400' : 'text-gray-600'}`}>
                      {subtask.label}
                    </span>
                  </li>
                )}
              </For>
            </ul>
          </Show>
        </Show>
      </Show>
    </article>
  );
}
