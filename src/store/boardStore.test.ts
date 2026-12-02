import { beforeEach, describe, expect, it } from 'vitest';
import { HISTORY_LIMIT, findColumnIdOfTask, useBoardStore } from './boardStore';
import { createSeedData } from '../lib/seed';
import type { TaskInput } from '../types';

const input = (title: string): TaskInput => ({
  title,
  description: '',
  priority: null,
  dueDate: null,
  assignee: null,
});

const store = () => useBoardStore.getState();

beforeEach(() => {
  const data = createSeedData();
  useBoardStore.setState({ data, activeBoardId: 'board-1', past: [], future: [] });
});

describe('tasks', () => {
  it('adds a task to the end of a column', () => {
    const id = store().addTask('col-todo', input('  New task  '));
    const { data } = store();
    expect(data.tasks[id]?.title).toBe('New task');
    expect(data.columns['col-todo']?.taskIds.at(-1)).toBe(id);
  });

  it('moves a task across columns at a given index', () => {
    store().moveTask('t-1', 'col-doing', 1);
    const { data } = store();
    expect(data.columns['col-todo']?.taskIds).toEqual(['t-2', 't-3']);
    expect(data.columns['col-doing']?.taskIds).toEqual(['t-4', 't-1', 't-5']);
  });

  it('reorders a task within the same column', () => {
    store().moveTask('t-1', 'col-todo', 2);
    expect(store().data.columns['col-todo']?.taskIds).toEqual(['t-2', 't-3', 't-1']);
  });

  it('updates fields and changes status in one undo step', () => {
    store().updateTask('t-1', { priority: 'low' }, 'col-done');
    expect(store().data.tasks['t-1']?.priority).toBe('low');
    expect(findColumnIdOfTask(store().data, 't-1')).toBe('col-done');
    expect(store().past).toHaveLength(1);

    store().undo();
    expect(store().data.tasks['t-1']?.priority).toBe('high');
    expect(findColumnIdOfTask(store().data, 't-1')).toBe('col-todo');
  });

  it('does not record history for no-op updates', () => {
    store().updateTask('t-1', { title: 'Design landing page' });
    expect(store().past).toHaveLength(0);
  });

  it('deletes a task from data and its column', () => {
    store().deleteTask('t-4');
    expect(store().data.tasks['t-4']).toBeUndefined();
    expect(store().data.columns['col-doing']?.taskIds).toEqual(['t-5']);
  });
});

describe('columns and boards', () => {
  it('deleting a column removes its tasks', () => {
    store().deleteColumn('col-doing');
    const { data } = store();
    expect(data.columns['col-doing']).toBeUndefined();
    expect(data.tasks['t-4']).toBeUndefined();
    expect(data.boards['board-1']?.columnIds).toEqual(['col-todo', 'col-done']);
  });

  it('moves a column', () => {
    store().moveColumn('col-done', 0);
    expect(store().data.boards['board-1']?.columnIds).toEqual(['col-done', 'col-todo', 'col-doing']);
  });

  it('adds a board with default columns and makes it active', () => {
    const id = store().addBoard('Sprint 12');
    expect(store().activeBoardId).toBe(id);
    expect(store().data.boards[id]?.columnIds).toHaveLength(3);
  });

  it('never deletes the last board', () => {
    store().deleteBoard('board-1');
    expect(store().data.boards['board-1']).toBeDefined();
  });

  it('undoing a new board falls back to a valid active board', () => {
    store().addBoard('Temp');
    store().undo();
    expect(store().activeBoardId).toBe('board-1');
  });
});

describe('undo / redo', () => {
  it('undoes and redoes a sequence of changes', () => {
    const a = store().addTask('col-todo', input('A'));
    store().moveTask(a, 'col-done', 0);

    store().undo();
    expect(findColumnIdOfTask(store().data, a)).toBe('col-todo');
    store().undo();
    expect(store().data.tasks[a]).toBeUndefined();

    store().redo();
    store().redo();
    expect(store().data.columns['col-done']?.taskIds[0]).toBe(a);
  });

  it('clears the redo stack after a new change', () => {
    store().deleteTask('t-1');
    store().undo();
    store().deleteTask('t-2');
    expect(store().future).toHaveLength(0);
  });

  it(`caps history at ${HISTORY_LIMIT} entries`, () => {
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) store().addTask('col-todo', input(`T${i}`));
    expect(store().past).toHaveLength(HISTORY_LIMIT);
  });

  it('keeps unchanged objects referentially equal (structural sharing)', () => {
    const before = store().data;
    store().updateTask('t-1', { title: 'Changed' });
    const after = store().data;
    expect(after.tasks['t-2']).toBe(before.tasks['t-2']);
    expect(after.columns).toBe(before.columns);
  });
});
