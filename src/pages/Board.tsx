import { createSignal, Show, For } from 'solid-js';
import { useParams } from '@tanstack/solid-router';
import { BoardProvider, useBoard } from '../store/context';
import { trackBoardVisit } from '../store/boardStorage';
import Column from '../components/Column';
import Menu from '../components/Menu';
import DragGhost from '../components/DragGhost';

export default function BoardPage() {
  const params = useParams({ from: '/$boardId' as const });
  // TanStack Solid Router v1 returns an accessor; cast to extract boardId
  const boardId = (params as unknown as () => { boardId: string })().boardId;

  return (
    <BoardProvider boardId={boardId}>
      <BoardContent boardId={boardId} />
    </BoardProvider>
  );
}

function BoardContent(props: { boardId: string }) {
  const board = useBoard();
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [addingColumn, setAddingColumn] = createSignal(false);
  const [columnName, setColumnName] = createSignal('');

  // Track board visit
  const doTrack = () => {
    trackBoardVisit(props.boardId, board.boardName() || props.boardId);
  };
  doTrack();

  function handleAddColumn() {
    const name = columnName().trim();
    if (!name) return;
    board.addColumn(name);
    setColumnName('');
    setAddingColumn(false);
  }

  function handleColumnKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter') handleAddColumn();
    if (e.key === 'Escape') {
      setAddingColumn(false);
      setColumnName('');
    }
  }

  const tasksForColumn = (columnId: string) =>
    board.tasks.filter(t => t.columnId === columnId);

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', height: '100vh', overflow: 'hidden' }}>
      {/* Header */}
      <header style={{
        display: 'flex',
        'align-items': 'center',
        gap: '12px',
        padding: '12px 16px',
        background: 'white',
        'border-bottom': '1px solid #e5e7eb',
        'flex-shrink': '0',
      }}>
        <button
          aria-label="Menu"
          onClick={() => setMenuOpen(true)}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            'font-size': '20px',
            padding: '4px 8px',
            'border-radius': '6px',
            color: '#374151',
          }}
        >
          ☰
        </button>
        <h1 style={{ 'font-size': '16px', 'font-weight': '600', margin: '0', color: '#111827', flex: '1' }}>
          {board.boardName() || 'Untitled Board'}
        </h1>
      </header>

      {/* Board content */}
      <div style={{
        display: 'flex',
        gap: '12px',
        padding: '16px',
        overflow: 'auto',
        flex: '1',
        'align-items': 'flex-start',
      }}>
        <For each={board.columns}>
          {(col) => (
            <Column
              id={col.id}
              name={col.name}
              tasks={tasksForColumn(col.id)}
              boardId={props.boardId}
            />
          )}
        </For>

        {/* Add column */}
        <div style={{ 'min-width': '200px' }}>
          <Show
            when={addingColumn()}
            fallback={
              <button
                onClick={() => setAddingColumn(true)}
                style={{
                  background: 'rgba(255,255,255,0.7)',
                  border: '1px dashed #d1d5db',
                  'border-radius': '10px',
                  padding: '12px 16px',
                  cursor: 'pointer',
                  color: '#6b7280',
                  'font-size': '14px',
                  'white-space': 'nowrap',
                }}
              >
                + Add column
              </button>
            }
          >
            <div style={{
              background: 'white',
              'border-radius': '10px',
              padding: '12px',
              border: '1px solid #e5e7eb',
              display: 'flex',
              'flex-direction': 'column',
              gap: '8px',
            }}>
              <input
                aria-label="Column name"
                value={columnName()}
                onInput={(e) => setColumnName(e.currentTarget.value)}
                onKeyDown={handleColumnKeyDown}
                placeholder="Column name..."
                ref={(el) => setTimeout(() => el?.focus(), 0)}
                style={{
                  border: '1px solid #3b82f6',
                  'border-radius': '6px',
                  padding: '8px 10px',
                  'font-size': '14px',
                  outline: 'none',
                }}
              />
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={handleAddColumn}
                  disabled={!columnName().trim()}
                  style={{
                    flex: '1',
                    padding: '6px 12px',
                    background: columnName().trim() ? '#3b82f6' : '#e5e7eb',
                    color: columnName().trim() ? 'white' : '#9ca3af',
                    border: 'none',
                    'border-radius': '6px',
                    cursor: columnName().trim() ? 'pointer' : 'not-allowed',
                    'font-size': '14px',
                  }}
                >
                  Add
                </button>
                <button
                  onClick={() => { setAddingColumn(false); setColumnName(''); }}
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
        </div>
      </div>

      {/* Menu */}
      <Menu
        open={menuOpen()}
        onClose={() => setMenuOpen(false)}
        boardId={props.boardId}
      />

      {/* Drag ghost */}
      <DragGhost />
    </div>
  );
}
