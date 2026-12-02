# TaskFlow — Offline-first Task Manager

A Kanban + calendar task manager that works fully offline and installs as an app. Built with **React 19, TypeScript, Zustand, dnd-kit and IndexedDB**.

> **Live demo:** _add your Vercel link here_

![Board view](docs/board.png)

## Features

- **Kanban board** — drag tasks between columns, reorder tasks and columns (mouse, touch and keyboard)
- **Calendar view** — monthly view of due dates; drag a task to another day to reschedule, or onto *Unscheduled* to clear its date
- **Undo / redo** — every change (create, edit, move, delete) can be undone with `Ctrl+Z` / `Ctrl+Shift+Z`, plus an *Undo* button on delete toasts
- **Offline-first PWA** — app shell cached by a service worker, data stored in IndexedDB, installable on desktop and mobile
- **Keyboard shortcuts** — `N` new task, `/` search, `B` / `C` switch views, `?` show all shortcuts
- **Search, filter and sort** — by text, assignee, priority and due date; overdue tasks are highlighted
- **Multiple boards** with create, rename and delete
- **Accessible** — focus-trapped dialogs, labelled controls and screen-reader announcements while dragging
- **Data migration** — boards saved by v1 (localStorage) are imported automatically on first load

![Calendar view](docs/calendar.png)

## Tech stack

| Area | Choice | Why |
| --- | --- | --- |
| UI | React 19 + TypeScript (strict) | Type-safe components and store |
| State | Zustand + Immer | Small store with no boilerplate; Immer's structural sharing keeps 100 undo snapshots cheap |
| Drag and drop | dnd-kit | Maintained, accessible, supports keyboard and touch sensors |
| Persistence | IndexedDB (`idb-keyval`) via Zustand `persist` | Async, larger quota than localStorage, works offline |
| Offline | `vite-plugin-pwa` (Workbox) | Precached app shell and web manifest |
| Styling | Tailwind CSS v4 | |
| Dates | date-fns | |
| Testing | Vitest + React Testing Library + fake-indexeddb | 25 unit and integration tests |
| CI | GitHub Actions | Lint, typecheck, test and build on every push |

## Architecture notes

- **Normalized state.** Boards, columns and tasks are stored as `Record<id, entity>`, and order is kept in id arrays. This makes moves O(1) lookups and keeps undo snapshots small.
- **Undo/redo through one `commit()` helper.** Every mutating action goes through `commit(recipe)`, which runs an Immer recipe and pushes the previous snapshot onto a capped history stack. If a change does nothing, no history entry is recorded.
- **One history entry per drag.** While dragging, the board works on a local copy of the column order. The store is updated once on drop, so a drag that crosses three columns is still a single undo step.
- **UI state is kept separate** (view, filters, dialogs) in its own store. It is neither persisted nor undoable.

```
src/
├── store/          # boardStore (data + history + persistence), uiStore
├── components/
│   ├── board/      # BoardView (DndContext), BoardColumn, TaskCard
│   ├── calendar/   # CalendarView
│   └── ui/         # Modal, Toast, InlineEdit, icons
├── hooks/          # keyboard shortcuts, hydration, online status
└── lib/            # seed data, legacy migration, filter/sort helpers
```

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run test       # watch mode
npm run build      # typecheck + production build (with service worker)
npm run preview    # serve the production build to test offline mode
```

To try offline mode, run `npm run build && npm run preview`, open the app once, then turn on *Offline* in DevTools → Network and reload.
