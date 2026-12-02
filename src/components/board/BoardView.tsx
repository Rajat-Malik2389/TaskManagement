import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  closestCorners,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, horizontalListSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useBoardStore } from '../../store/boardStore';
import { useIsFiltered, useUiStore } from '../../store/uiStore';
import { isDoneColumn, matchesFilters, sortTasks } from '../../lib/tasks';
import { BoardColumn } from './BoardColumn';
import { TaskCardView } from './TaskCard';
import { PlusIcon } from '../ui/icons';
import type { Task } from '../../types';

type Containers = Record<string, string[]>;

const findContainer = (containers: Containers, id: UniqueIdentifier): string | undefined => {
  const key = String(id);
  if (key in containers) return key;
  return Object.keys(containers).find((c) => containers[c]!.includes(key));
};

export const BoardView = () => {
  const data = useBoardStore((s) => s.data);
  const activeBoardId = useBoardStore((s) => s.activeBoardId);
  const { moveTask, moveColumn, addColumn } = useBoardStore.getState();
  const search = useUiStore((s) => s.search);
  const priorityFilter = useUiStore((s) => s.priorityFilter);
  const sort = useUiStore((s) => s.sort);
  const dragDisabled = useIsFiltered();

  const board = data.boards[activeBoardId];
  const columnIds = useMemo(() => board?.columnIds ?? [], [board]);

  /** Local copy of column → taskIds while a task drag is in progress; committed once on drop. */
  const [dragItems, setDragItems] = useState<Containers | null>(null);
  const [active, setActive] = useState<{ id: string; type: 'task' | 'column' } | null>(null);
  const [newColumn, setNewColumn] = useState<string | null>(null);
  const keyboardDrag = useRef(false);

  const stored: Containers = useMemo(
    () => Object.fromEntries(columnIds.map((id) => [id, data.columns[id]?.taskIds ?? []])),
    [columnIds, data.columns],
  );
  const containers = dragItems ?? stored;

  const containersRef = useRef(containers);
  containersRef.current = containers;
  const columnIdsRef = useRef(columnIds);
  columnIdsRef.current = columnIds;

  /** ←/→ jump a task straight to the neighbouring column; ↑/↓ use the default sortable behaviour. */
  const coordinateGetter: KeyboardCoordinateGetter = useMemo(
    () => (event, args) => {
      const { active, over, droppableRects, collisionRect } = args.context;
      const horizontal = event.code === 'ArrowRight' || event.code === 'ArrowLeft';
      if (!horizontal || !active || !collisionRect || active.data.current?.type === 'column') {
        return sortableKeyboardCoordinates(event, args);
      }
      event.preventDefault();
      const cols = columnIdsRef.current;
      const current = findContainer(containersRef.current, over?.id ?? active.id);
      const next = cols[(current ? cols.indexOf(current) : 0) + (event.code === 'ArrowRight' ? 1 : -1)];
      const rect = next ? droppableRects.get(next) : undefined;
      if (!rect) return undefined;
      return { x: rect.left + (rect.width - collisionRect.width) / 2, y: rect.top + 48 };
    },
    [],
  );

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter }),
  );

  const collisionDetection: CollisionDetection = (args) => {
    if (active?.type === 'column') {
      return closestCenter({
        ...args,
        droppableContainers: args.droppableContainers.filter((c) => c.data.current?.type === 'column'),
      });
    }
    // Keyboard dragging has no pointer: rank droppables by corner distance instead.
    if (!args.pointerCoordinates) return closestCorners(args);
    const pointerHits = pointerWithin(args);
    const hits = pointerHits.length > 0 ? pointerHits : rectIntersection(args);
    // Prefer a task under the pointer; otherwise the column (handles empty columns).
    const taskHit = hits.find((h) => !(String(h.id) in containers));
    if (taskHit) return [taskHit];
    const columnHit = hits.find((h) => String(h.id) in containers);
    if (columnHit) return [columnHit];
    return closestCenter(args);
  };

  const onDragStart = ({ active, activatorEvent }: DragStartEvent) => {
    const type = active.data.current?.type === 'column' ? 'column' : 'task';
    keyboardDrag.current = activatorEvent instanceof KeyboardEvent;
    setActive({ id: String(active.id), type });
    if (type === 'task') setDragItems(stored);
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    // Keyboard coordinates are measured from the original position, so moving the
    // node to another column mid-drag would throw them off. Commit on drop instead.
    if (!over || keyboardDrag.current || active.data.current?.type === 'column') return;
    setDragItems((items) => {
      if (!items) return items;
      const from = findContainer(items, active.id);
      const to = findContainer(items, over.id);
      if (!from || !to || from === to) return items;

      const target = items[to]!;
      const overIndex = target.indexOf(String(over.id));
      const translated = active.rect.current.translated;
      const below = translated ? translated.top > over.rect.top + over.rect.height / 2 : false;
      const index = overIndex >= 0 ? overIndex + (below ? 1 : 0) : target.length;

      return {
        ...items,
        [from]: items[from]!.filter((id) => id !== String(active.id)),
        [to]: [...target.slice(0, index), String(active.id), ...target.slice(index)],
      };
    });
  };

  const reset = () => {
    setActive(null);
    setDragItems(null);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const activeId = String(active.id);

    if (active.data.current?.type === 'column') {
      if (over) {
        const overColumn = findContainer(stored, over.id);
        const toIndex = overColumn ? columnIds.indexOf(overColumn) : -1;
        if (toIndex >= 0 && overColumn !== activeId) moveColumn(activeId, toIndex);
      }
      reset();
      return;
    }

    if (dragItems && over) {
      const from = findContainer(dragItems, activeId);
      const to = findContainer(dragItems, over.id);
      if (from && to && from === to) {
        // Pointer drags already moved the task into its target column in onDragOver.
        let list = dragItems[to]!;
        const fromIndex = list.indexOf(activeId);
        const overIndex = list.indexOf(String(over.id));
        if (overIndex >= 0 && overIndex !== fromIndex) list = arrayMove(list, fromIndex, overIndex);
        moveTask(activeId, to, list.indexOf(activeId));
      } else if (from && to) {
        // Keyboard drag into another column: take the hovered task's slot, or the end of an empty column.
        const target = dragItems[to]!;
        const overIndex = target.indexOf(String(over.id));
        moveTask(activeId, to, overIndex >= 0 ? overIndex : target.length);
      }
    }
    reset();
  };

  if (!board) return null;

  const activeTask = active?.type === 'task' ? data.tasks[active.id] : undefined;
  const activeColumn = active?.type === 'column' ? data.columns[active.id] : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={reset}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            'To pick up a task or column, press Space. While dragging, use the arrow keys to move it. Press Space again to drop, or Escape to cancel.',
        },
      }}
    >
      <div className="scroll-thin flex h-full items-start gap-4 overflow-x-auto px-4 pb-6 pt-4 sm:px-6">
        <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
          {columnIds.map((columnId) => {
            const column = data.columns[columnId];
            if (!column) return null;
            const all = (containers[columnId] ?? []).map((id) => data.tasks[id]).filter((t): t is Task => !!t);
            const visible = sortTasks(
              all.filter((t) => matchesFilters(t, search, priorityFilter)),
              sort,
            );
            return (
              <BoardColumn
                key={columnId}
                column={column}
                tasks={visible}
                totalCount={all.length}
                dragDisabled={dragDisabled}
              />
            );
          })}
        </SortableContext>

        <div className="w-[85vw] shrink-0 sm:w-72">
          {newColumn === null ? (
            <button
              type="button"
              onClick={() => setNewColumn('')}
              className="flex w-full items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 px-4 py-3 text-sm font-medium text-slate-500 hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700"
            >
              <PlusIcon className="h-4 w-4" /> Add column
            </button>
          ) : (
            <form
              className="rounded-2xl bg-slate-100 p-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (newColumn.trim()) addColumn(newColumn);
                setNewColumn(null);
              }}
            >
              <input
                autoFocus
                aria-label="New column name"
                value={newColumn}
                placeholder="Column name"
                onChange={(e) => setNewColumn(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setNewColumn(null);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <div className="mt-2 flex gap-2">
                <button type="submit" className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700">
                  Add
                </button>
                <button type="button" onClick={() => setNewColumn(null)} className="rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200">
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {createPortal(
        <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>
          {activeTask ? (
            <TaskCardView task={activeTask} overlay className="w-[80vw] sm:w-68" />
          ) : activeColumn ? (
            <div className="w-72 rounded-2xl bg-slate-100 p-3 shadow-xl ring-2 ring-indigo-300">
              <p className="text-sm font-semibold text-slate-700">{activeColumn.title}</p>
              <p className="mt-1 text-xs text-slate-500">
                {activeColumn.taskIds.length} task{activeColumn.taskIds.length === 1 ? '' : 's'}
                {isDoneColumn(activeColumn.title) ? ' · done' : ''}
              </p>
            </div>
          ) : null}
        </DragOverlay>,
        document.body,
      )}
    </DndContext>
  );
};
