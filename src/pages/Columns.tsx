import { createSignal, Show, For, createEffect, onCleanup } from 'solid-js';
import { useParams, useNavigate } from '@tanstack/solid-router';
import { useBoard } from '../store/context';

export default function ColumnsModal() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const params = useParams({ from: '/$boardId/columns' as any });
  const boardId = (params as unknown as () => { boardId: string })().boardId;
  return <ColumnsContent boardId={boardId} />;
}

function ColumnsContent(props: { boardId: string }) {
  const board = useBoard();
  const navigate = useNavigate();
  const [deleteConfirmId, setDeleteConfirmId] = createSignal<string | null>(null);
  const [newColumnName, setNewColumnName] = createSignal('');
  const [dragIndex, setDragIndex] = createSignal<number | null>(null);
  const [overIndex, setOverIndex] = createSignal<number | null>(null);

  createEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleteConfirmId()) handleClose();
    };
    window.addEventListener('keydown', handleKey, true);
    onCleanup(() => window.removeEventListener('keydown', handleKey, true));
  });

  function handleClose() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigate as any)({ to: '/$boardId', params: { boardId: props.boardId } });
  }

  function handleRename(columnId: string, name: string) {
    if (name.trim()) board.updateColumn(columnId, { name: name.trim() });
  }

  function handleDelete(columnId: string) {
    board.removeColumn(columnId);
    setDeleteConfirmId(null);
  }

  function handleAddColumn() {
    const name = newColumnName().trim();
    if (!name) return;
    board.addColumn(name);
    setNewColumnName('');
  }

  function handleAddKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter') handleAddColumn();
  }

  // Column drag-to-reorder
  function handleDragStart(index: number) {
    setDragIndex(index);
  }

  function handleDragOver(e: DragEvent, index: number) {
    e.preventDefault();
    e.stopPropagation();
    setOverIndex(index);
  }

  function handleListDragOver(e: DragEvent, count: number) {
    e.preventDefault();
    setOverIndex(count);
  }

  function handleDrop(toIndex: number) {
    const from = dragIndex();
    if (from === null || from === toIndex) {
      setDragIndex(null);
      setOverIndex(null);
      return;
    }
    const ids = board.columns.map(c => c.id);
    const [id] = ids.splice(from, 1);
    ids.splice(toIndex, 0, id);
    board.reorderColumns(ids);
    setDragIndex(null);
    setOverIndex(null);
  }

  function handleDragEnd() {
    setDragIndex(null);
    setOverIndex(null);
  }

  const deleteTarget = () => board.columns.find(c => c.id === deleteConfirmId());

  return (
    <>
      {/* Backdrop */}
      <div
        class="fixed inset-0 bg-black/60 z-[600]"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div class="fixed inset-0 z-[601] flex items-start justify-center pt-[52px] px-2 pb-4 pointer-events-none">
        <div class="bg-white rounded shadow-2xl w-full max-w-md max-h-[calc(100vh-68px)] flex flex-col pointer-events-auto overflow-hidden">
          {/* Header */}
          <div class="bg-brand px-3 py-2 flex items-center justify-between shrink-0">
            <span class="font-condensed font-black text-white text-sm uppercase tracking-widest">
              Manage Columns
            </span>
            <button
              onClick={handleClose}
              aria-label="Close"
              class="bg-transparent border-none cursor-pointer text-white font-black text-lg leading-none p-1 shrink-0"
            >
              ✕
            </button>
          </div>

          <div class="overflow-y-auto flex-1 p-4 flex flex-col gap-4">
            {/* Column list */}
            <ul
              aria-label="Columns"
              class="list-none m-0 p-0 flex flex-col"
              onDragOver={(e) => handleListDragOver(e, board.columns.length)}
              onDrop={() => handleDrop(board.columns.length)}
            >
              <For each={board.columns}>
                {(col, index) => (
                  <li
                    draggable={true}
                    onDragStart={() => handleDragStart(index())}
                    onDragOver={(e) => handleDragOver(e, index())}
                    onDrop={(e) => { e.stopPropagation(); handleDrop(index()); }}
                    onDragEnd={handleDragEnd}
                    class="flex items-center gap-2 py-2 border-b border-gray-100 cursor-grab active:cursor-grabbing select-none transition-opacity"
                    classList={{
                      'opacity-40': dragIndex() === index(),
                      'border-t-2 border-t-brand': overIndex() === index() && dragIndex() !== index(),
                    }}
                  >
                    <span class="text-gray-300 text-xs shrink-0">⠿</span>
                    <input
                      aria-label="Column name"
                      value={col.name}
                      onBlur={(e) => handleRename(col.id, e.currentTarget.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                      class="flex-1 px-2 py-1 border border-gray-200 focus:border-brand rounded text-sm outline-none font-condensed font-black uppercase tracking-wide text-brand bg-transparent"
                    />
                    <button
                      aria-label="Delete column"
                      onClick={() => setDeleteConfirmId(col.id)}
                      class="bg-transparent border-none cursor-pointer text-gray-400 text-sm px-1 shrink-0 hover:text-brand font-bold"
                    >
                      ✕
                    </button>
                  </li>
                )}
              </For>
              <Show when={overIndex() === board.columns.length && dragIndex() !== null}>
                <li aria-hidden="true" class="h-0 border-t-2 border-t-brand" />
              </Show>
            </ul>

            {/* Add column */}
            <div class="flex gap-2">
              <input
                type="text"
                aria-label="New column name"
                value={newColumnName()}
                onInput={(e) => setNewColumnName(e.currentTarget.value)}
                onKeyDown={handleAddKeyDown}
                placeholder="New column name..."
                class="flex-1 px-2 py-1 border border-gray-200 focus:border-brand rounded text-sm outline-none text-black"
              />
              <button
                onClick={handleAddColumn}
                disabled={!newColumnName().trim()}
                class="px-3 py-1 rounded border-none text-sm font-bold cursor-pointer whitespace-nowrap"
                classList={{
                  'bg-brand text-white': !!newColumnName().trim(),
                  'bg-gray-100 text-gray-400 cursor-not-allowed': !newColumnName().trim(),
                }}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete confirmation */}
      <Show when={deleteConfirmId()}>
        <dialog
          open
          class="fixed inset-0 m-auto p-5 bg-white border-l-4 border-l-brand rounded shadow-2xl z-[700] max-w-sm w-[90%]"
        >
          <h2 class="font-condensed font-black text-black text-xl uppercase mb-2">Delete column?</h2>
          <p class="text-sm text-gray-500 mb-4">
            {(() => {
              const t = deleteTarget();
              const taskCount = board.tasks.filter(task => task.columnId === deleteConfirmId()).length;
              return t && taskCount > 0
                ? `"${t.name}" has ${taskCount} card(s). They will be moved to the first remaining column.`
                : 'This action cannot be undone.';
            })()}
          </p>
          <div class="flex gap-2 justify-end">
            <button
              onClick={() => setDeleteConfirmId(null)}
              class="px-3 py-1 border border-gray-200 rounded bg-white cursor-pointer text-sm text-gray-600"
            >
              Cancel
            </button>
            <button
              onClick={() => handleDelete(deleteConfirmId()!)}
              class="px-3 py-1 rounded border-none bg-brand text-white cursor-pointer text-sm font-bold"
            >
              Delete
            </button>
          </div>
        </dialog>
        <div
          class="fixed inset-0 bg-black/40 z-[699]"
          onClick={() => setDeleteConfirmId(null)}
        />
      </Show>
    </>
  );
}
