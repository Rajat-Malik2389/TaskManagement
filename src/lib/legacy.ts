import type { BoardData, Priority } from '../types';

/** Shape stored by v1 of the app in localStorage under `taskManagement_boards`. */
interface LegacyCard {
  id: string;
  title: string;
  description?: string;
  priority?: string | null;
  dueDate?: string | null;
  assignee?: string | null;
  createdAt?: string;
}
interface LegacyList {
  id: string;
  title: string;
  cards: LegacyCard[];
}
interface LegacyBoard {
  id: string;
  title: string;
  lists: LegacyList[];
}

export const LEGACY_STORAGE_KEY = 'taskManagement_boards';

const isPriority = (p: unknown): p is Priority => p === 'high' || p === 'medium' || p === 'low';

/** Converts v1 nested boards into the normalized v2 shape. Returns null if input is invalid. */
export const migrateLegacyBoards = (raw: unknown): BoardData | null => {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const data: BoardData = { boardOrder: [], boards: {}, columns: {}, tasks: {} };
  const now = new Date().toISOString();

  for (const b of raw as LegacyBoard[]) {
    if (!b || typeof b.id !== 'string' || !Array.isArray(b.lists)) return null;
    data.boardOrder.push(b.id);
    data.boards[b.id] = { id: b.id, title: String(b.title ?? 'Untitled board'), columnIds: [] };
    for (const l of b.lists) {
      data.boards[b.id]!.columnIds.push(l.id);
      data.columns[l.id] = { id: l.id, title: String(l.title ?? 'Untitled'), taskIds: [] };
      for (const c of l.cards ?? []) {
        data.columns[l.id]!.taskIds.push(c.id);
        data.tasks[c.id] = {
          id: c.id,
          title: String(c.title ?? ''),
          description: c.description ?? '',
          priority: isPriority(c.priority) ? c.priority : null,
          dueDate: c.dueDate || null,
          assignee: c.assignee || null,
          createdAt: c.createdAt ?? now,
          updatedAt: now,
        };
      }
    }
  }
  return data;
};

export const readLegacyData = (): BoardData | null => {
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    return raw ? migrateLegacyBoards(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};
