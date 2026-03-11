import { createSignal, Show, For, createEffect } from 'solid-js';
import { useParams, useNavigate } from '@tanstack/solid-router';
import { BoardProvider, useBoard } from '../store/context';
import { Task } from '../store/types';

export default function TaskDetailPage() {
  const params = useParams({ from: '/$boardId/task/$taskId' as const });
  // TanStack Solid Router v1 returns an accessor; cast to extract params
  const p = (params as unknown as () => { boardId: string; taskId: string })();
  const boardId = p.boardId;
  const taskId = p.taskId;

  return (
    <BoardProvider boardId={boardId}>
      <TaskDetailContent boardId={boardId} taskId={taskId} />
    </BoardProvider>
  );
}

function TaskDetailContent(props: { boardId: string; taskId: string }) {
  const board = useBoard();
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = createSignal(false);
  const [subtaskInput, setSubtaskInput] = createSignal('');
  const [descValue, setDescValue] = createSignal('');

  const task = (): Task | undefined => board.tasks.find(t => t.id === props.taskId);

  // Sync description value from store
  createEffect(() => {
    const t = task();
    if (t) {
      setDescValue(t.description);
    }
  });

  function handleBack() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigate as any)({ to: '/$boardId', params: { boardId: props.boardId } });
  }

  function handleDeleteCard() {
    board.removeTask(props.taskId);
    setConfirmDelete(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigate as any)({ to: '/$boardId', params: { boardId: props.boardId } });
  }

  function handleStatusChange(e: Event) {
    const select = e.target as HTMLSelectElement;
    const columnId = select.value;
    board.moveTask(props.taskId, columnId);
  }

  function handleDescriptionBlur(e: FocusEvent) {
    const value = (e.target as HTMLTextAreaElement).value;
    board.updateTask(props.taskId, { description: value });
  }

  function handleAddSubtask() {
    const label = subtaskInput().trim();
    if (!label) return;
    board.addSubtask(props.taskId, label);
    setSubtaskInput('');
  }

  function handleSubtaskKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter') handleAddSubtask();
  }

  return (
    <div style={{ 'min-height': '100vh', background: '#f9fafb', padding: '0' }}>
      {/* Header */}
      <header style={{
        display: 'flex',
        'align-items': 'center',
        gap: '12px',
        padding: '12px 16px',
        background: 'white',
        'border-bottom': '1px solid #e5e7eb',
      }}>
        <button
          onClick={handleBack}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            'font-size': '20px',
            padding: '4px 8px',
            color: '#374151',
          }}
          aria-label="Back to board"
        >
          ←
        </button>
        <span style={{ 'font-size': '14px', color: '#6b7280' }}>Board</span>
      </header>

      <Show
        when={task()}
        fallback={
          <div style={{ padding: '24px', 'text-align': 'center', color: '#6b7280' }}>
            Task not found
          </div>
        }
      >
        {(t) => (
          <div style={{ 'max-width': '640px', margin: '0 auto', padding: '24px 16px' }}>
            {/* Title */}
            <h1 style={{ 'font-size': '20px', 'font-weight': '700', color: '#111827', 'margin-bottom': '20px' }}>
              {t().title}
            </h1>

            {/* Status selector */}
            <div style={{ 'margin-bottom': '16px' }}>
              <label
                for="status-select"
                style={{ display: 'block', 'font-size': '12px', 'font-weight': '500', color: '#6b7280', 'margin-bottom': '4px', 'text-transform': 'uppercase', 'letter-spacing': '0.05em' }}
              >
                Status
              </label>
              <select
                id="status-select"
                aria-label="Status"
                value={t().columnId}
                onChange={handleStatusChange}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  border: '1px solid #e5e7eb',
                  'border-radius': '6px',
                  'font-size': '14px',
                  background: 'white',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <For each={board.columns}>
                  {(col) => (
                    <option value={col.id}>{col.name}</option>
                  )}
                </For>
              </select>
            </div>

            {/* Description */}
            <div style={{ 'margin-bottom': '20px' }}>
              <label
                for="description-textarea"
                style={{ display: 'block', 'font-size': '12px', 'font-weight': '500', color: '#6b7280', 'margin-bottom': '4px', 'text-transform': 'uppercase', 'letter-spacing': '0.05em' }}
              >
                Description
              </label>
              <textarea
                id="description-textarea"
                aria-label="Description"
                value={descValue()}
                onInput={(e) => setDescValue(e.currentTarget.value)}
                onBlur={handleDescriptionBlur}
                placeholder="Add a description..."
                rows={4}
                style={{
                  width: '100%',
                  'box-sizing': 'border-box',
                  padding: '8px 10px',
                  border: '1px solid #e5e7eb',
                  'border-radius': '6px',
                  'font-size': '14px',
                  resize: 'vertical',
                  outline: 'none',
                  'font-family': 'inherit',
                }}
              />
            </div>

            {/* Subtasks */}
            <div style={{ 'margin-bottom': '20px' }}>
              <p style={{ 'font-size': '12px', 'font-weight': '500', color: '#6b7280', 'margin-bottom': '8px', 'margin-top': '0', 'text-transform': 'uppercase', 'letter-spacing': '0.05em' }}>
                Subtasks
              </p>
              <ul
                aria-label="Subtasks"
                style={{ 'list-style': 'none', margin: '0 0 12px 0', padding: '0', display: 'flex', 'flex-direction': 'column', gap: '4px' }}
              >
                <For each={t().subtasks}>
                  {(subtask) => (
                    <li style={{ display: 'flex', 'align-items': 'center', gap: '8px', padding: '6px 0' }}>
                      <input
                        type="checkbox"
                        aria-label={subtask.label}
                        checked={subtask.done}
                        onChange={(e) => board.updateSubtask(props.taskId, subtask.id, { done: e.currentTarget.checked })}
                        style={{ 'flex-shrink': '0', width: '16px', height: '16px', cursor: 'pointer' }}
                      />
                      <span style={{
                        flex: '1',
                        'font-size': '14px',
                        color: subtask.done ? '#9ca3af' : '#374151',
                        'text-decoration': subtask.done ? 'line-through' : 'none',
                      }}>
                        {subtask.label}
                      </span>
                      <button
                        aria-label="Remove subtask"
                        onClick={() => board.removeSubtask(props.taskId, subtask.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#9ca3af',
                          'font-size': '16px',
                          padding: '0 4px',
                          'flex-shrink': '0',
                        }}
                      >
                        ✕
                      </button>
                    </li>
                  )}
                </For>
              </ul>

              {/* Add subtask */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  aria-label="Add subtask"
                  value={subtaskInput()}
                  onInput={(e) => setSubtaskInput(e.currentTarget.value)}
                  onKeyDown={handleSubtaskKeyDown}
                  placeholder="Add a subtask..."
                  style={{
                    flex: '1',
                    padding: '8px 10px',
                    border: '1px solid #e5e7eb',
                    'border-radius': '6px',
                    'font-size': '14px',
                    outline: 'none',
                  }}
                />
                <button
                  aria-label="Add subtask"
                  onClick={handleAddSubtask}
                  disabled={!subtaskInput().trim()}
                  style={{
                    padding: '8px 14px',
                    background: subtaskInput().trim() ? '#3b82f6' : '#e5e7eb',
                    color: subtaskInput().trim() ? 'white' : '#9ca3af',
                    border: 'none',
                    'border-radius': '6px',
                    cursor: subtaskInput().trim() ? 'pointer' : 'not-allowed',
                    'font-size': '14px',
                    'white-space': 'nowrap',
                  }}
                >
                  Add subtask
                </button>
              </div>
            </div>

            {/* Delete card */}
            <div style={{ 'padding-top': '16px', 'border-top': '1px solid #e5e7eb' }}>
              <button
                onClick={() => setConfirmDelete(true)}
                style={{
                  padding: '8px 16px',
                  background: 'none',
                  border: '1px solid #ef4444',
                  'border-radius': '6px',
                  color: '#ef4444',
                  cursor: 'pointer',
                  'font-size': '14px',
                }}
              >
                Delete card
              </button>
            </div>
          </div>
        )}
      </Show>

      {/* Delete confirmation dialog */}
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
              onClick={handleDeleteCard}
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
    </div>
  );
}
