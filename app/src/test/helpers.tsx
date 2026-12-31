import { createMemoryHistory } from '@tanstack/react-router';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App.jsx';
import { createAppRouter } from '../router.jsx';

export function openApp(path = '/') {
  const router = createAppRouter({ history: createMemoryHistory({ initialEntries: [path] }) });
  render(<App router={router} />);
  return { router, user: userEvent.setup() };
}

export const book = (title, author = '') => ({ kind: 'book', title, author });
