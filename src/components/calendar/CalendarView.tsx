import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import clsx from 'clsx';
import { findColumnIdOfTask, useBoardStore } from '../../store/boardStore';
import { useUiStore } from '../../store/uiStore';
import { isDoneColumn, isOverdue, matchesFilters } from '../../lib/tasks';
import { PRIORITY_DOT } from '../../lib/priority';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from '../ui/icons';
import type { Task } from '../../types';

const UNSCHEDULED = 'unscheduled';
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const TaskChip = ({ task, done, overlay = false }: { task: Task; done: boolean; overlay?: boolean }) => {
  const openEdit = useUiStore((s) => s.openEdit);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id, disabled: overlay });
  const overdue = !done && isOverdue(task);

  return (
    <button
      type="button"
      ref={overlay ? undefined : setNodeRef}
      {...(overlay ? {} : attributes)}
      {...(overlay ? {} : listeners)}
      onClick={() => openEdit(task.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          openEdit(task.id);
          return;
        }
        listeners?.onKeyDown?.(e);
      }}
      aria-label={`${task.title}${task.dueDate ? `, due ${task.dueDate}` : ''}. Enter to edit, Space to reschedule.`}
      className={clsx(
        'flex w-full items-center gap-1.5 truncate rounded-md border px-1.5 py-1 text-left text-xs',
        overdue ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-slate-200 bg-white text-slate-700',
        done && 'text-slate-400 line-through',
        isDragging && 'opacity-40',
        overlay ? 'w-44 cursor-grabbing shadow-lg' : 'cursor-grab hover:border-indigo-300',
      )}
    >
      <span
        className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', task.priority ? PRIORITY_DOT[task.priority] : 'bg-slate-300')}
        aria-hidden="true"
      />
      <span className="truncate">{task.title}</span>
    </button>
  );
};

const DayCell = ({
  date,
  inMonth,
  tasks,
  doneIds,
  onAdd,
}: {
  date: Date;
  inMonth: boolean;
  tasks: Task[];
  doneIds: Set<string>;
  onAdd: (date: string) => void;
}) => {
  const key = format(date, 'yyyy-MM-dd');
  const { setNodeRef, isOver } = useDroppable({ id: key });
  const today = isToday(date);

  return (
    <div
      ref={setNodeRef}
      aria-label={format(date, 'EEEE d MMMM')}
      className={clsx(
        'group flex min-h-24 flex-col gap-1 border-b border-r border-slate-200 p-1.5 sm:min-h-28',
        inMonth ? 'bg-white' : 'bg-slate-50/70',
        isOver && 'bg-indigo-50 ring-2 ring-inset ring-indigo-300',
      )}
    >
      <div className="flex items-center justify-between">
        <span
          className={clsx(
            'inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs',
            today ? 'bg-indigo-600 font-semibold text-white' : inMonth ? 'text-slate-700' : 'text-slate-400',
          )}
        >
          {format(date, 'd')}
        </span>
        <button
          type="button"
          onClick={() => onAdd(key)}
          aria-label={`Add task on ${format(date, 'd MMMM')}`}
          className="rounded p-0.5 text-slate-400 opacity-0 hover:bg-slate-100 hover:text-slate-700 focus:opacity-100 group-hover:opacity-100"
        >
          <PlusIcon className="h-3.5 w-3.5" />
        </button>
      </div>
      {tasks.map((t) => (
        <TaskChip key={t.id} task={t} done={doneIds.has(t.id)} />
      ))}
    </div>
  );
};

