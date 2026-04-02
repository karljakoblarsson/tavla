import * as Y from 'yjs';
import { WebrtcProvider } from 'y-webrtc';
import { IndexeddbPersistence } from 'y-indexeddb';
import { BoardColumn, Task, BoardUser, Subtask } from './types';
import { generateUserName } from './userNames';
import { consumeBoardInitFlag } from './boardStorage';

// Generate a simple random ID
export function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

// Simple hash function
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

// Generate a consistent color for user based on their ID
function getUserColor(userId: string): string {
  const colors = [
    '#ef4444', '#f97316', '#eab308', '#22c55e',
    '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899',
    '#06b6d4', '#84cc16',
  ];
  const index = hashString(userId) % colors.length;
  return colors[index];
}

// Get or create user ID from localStorage
export function getUserId(): string {
  let userId = localStorage.getItem('tavla-user-id');
  if (!userId) {
    userId = generateId();
    localStorage.setItem('tavla-user-id', userId);
  }
  return userId;
}

// Get user name - generated from user ID
function getUserName(userId: string): string {
  return generateUserName(userId);
}

export interface BoardStore {
  doc: Y.Doc;
  tasks: Y.Map<Task>;
  columns: Y.Map<BoardColumn>;
  columnOrder: Y.Array<string>;
  meta: Y.Map<string | number>;
  provider: WebrtcProvider | null;
  persistence: IndexeddbPersistence;
  currentUserId: string;

  // Task operations
  addTask: (title: string, columnId: string) => string;
  updateTask: (id: string, updates: Partial<Task>) => void;
  removeTask: (id: string) => void;
  moveTask: (taskId: string, targetColumnId: string, targetOrder?: number) => void;
  reorderTask: (taskId: string, targetOrder: number) => void;

  // Column operations
  addColumn: (name: string) => string;
  updateColumn: (id: string, updates: Partial<BoardColumn>) => void;
  removeColumn: (id: string) => void;
  reorderColumns: (ids: string[]) => void;

  // Meta operations
  setBoardName: (name: string) => void;
  getBoardName: () => string;
  setBoardBackground: (css: string) => void;
  getBoardBackground: () => string;

  // Cleanup
  destroy: () => void;
}

