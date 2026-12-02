import { useIsFiltered, useUiStore } from '../store/uiStore';
import { SEARCH_INPUT_ID } from '../hooks/useKeyboardShortcuts';
import { SearchIcon } from './ui/icons';
import type { Priority, SortMode } from '../types';

const selectCls =
  'rounded-lg border border-slate-200 bg-white py-1.5 pl-2 pr-7 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100';

export const Toolbar = () => {
  const search = useUiStore((s) => s.search);
  const priority = useUiStore((s) => s.priorityFilter);
  const sort = useUiStore((s) => s.sort);
  const view = useUiStore((s) => s.view);
  const { setSearch, setPriorityFilter, setSort, clearFilters } = useUiStore.getState();
  const filtered = useIsFiltered();

  return (
    <div className="flex flex-wrap items-center gap-2 px-4 pt-4 sm:px-6">
      <div className="relative w-full sm:w-72">
        <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          id={SEARCH_INPUT_ID}
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') e.currentTarget.blur();
          }}
          placeholder="Search tasks…  ( / )"
          aria-label="Search tasks by title, description or assignee"
          className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-sm placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      <label className="sr-only" htmlFor="priority-filter">
        Filter by priority
      </label>
      <select
        id="priority-filter"
        value={priority}
        onChange={(e) => setPriorityFilter(e.target.value as Priority | 'all')}
        className={selectCls}
      >
        <option value="all">All priorities</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </select>

      {view === 'board' && (
        <>
          <label className="sr-only" htmlFor="sort-mode">
            Sort tasks
          </label>
          <select id="sort-mode" value={sort} onChange={(e) => setSort(e.target.value as SortMode)} className={selectCls}>
            <option value="manual">Manual order</option>
            <option value="dueDate">Sort: due date</option>
            <option value="priority">Sort: priority</option>
          </select>
        </>
      )}

      {filtered && (
        <>
          <button type="button" onClick={clearFilters} className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50">
            Clear
          </button>
          {view === 'board' && (
            <span className="text-xs text-slate-500">Drag-and-drop is paused while filters or sorting are on.</span>
          )}
        </>
      )}
    </div>
  );
};
