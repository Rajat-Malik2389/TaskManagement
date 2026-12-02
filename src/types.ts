export type Priority = 'high' | 'medium' | 'low';

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority | null;
  /** ISO date, yyyy-MM-dd */
  dueDate: string | null;
  assignee: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Column {
  id: string;
  title: string;
  taskIds: string[];
}

export interface Board {
  id: string;
  title: string;
  columnIds: string[];
}

/** Normalized, serializable app data. Everything in here is undoable. */
export interface BoardData {
  boardOrder: string[];
  boards: Record<string, Board>;
  columns: Record<string, Column>;
  tasks: Record<string, Task>;
}

export type TaskInput = Pick<Task, 'title' | 'description' | 'priority' | 'dueDate' | 'assignee'>;

export type ViewMode = 'board' | 'calendar';
export type SortMode = 'manual' | 'dueDate' | 'priority';
