import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { useBoardStore } from './store/boardStore';
import { useUiStore } from './store/uiStore';
import { createSeedData } from './lib/seed';

beforeEach(() => {
  useBoardStore.setState({ data: createSeedData(), activeBoardId: 'board-1', past: [], future: [] });
  useUiStore.setState({ view: 'board', search: '', priorityFilter: 'all', sort: 'manual', modal: { mode: 'closed' }, toast: null });
});

const column = (name: string) => screen.getByRole('region', { name: `${name} column` });

describe('App', () => {
  it('renders the seeded board', async () => {
    render(<App />);
    expect(await screen.findByRole('region', { name: 'To Do column' })).toBeInTheDocument();
    expect(within(column('In Progress')).getByText('Implement authentication')).toBeInTheDocument();
  });

  it('creates a task with the N shortcut, validates the title, then undoes it', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('region', { name: 'To Do column' });

    await user.keyboard('n');
    const dialog = screen.getByRole('dialog', { name: 'New task' });
    await user.click(within(dialog).getByRole('button', { name: 'Create task' }));
    expect(within(dialog).getByText('Title is required')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Title'), 'Write unit tests');
    await user.selectOptions(within(dialog).getByLabelText('Priority'), 'high');
    await user.click(within(dialog).getByRole('button', { name: 'Create task' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(column('To Do')).getByText('Write unit tests')).toBeInTheDocument();

    await user.keyboard('{Control>}z{/Control}');
    expect(screen.queryByText('Write unit tests')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Redo' }));
    expect(screen.getByText('Write unit tests')).toBeInTheDocument();
  });

  it('filters tasks by search text', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('region', { name: 'To Do column' });

    await user.type(screen.getByRole('searchbox'), 'blog');
    expect(screen.getByText('Write launch blog post')).toBeInTheDocument();
    expect(screen.queryByText('Design landing page')).not.toBeInTheDocument();
    expect(screen.getByText(/Drag-and-drop is paused/)).toBeInTheDocument();
  });

  it('deletes a task from the edit dialog and restores it from the toast', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('region', { name: 'To Do column' });

    await user.click(screen.getByRole('button', { name: /^Design landing page\./ }));
    await user.click(within(screen.getByRole('dialog', { name: 'Edit task' })).getByRole('button', { name: 'Delete' }));
    expect(screen.queryByText('Design landing page')).not.toBeInTheDocument();

    const toast = screen.getByText('Task deleted').closest('[role="status"]') as HTMLElement;
    await user.click(within(toast).getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('Design landing page')).toBeInTheDocument();
  });

  it('switches to the calendar view with the C shortcut', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('region', { name: 'To Do column' });

    await user.keyboard('c');
    expect(screen.getByRole('complementary', { name: 'Unscheduled tasks' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Set up analytics events/ })).toBeInTheDocument();
  });
});
