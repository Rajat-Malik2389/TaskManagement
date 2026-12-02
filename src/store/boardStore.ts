import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { produce, type Draft } from 'immer';
import type { BoardData, Column, Task, TaskInput } from '../types';
import { createId } from '../lib/id';
import { createSeedData } from '../lib/seed';
import { readLegacyData } from '../lib/legacy';
import { idbStorage } from '../lib/idbStorage';

export const HISTORY_LIMIT = 100;
export const STORAGE_KEY = 'taskflow-v2';

interface BoardState {
  data: BoardData;
  activeBoardId: string;
  past: BoardData[];
  future: BoardData[];

  // navigation (not undoable)
  setActiveBoard: (id: string) => void;

  // boards
  addBoard: (title: string) => string;
  renameBoard: (id: string, title: string) => void;
  deleteBoard: (id: string) => void;

  // columns
  addColumn: (title: string) => string;
  renameColumn: (id: string, title: string) => void;
  deleteColumn: (id: string) => void;
  moveColumn: (id: string, toIndex: number) => void;

  // tasks
  addTask: (columnId: string, input: TaskInput) => string;
  updateTask: (id: string, patch: Partial<TaskInput>, toColumnId?: string) => void;
  deleteTask: (id: string) => void;
  moveTask: (id: string, toColumnId: string, toIndex: number) => void;

  // history
  undo: () => void;
  redo: () => void;
}

const initialData = (): BoardData => readLegacyData() ?? createSeedData();

export const findColumnIdOfTask = (data: BoardData, taskId: string): string | undefined =>
  Object.values(data.columns).find((c) => c.taskIds.includes(taskId))?.id;

const clampIndex = (index: number, length: number) => Math.max(0, Math.min(index, length));

