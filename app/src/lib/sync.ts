import { Store } from '@tanstack/react-store';
import type { TableName, TableRows } from '../types';
import { accountStore, followOtherTabs, setSession, updateAccount } from './account';
import { sha256 } from './ids';
import {
  clearLibrary,
  countUnsynced,
  getRow,
  getUnsyncedRows,
  onLocalEdit,
  refreshLibrary,
  saveRows,
} from './library';
import { resetReview } from './review';
import {
  ApiError,
  endSession,
  type RestOptions,
  requestFunction,
  requestRest,
  requestSession,
} from './supabase';
import { errorMessage } from './toast';

const PAGE_SIZE = 1000;
const PUSH_SIZE = 500;
const OVERLAP = 5_000_000; // microseconds; re-reads writes that finished out of order

export type SyncStatus = 'off' | 'syncing' | 'ok' | 'offline' | 'error';
export const syncStore = new Store<{ status: SyncStatus; error: string }>({
  status: 'off',
  error: '',
});
const setStatus = (status: SyncStatus, error = '') => syncStore.setState(() => ({ status, error }));

// ---- account ----
export class UnsyncedChangesError extends Error {}

// One device holds one account's library, so another account starts empty.
export async function signIn(email: string, password: string, { discardUnsynced = false } = {}) {
  const session = await requestSession('password', { email, password });
  const { uid } = accountStore.state;
  const isOtherAccount = Boolean(uid) && uid !== session.uid;
  if (isOtherAccount && countUnsynced() && !discardUnsynced) throw new UnsyncedChangesError();

  await running;
  if (isOtherAccount) {
    await clearLibrary();
    resetReview();
  }
  await setSession(session, uid === session.uid ? {} : { uid: session.uid, cursor: {} });
  syncNow();
}

async function forgetSession() {
  await setSession(null);
  setStatus('off');
}

export async function signOut() {
  const { session } = accountStore.state;
  await forgetSession();
  if (session) endSession(session.access).catch(() => {}); // offline: it expires by itself
}

async function getAccessToken() {
  const { session } = accountStore.state;
  if (!session) throw new Error('You are signed out.');
  if (session.exp - Date.now() > 60_000) return session.access;

  try {
    const fresh = await requestSession('refresh_token', { refresh_token: session.refresh });
    if (!accountStore.state.session) throw new Error('You are signed out.');
    await setSession(fresh);
    return fresh.access;
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 0;
    const isRefused = status >= 400 && status < 500 && status !== 429;
    if (!isRefused) throw error;
    await forgetSession();
    throw new Error('Your session ended. Sign in again to keep syncing.', { cause: error });
  }
}

export const request = async <T = null>(path: string, options?: RestOptions) =>
  requestRest<T>(path, await getAccessToken(), options);

export const callServer = async <T>(body: { action: string } & Record<string, unknown>) =>
  requestFunction<T>(body, await getAccessToken());

// ---- syncing ----
let running: Promise<void> | null = null;
let queued: Promise<void> | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

// Asking again during a sync queues one more, so edits made meanwhile go out right away.
export function syncNow(): Promise<void> {
  if (running) {
    queued ??= running.then(() => {
      queued = null;
      return syncNow();
    });
    return queued;
  }
  running = syncAll().finally(() => {
    running = null;
  });
  return running;
}

export function syncSoon(delay = 1200) {
  clearTimeout(timer);
  if (accountStore.state.session) timer = setTimeout(syncNow, delay);
}

async function syncAll() {
  if (!accountStore.state.session) return;
  if (!navigator.onLine) return setStatus('offline');
  setStatus('syncing');
  try {
    for (const table of ['sources', 'highlights'] as const) {
      await pull(table);
      await push(table);
    }
    setStatus('ok');
  } catch (error) {
    if (!accountStore.state.session) setStatus('off', errorMessage(error));
    else if (error instanceof TypeError)
      setStatus('offline'); // fetch could not connect
    else setStatus('error', errorMessage(error));
  } finally {
    refreshLibrary(); // also shows what arrived before an error
  }
}

type ServerRow<T extends TableName> = Omit<TableRows[T], 'dirty'> & {
  user_id: string;
  synced_at: number;
};

async function pull<T extends TableName>(table: T) {
  const since = Math.max(0, (accountStore.state.cursor?.[table] ?? 0) - OVERLAP);
  let filter = `synced_at=gt.${since}`;
  let newest = since;

  for (;;) {
    const query = `select=*&${filter}&order=synced_at,id&limit=${PAGE_SIZE}`;
    const page = await request<ServerRow<T>[]>(`${table}?${query}`);
    const fresh = page.filter(row => (getRow(table, row.id)?.updated_at ?? -1) < row.updated_at);
    await saveRows(
      table,
      fresh.map(row => toLocalRow<T>(row)),
    );

    const last = page.at(-1);
    if (last) newest = last.synced_at;
    if (!last || page.length < PAGE_SIZE) break;
    // Continue after the last row itself. Counting rows would skip some when others change meanwhile.
    filter = `or=(synced_at.gt.${last.synced_at},and(synced_at.eq.${last.synced_at},id.gt.${last.id}))`;
  }
  updateAccount({ cursor: { ...accountStore.state.cursor, [table]: newest } });
}

function toLocalRow<T extends TableName>(serverRow: ServerRow<T>) {
  const { user_id, synced_at, ...row } = serverRow;
  return row as unknown as TableRows[T];
}

function withoutDirty<T extends TableName>(localRow: TableRows[T]): TableRows[T] {
  const row = { ...localRow };
  delete row.dirty;
  return row;
}

async function push<T extends TableName>(table: T) {
  const rows = getUnsyncedRows(table);
  for (let start = 0; start < rows.length; start += PUSH_SIZE) {
    const part = rows.slice(start, start + PUSH_SIZE);
    await request(`${table}?on_conflict=user_id,id`, {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: part.map(row => withoutDirty<T>(row)),
    });
    // Rows edited while sending stay marked, and go out next time.
    const unchanged = part.filter(row => getRow(table, row.id) === row);
    await saveRows(
      table,
      unchanged.map(row => withoutDirty<T>(row)),
    );
  }
}

export function startSync() {
  onLocalEdit(() => syncSoon());
  followOtherTabs(() => {
    if (accountStore.state.session) syncSoon(0);
    else setStatus('off');
  });
  window.addEventListener('online', () => syncSoon(300));
  window.addEventListener('focus', () => syncSoon(300));
  document.addEventListener('visibilitychange', () => syncSoon(0));
  setInterval(() => {
    if (document.visibilityState === 'visible') syncSoon(0);
  }, 60_000);
  syncNow();
}

// ---- connection codes ----
export async function createCode(label: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const code = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  await request('capture_codes', {
    method: 'POST',
    prefer: 'return=minimal',
    body: { code_hash: await sha256(code), label }, // only a fingerprint is stored
  });
  return code;
}
export interface ConnectionCode {
  code_hash: string;
  label: string;
  created_at: string;
  last_used_at: string | null;
}
// Newest first.
export const listCodes = () =>
  request<ConnectionCode[]>(
    'capture_codes?select=code_hash,label,created_at,last_used_at&order=created_at.desc',
  );
export const deleteCode = (hash: string) =>
  request(`capture_codes?code_hash=eq.${hash}`, { method: 'DELETE' });
