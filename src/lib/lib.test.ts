import { describe, expect, it } from 'vitest';
import { migrateLegacyBoards } from './legacy';
import { isOverdue, matchesFilters, sortTasks } from './tasks';
import type { Task } from '../types';

const t = (over: Partial<Task>): Task => ({
  id: 'x',
  title: 'Task',
  description: '',
  priority: null,
  dueDate: null,
  assignee: null,
  createdAt: '',
  updatedAt: '',
  ...over,
});

describe('migrateLegacyBoards', () => {
  it('normalizes v1 nested boards', () => {
    const data = migrateLegacyBoards([
      {
        id: 'b1',
        title: 'Old',
        lists: [{ id: 'l1', title: 'To Do', cards: [{ id: 'c1', title: 'Card', priority: 'urgent', dueDate: '' }] }],
      },
    ]);
    expect(data?.boardOrder).toEqual(['b1']);
    expect(data?.columns.l1?.taskIds).toEqual(['c1']);
    expect(data?.tasks.c1?.priority).toBeNull();
    expect(data?.tasks.c1?.dueDate).toBeNull();
  });

  it('rejects invalid input', () => {
    expect(migrateLegacyBoards({})).toBeNull();
    expect(migrateLegacyBoards([])).toBeNull();
    expect(migrateLegacyBoards([{ nope: true }])).toBeNull();
  });
});

describe('task helpers', () => {
  it('filters by search text and priority', () => {
    const task = t({ title: 'Fix login bug', assignee: 'Rajat', priority: 'high' });
    expect(matchesFilters(task, 'login', 'all')).toBe(true);
    expect(matchesFilters(task, 'rajat', 'high')).toBe(true);
    expect(matchesFilters(task, 'login', 'low')).toBe(false);
  });

  it('sorts by due date with undated last, and by priority', () => {
    const a = t({ id: 'a', dueDate: '2026-12-10', priority: 'low' });
    const b = t({ id: 'b', dueDate: null, priority: 'high' });
    const c = t({ id: 'c', dueDate: '2026-12-01', priority: null });
    expect(sortTasks([a, b, c], 'dueDate').map((x) => x.id)).toEqual(['c', 'a', 'b']);
    expect(sortTasks([a, b, c], 'priority').map((x) => x.id)).toEqual(['b', 'a', 'c']);
  });

  it('detects overdue tasks', () => {
    const today = new Date(2026, 11, 3);
    expect(isOverdue(t({ dueDate: '2026-12-02' }), today)).toBe(true);
    expect(isOverdue(t({ dueDate: '2026-12-03' }), today)).toBe(false);
    expect(isOverdue(t({ dueDate: null }), today)).toBe(false);
  });
});
