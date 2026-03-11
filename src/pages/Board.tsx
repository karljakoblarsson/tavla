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
    <div class="flex flex-col h-screen overflow-hidden">
      {/* Header */}
      <header class="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-200 shrink-0">
        <button
          aria-label="Menu"
          onClick={() => setMenuOpen(true)}
          class="bg-transparent border-none cursor-pointer text-xl px-2 py-1 rounded-md text-gray-700"
        >
          ☰
        </button>
        <h1 class="text-base font-semibold text-gray-900 flex-1">
          {board.boardName() || 'Untitled Board'}
        </h1>
      </header>

      {/* Board content */}
      <div class="flex gap-3 p-4 overflow-auto flex-1 items-start">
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
        <div class="min-w-[200px]">
          <Show
            when={addingColumn()}
            fallback={
              <button
                onClick={() => setAddingColumn(true)}
                class="bg-white/70 border border-dashed border-gray-300 rounded-xl px-4 py-3 cursor-pointer text-gray-500 text-sm whitespace-nowrap"
              >
                + Add column
              </button>
            }
          >
            <div class="bg-white rounded-xl p-3 border border-gray-200 flex flex-col gap-2">
              <input
                aria-label="Column name"
                value={columnName()}
                onInput={(e) => setColumnName(e.currentTarget.value)}
                onKeyDown={handleColumnKeyDown}
                placeholder="Column name..."
                ref={(el) => setTimeout(() => el?.focus(), 0)}
                class="border border-blue-500 rounded-md px-[10px] py-2 text-sm outline-none"
              />
              <div class="flex gap-[6px]">
                <button
                  onClick={handleAddColumn}
                  disabled={!columnName().trim()}
                  class="flex-1 px-3 py-[6px] border-none rounded-md cursor-pointer text-sm"
                  classList={{
                    'bg-blue-500 text-white': !!columnName().trim(),
                    'bg-gray-200 text-gray-400 cursor-not-allowed': !columnName().trim(),
                  }}
                >
                  Add
                </button>
                <button
                  onClick={() => { setAddingColumn(false); setColumnName(''); }}
                  class="px-3 py-[6px] bg-transparent border border-gray-200 rounded-md cursor-pointer text-sm text-gray-500"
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
