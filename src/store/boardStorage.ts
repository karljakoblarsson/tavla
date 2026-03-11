// Manages user's boards in localStorage

export interface StoredBoard {
  id: string;
  name: string;
  lastVisited: number;
  hidden: boolean;
}

const STORAGE_KEY = 'tavla-my-boards';
const DEFAULT_BOARD_KEY = 'tavla-default-board';

function getStoredBoards(): StoredBoard[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveStoredBoards(boards: StoredBoard[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(boards));
}

export function getVisibleBoards(): StoredBoard[] {
  return getStoredBoards()
    .filter(board => !board.hidden)
    .sort((a, b) => b.lastVisited - a.lastVisited);
}

export function trackBoardVisit(boardId: string, name: string): void {
  const boards = getStoredBoards();
  const existingIndex = boards.findIndex(b => b.id === boardId);

  if (existingIndex >= 0) {
    boards[existingIndex].lastVisited = Date.now();
    boards[existingIndex].name = name;
    boards[existingIndex].hidden = false;
  } else {
    boards.push({
      id: boardId,
      name: name,
      lastVisited: Date.now(),
      hidden: false,
    });
  }

  saveStoredBoards(boards);
}

export function updateBoardName(boardId: string, name: string): void {
  const boards = getStoredBoards();
  const board = boards.find(b => b.id === boardId);
  if (board) {
    board.name = name;
    saveStoredBoards(boards);
  }
}

export function forgetBoard(boardId: string): void {
  const boards = getStoredBoards();
  const board = boards.find(b => b.id === boardId);
  if (board) {
    board.hidden = true;
    saveStoredBoards(boards);
  }
}

export function createNewBoardId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export function getOrCreateDefaultBoardId(): string {
  let boardId = localStorage.getItem(DEFAULT_BOARD_KEY);
  if (!boardId) {
    boardId = createNewBoardId();
    localStorage.setItem(DEFAULT_BOARD_KEY, boardId);
  }
  return boardId;
}
