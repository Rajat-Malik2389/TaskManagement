import { memo, type HTMLAttributes } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { format, parseISO } from 'date-fns';
import clsx from 'clsx';
import { useUiStore } from '../../store/uiStore';
import { isOverdue } from '../../lib/tasks';
import { PriorityBadge } from '../ui/PriorityBadge';
import { CalendarIcon, UserIcon } from '../ui/icons';
import type { Task } from '../../types';

interface TaskCardViewProps extends HTMLAttributes<HTMLDivElement> {
  task: Task;
  done?: boolean;
  overlay?: boolean;
}

/** Pure presentational card, used both in the list and in the drag overlay. */
export const TaskCardView = ({ task, done, overlay, className, ...rest }: TaskCardViewProps) => {
  const overdue = !done && isOverdue(task);
  return (
    <div
      {...rest}
      className={clsx(
        'group rounded-xl border bg-white p-3 text-left shadow-sm transition-shadow',
        overlay ? 'cursor-grabbing border-indigo-300 shadow-xl ring-2 ring-indigo-200' : 'border-slate-200 hover:shadow-md',
        className,
      )}
    >
      <p className={clsx('text-sm font-medium leading-snug text-slate-900', done && 'text-slate-400 line-through')}>
        {task.title}
      </p>
      {task.description && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{task.description}</p>}
      {(task.priority || task.dueDate || task.assignee) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {task.priority && <PriorityBadge priority={task.priority} />}
          {task.dueDate && (
            <span
              className={clsx('inline-flex items-center gap-1', overdue && 'font-medium text-rose-600')}
              title={overdue ? 'Overdue' : 'Due date'}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              {format(parseISO(task.dueDate), 'd MMM')}
              {overdue && <span className="sr-only">(overdue)</span>}
            </span>
          )}
          {task.assignee && (
            <span className="ml-auto inline-flex items-center gap-1">
              <UserIcon className="h-3.5 w-3.5" />
              {task.assignee}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

interface SortableTaskCardProps {
  task: Task;
  columnId: string;
  done: boolean;
  disabled: boolean;
}

export const SortableTaskCard = memo(({ task, columnId, done, disabled }: SortableTaskCardProps) => {
  const openEdit = useUiStore((s) => s.openEdit);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', columnId },
    disabled,
  });

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className="list-none">
      <TaskCardView
        task={task}
        done={done}
        {...attributes}
        {...listeners}
        role="button"
        aria-roledescription="Draggable task"
        aria-label={`${task.title}. Press Enter to edit${disabled ? '' : ', Space to pick up'}.`}
        onClick={() => openEdit(task.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            openEdit(task.id);
            return;
          }
          listeners?.onKeyDown?.(e);
        }}
        className={clsx(
          'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400',
          !disabled && 'cursor-grab active:cursor-grabbing',
          isDragging && 'opacity-40',
        )}
      />
    </li>
  );
});
SortableTaskCard.displayName = 'SortableTaskCard';