const UnscheduledTray = ({ tasks, doneIds }: { tasks: Task[]; doneIds: Set<string> }) => {
  const { setNodeRef, isOver } = useDroppable({ id: UNSCHEDULED });
  return (
    <aside
      ref={setNodeRef}
      aria-label="Unscheduled tasks"
      className={clsx(
        'rounded-2xl border border-slate-200 bg-white p-3 lg:w-60 lg:shrink-0',
        isOver && 'ring-2 ring-indigo-300',
      )}
    >
      <h3 className="mb-1 text-sm font-semibold text-slate-700">Unscheduled</h3>
      <p className="mb-3 text-xs text-slate-500">Drag onto a date to schedule. Drop here to clear the date.</p>
      <div className="flex flex-col gap-1.5">
        {tasks.map((t) => (
          <TaskChip key={t.id} task={t} done={doneIds.has(t.id)} />
        ))}
        {tasks.length === 0 && <p className="py-2 text-center text-xs text-slate-400">Everything has a date 🎉</p>}
      </div>
    </aside>
  );
};

export const CalendarView = () => {
  const data = useBoardStore((s) => s.data);
  const activeBoardId = useBoardStore((s) => s.activeBoardId);
  const updateTask = useBoardStore((s) => s.updateTask);
  const search = useUiStore((s) => s.search);
  const priorityFilter = useUiStore((s) => s.priorityFilter);
  const openCreate = useUiStore((s) => s.openCreate);
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const board = data.boards[activeBoardId];

  const { byDate, unscheduled, doneIds } = useMemo(() => {
    const byDate = new Map<string, Task[]>();
    const unscheduled: Task[] = [];
    const doneIds = new Set<string>();
    for (const colId of board?.columnIds ?? []) {
      const col = data.columns[colId];
      if (!col) continue;
      const done = isDoneColumn(col.title);
      for (const id of col.taskIds) {
        const t = data.tasks[id];
        if (!t || !matchesFilters(t, search, priorityFilter)) continue;
        if (done) doneIds.add(t.id);
        if (t.dueDate) byDate.set(t.dueDate, [...(byDate.get(t.dueDate) ?? []), t]);
        else unscheduled.push(t);
      }
    }
    return { byDate, unscheduled, doneIds };
  }, [board, data.columns, data.tasks, search, priorityFilter]);

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
      }),
    [month],
  );

  if (!board) return null;

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (!over) return;
    const id = String(active.id);
    const dueDate = over.id === UNSCHEDULED ? null : String(over.id);
    updateTask(id, { dueDate });
  };

  const addOn = (date: string) => {
    const firstColumn = board.columnIds[0];
    if (firstColumn) openCreate(firstColumn, date);
  };

  const activeTask = activeId ? data.tasks[activeId] : undefined;
  const activeDone = activeTask ? isDoneColumn(data.columns[findColumnIdOfTask(data, activeTask.id) ?? '']?.title ?? '') : false;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={({ active }) => setActiveId(String(active.id))}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="flex flex-col gap-4 px-4 pb-6 pt-4 sm:px-6 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2.5">
            <h2 className="text-base font-semibold text-slate-900" aria-live="polite">
              {format(month, 'MMMM yyyy')}
            </h2>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMonth((m) => addMonths(m, -1))}
                aria-label="Previous month"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setMonth(startOfMonth(new Date()))}
                className="rounded-lg px-2.5 py-1 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setMonth((m) => addMonths(m, 1))}
                aria-label="Next month"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <ChevronRightIcon className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-medium text-slate-500">
                {WEEKDAYS.map((d) => (
                  <div key={d} className="py-2">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 border-l border-slate-200">
                {days.map((d) => (
                  <DayCell
                    key={d.toISOString()}
                    date={d}
                    inMonth={isSameMonth(d, month)}
                    tasks={byDate.get(format(d, 'yyyy-MM-dd')) ?? []}
                    doneIds={doneIds}
                    onAdd={addOn}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <UnscheduledTray tasks={unscheduled} doneIds={doneIds} />
      </div>

      {createPortal(
        <DragOverlay dropAnimation={null}>
          {activeTask ? <TaskChip task={activeTask} done={activeDone} overlay /> : null}
        </DragOverlay>,
        document.body,
      )}
    </DndContext>
  );
};
