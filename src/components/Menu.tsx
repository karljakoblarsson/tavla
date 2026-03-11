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

  // Sync name when board name changes
  createEffect(() => {
    setNameValue(board.boardName());
  });

  // Load recent boards when menu opens, track visit
  createEffect(() => {
    if (props.open) {
      trackBoardVisit(props.boardId, board.boardName() || props.boardId);
      setRecentBoards(getVisibleBoards());
    }
  });

  // Close on click outside the nav (window-level listener)
  createEffect(() => {
    if (!props.open) return;

    const handleClick = (e: MouseEvent) => {
      if (!navRef) return;
      const rect = navRef.getBoundingClientRect();
      const x = e.clientX;
      const y = e.clientY;
      // If click is outside the nav bounding box, close
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
        props.onClose();
      }
    };

    // Use capture phase so we get the event before it's stopped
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
      {/* Semi-transparent backdrop (pointer-events disabled so clicks pass through to nav or window listener) */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: '0',
          'z-index': '499',
          background: 'rgba(0,0,0,0.3)',
          'pointer-events': 'none',
        }}
      />

      {/* Nav drawer - slides from left with small gap at edge */}
      <nav
        ref={navRef}
        style={{
          position: 'fixed',
          top: '0',
          left: '8px',
          bottom: '0',
          width: '272px',
          'max-width': 'calc(70vw - 8px)',
          background: 'white',
          'z-index': '500',
          'border-radius': '0 0 0 0',
          'box-shadow': '4px 0 24px rgba(0,0,0,0.15)',
          display: 'flex',
          'flex-direction': 'column',
          'overflow-y': 'auto',
          padding: '0',
        }}
      >
        {/* Header */}
        <div style={{ padding: '16px', 'border-bottom': '1px solid #e5e7eb', display: 'flex', 'align-items': 'center', 'justify-content': 'space-between' }}>
          <span style={{ 'font-size': '16px', 'font-weight': '600', color: '#111827' }}>Board Settings</span>
          <button
            onClick={props.onClose}
            aria-label="Close menu"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              'font-size': '20px',
              color: '#6b7280',
              padding: '4px',
            }}
          >
            ✕
          </button>
        </div>

        <div style={{ padding: '16px', display: 'flex', 'flex-direction': 'column', gap: '20px' }}>
          {/* Board name */}
          <div>
            <label
              for="board-name-input"
              style={{ display: 'block', 'font-size': '12px', 'font-weight': '500', color: '#6b7280', 'margin-bottom': '4px', 'text-transform': 'uppercase', 'letter-spacing': '0.05em' }}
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
              style={{
                width: '100%',
                'box-sizing': 'border-box',
                padding: '8px 10px',
                border: '1px solid #e5e7eb',
                'border-radius': '6px',
                'font-size': '14px',
                outline: 'none',
              }}
            />
          </div>

          {/* Share section */}
          <div>
            <p style={{ 'font-size': '12px', 'font-weight': '500', color: '#6b7280', 'margin-bottom': '8px', 'margin-top': '0', 'text-transform': 'uppercase', 'letter-spacing': '0.05em' }}>
              Share
            </p>
            <button
              onClick={handleShareClick}
              style={{
                background: '#3b82f6',
                color: 'white',
                border: 'none',
                'border-radius': '6px',
                padding: '8px 16px',
                cursor: 'pointer',
                'font-size': '14px',
                'font-weight': '500',
              }}
            >
              Share
            </button>
            <Show when={showShareUrl()}>
              <div style={{ 'margin-top': '8px' }}>
                <output
                  style={{
                    display: 'block',
                    padding: '8px 10px',
                    background: '#f9fafb',
                    border: '1px solid #e5e7eb',
                    'border-radius': '6px',
                    'font-size': '12px',
                    color: '#374151',
                    'word-break': 'break-all',
                  }}
                >
                  {shareUrl()}
                </output>
              </div>
            </Show>
          </div>

          {/* Online users */}
          <div>
            <p style={{ 'font-size': '12px', 'font-weight': '500', color: '#6b7280', 'margin-bottom': '8px', 'margin-top': '0', 'text-transform': 'uppercase', 'letter-spacing': '0.05em' }}>
              Online Users
            </p>
            <ul
              aria-label="Online users"
              style={{ 'list-style': 'none', margin: '0', padding: '0', display: 'flex', 'flex-direction': 'column', gap: '6px' }}
            >
              <For each={board.onlineUsers}>
                {(user) => (
                  <li style={{ display: 'flex', 'align-items': 'center', gap: '8px' }}>
                    <span
                      role="img"
                      aria-label={user.name}
                      style={{
                        display: 'inline-block',
                        width: '28px',
                        height: '28px',
                        'border-radius': '50%',
                        background: user.color,
                        'flex-shrink': '0',
                      }}
                    />
                    <span style={{ 'font-size': '13px', color: '#374151' }}>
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
            <p style={{ 'font-size': '12px', 'font-weight': '500', color: '#6b7280', 'margin-bottom': '8px', 'margin-top': '0', 'text-transform': 'uppercase', 'letter-spacing': '0.05em' }}>
              Your Boards
            </p>
            <ul
              aria-label="Your boards"
              style={{ 'list-style': 'none', margin: '0', padding: '0', display: 'flex', 'flex-direction': 'column', gap: '4px' }}
            >
              <For each={recentBoards()}>
                {(storedBoard) => (
                  <li style={{ display: 'flex', 'align-items': 'center', gap: '4px' }}>
                    <a
                      href={`/${storedBoard.id}`}
                      onClick={props.onClose}
                      style={{
                        flex: '1',
                        'font-size': '13px',
                        color: '#3b82f6',
                        'text-decoration': 'none',
                        padding: '4px 6px',
                        'border-radius': '4px',
                        overflow: 'hidden',
                        'text-overflow': 'ellipsis',
                        'white-space': 'nowrap',
                      }}
                    >
                      {storedBoard.name && storedBoard.name !== storedBoard.id
                        ? `${storedBoard.name} (${storedBoard.id})`
                        : storedBoard.id}
                    </a>
                    <button
                      aria-label="Forget"
                      onClick={() => handleForget(storedBoard.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        'font-size': '12px',
                        color: '#9ca3af',
                        padding: '4px',
                        'flex-shrink': '0',
                      }}
                    >
                      Forget
                    </button>
                  </li>
                )}
              </For>
            </ul>

            <div style={{ 'margin-top': '8px' }}>
              <a
                href={`/${newBoardId}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  'align-items': 'center',
                  gap: '4px',
                  'font-size': '13px',
                  color: '#3b82f6',
                  'text-decoration': 'none',
                }}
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
