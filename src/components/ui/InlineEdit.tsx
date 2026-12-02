import { useState } from 'react';

interface InlineEditProps {
  value: string;
  onSave: (value: string) => void;
  label: string;
  className?: string;
  inputClassName?: string;
}

/** Click-to-edit text. Enter saves, Esc cancels, blur saves. */
export const InlineEdit = ({ value, onSave, label, className = '', inputClassName = '' }: InlineEditProps) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const finish = (save: boolean) => {
    setEditing(false);
    if (save && draft.trim() && draft.trim() !== value) onSave(draft.trim());
    else setDraft(value);
  };

  if (editing) {
    return (
      <input
        aria-label={label}
        value={draft}
        autoFocus
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => finish(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') finish(true);
          if (e.key === 'Escape') {
            e.stopPropagation();
            finish(false);
          }
        }}
        className={`min-w-0 rounded-md border border-indigo-400 bg-white px-1.5 py-0.5 outline-none ring-2 ring-indigo-100 ${inputClassName}`}
      />
    );
  }

  return (
    <button
      type="button"
      title={`Rename: ${value}`}
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
      className={`min-w-0 truncate rounded-md px-1.5 py-0.5 text-left hover:bg-slate-200/70 ${className}`}
    >
      {value}
    </button>
  );
};
