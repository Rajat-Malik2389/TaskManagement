import { useEffect, useState, type FormEvent } from 'react';
import { findColumnIdOfTask, useBoardStore } from '../store/boardStore';
import { useUiStore } from '../store/uiStore';
import { Modal } from './ui/Modal';
import type { Priority, TaskInput } from '../types';

const field =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100';
const labelCls = 'mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500';

export const TaskModal = () => {
  const modal = useUiStore((s) => s.modal);
  if (modal.mode === 'closed') return null;
  // Key forces fresh form state for each task / create action.
  const key = modal.mode === 'edit' ? modal.taskId : `new-${modal.columnId}-${modal.dueDate ?? ''}`;
  return <TaskForm key={key} />;
};

const TaskForm = () => {
  const modal = useUiStore((s) => s.modal);
  const closeModal = useUiStore((s) => s.closeModal);
  const showToast = useUiStore((s) => s.showToast);
  const data = useBoardStore((s) => s.data);
  const activeBoardId = useBoardStore((s) => s.activeBoardId);
  const { addTask, updateTask, deleteTask } = useBoardStore.getState();

  const editing = modal.mode === 'edit' ? data.tasks[modal.taskId] : undefined;
  const initialColumn =
    modal.mode === 'create' ? modal.columnId : editing ? findColumnIdOfTask(data, editing.id) ?? '' : '';

  const [title, setTitle] = useState(editing?.title ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [priority, setPriority] = useState<Priority | ''>(editing?.priority ?? '');
  const [dueDate, setDueDate] = useState(editing?.dueDate ?? (modal.mode === 'create' ? modal.dueDate ?? '' : ''));
  const [assignee, setAssignee] = useState(editing?.assignee ?? '');
  const [columnId, setColumnId] = useState(initialColumn);
  const [error, setError] = useState('');

  // Task was deleted (e.g. via undo) while the dialog was open.
  const missing = modal.mode === 'edit' && !editing;
  useEffect(() => {
    if (missing) closeModal();
  }, [missing, closeModal]);
  if (missing) return null;

  const columns = (data.boards[activeBoardId]?.columnIds ?? []).map((id) => data.columns[id]).filter((c) => !!c);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    const input: TaskInput = {
      title: title.trim(),
      description: description.trim(),
      priority: priority || null,
      dueDate: dueDate || null,
      assignee: assignee.trim() || null,
    };
    if (editing) updateTask(editing.id, input, columnId);
    else addTask(columnId, input);
    closeModal();
  };

  return (
    <Modal title={editing ? 'Edit task' : 'New task'} onClose={closeModal}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="task-title" className={labelCls}>
            Title
          </label>
          <input
            id="task-title"
            data-autofocus
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            aria-invalid={!!error}
            aria-describedby={error ? 'task-title-error' : undefined}
            placeholder="What needs to be done?"
            className={field}
          />
          {error && (
            <p id="task-title-error" className="mt-1 text-xs text-rose-600">
              {error}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="task-description" className={labelCls}>
            Description
          </label>
          <textarea
            id="task-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add more detail (optional)"
            className={`${field} resize-y`}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="task-status" className={labelCls}>
              Status
            </label>
            <select id="task-status" value={columnId} onChange={(e) => setColumnId(e.target.value)} className={field}>
              {columns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="task-priority" className={labelCls}>
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority | '')}
              className={field}
            >
              <option value="">None</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div>
            <label htmlFor="task-due" className={labelCls}>
              Due date
            </label>
            <input id="task-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={field} />
          </div>
          <div>
            <label htmlFor="task-assignee" className={labelCls}>
              Assignee
            </label>
            <input
              id="task-assignee"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              placeholder="Name"
              className={field}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2">
          {editing && (
            <button
              type="button"
              onClick={() => {
                deleteTask(editing.id);
                closeModal();
                showToast('Task deleted', true);
              }}
              className="rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              Delete
            </button>
          )}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={closeModal} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              {editing ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
