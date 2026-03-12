import { Show } from 'solid-js';
import { useNavigate } from '@tanstack/solid-router';
import { Task } from '../store/types';
import { useBoard } from '../store/context';
import { startDrag, startTouchDrag, updateTouchDrag, endTouchDrag, isDragging, dragTaskId } from './dragState';

interface CardProps {
  task: Task;
  boardId: string;
}

export default function Card(props: CardProps) {
  const board = useBoard();
  const navigate = useNavigate();

  const subtaskCount = () => props.task.subtasks.length;
  const doneCount = () => props.task.subtasks.filter(s => s.done).length;

  function handleClick(e: MouseEvent) {
    if (isDragging()) return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigate as any)({ to: '/$boardId/task/$taskId', params: { boardId: props.boardId, taskId: props.task.id } });
  }

  function handleMouseDown(e: MouseEvent) {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    if (e.button !== 0) return;
    startDrag(e, props.task.id, props.task.columnId, props.task.title, board.moveTask);
  }

  function handleTouchStart(e: TouchEvent) {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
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

  const isBeingDragged = () => isDragging() && dragTaskId() === props.task.id;

  return (
    <article
      data-task-id={props.task.id}
      data-order={props.task.order}
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      class="relative cursor-pointer select-none touch-none rounded border-2 transition-all"
      classList={{
        'px-3 py-2 bg-white border-gray-200 border-l-4 border-l-brand shadow-sm hover:shadow-md': !isBeingDragged(),
        'h-10 border-dashed border-gray-300 bg-gray-100 shadow-none pointer-events-none': isBeingDragged(),
      }}
    >
      <Show when={!isBeingDragged()}>
        <div class="flex items-start gap-1">
          <span class="font-condensed font-bold text-black text-sm leading-tight flex-1">
            {props.task.title}
          </span>
        </div>

        <Show when={subtaskCount() > 0}>
          <div class="text-xs text-brand font-bold mt-1">
            {doneCount()}/{subtaskCount()} done
          </div>
        </Show>
      </Show>
    </article>
  );
}
