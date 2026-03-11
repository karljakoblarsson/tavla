import { createSignal, Show, For, createEffect, onCleanup } from 'solid-js';
import { Task } from '../store/types';
import { useBoard } from '../store/context';
import Card from './Card';

interface ColumnProps {
  id: string;
  name: string;
  tasks: Task[];
  boardId: string;
}

export default function Column(props: ColumnProps) {
  const board = useBoard();
  const [addingCard, setAddingCard] = createSignal(false);
  const [cardTitle, setCardTitle] = createSignal('');
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [renaming, setRenaming] = createSignal(false);
  const [renameValue, setRenameValue] = createSignal('');
  const [confirmDelete, setConfirmDelete] = createSignal(false);

  const sortedTasks = () => [...props.tasks].sort((a, b) => a.order - b.order);

  // Global Escape listener for closing add card form
  createEffect(() => {
    if (!addingCard()) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelAddCard();
    };
    window.addEventListener('keydown', handleEscape, true);
    onCleanup(() => window.removeEventListener('keydown', handleEscape, true));
  });

  function startAddCard() {
    setCardTitle('');
    setAddingCard(true);
  }

  function cancelAddCard() {
    setAddingCard(false);
    setCardTitle('');
  }

  function submitCard() {
    const title = cardTitle().trim();
    if (!title) return;
    board.addTask(title, props.id);
    setCardTitle('');
    setAddingCard(false);
  }

  function handleCardKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') cancelAddCard();
    if (e.key === 'Enter') submitCard();
  }

  function startRename() {
    setRenameValue(props.name);
    setRenaming(true);
    setMenuOpen(false);
  }

  function commitRename() {
    const val = renameValue().trim();
    if (val) {
      board.updateColumn(props.id, { name: val });
    }
    setRenaming(false);
  }

  function handleRenameKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter') commitRename();
    if (e.key === 'Escape') setRenaming(false);
  }

  function handleDeleteColumn() {
    setMenuOpen(false);
    setConfirmDelete(true);
  }

  function confirmDeleteColumn() {
    board.removeColumn(props.id);
    setConfirmDelete(false);
  }

  return (
    <>
      <section
        data-column-id={props.id}
        onKeyDown={(e) => { if (e.key === 'Escape' && addingCard()) cancelAddCard(); }}
        class="bg-red-400 border-pink-300 border radius-xs"
        style={{
          background: '#f3f4f6',
          'border-radius': '10px',
          padding: '12px',
          width: '280px',
          'min-width': '280px',
          display: 'flex',
          'flex-direction': 'column',
          gap: '8px',
          'max-height': 'calc(100vh - 80px)',
          overflow: 'auto',
        }}
      >
        {/* Column header */}
        <div style={{ display: 'flex', 'align-items': 'center', 'justify-content': 'space-between', gap: '8px' }}>
          <Show
            when={renaming()}
            fallback={
              <h2
                onDblClick={startRename}
                style={{
                  'font-size': '14px',
                  'font-weight': '600',
                  margin: '0',
                  flex: '1',
                  cursor: 'default',
                  color: '#374151',
                }}
              >
                {props.name}
              </h2>
            }
          >
            <input
              aria-label="Column name"
              value={renameValue()}
              onInput={(e) => setRenameValue(e.currentTarget.value)}
              onBlur={commitRename}
              onKeyDown={handleRenameKeyDown}
              ref={(el) => setTimeout(() => el?.focus(), 0)}
              style={{
                flex: '1',
                'font-size': '14px',
                'font-weight': '600',
                border: '1px solid #3b82f6',
                'border-radius': '4px',
                padding: '2px 6px',
                outline: 'none',
              }}
            />
          </Show>

          <div style={{ position: 'relative' }}>
            <button
              aria-label="Column options"
              onClick={() => setMenuOpen(v => !v)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '2px 6px',
                'font-size': '18px',
                color: '#6b7280',
                'border-radius': '4px',
              }}
            >
              ⋮
            </button>

            <Show when={menuOpen()}>
              <div
                role="menu"
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: '0',
                  background: 'white',
                  border: '1px solid #e5e7eb',
                  'border-radius': '6px',
                  'box-shadow': '0 4px 12px rgba(0,0,0,0.15)',
                  'z-index': '200',
                  'min-width': '130px',
                }}
              >
                <button
                  role="menuitem"
                  onClick={startRename}
                  style={{
                    display: 'block',
                    width: '100%',
                    padding: '8px 12px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    'text-align': 'left',
                    'font-size': '14px',
                    color: '#374151',
                  }}
                >
                  Rename
                </button>
                <button
                  role="menuitem"
                  onClick={handleDeleteColumn}
                  style={{
                    display: 'block',
                    width: '100%',
                    padding: '8px 12px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    'text-align': 'left',
                    'font-size': '14px',
                    color: '#ef4444',
                  }}
                >
                  Delete
                </button>
              </div>
              <div
                style={{ position: 'fixed', inset: '0', 'z-index': '199' }}
                onClick={() => setMenuOpen(false)}
              />
            </Show>
          </div>
        </div>

        {/* Cards */}
        <For each={sortedTasks()}>
          {(task) => <Card task={task} boardId={props.boardId} />}
        </For>

        {/* Add card form / button */}
        <Show
          when={addingCard()}
          fallback={
            <button
              onClick={startAddCard}
              style={{
                background: 'none',
                border: '1px dashed #d1d5db',
                'border-radius': '6px',
                padding: '8px 12px',
                cursor: 'pointer',
                color: '#6b7280',
                'font-size': '14px',
                'text-align': 'left',
              }}
            >
              + Add card
            </button>
          }
        >
          <div
            style={{ display: 'flex', 'flex-direction': 'column', gap: '6px' }}
            onKeyDown={(e) => { if (e.key === 'Escape') cancelAddCard(); }}
          >
            <input
              aria-label="Card title"
              value={cardTitle()}
              onInput={(e) => setCardTitle(e.currentTarget.value)}
              onKeyDown={handleCardKeyDown}
              placeholder="Card title..."
              autofocus
              ref={(el) => { if (el) el.focus(); }}
              style={{
                border: '1px solid #3b82f6',
                'border-radius': '6px',
                padding: '8px 10px',
                'font-size': '14px',
                outline: 'none',
                width: '100%',
                'box-sizing': 'border-box',
              }}
            />
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                onClick={submitCard}
                disabled={!cardTitle().trim()}
                style={{
                  flex: '1',
                  padding: '6px 12px',
                  background: cardTitle().trim() ? '#3b82f6' : '#e5e7eb',
                  color: cardTitle().trim() ? 'white' : '#9ca3af',
                  border: 'none',
                  'border-radius': '6px',
                  cursor: cardTitle().trim() ? 'pointer' : 'not-allowed',
                  'font-size': '14px',
                }}
              >
                Add
              </button>
              <button
                onClick={cancelAddCard}
                style={{
                  padding: '6px 12px',
                  background: 'none',
                  border: '1px solid #e5e7eb',
                  'border-radius': '6px',
                  cursor: 'pointer',
                  'font-size': '14px',
                  color: '#6b7280',
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </Show>
      </section>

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
          <h2 style={{ 'font-size': '16px', 'font-weight': '600', 'margin-bottom': '8px' }}>Delete column?</h2>
          <p style={{ 'font-size': '14px', color: '#6b7280', 'margin-bottom': '16px' }}>
            {props.tasks.length > 0
              ? `This column has ${props.tasks.length} card(s). They will be moved to the first remaining column.`
              : 'This action cannot be undone.'}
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
              onClick={confirmDeleteColumn}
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
