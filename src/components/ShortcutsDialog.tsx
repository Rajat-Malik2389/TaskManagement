import { Fragment } from 'react';
import { useUiStore } from '../store/uiStore';
import { SHORTCUTS } from '../hooks/useKeyboardShortcuts';
import { Modal } from './ui/Modal';

export const ShortcutsDialog = () => {
  const open = useUiStore((s) => s.showShortcuts);
  const setOpen = useUiStore((s) => s.setShowShortcuts);
  if (!open) return null;

  return (
    <Modal title="Keyboard shortcuts" size="sm" onClose={() => setOpen(false)}>
      <dl className="divide-y divide-slate-100">
        {SHORTCUTS.map((s) => (
          <div key={s.label} className="flex items-center justify-between gap-4 py-2">
            <dt className="text-sm text-slate-600">{s.label}</dt>
            <dd className="flex shrink-0 items-center gap-1">
              {s.keys.map((k, i) => (
                <Fragment key={k}>
                  {i > 0 && s.keys.length <= 3 && <span className="text-xs text-slate-400">+</span>}
                  <kbd>{k}</kbd>
                </Fragment>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-slate-500">On macOS, use ⌘ instead of Ctrl.</p>
    </Modal>
  );
};
