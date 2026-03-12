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
        class="bg-white rounded shadow-sm w-[280px] min-w-[280px] flex flex-col max-h-[calc(100vh-52px)] overflow-hidden"
      >
        {/* Column header */}
        <div class="flex items-center justify-between gap-2 px-3 pt-3 pb-2 shrink-0">
          <Show
            when={renaming()}
            fallback={
              <h2
                onDblClick={startRename}
                class="font-condensed font-black text-brand text-sm uppercase tracking-widest flex-1 cursor-default leading-tight"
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
              class="flex-1 font-condensed font-black text-sm uppercase border-b-2 border-brand bg-transparent text-brand px-0 py-0 outline-none"
            />
          </Show>

          <div class="relative shrink-0">
            <button
              aria-label="Column options"
              onClick={() => setMenuOpen(v => !v)}
              class="bg-transparent border-none cursor-pointer px-1 text-base text-gray-400 hover:text-brand leading-none"
            >
              ⋮
            </button>

            <Show when={menuOpen()}>
              <div
                role="menu"
                class="absolute top-full right-0 bg-white border border-gray-200 border-l-2 border-l-brand shadow-lg z-[200] min-w-[120px] rounded-sm"
              >
                <button
                  role="menuitem"
                  onClick={startRename}
                  class="block w-full px-3 py-2 bg-transparent border-none cursor-pointer text-left text-sm text-gray-700 hover:bg-brand hover:text-white font-bold"
                >
                  Rename
                </button>
                <button
                  role="menuitem"
                  onClick={handleDeleteColumn}
                  class="block w-full px-3 py-2 bg-transparent border-none cursor-pointer text-left text-sm text-brand hover:bg-brand hover:text-white font-bold"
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

        {/* Divider */}
        <div class="h-[2px] bg-brand/20 mx-3 mb-2 shrink-0" />

        {/* Cards */}
        <div class="flex-1 overflow-y-auto px-3 flex flex-col gap-2 pb-2">
          <For each={sortedTasks()}>
            {(task) => <Card task={task} boardId={props.boardId} />}
          </For>

          {/* Add card form / button */}
          <Show
            when={addingCard()}
            fallback={
              <button
                onClick={startAddCard}
                class="bg-transparent border-2 border-dashed border-gray-200 rounded px-3 py-2 cursor-pointer text-gray-400 text-sm text-left hover:border-brand hover:text-brand transition-colors mt-1 mb-1"
              >
                + Add card
              </button>
            }
          >
            <div
              class="flex flex-col gap-2 mt-1 mb-1"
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
                class="border border-gray-200 focus:border-brand rounded px-2 py-1 text-sm outline-none w-full"
              />
              <div class="flex gap-1">
                <button
                  onClick={submitCard}
                  disabled={!cardTitle().trim()}
                  class="flex-1 px-2 py-1 rounded border-none text-sm font-bold cursor-pointer"
                  classList={{
                    'bg-brand text-white': !!cardTitle().trim(),
                    'bg-gray-100 text-gray-400 cursor-not-allowed': !cardTitle().trim(),
                  }}
                >
                  Add
                </button>
                <button
                  onClick={cancelAddCard}
                  class="px-2 py-1 bg-transparent border border-gray-200 rounded text-gray-500 text-sm cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </Show>
        </div>
      </section>

      {/* Delete confirmation dialog */}
      <Show when={confirmDelete()}>
        <dialog
          open
          class="fixed inset-0 m-auto p-5 bg-white border-l-4 border-l-brand rounded shadow-2xl z-[1000] max-w-sm w-[90%]"
        >
          <h2 class="font-condensed font-black text-black text-xl uppercase mb-2">Delete column?</h2>
          <p class="text-sm text-gray-500 mb-4">
            {props.tasks.length > 0
              ? `This column has ${props.tasks.length} card(s). They will be moved to the first remaining column.`
              : 'This action cannot be undone.'}
          </p>
          <div class="flex gap-2 justify-end">
            <button
              onClick={() => setConfirmDelete(false)}
              class="px-3 py-1 border border-gray-200 rounded bg-white cursor-pointer text-sm text-gray-600"
            >
              Cancel
            </button>
            <button
              onClick={confirmDeleteColumn}
              class="px-3 py-1 rounded border-none bg-brand text-white cursor-pointer text-sm font-bold"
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
