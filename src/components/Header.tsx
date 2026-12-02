import { useState } from 'react';
import clsx from 'clsx';
import { useBoardStore, useCanRedo, useCanUndo } from '../store/boardStore';
import { useUiStore } from '../store/uiStore';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Modal } from './ui/Modal';
import { BoardIcon, CalendarIcon, KeyboardIcon, PencilIcon, PlusIcon, RedoIcon, TrashIcon, UndoIcon } from './ui/icons';

const iconBtn =
  'inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

export const Header = () => {
  const boardOrder = useBoardStore((s) => s.data.boardOrder);
  const boards = useBoardStore((s) => s.data.boards);
  const activeBoardId = useBoardStore((s) => s.activeBoardId);
  const { setActiveBoard, addBoard, renameBoard, deleteBoard, undo, redo } = useBoardStore.getState();
  const canUndo = useCanUndo();
  const canRedo = useCanRedo();
  const view = useUiStore((s) => s.view);
  const setView = useUiStore((s) => s.setView);
  const setShowShortcuts = useUiStore((s) => s.setShowShortcuts);
  const showToast = useUiStore((s) => s.showToast);
  const online = useOnlineStatus();

  const [dialog, setDialog] = useState<'new' | 'rename' | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const activeBoard = boards[activeBoardId];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <img src="/favicon.svg" alt="" className="h-8 w-8" />
          <span className="text-lg font-bold tracking-tight text-slate-900">TaskFlow</span>
        </div>

        <div className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />

        {/* Board switcher */}
        <div className="flex min-w-0 items-center gap-1">
          <label htmlFor="board-select" className="sr-only">
            Active board
          </label>
          <select
            id="board-select"
            value={activeBoardId}
            onChange={(e) => setActiveBoard(e.target.value)}
            className="max-w-48 rounded-lg border border-slate-200 bg-white py-1.5 pl-2 pr-7 text-sm font-medium text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            {boardOrder.map((id) => (
              <option key={id} value={id}>
                {boards[id]?.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={iconBtn}
            title="Rename board"
            aria-label="Rename board"
            onClick={() => {
              setNewTitle(activeBoard?.title ?? '');
              setDialog('rename');
            }}
          >
            <PencilIcon className="h-4.5 w-4.5" />
          </button>
          <button type="button" className={iconBtn} title="New board" aria-label="New board" onClick={() => {
              setNewTitle('');
              setDialog('new');
            }}>
            <PlusIcon className="h-5 w-5" />
          </button>
          <button
            type="button"
            className={iconBtn}
            title="Delete board"
            aria-label="Delete board"
            disabled={boardOrder.length <= 1}
            onClick={() => {
              const title = activeBoard?.title ?? 'Board';
              deleteBoard(activeBoardId);
              showToast(`Deleted “${title}”`, true);
            }}
          >
            <TrashIcon className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <span
            className={clsx(
              'mr-1 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
              online ? 'hidden bg-emerald-50 text-emerald-700 sm:inline-flex' : 'inline-flex bg-amber-50 text-amber-800',
            )}
            title={online ? 'Online — data is saved on this device' : 'Offline — changes are saved locally'}
          >
            <span className={clsx('h-1.5 w-1.5 rounded-full', online ? 'bg-emerald-500' : 'bg-amber-500')} />
            {online ? 'Saved locally' : 'Offline mode'}
          </span>

          <button type="button" className={iconBtn} onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)" aria-label="Undo">
            <UndoIcon className="h-5 w-5" />
          </button>
          <button
            type="button"
            className={iconBtn}
            onClick={redo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
          >
            <RedoIcon className="h-5 w-5" />
          </button>

          <div role="tablist" aria-label="View" className="ml-1 flex rounded-lg bg-slate-100 p-0.5">
            {(
              [
                ['board', 'Board', BoardIcon],
                ['calendar', 'Calendar', CalendarIcon],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={view === id}
                onClick={() => setView(id)}
                className={clsx(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium',
                  view === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800',
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className={clsx(iconBtn, 'hidden sm:inline-flex')}
            onClick={() => setShowShortcuts(true)}
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
          >
            <KeyboardIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      {dialog && (
        <Modal title={dialog === 'new' ? 'New board' : 'Rename board'} size="sm" onClose={() => setDialog(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTitle.trim()) return;
              if (dialog === 'new') addBoard(newTitle);
              else renameBoard(activeBoardId, newTitle);
              setNewTitle('');
              setDialog(null);
            }}
            className="space-y-4"
          >
            <input
              data-autofocus
              aria-label="Board name"
              placeholder="e.g. Sprint 12"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            {dialog === 'new' && <p className="text-xs text-slate-500">Starts with To Do, In Progress and Done columns.</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDialog(null)} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newTitle.trim()}
                className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {dialog === 'new' ? 'Create board' : 'Save'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </header>
  );
};