export function createBoardStore(boardId: string): BoardStore {
  const doc = new Y.Doc();
  const tasks = doc.getMap<Task>('tasks');
  const columns = doc.getMap<BoardColumn>('columns');
  const columnOrder = doc.getArray<string>('columnOrder');
  const meta = doc.getMap<string | number>('meta');

  const currentUserId = getUserId();
  const roomName = `tavla-${boardId}`;

  // Setup IndexedDB persistence
  const persistence = new IndexeddbPersistence(roomName, doc);

  // Setup WebRTC provider
  let provider: WebrtcProvider | null = null;

  const signalingServers: string[] = import.meta.env.VITE_SIGNALING_URL
    ? [import.meta.env.VITE_SIGNALING_URL as string]
    : import.meta.env.DEV
      ? ['wss://signaling.server.karljakoblarsson.com']
      : ['wss://signaling.server.karljakoblarsson.com'];

  if (typeof window !== 'undefined') {
    try {
      provider = new WebrtcProvider(roomName, doc, {
        signaling: signalingServers,
      });

      // Set user awareness info
      provider.awareness.setLocalStateField('user', {
        id: currentUserId,
        name: getUserName(currentUserId),
        color: getUserColor(currentUserId),
        lastSeen: Date.now(),
      });
    } catch (err) {
      console.warn('Failed to create WebRTC provider:', err);
      provider = null;
    }
  }

  // Create default columns only for brand-new boards.
  // Two guards prevent false positives:
  //   1. consumeBoardInitFlag: only true if this device created the board
  //   2. columns.size === 0: IndexedDB already has data → skip
  persistence.once('synced', () => {
    if (columns.size === 0 && consumeBoardInitFlag(boardId)) {
      doc.transact(() => {
        const col1Id = generateId();
        const col2Id = generateId();
        const col3Id = generateId();

        columns.set(col1Id, { id: col1Id, name: 'To Do', order: 0 });
        columns.set(col2Id, { id: col2Id, name: 'In Progress', order: 1 });
        columns.set(col3Id, { id: col3Id, name: 'Done', order: 2 });

        columnOrder.push([col1Id, col2Id, col3Id]);
      });
    }
  });

  const store: BoardStore = {
    doc,
    tasks,
    columns,
    columnOrder,
    meta,
    provider,
    persistence,
    currentUserId,

    addTask(title: string, columnId: string): string {
      const id = generateId();
      // Determine order (end of column)
      const colTasks = Array.from(tasks.values()).filter(t => t.columnId === columnId);
      const maxOrder = colTasks.length > 0 ? Math.max(...colTasks.map(t => t.order)) : -1;

      const task: Task = {
        id,
        title,
        columnId,
        order: maxOrder + 1,
        description: '',
        subtasks: [],
        createdAt: Date.now(),
      };
      tasks.set(id, task);
      return id;
    },

    updateTask(id: string, updates: Partial<Task>): void {
      const task = tasks.get(id);
      if (task) {
        tasks.set(id, { ...task, ...updates });
      }
    },

    removeTask(id: string): void {
      tasks.delete(id);
    },

    moveTask(taskId: string, targetColumnId: string, targetOrder?: number): void {
      const task = tasks.get(taskId);
      if (!task) return;

      // Get tasks in target column (excluding the task being moved)
      const colTasks = Array.from(tasks.values())
        .filter(t => t.columnId === targetColumnId && t.id !== taskId)
        .sort((a, b) => a.order - b.order);

      const newOrder = targetOrder !== undefined ? targetOrder : (colTasks.length > 0 ? Math.max(...colTasks.map(t => t.order)) + 1 : 0);

      tasks.set(taskId, { ...task, columnId: targetColumnId, order: newOrder });
    },

    reorderTask(taskId: string, targetOrder: number): void {
      const task = tasks.get(taskId);
      if (!task) return;
      tasks.set(taskId, { ...task, order: targetOrder });
    },

    addColumn(name: string): string {
      const id = generateId();
      const existingOrders = Array.from(columns.values()).map(c => c.order);
      const maxOrder = existingOrders.length > 0 ? Math.max(...existingOrders) : -1;

      const column: BoardColumn = {
        id,
        name,
        order: maxOrder + 1,
      };
      columns.set(id, column);
      columnOrder.push([id]);
      return id;
    },

    updateColumn(id: string, updates: Partial<BoardColumn>): void {
      const column = columns.get(id);
      if (column) {
        columns.set(id, { ...column, ...updates });
      }
    },

    removeColumn(id: string): void {
      // Move orphan cards to first remaining column
      const remainingCols = Array.from(columns.values())
        .filter(c => c.id !== id)
        .sort((a, b) => a.order - b.order);

      if (remainingCols.length > 0) {
        const firstColId = remainingCols[0].id;
        const colTasks = Array.from(tasks.values()).filter(t => t.columnId === id);
        const existingTasks = Array.from(tasks.values())
          .filter(t => t.columnId === firstColId)
          .sort((a, b) => a.order - b.order);
        const baseOrder = existingTasks.length > 0 ? Math.max(...existingTasks.map(t => t.order)) + 1 : 0;

        colTasks.forEach((task, i) => {
          tasks.set(task.id, { ...task, columnId: firstColId, order: baseOrder + i });
        });
      }

      columns.delete(id);

      // Remove from columnOrder
      const idx = columnOrder.toArray().indexOf(id);
      if (idx !== -1) {
        columnOrder.delete(idx, 1);
      }
    },

    reorderColumns(ids: string[]): void {
      doc.transact(() => {
        columnOrder.delete(0, columnOrder.length);
        columnOrder.push(ids);
        ids.forEach((id, index) => {
          const col = columns.get(id);
          if (col) {
            columns.set(id, { ...col, order: index });
          }
        });
      });
    },

    setBoardName(name: string): void {
      meta.set('name', name);
    },

    getBoardName(): string {
      return (meta.get('name') as string) || '';
    },

    setBoardBackground(css: string): void {
      meta.set('background', css);
    },

    getBoardBackground(): string {
      return (meta.get('background') as string) || '';
    },

    destroy(): void {
      provider?.destroy();
      persistence.destroy();
      doc.destroy();
    },
  };

  return store;
}

export type { BoardUser, Subtask };
