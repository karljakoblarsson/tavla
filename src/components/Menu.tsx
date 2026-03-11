import { createSignal, Show, For, createEffect, onCleanup } from 'solid-js';
import { useBoard } from '../store/context';
import { getVisibleBoards, updateBoardName, forgetBoard, createNewBoardId, trackBoardVisit, StoredBoard } from '../store/boardStorage';

interface MenuProps {
  open: boolean;
  onClose: () => void;
  boardId: string;
}

export default function Menu(props: MenuProps) {
  const board = useBoard();
  const [recentBoards, setRecentBoards] = createSignal<StoredBoard[]>([]);
  const [showShareUrl, setShowShareUrl] = createSignal(false);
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

  function handleShareClick() {
    const url = shareUrl();
    setShowShareUrl(true);
    try {
      navigator.clipboard.writeText(url);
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

  return (
    <Show when={props.open}>
      {/* Semi-transparent backdrop */}
      <div
        aria-hidden="true"
        class="fixed inset-0 z-[499] bg-black/30 pointer-events-none"
      />

      {/* Nav drawer */}
      <nav
        ref={navRef}
        class="fixed top-0 left-2 bottom-0 w-[272px] max-w-[calc(70vw-8px)] bg-white z-[500] shadow-[4px_0_24px_rgba(0,0,0,0.15)] flex flex-col overflow-y-auto"
      >
        {/* Header */}
        <div class="p-4 border-b border-gray-200 flex items-center justify-between">
          <span class="text-base font-semibold text-gray-900">Board Settings</span>
          <button
            onClick={props.onClose}
            aria-label="Close menu"
            class="bg-transparent border-none cursor-pointer text-xl text-gray-500 p-1"
          >
            ✕
          </button>
        </div>

        <div class="p-4 flex flex-col gap-5">
          {/* Board name */}
          <div>
            <label
              for="board-name-input"
              class="block text-xs font-medium text-gray-500 mb-1 uppercase tracking-wide"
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
              class="w-full px-[10px] py-2 border border-gray-200 rounded-md text-sm outline-none"
            />
          </div>

          {/* Share section */}
          <div>
            <p class="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">
              Share
            </p>
            <button
              onClick={handleShareClick}
              class="bg-blue-500 text-white border-none rounded-md px-4 py-2 cursor-pointer text-sm font-medium"
            >
              Share
            </button>
            <Show when={showShareUrl()}>
              <div class="mt-2">
                <output class="block px-[10px] py-2 bg-gray-50 border border-gray-200 rounded-md text-xs text-gray-700 break-all">
                  {shareUrl()}
                </output>
              </div>
            </Show>
          </div>

          {/* Online users */}
          <div>
            <p class="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">
              Online Users
            </p>
            <ul
              aria-label="Online users"
              class="list-none m-0 p-0 flex flex-col gap-[6px]"
            >
              <For each={board.onlineUsers}>
                {(user) => (
                  <li class="flex items-center gap-2">
                    <span
                      role="img"
                      aria-label={user.name}
                      class="inline-block w-7 h-7 rounded-full shrink-0"
                      style={{ background: user.color }}
                    />
                    <span class="text-[13px] text-gray-700">
                      {user.name}
                      {user.id === board.currentUserId ? ' (you)' : ''}
                    </span>
                  </li>
                )}
              </For>
            </ul>
          </div>

          {/* Recent boards */}
          <div>
            <p class="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">
              Your Boards
            </p>
            <ul
              aria-label="Your boards"
              class="list-none m-0 p-0 flex flex-col gap-1"
            >
              <For each={recentBoards()}>
                {(storedBoard) => (
                  <li class="flex items-center gap-1">
                    <a
                      href={`/${storedBoard.id}`}
                      onClick={props.onClose}
                      class="flex-1 text-[13px] text-blue-500 no-underline px-[6px] py-1 rounded overflow-hidden text-ellipsis whitespace-nowrap"
                    >
                      {storedBoard.name && storedBoard.name !== storedBoard.id
                        ? `${storedBoard.name} (${storedBoard.id})`
                        : storedBoard.id}
                    </a>
                    <button
                      aria-label="Forget"
                      onClick={() => handleForget(storedBoard.id)}
                      class="bg-transparent border-none cursor-pointer text-xs text-gray-400 p-1 shrink-0"
                    >
                      Forget
                    </button>
                  </li>
                )}
              </For>
            </ul>

            <div class="mt-2">
              <a
                href={`/${newBoardId}`}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-[13px] text-blue-500 no-underline"
              >
                + New board
              </a>
            </div>
          </div>
        </div>
      </nav>
    </Show>
  );
}
