import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { accountStore } from '../lib/account';
import { addHighlights, clearLibrary, libraryStore } from '../lib/library';
import { newestFrom, showAge } from '../lib/origins';
import { book, openApp } from './helpers';

const article = (url: string) => ({ kind: 'article' as const, title: url, url });
const daysAgo = (days: number) => Date.now() - days * 24 * 60 * 60 * 1000;

function signInWith(labels: string[]) {
  const session = { access: 'a', refresh: 'r', exp: Date.now() + 1e7, uid: 'u', email: 'a@b.c' };
  accountStore.setState(() => ({ session, uid: 'u' }));
  const codes = labels.map(label => ({
    code_hash: label,
    label,
    created_at: '2027-01-01T00:00:00Z',
    last_used_at: null,
  }));
  vi.stubGlobal('fetch', async (address: string) =>
    Response.json(address.includes('capture_codes') ? codes : []),
  );
}

beforeEach(clearLibrary);
afterEach(() => accountStore.setState(() => ({})));

test('the newest highlight is found for Kindle and for Medium', async () => {
  await addHighlights([
    { source: book('Dune'), text: 'from Kindle', location: '12', created_at: 300 },
    { source: book('Typed'), text: 'by hand', created_at: 900 },
    { source: article('https://medium.com/@me/a-0123456789ab'), text: 'm', created_at: 200 },
    { source: article('https://example.com/a'), text: 'web', created_at: 800 },
  ]);
  expect(newestFrom('kindle', libraryStore.state)).toBe(300);
  expect(newestFrom('medium', libraryStore.state)).toBe(200);
});

test('ages are in plain words', () => {
  expect(showAge(Date.now())).toBe('today');
  expect(showAge(daysAgo(3))).toBe('3 days ago');
  expect(showAge(new Date(2025, 8, 13).getTime())).toBe('Sep 13, 2025');
});

test('without a connection, each source says how to connect', async () => {
  openApp('/add');
  expect(await screen.findByRole('link', { name: 'Connect Kindle' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Connect Medium' })).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Sync now' })).toBeNull();
});

test('with the extension, Kindle can sync and shows its last highlight', async () => {
  signInWith(['Browser extension']);
  await addHighlights([
    { source: book('Dune'), text: 'Fear', location: '12', created_at: daysAgo(3) },
  ]);
  openApp('/add');
  const sync = await screen.findByRole('link', { name: 'Sync now' });
  expect(sync.getAttribute('href')).toBe('https://read.amazon.com/notebook#gloss-sync');
  expect(screen.getByText('Last highlight 3 days ago')).toBeTruthy();
  expect(screen.getByText('Connected')).toBeTruthy();
});
