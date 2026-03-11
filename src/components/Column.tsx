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
        class="bg-gray-100 rounded-xl p-3 w-[280px] min-w-[280px] flex flex-col gap-2 max-h-[calc(100vh-80px)] overflow-auto"
      >
        {/* Column header */}
        <div class="flex items-center justify-between gap-2">
          <Show
            when={renaming()}
            fallback={
              <h2
                onDblClick={startRename}
                class="text-sm font-semibold flex-1 cursor-default text-gray-700"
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
              class="flex-1 text-sm font-semibold border border-blue-500 rounded px-1 py-0.5 outline-none"
            />
          </Show>

          <div class="relative">
            <button
              aria-label="Column options"
              onClick={() => setMenuOpen(v => !v)}
              class="bg-transparent border-none cursor-pointer px-1 py-0.5 text-lg text-gray-500 rounded"
            >
              ⋮
            </button>

            <Show when={menuOpen()}>
              <div
                role="menu"
                class="absolute top-full right-0 bg-white border border-gray-200 rounded-md shadow-lg z-[200] min-w-[130px]"
              >
                <button
                  role="menuitem"
                  onClick={startRename}
                  class="block w-full px-3 py-2 bg-transparent border-none cursor-pointer text-left text-sm text-gray-700"
                >
                  Rename
                </button>
                <button
                  role="menuitem"
                  onClick={handleDeleteColumn}
                  class="block w-full px-3 py-2 bg-transparent border-none cursor-pointer text-left text-sm text-red-500"
                >
                  Delete
                </button>
              </div>
              <div
                class="fixed inset-0 z-[199]"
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
              class="bg-transparent border border-dashed border-gray-300 rounded-md px-3 py-2 cursor-pointer text-gray-500 text-sm text-left"
            >
              + Add card
            </button>
          }
        >
          <div
            class="flex flex-col gap-[6px]"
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
              class="border border-blue-500 rounded-md px-[10px] py-2 text-sm outline-none w-full"
            />
            <div class="flex gap-[6px]">
              <button
                onClick={submitCard}
                disabled={!cardTitle().trim()}
                class="flex-1 px-3 py-[6px] border-none rounded-md text-sm cursor-pointer"
                classList={{
                  'bg-blue-500 text-white': !!cardTitle().trim(),
                  'bg-gray-200 text-gray-400 cursor-not-allowed': !cardTitle().trim(),
                }}
              >
                Add
              </button>
              <button
                onClick={cancelAddCard}
                class="px-3 py-[6px] bg-transparent border border-gray-200 rounded-md cursor-pointer text-sm text-gray-500"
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
          class="fixed inset-0 m-auto p-6 border border-gray-200 rounded-xl shadow-2xl z-[1000] max-w-[360px] w-[90%]"
        >
          <h2 class="text-base font-semibold mb-2">Delete column?</h2>
          <p class="text-sm text-gray-500 mb-4">
            {props.tasks.length > 0
              ? `This column has ${props.tasks.length} card(s). They will be moved to the first remaining column.`
              : 'This action cannot be undone.'}
          </p>
          <div class="flex gap-2 justify-end">
            <button
              onClick={() => setConfirmDelete(false)}
              class="px-4 py-2 border border-gray-200 rounded-md bg-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={confirmDeleteColumn}
              class="px-4 py-2 border-none rounded-md bg-red-500 text-white cursor-pointer"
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
