import { createSignal, Show, For, createEffect, onCleanup } from 'solid-js';
import { useParams, useNavigate } from '@tanstack/solid-router';
import { renderMarkdown, toggleMarkdownCheckbox } from '../lib/markdown';
import { useBoard } from '../store/context';
import { Task } from '../store/types';

export default function TaskDetailModal() {
  const params = useParams({ from: '/$boardId/task/$taskId' as const });
  const p = (params as unknown as () => { boardId: string; taskId: string })();
  const boardId = p.boardId;
  const taskId = p.taskId;

  return <TaskDetailContent boardId={boardId} taskId={taskId} />;
}

function TaskDetailContent(props: { boardId: string; taskId: string }) {
  const board = useBoard();
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = createSignal(false);
  const [subtaskInput, setSubtaskInput] = createSignal('');
  const [descValue, setDescValue] = createSignal('');
  const [editingDesc, setEditingDesc] = createSignal(false);
  const [editingTitle, setEditingTitle] = createSignal(false);
  const [titleValue, setTitleValue] = createSignal('');

  const descHtml = () => {
    const val = descValue();
    if (!val.trim()) return '';
    return renderMarkdown(val);
  };

  function handleDescPreviewClick(e: MouseEvent) {
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'checkbox') {
      e.preventDefault();
      const allCheckboxes = (e.currentTarget as HTMLElement).querySelectorAll('input[type="checkbox"]');
      const idx = Array.from(allCheckboxes).indexOf(target as HTMLInputElement);
      if (idx >= 0) {
        const newDesc = toggleMarkdownCheckbox(descValue(), idx);
        setDescValue(newDesc);
        board.updateTask(props.taskId, { description: newDesc });
      }
      return;
    }
    setEditingDesc(true);
  }

  // Subtask drag state
  const [dragIndex, setDragIndex] = createSignal<number | null>(null);
  const [overIndex, setOverIndex] = createSignal<number | null>(null);

  const task = (): Task | undefined => board.tasks.find(t => t.id === props.taskId);

  createEffect(() => {
    const t = task();
    if (t) setDescValue(t.description);
  });

  function saveTitleEdit() {
    const val = titleValue().trim();
    if (val) board.updateTask(props.taskId, { title: val });
    setEditingTitle(false);
  }

  function handleTitleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter') { e.stopPropagation(); saveTitleEdit(); }
    if (e.key === 'Escape') {
      e.stopPropagation();
      // Reset to original so the blur handler doesn't save the cancelled value
      setTitleValue(task()?.title ?? '');
      setEditingTitle(false);
    }
  }

  // Close on Escape (only when not editing title or confirming delete)
  createEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !confirmDelete() && !editingTitle()) handleClose();
    };
    window.addEventListener('keydown', handleKey, true);
    onCleanup(() => window.removeEventListener('keydown', handleKey, true));
  });

  function handleClose() {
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
    board.moveTask(props.taskId, (e.target as HTMLSelectElement).value);
  }

  function handleDescriptionBlur(e: FocusEvent) {
    board.updateTask(props.taskId, { description: (e.target as HTMLTextAreaElement).value });
    setEditingDesc(false);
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

  // Subtask drag handlers
  function handleSubtaskDragStart(index: number) {
    setDragIndex(index);
  }

  function handleSubtaskDragOver(e: DragEvent, index: number) {
    e.preventDefault();
    e.stopPropagation();
    setOverIndex(index);
  }

  function handleSubtaskListDragOver(e: DragEvent, count: number) {
    e.preventDefault();
    setOverIndex(count); // drop at end
  }

  function handleSubtaskDrop(index: number) {
    const from = dragIndex();
    if (from === null || from === index) {
      setDragIndex(null);
      setOverIndex(null);
      return;
    }
    board.reorderSubtasks(props.taskId, from, index);
    setDragIndex(null);
    setOverIndex(null);
  }

  function handleSubtaskDragEnd() {
    setDragIndex(null);
    setOverIndex(null);
  }

  return (
    <>
      {/* Backdrop */}
      <div
        class="fixed inset-0 bg-black/60 z-[600]"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        class="fixed inset-0 z-[601] flex items-start justify-center pt-[52px] px-2 pb-4 pointer-events-none"
      >
        <div class="bg-white rounded shadow-2xl w-full max-w-2xl max-h-[calc(100vh-68px)] flex flex-col pointer-events-auto overflow-hidden">
          {/* Modal header */}
          <div class="bg-brand px-3 py-2 flex items-center justify-between shrink-0">
            <Show
              when={task()}
              fallback={<span class="font-condensed font-black text-white text-sm uppercase tracking-widest">Task not found</span>}
            >
              {(t) => (
                <span class="font-condensed font-black text-white text-sm uppercase tracking-widest flex-1 truncate">
                  {t().title}
                </span>
              )}
            </Show>
            <button
              onClick={handleClose}
              aria-label="Back to board"
              class="bg-transparent border-none cursor-pointer text-white font-black text-lg leading-none p-1 shrink-0"
            >
              ✕
            </button>
          </div>

          <Show
            when={task()}
            fallback={
              <div class="p-6 text-center text-gray-400 text-sm">Task not found</div>
            }
          >
            {(t) => (
              <div class="overflow-y-auto flex-1 p-4 flex flex-col gap-4">
                {/* Title */}
                <Show
                  when={editingTitle()}
                  fallback={
                    <h1
                      onClick={() => { setTitleValue(t().title); setEditingTitle(true); }}
                      class="font-condensed font-black text-black text-xl uppercase leading-tight border-l-4 border-l-brand pl-3 cursor-text hover:text-brand transition-colors"
                      title="Click to edit title"
                    >
                      {t().title}
                    </h1>
                  }
                >
                  <input
                    aria-label="Task title"
                    value={titleValue()}
                    onInput={(e) => setTitleValue(e.currentTarget.value)}
                    onKeyDown={handleTitleKeyDown}
                    onBlur={saveTitleEdit}
                    ref={(el) => { if (el) setTimeout(() => { el.focus(); el.select(); }, 0); }}
                    class="font-condensed font-black text-black text-xl uppercase leading-tight border-l-4 border-l-brand pl-3 w-full outline-none border-b-2 border-b-brand bg-transparent"
                  />
                </Show>

                {/* Status selector */}
                <div>
                  <label
                    for="status-select"
                    class="block text-xs font-black text-brand mb-1 uppercase tracking-widest"
                  >
                    Status
                  </label>
                  <div class="relative">
                    <select
                      id="status-select"
                      aria-label="Status"
                      value={t().columnId}
                      onChange={handleStatusChange}
                      class="w-full appearance-none px-3 py-2 pr-8 border-2 border-brand/30 focus:border-brand rounded text-sm bg-white text-black outline-none cursor-pointer font-condensed font-bold uppercase tracking-wide transition-colors"
                    >
                      <For each={board.columns}>
                        {(col) => (
                          <option value={col.id}>{col.name}</option>
                        )}
                      </For>
                    </select>
                    <span class="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-brand text-xs leading-none">▾</span>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <div class="flex items-center justify-between mb-1">
                    <label
                      for="description-textarea"
                      class="text-xs font-black text-brand uppercase tracking-widest"
                    >
                      Description
                    </label>
                    <Show when={!!descValue().trim()}>
                      <button
                        onClick={() => setEditingDesc(v => !v)}
                        class="text-xs text-gray-400 hover:text-brand bg-transparent border-none cursor-pointer px-1"
                      >
                        {editingDesc() ? 'Preview' : 'Edit'}
                      </button>
                    </Show>
                  </div>
                  <Show
                    when={editingDesc() || !descValue().trim()}
                    fallback={
                      <div
                        onClick={handleDescPreviewClick}
                        class="prose prose-sm max-w-none px-2 py-2 border border-gray-200 rounded text-sm text-black cursor-text min-h-[4rem] [&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1 [&_li]:my-0.5 [&_h1]:text-base [&_h2]:text-sm [&_h3]:text-sm [&_strong]:font-bold [&_code]:bg-gray-100 [&_code]:px-1 [&_code]:rounded [&_a]:text-brand [&_img]:max-w-full [&_img]:rounded [&_img]:my-2"
                        innerHTML={descHtml()}
                      />
                    }
                  >
                    <textarea
                      id="description-textarea"
                      aria-label="Description"
                      value={descValue()}
                      onFocus={() => setEditingDesc(true)}
                      onInput={(e) => {
                        const el = e.currentTarget;
                        el.style.height = 'auto';
                        el.style.height = `${el.scrollHeight}px`;
                        setDescValue(el.value);
                      }}
                      onBlur={handleDescriptionBlur}
                      placeholder="Add a description... (supports Markdown)"
                      rows={6}
                      ref={(el) => { if (el) setTimeout(() => { el.focus(); el.style.height = `${el.scrollHeight}px`; }, 0); }}
                      class="w-full px-2 py-2 border border-gray-200 focus:border-brand rounded text-sm resize-y outline-none font-[inherit] text-black overflow-hidden"
                    />
                  </Show>
                </div>

                {/* Subtasks */}
                <div>
                  <p class="text-xs font-black text-brand mb-2 uppercase tracking-widest">
                    Subtasks
                  </p>
                  <ul
                    aria-label="Subtasks"
                    class="list-none m-0 mb-3 p-0 flex flex-col"
                    onDragOver={(e) => handleSubtaskListDragOver(e, t().subtasks.length)}
                    onDrop={() => handleSubtaskDrop(t().subtasks.length)}
                  >
                    <For each={t().subtasks}>
                      {(subtask, index) => (
                        <li
                          draggable={true}
                          onDragStart={() => handleSubtaskDragStart(index())}
                          onDragOver={(e) => handleSubtaskDragOver(e, index())}
                          onDrop={(e) => { e.stopPropagation(); handleSubtaskDrop(index()); }}
                          onDragEnd={handleSubtaskDragEnd}
                          class="flex items-center gap-2 border-gray-100 cursor-grab active:cursor-grabbing select-none"
                          classList={{
                            'py-2 border-b': dragIndex() !== index(),
                            'h-0 overflow-hidden border-0 py-0': dragIndex() === index(),
                            'border-t-2 border-t-brand': overIndex() === index() && dragIndex() !== index(),
                          }}
                        >
                          <span class="text-gray-300 text-xs mr-0.5 shrink-0">⠿</span>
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
                    {/* Permanent end drop zone — always has height so "drop at end" is reachable */}
                    <li
                      aria-hidden="true"
                      data-end-drop-zone
                      class="min-h-6 flex-shrink-0"
                      classList={{ 'border-t-2 border-t-brand': overIndex() === t().subtasks.length && dragIndex() !== null }}
                      onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setOverIndex(t().subtasks.length); }}
                      onDrop={(e) => { e.stopPropagation(); handleSubtaskDrop(t().subtasks.length); }}
                    />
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

                {/* Delete card */}
                <div class="mt-2">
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
        </div>
      </div>

      {/* Delete confirmation */}
      <Show when={confirmDelete()}>
        <dialog
          open
          class="fixed inset-0 m-auto p-5 bg-white border-l-4 border-l-brand rounded shadow-2xl z-[700] max-w-sm w-[90%]"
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
          class="fixed inset-0 bg-black/40 z-[699]"
          onClick={() => setConfirmDelete(false)}
        />
      </Show>
    </>
  );
}
