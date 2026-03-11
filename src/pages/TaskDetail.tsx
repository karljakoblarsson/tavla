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
    <div class="min-h-screen bg-gray-50">
      {/* Header */}
      <header class="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-200">
        <button
          onClick={handleBack}
          class="bg-transparent border-none cursor-pointer text-xl px-2 py-1 text-gray-700"
          aria-label="Back to board"
        >
          ←
        </button>
        <span class="text-sm text-gray-500">Board</span>
      </header>

      <Show
        when={task()}
        fallback={
          <div class="p-6 text-center text-gray-500">
            Task not found
          </div>
        }
      >
        {(t) => (
          <div class="max-w-[640px] mx-auto px-4 py-6">
            {/* Title */}
            <h1 class="text-xl font-bold text-gray-900 mb-5">
              {t().title}
            </h1>

            {/* Status selector */}
            <div class="mb-4">
              <label
                for="status-select"
                class="block text-xs font-medium text-gray-500 mb-1 uppercase tracking-wide"
              >
                Status
              </label>
              <select
                id="status-select"
                aria-label="Status"
                value={t().columnId}
                onChange={handleStatusChange}
                class="w-full px-[10px] py-2 border border-gray-200 rounded-md text-sm bg-white outline-none cursor-pointer"
              >
                <For each={board.columns}>
                  {(col) => (
                    <option value={col.id}>{col.name}</option>
                  )}
                </For>
              </select>
            </div>

            {/* Description */}
            <div class="mb-5">
              <label
                for="description-textarea"
                class="block text-xs font-medium text-gray-500 mb-1 uppercase tracking-wide"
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
                class="w-full px-[10px] py-2 border border-gray-200 rounded-md text-sm resize-y outline-none font-[inherit]"
              />
            </div>

            {/* Subtasks */}
            <div class="mb-5">
              <p class="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">
                Subtasks
              </p>
              <ul
                aria-label="Subtasks"
                class="list-none m-0 mb-3 p-0 flex flex-col gap-1"
              >
                <For each={t().subtasks}>
                  {(subtask) => (
                    <li class="flex items-center gap-2 py-[6px]">
                      <input
                        type="checkbox"
                        aria-label={subtask.label}
                        checked={subtask.done}
                        onChange={(e) => board.updateSubtask(props.taskId, subtask.id, { done: e.currentTarget.checked })}
                        class="shrink-0 w-4 h-4 cursor-pointer"
                      />
                      <span
                        class="flex-1 text-sm"
                        classList={{
                          'text-gray-400 line-through': subtask.done,
                          'text-gray-700': !subtask.done,
                        }}
                      >
                        {subtask.label}
                      </span>
                      <button
                        aria-label="Remove subtask"
                        onClick={() => board.removeSubtask(props.taskId, subtask.id)}
                        class="bg-transparent border-none cursor-pointer text-gray-400 text-base px-1 shrink-0"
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
                  class="flex-1 px-[10px] py-2 border border-gray-200 rounded-md text-sm outline-none"
                />
                <button
                  aria-label="Add subtask"
                  onClick={handleAddSubtask}
                  disabled={!subtaskInput().trim()}
                  class="px-[14px] py-2 border-none rounded-md text-sm whitespace-nowrap cursor-pointer"
                  classList={{
                    'bg-blue-500 text-white': !!subtaskInput().trim(),
                    'bg-gray-200 text-gray-400 cursor-not-allowed': !subtaskInput().trim(),
                  }}
                >
                  Add subtask
                </button>
              </div>
            </div>

            {/* Delete card */}
            <div class="pt-4 border-t border-gray-200">
              <button
                onClick={() => setConfirmDelete(true)}
                class="px-4 py-2 bg-transparent border border-red-500 rounded-md text-red-500 cursor-pointer text-sm"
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
          class="fixed inset-0 m-auto p-6 border border-gray-200 rounded-xl shadow-2xl z-[1000] max-w-[360px] w-[90%]"
        >
          <h2 class="text-base font-semibold mb-2">Delete card?</h2>
          <p class="text-sm text-gray-500 mb-4">
            This action cannot be undone.
          </p>
          <div class="flex gap-2 justify-end">
            <button
              onClick={() => setConfirmDelete(false)}
              class="px-4 py-2 border border-gray-200 rounded-md bg-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleDeleteCard}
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
    </div>
  );
}
