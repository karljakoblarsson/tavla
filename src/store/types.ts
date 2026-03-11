export interface BoardColumn {
  id: string;
  name: string;
  order: number;
}

export interface Subtask {
  id: string;
  label: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  columnId: string;
  order: number;
  description: string;
  subtasks: Subtask[];
  createdAt: number;
}

export interface BoardUser {
  id: string;
  name: string;
  color: string;
  lastSeen: number;
}
