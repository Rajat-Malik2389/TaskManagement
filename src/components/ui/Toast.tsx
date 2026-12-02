import { useEffect } from 'react';
import { useUiStore } from '../../store/uiStore';
import { useBoardStore } from '../../store/boardStore';

const TOAST_MS = 5000;

export const Toast = () => {
  const toast = useUiStore((s) => s.toast);
  const hideToast = useUiStore((s) => s.hideToast);
  const undo = useBoardStore((s) => s.undo);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(hideToast, TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast, hideToast]);

  if (!toast) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4">
      <div
        role="status"
        className="pointer-events-auto flex items-center gap-4 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg"
      >
        <span>{toast.message}</span>
        {toast.undoable && (
          <button
            type="button"
            className="font-semibold text-indigo-300 hover:text-indigo-200"
            onClick={() => {
              undo();
              hideToast();
            }}
          >
            Undo
          </button>
        )}
      </div>
    </div>
  );
};
