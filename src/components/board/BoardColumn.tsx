import { memo } from 'react';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import clsx from 'clsx';
import { useBoardStore } from '../../store/boardStore';
import { useUiStore } from '../../store/uiStore';
import { InlineEdit } from '../ui/InlineEdit';
import { GripIcon, PlusIcon, TrashIcon } from '../ui/icons';
import { SortableTaskCard } from './TaskCard';
import { isDoneColumn } from '../../lib/tasks';
import type { Column, Task } from '../../types';

interface BoardColumnProps {
  column: Column;
  tasks: Task[];
  dragDisabled: boolean;
  totalCount: number;
}

export const BoardColumn = memo(({ column, tasks, dragDisabled, totalCount }: BoardColumnProps) => {
  const renameColumn = useBoardStore((s) => s.renameColumn);
  const deleteColumn = useBoardStore((s) => s.deleteColumn);
  const openCreate = useUiStore((s) => s.openCreate);
  const showToast = useUiStore((s) => s.showToast);
  const done = isDoneColumn(column.title);

  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: column.id,
    data: { type: 'column' },
    disabled: dragDisabled,
  });

  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-label={`${column.title} column`}
      className={clsx(
        'flex max-h-full w-[85vw] shrink-0 flex-col rounded-2xl bg-slate-100/80 sm:w-72',
        isDragging && 'opacity-50 ring-2 ring-indigo-300',
      )}
    >
      <div className="flex items-center gap-1 px-2 pb-1 pt-2.5">
        {!dragDisabled && (
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Reorder column ${column.title}`}
            className="cursor-grab rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600 active:cursor-grabbing"
          >
            <GripIcon className="h-4 w-4" />
          </button>
        )}
        <InlineEdit
          label="Column name"
          value={column.title}
          onSave={(t) => renameColumn(column.id, t)}
          className="text-sm font-semibold text-slate-700"
          inputClassName="w-36 text-sm"
        />
        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">
          {tasks.length !== totalCount ? `${tasks.length}/${totalCount}` : totalCount}
        </span>
        <div className="ml-auto flex items-center">
          <button
            type="button"
            onClick={() => openCreate(column.id)}
            aria-label={`Add task to ${column.title}`}
            title="Add task"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
          >
            <PlusIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              deleteColumn(column.id);
              showToast(`Deleted column “${column.title}”`, true);
            }}
            aria-label={`Delete column ${column.title}`}
            title="Delete column"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <ul className="scroll-thin flex min-h-16 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2 pt-1">
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} columnId={column.id} done={done} disabled={dragDisabled} />
          ))}
          {tasks.length === 0 && (
            <li className="list-none rounded-xl border-2 border-dashed border-slate-300/80 px-3 py-5 text-center text-xs text-slate-400">
              {totalCount === 0 ? 'Drop tasks here' : 'No matching tasks'}
            </li>
          )}
        </ul>
      </SortableContext>

      <button
        type="button"
        onClick={() => openCreate(column.id)}
        className="m-2 mt-0 flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm text-slate-500 hover:bg-slate-200 hover:text-slate-800"
      >
        <PlusIcon className="h-4 w-4" /> Add task
      </button>
    </section>
  );
});
BoardColumn.displayName = 'BoardColumn';
