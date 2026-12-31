import { createMemoryHistory } from '@tanstack/react-router';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { createAppRouter } from '../router';
import type { NewSource } from '../types';

export function openApp(path = '/') {
  const router = createAppRouter({ history: createMemoryHistory({ initialEntries: [path] }) });
  render(<App router={router} />);
  return { router, user: userEvent.setup() };
}

export const book = (title: string, author = ''): NewSource => ({ kind: 'book', title, author });
