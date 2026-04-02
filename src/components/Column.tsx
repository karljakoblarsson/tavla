import { createSignal, Show, For, createEffect, onCleanup } from 'solid-js';
import { Task } from '../store/types';
import { useBoard } from '../store/context';
import Card from './Card';
import { dropTarget, dragTaskId } from './dragState';
import { columnWidth } from '../store/settings';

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
  const [renaming, setRenaming] = createSignal(false);
  const [renameValue, setRenameValue] = createSignal('');

  const sortedTasks = () => [...props.tasks].sort((a, b) => a.order - b.order);

  // The task immediately after the dragged card in this column (null if dragged is last or not here)
  const cardAfterDragged = () => {
    const tasks = sortedTasks();
    const idx = tasks.findIndex(t => t.id === dragTaskId());
    if (idx === -1) return undefined; // dragged card not in this column
    return idx + 1 < tasks.length ? tasks[idx + 1].id : null;
  };

  // Dropping before `taskId` would put the card back in its original position
  const isOriginalPosition = (taskId: string) =>
    cardAfterDragged() !== undefined && taskId === cardAfterDragged();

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

  return (
    <section
      data-column-id={props.id}
      onKeyDown={(e) => { if (e.key === 'Escape' && addingCard()) cancelAddCard(); }}
      class="bg-white rounded shadow-sm flex flex-col max-h-[calc(100vh-52px)] overflow-hidden shrink-0"
      style={{ width: `min(${columnWidth()}px, 70vw)` }}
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
      </div>

      {/* Divider */}
      <div class="h-[2px] bg-brand/20 mx-3 mb-2 shrink-0" />

      {/* Cards */}
      <div class="flex-1 overflow-y-auto px-3 flex flex-col gap-2 pb-2">
        <For each={sortedTasks()}>
          {(task) => (
            <>
              <Show when={
                dropTarget()?.columnId === props.id &&
                dropTarget()?.beforeTaskId === task.id &&
                dragTaskId() !== task.id &&
                !isOriginalPosition(task.id)
              }>
                <div
                  aria-hidden="true"
                  class="h-10 rounded border-2 border-dashed border-brand/40 bg-brand/5"
                />
              </Show>
              <Card task={task} boardId={props.boardId} />
            </>
          )}
        </For>
        {/* Skeleton at end of column — suppress if dragged card is the last one */}
        <Show when={
          dropTarget()?.columnId === props.id &&
          dropTarget()?.beforeTaskId === null &&
          cardAfterDragged() !== null
        }>
          <div
            aria-hidden="true"
            class="h-10 rounded border-2 border-dashed border-brand/40 bg-brand/5"
          />
        </Show>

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
              ref={(el) => setTimeout(() => el?.focus(), 0)}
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
  );
}
