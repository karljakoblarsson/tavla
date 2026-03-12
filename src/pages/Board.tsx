import { createSignal, Show, For } from 'solid-js';
import { useParams, Outlet } from '@tanstack/solid-router';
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
      <Outlet />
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
    <div
      class="flex flex-col h-screen overflow-hidden"
      style={{
        'background-color': '#f0f0ef',
        'background-image': 'radial-gradient(circle, rgba(0,0,0,0.10) 1px, transparent 1px)',
        'background-size': '22px 22px',
      }}
    >
      {/* Header */}
      <header class="flex items-center gap-2 px-3 py-2 bg-brand shrink-0">
        <button
          aria-label="Menu"
          onClick={() => setMenuOpen(true)}
          class="bg-transparent border-none cursor-pointer text-white font-black text-xl leading-none px-1 py-0 shrink-0"
        >
          ☰
        </button>
        <h1 class="font-condensed font-black text-white text-lg tracking-tight flex-1 uppercase truncate">
          {board.boardName() || 'Untitled Board'}
        </h1>
      </header>

      {/* Board content */}
      <div class="flex gap-3 px-3 pt-3 pb-3 overflow-auto flex-1 items-start">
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
        <div class="min-w-[180px] shrink-0">
          <Show
            when={addingColumn()}
            fallback={
              <button
                onClick={() => setAddingColumn(true)}
                class="bg-transparent border-2 border-dashed border-gray-300 rounded px-3 py-2 cursor-pointer text-gray-400 text-sm whitespace-nowrap hover:border-brand hover:text-brand transition-colors w-full text-left"
              >
                + Add column
              </button>
            }
          >
            <div class="bg-white rounded shadow-sm p-3 flex flex-col gap-2 min-w-[180px]">
              <input
                aria-label="Column name"
                value={columnName()}
                onInput={(e) => setColumnName(e.currentTarget.value)}
                onKeyDown={handleColumnKeyDown}
                placeholder="Column name..."
                ref={(el) => setTimeout(() => el?.focus(), 0)}
                class="border border-gray-200 focus:border-brand rounded px-2 py-1 text-sm outline-none w-full"
              />
              <div class="flex gap-1">
                <button
                  onClick={handleAddColumn}
                  disabled={!columnName().trim()}
                  class="flex-1 px-2 py-1 rounded border-none cursor-pointer text-sm font-bold"
                  classList={{
                    'bg-brand text-white': !!columnName().trim(),
                    'bg-gray-100 text-gray-400 cursor-not-allowed': !columnName().trim(),
                  }}
                >
                  Add
                </button>
                <button
                  onClick={() => { setAddingColumn(false); setColumnName(''); }}
                  class="px-2 py-1 bg-transparent border border-gray-200 rounded text-gray-500 text-sm cursor-pointer"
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
