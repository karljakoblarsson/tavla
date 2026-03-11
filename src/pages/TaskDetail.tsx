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
    <div class="min-h-screen bg-[#f0f0ef]">
      {/* Header */}
      <header class="flex items-center gap-2 px-3 py-2 bg-brand">
        <button
          onClick={handleBack}
          class="bg-transparent border-none cursor-pointer text-white font-black text-xl leading-none px-1"
          aria-label="Back to board"
        >
          ←
        </button>
        <span class="font-condensed font-black text-white text-sm uppercase tracking-widest">Board</span>
      </header>

      <Show
        when={task()}
        fallback={
          <div class="p-6 text-center text-gray-400">
            Task not found
          </div>
        }
      >
        {(t) => (
          <div class="max-w-2xl mx-auto px-4 py-4">
            {/* Title */}
            <h1 class="font-condensed font-black text-black text-2xl uppercase leading-tight mb-4 border-l-4 border-l-brand pl-3">
              {t().title}
            </h1>

            <div class="bg-white rounded shadow-sm p-4 flex flex-col gap-4">
              {/* Status selector */}
              <div>
                <label
                  for="status-select"
                  class="block text-xs font-black text-brand mb-1 uppercase tracking-widest"
                >
                  Status
                </label>
                <select
                  id="status-select"
                  aria-label="Status"
                  value={t().columnId}
                  onChange={handleStatusChange}
                  class="w-full px-2 py-2 border border-gray-200 focus:border-brand rounded text-sm bg-white text-black outline-none cursor-pointer"
                >
                  <For each={board.columns}>
                    {(col) => (
                      <option value={col.id}>{col.name}</option>
                    )}
                  </For>
                </select>
              </div>

              {/* Description */}
              <div>
                <label
                  for="description-textarea"
                  class="block text-xs font-black text-brand mb-1 uppercase tracking-widest"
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
                  class="w-full px-2 py-2 border border-gray-200 focus:border-brand rounded text-sm resize-y outline-none font-[inherit] text-black"
                />
              </div>

              {/* Subtasks */}
              <div>
                <p class="text-xs font-black text-brand mb-2 uppercase tracking-widest">
                  Subtasks
                </p>
                <ul
                  aria-label="Subtasks"
                  class="list-none m-0 mb-3 p-0 flex flex-col"
                >
                  <For each={t().subtasks}>
                    {(subtask) => (
                      <li class="flex items-center gap-2 py-2 border-b border-gray-100">
                        <input
                          type="checkbox"
                          aria-label={subtask.label}
                          checked={subtask.done}
                          onChange={(e) => board.updateSubtask(props.taskId, subtask.id, { done: e.currentTarget.checked })}
                          class="shrink-0 w-4 h-4 cursor-pointer accent-brand"
                        />
                        <span
                          class="flex-1 text-sm font-condensed font-bold"
                          classList={{
                            'text-gray-400 line-through': subtask.done,
                            'text-black': !subtask.done,
                          }}
                        >
                          {subtask.label}
                        </span>
                        <button
                          aria-label="Remove subtask"
                          onClick={() => board.removeSubtask(props.taskId, subtask.id)}
                          class="bg-transparent border-none cursor-pointer text-gray-400 text-sm px-1 shrink-0 hover:text-brand"
                        >
                          ✕
                        </button>
                      </li>
                    )}
                  </For>
                </ul>

                {/* Add subtask */}
                <div class="flex gap-2">
                  <input
                    type="text"
                    aria-label="Add subtask"
                    value={subtaskInput()}
                    onInput={(e) => setSubtaskInput(e.currentTarget.value)}
                    onKeyDown={handleSubtaskKeyDown}
                    placeholder="Add a subtask..."
                    class="flex-1 px-2 py-1 border border-gray-200 focus:border-brand rounded text-sm outline-none text-black"
                  />
                  <button
                    aria-label="Add subtask"
                    onClick={handleAddSubtask}
                    disabled={!subtaskInput().trim()}
                    class="px-3 py-1 rounded border-none text-sm font-bold cursor-pointer whitespace-nowrap"
                    classList={{
                      'bg-brand text-white': !!subtaskInput().trim(),
                      'bg-gray-100 text-gray-400 cursor-not-allowed': !subtaskInput().trim(),
                    }}
                  >
                    Add subtask
                  </button>
                </div>
              </div>
            </div>

            {/* Delete card */}
            <div class="mt-4">
              <button
                onClick={() => setConfirmDelete(true)}
                class="px-3 py-1 bg-transparent border border-brand rounded text-brand cursor-pointer text-sm font-bold hover:bg-brand hover:text-white transition-colors"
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
          class="fixed inset-0 m-auto p-5 bg-white border-l-4 border-l-brand rounded shadow-2xl z-[1000] max-w-sm w-[90%]"
        >
          <h2 class="font-condensed font-black text-black text-xl uppercase mb-2">Delete card?</h2>
          <p class="text-sm text-gray-500 mb-4">
            This action cannot be undone.
          </p>
          <div class="flex gap-2 justify-end">
            <button
              onClick={() => setConfirmDelete(false)}
              class="px-3 py-1 border border-gray-200 rounded bg-white cursor-pointer text-sm text-gray-600"
            >
              Cancel
            </button>
            <button
              onClick={handleDeleteCard}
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
    </div>
  );
}
