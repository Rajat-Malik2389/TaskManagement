import { useHydrated } from './hooks/useHydrated';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useUiStore } from './store/uiStore';
import { Header } from './components/Header';
import { Toolbar } from './components/Toolbar';
import { BoardView } from './components/board/BoardView';
import { CalendarView } from './components/calendar/CalendarView';
import { TaskModal } from './components/TaskModal';
import { ShortcutsDialog } from './components/ShortcutsDialog';
import { Toast } from './components/ui/Toast';

const App = () => {
  const hydrated = useHydrated();
  const view = useUiStore((s) => s.view);
  useKeyboardShortcuts();

  if (!hydrated) {
    return (
      <div className="flex h-full items-center justify-center" role="status">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
        <span className="sr-only">Loading your boards…</span>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <Header />
      <Toolbar />
      <main className="min-h-0 flex-1">{view === 'board' ? <BoardView /> : <CalendarView />}</main>
      <TaskModal />
      <ShortcutsDialog />
      <Toast />
    </div>
  );
};

export default App;
