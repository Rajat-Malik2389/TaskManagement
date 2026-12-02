import { useEffect } from 'react';
import { useBoardStore } from '../store/boardStore';
import { useUiStore } from '../store/uiStore';

export const SEARCH_INPUT_ID = 'task-search';

export const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ['N'], label: 'New task' },
  { keys: ['/'], label: 'Search tasks' },
  { keys: ['B'], label: 'Board view' },
  { keys: ['C'], label: 'Calendar view' },
  { keys: ['Ctrl', 'Z'], label: 'Undo' },
  { keys: ['Ctrl', 'Shift', 'Z'], label: 'Redo (or Ctrl + Y)' },
  { keys: ['Space'], label: 'Pick up / drop a focused card' },
  { keys: ['←', '↑', '→', '↓'], label: 'Move a picked-up card' },
  { keys: ['Esc'], label: 'Close dialog / cancel drag' },
  { keys: ['?'], label: 'Show shortcuts' },
];

const isTypingTarget = (el: EventTarget | null) =>
  el instanceof HTMLElement && !!el.closest('input, textarea, select, [contenteditable="true"]');

export const useKeyboardShortcuts = () => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const typing = isTypingTarget(e.target);
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      const board = useBoardStore.getState();
      const ui = useUiStore.getState();
      const dialogOpen = ui.modal.mode !== 'closed' || ui.showShortcuts;

      // Undo / redo — leave native text undo alone while typing.
      if (mod && !typing && !dialogOpen && (key === 'z' || key === 'y')) {
        e.preventDefault();
        if (key === 'y' || e.shiftKey) {
          board.redo();
        } else {
          board.undo();
        }
        return;
      }

      if (typing || mod || e.altKey || dialogOpen) return;

      switch (e.key) {
        case 'n':
        case 'N': {
          const firstColumn = board.data.boards[board.activeBoardId]?.columnIds[0];
          if (firstColumn) {
            e.preventDefault();
            ui.openCreate(firstColumn);
          }
          break;
        }
        case '/':
          e.preventDefault();
          document.getElementById(SEARCH_INPUT_ID)?.focus();
          break;
        case 'b':
        case 'B':
          ui.setView('board');
          break;
        case 'c':
        case 'C':
          ui.setView('calendar');
          break;
        case '?':
          ui.setShowShortcuts(true);
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
};
