import { create } from 'zustand';
import type { Priority, SortMode, ViewMode } from '../types';

export type TaskModalState =
  | { mode: 'closed' }
  | { mode: 'create'; columnId: string; dueDate?: string }
  | { mode: 'edit'; taskId: string };

export interface Toast {
  id: number;
  message: string;
  undoable: boolean;
}

interface UiState {
  toast: Toast | null;
  showToast: (message: string, undoable?: boolean) => void;
  hideToast: () => void;

  view: ViewMode;
  search: string;
  priorityFilter: Priority | 'all';
  sort: SortMode;
  modal: TaskModalState;
  showShortcuts: boolean;

  setView: (view: ViewMode) => void;
  setSearch: (search: string) => void;
  setPriorityFilter: (p: Priority | 'all') => void;
  setSort: (sort: SortMode) => void;
  clearFilters: () => void;
  openCreate: (columnId: string, dueDate?: string) => void;
  openEdit: (taskId: string) => void;
  closeModal: () => void;
  setShowShortcuts: (show: boolean) => void;
}

let toastSeq = 0;

export const useUiStore = create<UiState>()((set) => ({
  toast: null,
  showToast: (message, undoable = false) => set({ toast: { id: ++toastSeq, message, undoable } }),
  hideToast: () => set({ toast: null }),
  view: 'board',
  search: '',
  priorityFilter: 'all',
  sort: 'manual',
  modal: { mode: 'closed' },
  showShortcuts: false,

  setView: (view) => set({ view }),
  setSearch: (search) => set({ search }),
  setPriorityFilter: (priorityFilter) => set({ priorityFilter }),
  setSort: (sort) => set({ sort }),
  clearFilters: () => set({ search: '', priorityFilter: 'all', sort: 'manual' }),
  openCreate: (columnId, dueDate) => set({ modal: { mode: 'create', columnId, dueDate } }),
  openEdit: (taskId) => set({ modal: { mode: 'edit', taskId } }),
  closeModal: () => set({ modal: { mode: 'closed' } }),
  setShowShortcuts: (showShortcuts) => set({ showShortcuts }),
}));

/** True when the visible order differs from the stored order, so manual reordering is disabled. */
export const useIsFiltered = () =>
  useUiStore((s) => s.search.trim() !== '' || s.priorityFilter !== 'all' || s.sort !== 'manual');
