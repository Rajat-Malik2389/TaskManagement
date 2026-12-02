import { isBefore, parseISO, startOfDay } from 'date-fns';
import type { Priority, SortMode, Task } from '../types';

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export const matchesFilters = (task: Task, search: string, priority: Priority | 'all'): boolean => {
  if (priority !== 'all' && task.priority !== priority) return false;
  const q = search.trim().toLowerCase();
  if (!q) return true;
  return [task.title, task.description, task.assignee ?? ''].some((f) => f.toLowerCase().includes(q));
};

export const sortTasks = (tasks: Task[], sort: SortMode): Task[] => {
  if (sort === 'manual') return tasks;
  const copy = [...tasks];
  if (sort === 'priority') {
    copy.sort((a, b) => (a.priority ? PRIORITY_RANK[a.priority] : 3) - (b.priority ? PRIORITY_RANK[b.priority] : 3));
  } else {
    // Tasks without a due date go last.
    copy.sort((a, b) => (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31'));
  }
  return copy;
};

export const isOverdue = (task: Task, today = new Date()): boolean =>
  !!task.dueDate && isBefore(parseISO(task.dueDate), startOfDay(today));

export const isDoneColumn = (title: string): boolean => /\b(done|complete[d]?)\b/i.test(title);