export const useBoardStore = create<BoardState>()(
  persist(
    (set, get) => {
      /**
       * Applies an undoable change. Immer gives structural sharing, so keeping
       * up to HISTORY_LIMIT snapshots stays cheap and unchanged objects keep
       * their identity (memoized components don't re-render).
       */
      const commit = (recipe: (draft: Draft<BoardData>) => void) => {
        const prev = get().data;
        const next = produce(prev, recipe);
        if (next === prev) return;
        set((s) => ({
          data: next,
          past: [...s.past, prev].slice(-HISTORY_LIMIT),
          future: [],
        }));
      };

      const ensureValidActiveBoard = () => {
        const { data, activeBoardId } = get();
        if (!data.boards[activeBoardId] && data.boardOrder[0]) set({ activeBoardId: data.boardOrder[0] });
      };

      const seed = initialData();

      return {
        data: seed,
        activeBoardId: seed.boardOrder[0] ?? '',
        past: [],
        future: [],

        setActiveBoard: (id) => {
          if (get().data.boards[id]) set({ activeBoardId: id });
        },

        addBoard: (title) => {
          const boardId = createId();
          const columns: Column[] = ['To Do', 'In Progress', 'Done'].map((t) => ({
            id: createId(),
            title: t,
            taskIds: [],
          }));
          commit((d) => {
            d.boardOrder.push(boardId);
            d.boards[boardId] = { id: boardId, title: title.trim() || 'Untitled board', columnIds: columns.map((c) => c.id) };
            for (const c of columns) d.columns[c.id] = c;
          });
          set({ activeBoardId: boardId });
          return boardId;
        },

        renameBoard: (id, title) =>
          commit((d) => {
            const b = d.boards[id];
            if (b && title.trim()) b.title = title.trim();
          }),

        deleteBoard: (id) => {
          if (get().data.boardOrder.length <= 1) return;
          commit((d) => {
            const b = d.boards[id];
            if (!b) return;
            for (const colId of b.columnIds) {
              for (const taskId of d.columns[colId]?.taskIds ?? []) delete d.tasks[taskId];
              delete d.columns[colId];
            }
            delete d.boards[id];
            d.boardOrder = d.boardOrder.filter((x) => x !== id);
          });
          ensureValidActiveBoard();
        },

        addColumn: (title) => {
          const id = createId();
          const boardId = get().activeBoardId;
          commit((d) => {
            const b = d.boards[boardId];
            if (!b) return;
            d.columns[id] = { id, title: title.trim() || 'Untitled', taskIds: [] };
            b.columnIds.push(id);
          });
          return id;
        },

        renameColumn: (id, title) =>
          commit((d) => {
            const c = d.columns[id];
            if (c && title.trim()) c.title = title.trim();
          }),

        deleteColumn: (id) =>
          commit((d) => {
            const c = d.columns[id];
            if (!c) return;
            for (const taskId of c.taskIds) delete d.tasks[taskId];
            delete d.columns[id];
            for (const b of Object.values(d.boards)) b.columnIds = b.columnIds.filter((x) => x !== id);
          }),

        moveColumn: (id, toIndex) =>
          commit((d) => {
            const b = Object.values(d.boards).find((x) => x.columnIds.includes(id));
            if (!b) return;
            const from = b.columnIds.indexOf(id);
            const to = clampIndex(toIndex, b.columnIds.length - 1);
            if (from === to) return;
            b.columnIds.splice(from, 1);
            b.columnIds.splice(to, 0, id);
          }),

        addTask: (columnId, input) => {
          const id = createId();
          const now = new Date().toISOString();
          commit((d) => {
            const c = d.columns[columnId];
            if (!c) return;
            const task: Task = {
              id,
              title: input.title.trim(),
              description: input.description.trim(),
              priority: input.priority,
              dueDate: input.dueDate,
              assignee: input.assignee?.trim() || null,
              createdAt: now,
              updatedAt: now,
            };
            d.tasks[id] = task;
            c.taskIds.push(id);
          });
          return id;
        },

        updateTask: (id, patch, toColumnId) =>
          commit((d) => {
            const t = d.tasks[id];
            if (!t) return;
            const changed = (Object.keys(patch) as (keyof TaskInput)[]).some((k) => patch[k] !== t[k]);
            if (changed) Object.assign(t, patch, { updatedAt: new Date().toISOString() });

            // Optional status change in the same undo step: move to the end of the new column.
            const fromColumnId = findColumnIdOfTask(d as BoardData, id);
            const to = toColumnId ? d.columns[toColumnId] : undefined;
            if (to && fromColumnId && fromColumnId !== toColumnId) {
              const from = d.columns[fromColumnId]!;
              from.taskIds.splice(from.taskIds.indexOf(id), 1);
              to.taskIds.push(id);
              t.updatedAt = new Date().toISOString();
            }
          }),

        deleteTask: (id) =>
          commit((d) => {
            if (!d.tasks[id]) return;
            delete d.tasks[id];
            for (const c of Object.values(d.columns)) {
              const i = c.taskIds.indexOf(id);
              if (i !== -1) c.taskIds.splice(i, 1);
            }
          }),

        moveTask: (id, toColumnId, toIndex) =>
          commit((d) => {
            const fromColumnId = findColumnIdOfTask(d as BoardData, id);
            const from = fromColumnId ? d.columns[fromColumnId] : undefined;
            const to = d.columns[toColumnId];
            if (!from || !to) return;
            const fromIndex = from.taskIds.indexOf(id);
            if (from === to && fromIndex === toIndex) return;
            from.taskIds.splice(fromIndex, 1);
            to.taskIds.splice(clampIndex(toIndex, to.taskIds.length), 0, id);
          }),

        undo: () => {
          const { past, data, future } = get();
          const prev = past.at(-1);
          if (!prev) return;
          set({ data: prev, past: past.slice(0, -1), future: [data, ...future] });
          ensureValidActiveBoard();
        },

        redo: () => {
          const { past, data, future } = get();
          const next = future[0];
          if (!next) return;
          set({ data: next, past: [...past, data], future: future.slice(1) });
          ensureValidActiveBoard();
        },
      };
    },
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      // History stays in memory only; persisted state is just the data.
      partialize: (s) => ({ data: s.data, activeBoardId: s.activeBoardId }),
      onRehydrateStorage: () => (state) => {
        if (state && !state.data.boards[state.activeBoardId] && state.data.boardOrder[0]) {
          state.setActiveBoard(state.data.boardOrder[0]);
        }
      },
    },
  ),
);

export const useCanUndo = () => useBoardStore((s) => s.past.length > 0);
export const useCanRedo = () => useBoardStore((s) => s.future.length > 0);
