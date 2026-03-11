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
    // Don't navigate if clicking options button, menu, or during drag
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
    // Don't preventDefault - we still want click to fire if no drag occurs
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
        style={{
          background: 'white',
          border: '1px solid #e5e7eb',
          'border-radius': '8px',
          padding: '10px 12px',
          cursor: 'pointer',
          position: 'relative',
          'user-select': 'none',
          'touch-action': 'none',
        }}
      >
        <div style={{ display: 'flex', 'align-items': 'flex-start', 'justify-content': 'space-between', gap: '4px' }}>
          <span style={{ 'font-size': '14px', 'font-weight': '500', 'line-height': '1.4', flex: '1' }}>
            {props.task.title}
          </span>
          <button
            aria-label="Card options"
            onClick={(e) => { e.stopPropagation(); setMenuOpen(v => !v); }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '0 4px',
              'font-size': '18px',
              'line-height': '1',
              color: '#6b7280',
              'flex-shrink': '0',
            }}
          >
            ⋮
          </button>
        </div>

        <Show when={subtaskCount() > 0}>
          <div style={{ 'font-size': '12px', color: '#6b7280', 'margin-top': '4px' }}>
            {doneCount()} / {subtaskCount()}
          </div>
        </Show>

        <Show when={menuOpen()}>
          <div
            role="menu"
            style={{
              position: 'absolute',
              top: '32px',
              right: '8px',
              background: 'white',
              border: '1px solid #e5e7eb',
              'border-radius': '6px',
              'box-shadow': '0 4px 12px rgba(0,0,0,0.15)',
              'z-index': '100',
              'min-width': '120px',
            }}
          >
            <button
              role="menuitem"
              onClick={(e) => { e.stopPropagation(); handleDeleteClick(); }}
              style={{
                display: 'block',
                width: '100%',
                padding: '8px 12px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                'text-align': 'left',
                color: '#ef4444',
                'font-size': '14px',
              }}
            >
              Delete
            </button>
          </div>
          {/* Click outside to close menu */}
          <div
            style={{ position: 'fixed', inset: '0', 'z-index': '99' }}
            onClick={(e) => { e.stopPropagation(); setMenuOpen(false); }}
          />
        </Show>
      </article>

      <Show when={confirmDelete()}>
        <dialog
          open
          style={{
            position: 'fixed',
            inset: '0',
            margin: 'auto',
            padding: '24px',
            border: '1px solid #e5e7eb',
            'border-radius': '12px',
            'box-shadow': '0 16px 48px rgba(0,0,0,0.2)',
            'z-index': '1000',
            'max-width': '360px',
            width: '90%',
          }}
        >
          <h2 style={{ 'font-size': '16px', 'font-weight': '600', 'margin-bottom': '8px' }}>Delete card?</h2>
          <p style={{ 'font-size': '14px', color: '#6b7280', 'margin-bottom': '16px' }}>
            This action cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: '8px', 'justify-content': 'flex-end' }}>
            <button
              onClick={() => setConfirmDelete(false)}
              style={{
                padding: '8px 16px',
                border: '1px solid #e5e7eb',
                'border-radius': '6px',
                background: 'white',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              onClick={confirmDeleteCard}
              style={{
                padding: '8px 16px',
                border: 'none',
                'border-radius': '6px',
                background: '#ef4444',
                color: 'white',
                cursor: 'pointer',
              }}
            >
              Delete
            </button>
          </div>
        </dialog>
        <div
          style={{ position: 'fixed', inset: '0', background: 'rgba(0,0,0,0.4)', 'z-index': '999' }}
          onClick={() => setConfirmDelete(false)}
        />
      </Show>
    </>
  );
}
