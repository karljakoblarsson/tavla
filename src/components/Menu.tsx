import { createSignal, Show, For, createEffect, onCleanup } from 'solid-js';
import { useBoard } from '../store/context';
import { getVisibleBoards, updateBoardName, forgetBoard, createNewBoardId, trackBoardVisit, StoredBoard } from '../store/boardStorage';
import { parseTrelloExport } from '../utils/importTrello';
import { showSubtasksOnCards, setShowSubtasksOnCards, columnWidth, setColumnWidth } from '../store/settings';
import { DEFAULT_BOARD_BACKGROUND } from '../pages/Board';

interface MenuProps {
  open: boolean;
  onClose: () => void;
  boardId: string;
}

export default function Menu(props: MenuProps) {
  const board = useBoard();
  const [recentBoards, setRecentBoards] = createSignal<StoredBoard[]>([]);
  const [copied, setCopied] = createSignal(false);
  const [nameValue, setNameValue] = createSignal('');
  let navRef: HTMLElement | undefined;

  createEffect(() => {
    setNameValue(board.boardName());
  });

  createEffect(() => {
    if (props.open) {
      trackBoardVisit(props.boardId, board.boardName() || props.boardId);
      setRecentBoards(getVisibleBoards());
    }
  });

  createEffect(() => {
    if (!props.open) return;

    const handleClick = (e: MouseEvent) => {
      if (!navRef) return;
      const rect = navRef.getBoundingClientRect();
      const x = e.clientX;
      const y = e.clientY;
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
        props.onClose();
      }
    };

    window.addEventListener('click', handleClick, true);
    onCleanup(() => {
      window.removeEventListener('click', handleClick, true);
    });
  });

  const shareUrl = () => `${window.location.origin}/${props.boardId}`;

  function handleCopyClick() {
    try {
      navigator.clipboard.writeText(shareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  function handleNameChange(name: string) {
    setNameValue(name);
    board.setBoardName(name);
    updateBoardName(props.boardId, name);
    setRecentBoards(getVisibleBoards());
  }

  function handleForget(boardId: string) {
    forgetBoard(boardId);
    setRecentBoards(getVisibleBoards());
  }

  const newBoardId = createNewBoardId();
  let fileInputRef: HTMLInputElement | undefined;

  function handleTrelloImport(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(reader.result as string);
        const imported = parseTrelloExport(json);

        // Clear existing columns/tasks and replace with imported data
        board.setBoardName(imported.name);
        updateBoardName(props.boardId, imported.name);

        // Add columns
        const addedColumnIds: string[] = [];
        for (const col of imported.columns) {
          const id = board.addColumn(col.name);
          addedColumnIds.push(id);
        }

        // Map imported column index → real column id
        const colIndexToId = new Map<string, string>();
        imported.columns.forEach((col, i) => {
          colIndexToId.set(col.id, addedColumnIds[i]);
        });

        // Add tasks
        for (const task of imported.tasks) {
          const realColumnId = colIndexToId.get(task.columnId);
          if (!realColumnId) continue;
          const id = board.addTask(task.title, realColumnId);
          if (task.description || task.subtasks.length > 0) {
            board.updateTask(id, {
              description: task.description,
              subtasks: task.subtasks,
            });
          }
        }

        props.onClose();
      } catch {
        alert('Failed to import Trello file. Make sure it is a valid Trello JSON export.');
      }
      // Reset input so same file can be re-imported
      if (fileInputRef) fileInputRef.value = '';
    };
    reader.readAsText(file);
  }

  return (
    <Show when={props.open}>
      {/* Semi-transparent backdrop */}
      <div
        aria-hidden="true"
        class="fixed inset-0 z-[499] bg-black/70 pointer-events-none"
      />

      {/* Nav drawer */}
      <nav
        ref={navRef}
        class="fixed top-0 left-2 bottom-0 w-[272px] max-w-[calc(70vw-8px)] bg-white z-[500] shadow-[4px_0_24px_rgba(0,0,0,0.15)] flex flex-col overflow-y-auto"
      >
        {/* Header */}
        <div class="bg-brand px-3 py-3 flex items-center justify-between shrink-0">
          <span class="font-condensed font-black text-white text-lg uppercase tracking-tight">Settings</span>
          <button
            onClick={props.onClose}
            aria-label="Close menu"
            class="bg-transparent border-none cursor-pointer text-white font-black text-lg leading-none p-1"
          >
            ✕
          </button>
        </div>

        <div class="flex flex-col divide-y divide-gray-100">
          {/* Board name */}
          <div class="px-4 py-3">
            <label
              for="board-name-input"
              class="block text-xs font-black text-brand mb-1 uppercase tracking-widest"
            >
              Board Name
            </label>
            <input
              id="board-name-input"
              aria-label="Board name"
              type="text"
              value={nameValue()}
              onInput={(e) => setNameValue(e.currentTarget.value)}
              onChange={(e) => handleNameChange(e.currentTarget.value)}
              onBlur={(e) => handleNameChange(e.currentTarget.value)}
              placeholder="Untitled board"
              class="w-full px-2 py-1 border border-gray-200 focus:border-brand rounded text-sm outline-none text-black"
            />
          </div>

          {/* Share section */}
          <div class="px-4 py-3">
            <p class="text-xs font-black text-brand mb-2 uppercase tracking-widest">
              Share
            </p>
            <a
              href={shareUrl()}
              target="_blank"
              rel="noopener noreferrer"
              class="block px-2 py-2 bg-gray-50 border border-gray-200 rounded text-xs text-brand break-all font-mono mb-2 hover:bg-gray-100"
            >
              {shareUrl()}
            </a>
            <button
              onClick={handleCopyClick}
              class="bg-brand text-white border-none rounded px-3 py-1 cursor-pointer text-sm font-bold"
            >
              {copied() ? 'Copied!' : 'Copy link'}
            </button>
          </div>

          {/* Card display settings */}
          <div class="px-4 py-3">
            <p class="text-xs font-black text-brand mb-2 uppercase tracking-widest">Card Display</p>
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                aria-label="List subtasks on cards"
                checked={showSubtasksOnCards()}
                onChange={(e) => setShowSubtasksOnCards(e.currentTarget.checked)}
                class="w-4 h-4 accent-brand cursor-pointer"
              />
              <span class="text-sm text-gray-700">List subtasks on cards</span>
            </label>
          </div>

          {/* Column width */}
          <div class="px-4 py-3">
            <label
              for="column-width-slider"
              class="block text-xs font-black text-brand mb-2 uppercase tracking-widest"
            >
              Column Width <span class="font-normal normal-case text-gray-500">({columnWidth()}px)</span>
            </label>
            <input
              id="column-width-slider"
              aria-label="Column width"
              type="range"
              min="200"
              max="480"
              step="20"
              value={columnWidth()}
              onInput={(e) => setColumnWidth(Number(e.currentTarget.value))}
              class="w-full accent-brand cursor-pointer"
            />
            <div class="flex justify-between text-xs text-gray-400 mt-1">
              <span>200</span>
              <span>480</span>
            </div>
          </div>

          {/* Board background */}
          <div class="px-4 py-3">
            <label
              for="board-background-input"
              class="block text-xs font-black text-brand mb-1 uppercase tracking-widest"
            >
              Background
            </label>
            <textarea
              id="board-background-input"
              aria-label="Background"
              rows={3}
              value={board.boardBackground()}
              onInput={(e) => board.setBoardBackground(e.currentTarget.value)}
              placeholder={DEFAULT_BOARD_BACKGROUND}
              class="w-full px-2 py-1 border border-gray-200 focus:border-brand rounded text-xs outline-none font-mono text-black resize-y"
            />
            <button
              onClick={() => board.setBoardBackground('')}
              class="mt-1 text-xs text-gray-400 hover:text-brand bg-transparent border-none cursor-pointer p-0"
            >
              Reset to default
            </button>
          </div>

          {/* Manage columns */}
          <div class="px-4 py-3">
            <a
              href={`/${props.boardId}/columns`}
              onClick={props.onClose}
              class="inline-flex items-center gap-1 text-sm text-brand no-underline font-bold hover:text-brand-dark"
            >
              Manage Columns →
            </a>
          </div>

          {/* Online users */}
          <div class="px-4 py-3">
            <p class="text-xs font-black text-brand mb-2 uppercase tracking-widest">
              Online Users
            </p>
            <ul
              aria-label="Online users"
              class="list-none m-0 p-0 flex flex-col gap-2"
            >
              <For each={board.onlineUsers}>
                {(user) => (
                  <li class="flex items-center gap-2">
                    <span
                      role="img"
                      aria-label={user.name}
                      class="inline-block w-6 h-6 rounded-full shrink-0"
                      style={{ background: user.color }}
                    />
                    <span class="text-sm text-gray-700 font-condensed font-bold">
                      {user.name}
                      {user.id === board.currentUserId ? ' (you)' : ''}
                    </span>
                  </li>
                )}
              </For>
            </ul>
          </div>

          {/* Recent boards */}
          <div class="px-4 py-3">
            <p class="text-xs font-black text-brand mb-2 uppercase tracking-widest">
              Your Boards
            </p>
            <ul
              aria-label="Your boards"
              class="list-none m-0 p-0 flex flex-col gap-1"
            >
              <For each={recentBoards()}>
                {(storedBoard) => (
                  <li
                    class="flex items-center gap-1 rounded"
                    classList={{ 'bg-brand/10': storedBoard.id === props.boardId }}
                  >
                    <a
                      href={`/${storedBoard.id}`}
                      onClick={props.onClose}
                      class="flex-1 text-sm no-underline py-1 px-1 overflow-hidden text-ellipsis whitespace-nowrap font-condensed font-bold"
                      classList={{
                        'text-brand': storedBoard.id === props.boardId,
                        'text-gray-800 hover:text-brand': storedBoard.id !== props.boardId,
                      }}
                      aria-current={storedBoard.id === props.boardId ? 'page' : undefined}
                    >
                      {storedBoard.name && storedBoard.name !== storedBoard.id
                        ? `${storedBoard.name} (${storedBoard.id})`
                        : storedBoard.id}
                      {storedBoard.id === props.boardId && (
                        <span class="ml-1 text-xs font-normal text-brand/70">(current)</span>
                      )}
                    </a>
                    <button
                      aria-label="Forget"
                      onClick={() => handleForget(storedBoard.id)}
                      class="bg-transparent border-none cursor-pointer text-xs text-gray-400 px-1 py-1 shrink-0 hover:text-brand"
                    >
                      Forget
                    </button>
                  </li>
                )}
              </For>
            </ul>

            <div class="mt-3 flex flex-col gap-2">
              <a
                href={`/${newBoardId}`}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-sm text-brand no-underline font-bold hover:text-brand-dark"
              >
                + New board
              </a>
              <button
                onClick={() => fileInputRef?.click()}
                class="inline-flex items-center gap-1 text-sm text-brand bg-transparent border-none cursor-pointer p-0 font-bold hover:text-brand-dark text-left"
              >
                + Import from Trello
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                class="hidden"
                onChange={handleTrelloImport}
              />
            </div>
          </div>
        </div>
      </nav>
    </Show>
  );
}
