import { addDays, format } from 'date-fns';
import type { BoardData, Priority, Task } from '../types';

const day = (offset: number) => format(addDays(new Date(), offset), 'yyyy-MM-dd');

const task = (
  id: string,
  title: string,
  description: string,
  priority: Priority | null,
  dueDate: string | null,
  assignee: string | null,
): Task => {
  const now = new Date().toISOString();
  return { id, title, description, priority, dueDate, assignee, createdAt: now, updatedAt: now };
};

export const createSeedData = (): BoardData => ({
  boardOrder: ['board-1'],
  boards: {
    'board-1': { id: 'board-1', title: 'Product Launch', columnIds: ['col-todo', 'col-doing', 'col-done'] },
  },
  columns: {
    'col-todo': { id: 'col-todo', title: 'To Do', taskIds: ['t-1', 't-2', 't-3'] },
    'col-doing': { id: 'col-doing', title: 'In Progress', taskIds: ['t-4', 't-5'] },
    'col-done': { id: 'col-done', title: 'Done', taskIds: ['t-6'] },
  },
  tasks: {
    't-1': task('t-1', 'Design landing page', 'Wireframes and hi-fi mockups for the launch page.', 'high', day(2), 'Rajat'),
    't-2': task('t-2', 'Write launch blog post', 'Announce the release and highlight the top 3 features.', 'medium', day(5), 'Priya'),
    't-3': task('t-3', 'Set up analytics events', 'Track sign-ups, activation and first task created.', 'low', null, null),
    't-4': task('t-4', 'Implement authentication', 'Email + Google sign-in with protected routes.', 'high', day(-1), 'Rajat'),
    't-5': task('t-5', 'Accessibility audit', 'Keyboard navigation, focus states and colour contrast.', 'medium', day(3), 'Aman'),
    't-6': task('t-6', 'Project setup', 'Vite + React + TypeScript + Tailwind.', null, day(-4), 'Rajat'),
  },
});
