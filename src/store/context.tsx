import { createContext, useContext, createSignal, onCleanup, ParentComponent } from 'solid-js';
import { createStore, reconcile } from 'solid-js/store';
import { createBoardStore } from './yjs';
import { BoardColumn, Task, BoardUser, Subtask } from './types';

interface BoardContextValue {
  // Reactive data
  columns: BoardColumn[];
  tasks: Task[];
  onlineUsers: BoardUser[];
  boardName: () => string;
  currentUserId: string;

  // Task actions
  addTask: (title: string, columnId: string) => string;
  updateTask: (id: string, updates: Partial<Task>) => void;
  removeTask: (id: string) => void;
  moveTask: (taskId: string, targetColumnId: string, targetOrder?: number) => void;
  reorderTask: (taskId: string, targetOrder: number) => void;

  // Subtask actions
  addSubtask: (taskId: string, label: string) => void;
  updateSubtask: (taskId: string, subtaskId: string, updates: Partial<Subtask>) => void;
  removeSubtask: (taskId: string, subtaskId: string) => void;
  reorderSubtasks: (taskId: string, fromIndex: number, toIndex: number) => void;

  // Column actions
  addColumn: (name: string) => string;
  updateColumn: (id: string, updates: Partial<BoardColumn>) => void;
  removeColumn: (id: string) => void;
  reorderColumns: (ids: string[]) => void;

  // Meta actions
  setBoardName: (name: string) => void;
  boardBackground: () => string;
  setBoardBackground: (css: string) => void;
}

const BoardContext = createContext<BoardContextValue>();

export const BoardProvider: ParentComponent<{ boardId: string }> = (props) => {
  const store = createBoardStore(props.boardId);

  const [columns, setColumns] = createStore<BoardColumn[]>([]);
  const [tasks, setTasks] = createStore<Task[]>([]);
  const [onlineUsers, setOnlineUsers] = createStore<BoardUser[]>([]);
  const [boardName, setBoardNameSignal] = createSignal(store.getBoardName());
  const [boardBackground, setBoardBackgroundSignal] = createSignal(store.getBoardBackground());

  const syncColumns = () => {
    const order = store.columnOrder.toArray();
    const colMap = new Map(Array.from(store.columns.values()).map(c => [c.id, c]));
    const sorted: BoardColumn[] = [];

    // Use columnOrder for ordering, fall back to column.order for any not in array
    order.forEach(id => {
      const col = colMap.get(id);
      if (col) sorted.push(col);
    });

    // Add any columns not in columnOrder
    store.columns.forEach((col) => {
      if (!order.includes(col.id)) {
        sorted.push(col);
      }
    });

    setColumns(reconcile(sorted));
  };

  const syncTasks = () => {
    const tasksArray = Array.from(store.tasks.values());
    setTasks(reconcile(tasksArray));
  };

  const syncUsers = () => {
    const onlineList: BoardUser[] = [];

    if (store.provider) {
      const states = store.provider.awareness.getStates();
      states.forEach((state) => {
        if (state.user) {
          onlineList.push({
            id: state.user.id,
            name: state.user.name,
            color: state.user.color,
            lastSeen: Date.now(),
          });
        }
      });
    }

    setOnlineUsers(reconcile(onlineList));
  };

  const syncMeta = () => {
    setBoardNameSignal(store.getBoardName());
    setBoardBackgroundSignal(store.getBoardBackground());
  };

  // Set up Y.js observers
  store.tasks.observe(syncTasks);
  store.columns.observe(syncColumns);
  store.columnOrder.observe(syncColumns);
  store.meta.observe(syncMeta);

  if (store.provider) {
    store.provider.awareness.on('change', syncUsers);
  }

  // Initial sync after persistence loads
  store.persistence.once('synced', () => {
    syncColumns();
    syncTasks();
    syncMeta();
    syncUsers();
  });

  // Cleanup on unmount
  onCleanup(() => {
    store.tasks.unobserve(syncTasks);
    store.columns.unobserve(syncColumns);
    store.columnOrder.unobserve(syncColumns);
    store.meta.unobserve(syncMeta);
    if (store.provider) {
      store.provider.awareness.off('change', syncUsers);
    }
    store.destroy();
  });

  const value: BoardContextValue = {
    get columns() { return columns; },
    get tasks() { return tasks; },
    get onlineUsers() { return onlineUsers; },
    boardName,
    currentUserId: store.currentUserId,

    addTask: store.addTask.bind(store),
    updateTask: store.updateTask.bind(store),
    removeTask: store.removeTask.bind(store),
    moveTask: store.moveTask.bind(store),
    reorderTask: store.reorderTask.bind(store),

    addSubtask(taskId: string, label: string): void {
      const task = store.tasks.get(taskId);
      if (!task) return;
      const subtask: Subtask = {
        id: Math.random().toString(36).substring(2, 15),
        label,
        done: false,
      };
      store.tasks.set(taskId, { ...task, subtasks: [...task.subtasks, subtask] });
    },

    updateSubtask(taskId: string, subtaskId: string, updates: Partial<Subtask>): void {
      const task = store.tasks.get(taskId);
      if (!task) return;
      const subtasks = task.subtasks.map(s =>
        s.id === subtaskId ? { ...s, ...updates } : s
      );
      store.tasks.set(taskId, { ...task, subtasks });
    },

    removeSubtask(taskId: string, subtaskId: string): void {
      const task = store.tasks.get(taskId);
      if (!task) return;
      const subtasks = task.subtasks.filter(s => s.id !== subtaskId);
      store.tasks.set(taskId, { ...task, subtasks });
    },

    reorderSubtasks(taskId: string, fromIndex: number, toIndex: number): void {
      const task = store.tasks.get(taskId);
      if (!task) return;
      const subtasks = [...task.subtasks];
      const [moved] = subtasks.splice(fromIndex, 1);
      const insertAt = fromIndex < toIndex ? toIndex - 1 : toIndex;
      subtasks.splice(insertAt, 0, moved);
      store.tasks.set(taskId, { ...task, subtasks });
    },

    addColumn: store.addColumn.bind(store),
    updateColumn: store.updateColumn.bind(store),
    removeColumn: store.removeColumn.bind(store),
    reorderColumns: store.reorderColumns.bind(store),

    setBoardName: store.setBoardName.bind(store),
    boardBackground,
    setBoardBackground: store.setBoardBackground.bind(store),
  };

  return (
    <BoardContext.Provider value={value}>
      {props.children}
    </BoardContext.Provider>
  );
};

export function useBoard(): BoardContextValue {
  const context = useContext(BoardContext);
  if (!context) {
    throw new Error('useBoard must be used within a BoardProvider');
  }
  return context;
}
