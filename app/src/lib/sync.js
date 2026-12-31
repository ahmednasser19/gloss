import { Store } from '@tanstack/react-store';
import { accountStore, followOtherTabs, setSession, updateAccount } from './account.js';
import { sha256 } from './ids.js';
import {
  clearLibrary,
  countUnsynced,
  getRow,
  getUnsyncedRows,
  onLocalEdit,
  refreshLibrary,
  saveRows,
} from './library.js';
import { resetReview } from './review.js';
import { requestRest, requestSession } from './supabase.js';

const PAGE_SIZE = 1000;
const PUSH_SIZE = 500;
const OVERLAP = 5_000_000; // microseconds; re-reads writes that finished out of order

// status: 'off', 'syncing', 'ok', 'offline' or 'error'.
export const syncStore = new Store({ status: 'off', error: '' });
const setStatus = (status, error = '') => syncStore.setState(() => ({ status, error }));

// ---- account ----
export class UnsyncedChangesError extends Error {}

// One device holds one account's library, so another account starts empty.
export async function signIn(email, password, { discardUnsynced = false } = {}) {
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

export async function signOut() {
  await setSession(null);
  setStatus('off');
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
    const isRefused = error.status >= 400 && error.status < 500 && error.status !== 429;
    if (!isRefused) throw error;
    await signOut();
    throw new Error('Your session ended. Sign in again to keep syncing.', { cause: error });
  }
}

const request = async (path, options) => requestRest(path, await getAccessToken(), options);

// ---- syncing ----
let running = null;
let queued = null;
let timer = 0;

// Asking again during a sync queues one more, so edits made meanwhile go out right away.
export function syncNow() {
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
    for (const table of ['sources', 'highlights']) {
      await pull(table);
      await push(table);
    }
    setStatus('ok');
  } catch (error) {
    if (!accountStore.state.session) setStatus('off', error.message);
    else if (error instanceof TypeError)
      setStatus('offline'); // fetch could not connect
    else setStatus('error', error.message);
  } finally {
    refreshLibrary(); // also shows what arrived before an error
  }
}

async function pull(table) {
  const since = Math.max(0, (accountStore.state.cursor?.[table] ?? 0) - OVERLAP);
  let filter = `synced_at=gt.${since}`;
  let newest = since;

  for (;;) {
    const page = await request(`${table}?select=*&${filter}&order=synced_at,id&limit=${PAGE_SIZE}`);
    const fresh = page.filter(row => !(getRow(table, row.id)?.updated_at >= row.updated_at));
    await saveRows(table, fresh.map(toLocalRow));

    const last = page.at(-1);
    if (last) newest = last.synced_at;
    if (page.length < PAGE_SIZE) break;
    // Continue after the last row itself. Counting rows would skip some when others change meanwhile.
    filter = `or=(synced_at.gt.${last.synced_at},and(synced_at.eq.${last.synced_at},id.gt.${last.id}))`;
  }
  updateAccount({ cursor: { ...accountStore.state.cursor, [table]: newest } });
}

function toLocalRow(serverRow) {
  const row = { ...serverRow };
  delete row.user_id;
  delete row.synced_at;
  return row;
}

function withoutDirty(localRow) {
  const row = { ...localRow };
  delete row.dirty;
  return row;
}

async function push(table) {
  const rows = getUnsyncedRows(table);
  for (let start = 0; start < rows.length; start += PUSH_SIZE) {
    const part = rows.slice(start, start + PUSH_SIZE);
    await request(`${table}?on_conflict=user_id,id`, {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: part.map(withoutDirty),
    });
    // Rows edited while sending stay marked, and go out next time.
    const unchanged = part.filter(row => getRow(table, row.id) === row);
    await saveRows(table, unchanged.map(withoutDirty));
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
  setInterval(() => document.visibilityState === 'visible' && syncSoon(0), 60_000);
  syncNow();
}

// ---- connection codes ----
export async function createCode(label) {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const code = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  await request('capture_codes', {
    method: 'POST',
    prefer: 'return=minimal',
    body: { code_hash: await sha256(code), label }, // only a fingerprint is stored
  });
  return code;
}
export const listCodes = () =>
  request('capture_codes?select=code_hash,label,created_at&order=created_at');
export const deleteCode = hash =>
  request(`capture_codes?code_hash=eq.${hash}`, { method: 'DELETE' });
