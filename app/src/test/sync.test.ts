import { beforeEach, expect, test, vi } from 'vitest';
import { accountStore } from '../lib/account';
import { addHighlights, clearLibrary, countUnsynced, libraryStore } from '../lib/library';
import { signIn, signOut, syncNow, syncStore, UnsyncedChangesError } from '../lib/sync';
import { book } from './helpers';

// A small stand-in for Supabase. It follows the filters that sync sends.
type ServerRow = Record<string, unknown> & { id: string; synced_at: number };
const server = {
  user: 'user-a',
  tables: {} as Record<string, ServerRow[]>,
  failOn: null as ((method: string, table: string) => boolean) | null,
  onPage: null as ((table: string) => void) | null,
  loggedOut: [] as string[],
};

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

interface FakeRequest {
  method: string;
  headers: Record<string, string>;
  body: string;
}

async function fakeFetch(address: string, { method, headers, body }: FakeRequest) {
  const url = new URL(address);
  if (url.pathname.endsWith('/token')) {
    const user = { id: server.user, email: `${server.user}@example.com` };
    return reply({ access_token: 't', refresh_token: 'r', expires_in: 3600, user });
  }
  if (url.pathname.endsWith('/logout')) {
    server.loggedOut.push(headers.Authorization ?? '');
    return new Response(null, { status: 204 });
  }
  const table = url.pathname.split('/').at(-1) ?? '';
  const saved = server.tables[table] ?? [];
  if (server.failOn?.(method, table)) return reply({ message: 'Broken' }, 500);
  if (method === 'POST') {
    saved.push(...JSON.parse(body).map((row: ServerRow) => ({ ...row, synced_at: 1 })));
    return new Response(null, { status: 201 });
  }
  const [, at, id] =
    url.searchParams.get('or')?.match(/synced_at\.eq\.(\d+),id\.gt\.([^)]+)/) || [];
  const since = Number(url.searchParams.get('synced_at')?.slice(3) ?? 0);
  const isWanted = (row: ServerRow) =>
    id
      ? row.synced_at > Number(at) || (row.synced_at === Number(at) && row.id > id)
      : row.synced_at > since;
  const rows = saved
    .filter(isWanted)
    .sort((a, b) => a.synced_at - b.synced_at || (a.id < b.id ? -1 : 1));
  const page = rows.slice(0, 1000);
  server.onPage?.(table);
  return reply(page);
}

const source = { id: 's', title: 'Dune', author: '', kind: 'book', url: '', cover: '' };
const base = { user_id: 'user-a', created_at: 1, updated_at: 1, deleted: false };
const serverRow = (number: number) => ({
  ...base,
  id: `h${String(number).padStart(5, '0')}`,
  source_id: 's',
  text: `text ${number}`,
  note: '',
  color: 'yellow',
  tags: [],
  location: '',
  synced_at: 10 + number,
});

beforeEach(async () => {
  vi.stubGlobal('fetch', fakeFetch);
  await signOut();
  await clearLibrary();
  accountStore.setState(() => ({}));
  Object.assign(server, { user: 'user-a', failOn: null, onPage: null, loggedOut: [] });
  server.tables = { sources: [], highlights: [] };
});

test('sends local highlights and clears their unsynced mark', async () => {
  await addHighlights([{ source: book('Dune'), text: 'Fear' }]);
  await signIn('a', 'p');
  await syncNow();
  expect(syncStore.state.status).toBe('ok');
  expect(countUnsynced()).toBe(0);
  expect(server.tables.highlights?.[0]).not.toHaveProperty('dirty');
});

test('downloads everything even when rows change between pages', async () => {
  server.tables.sources = [{ ...base, ...source, synced_at: 5 }];
  server.tables.highlights = Array.from({ length: 2500 }, (_, index) => serverRow(index));
  server.onPage = table => {
    if (table !== 'highlights') return;
    server.onPage = null;
    const edited = server.tables.highlights?.[3];
    if (edited) edited.synced_at = 9000; // edited elsewhere, so it moves to the end
  };
  await signIn('a', 'p');
  await syncNow();
  expect(libraryStore.state.highlights).toHaveLength(2500);
});

test('shows what arrived before an error', async () => {
  server.tables.sources = [{ ...base, ...source, synced_at: 5 }];
  server.tables.highlights = [serverRow(1)];
  await addHighlights([{ source: book('Other'), text: 'Local' }]);
  server.failOn = (method, table) => method === 'POST' && table === 'highlights';
  await signIn('a', 'p');
  await syncNow();
  expect(syncStore.state).toEqual({ status: 'error', error: 'Broken' });
  expect(libraryStore.state.highlights.map(h => h.text).sort()).toEqual(['Local', 'text 1']);
});

test('another account never receives or shows the first one’s highlights', async () => {
  await signIn('a', 'p');
  await syncNow();
  await signOut();
  await addHighlights([{ source: book('Dune'), text: 'Private' }]);
  server.user = 'user-b';
  server.tables = { sources: [], highlights: [] };

  await expect(signIn('b', 'p')).rejects.toThrow(UnsyncedChangesError);
  expect(accountStore.state.session).toBeNull();
  expect(libraryStore.state.highlights).toHaveLength(1);

  await signIn('b', 'p', { discardUnsynced: true });
  await syncNow();
  expect(libraryStore.state.highlights).toHaveLength(0);
  expect(server.tables.highlights).toHaveLength(0);
});

test('signing out ends the session on the server too', async () => {
  await signIn('a', 'p');
  await syncNow();
  await signOut();
  expect(accountStore.state.session).toBeNull();
  expect(server.loggedOut).toEqual(['Bearer t']);
});
