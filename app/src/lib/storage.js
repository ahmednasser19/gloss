// This device's copy of the library, in IndexedDB. Everything still works in memory if it is blocked.

const TABLES = ['sources', 'highlights'];
let db = null;

const result = request =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

// A full disk aborts a transaction without an error event, so listen for both.
const finished = transaction =>
  new Promise((resolve, reject) => {
    const fail = () => {
      const isFull = transaction.error?.name === 'QuotaExceededError';
      const message = isFull ? 'is out of storage space' : 'could not save the change';
      reject(new Error(`This device ${message}.`));
    };
    transaction.oncomplete = () => resolve();
    transaction.onabort = fail;
    transaction.onerror = fail;
  });

export async function openStorage() {
  const request = indexedDB.open('gloss', 1);
  request.onupgradeneeded = () => {
    for (const table of TABLES) request.result.createObjectStore(table, { keyPath: 'id' });
    request.result.createObjectStore('meta');
  };
  db = await result(request);
  navigator.storage?.persist?.();
}

export const readRows = async table =>
  db ? result(db.transaction(table).objectStore(table).getAll()) : [];

export async function writeRows(table, rows) {
  if (!db || !rows.length) return;
  const transaction = db.transaction(table, 'readwrite');
  for (const row of rows) transaction.objectStore(table).put(row);
  await finished(transaction);
}

export async function clearRows() {
  if (!db) return;
  const transaction = db.transaction(TABLES, 'readwrite');
  for (const table of TABLES) transaction.objectStore(table).clear();
  await finished(transaction);
}

export const readMeta = async () =>
  (db && (await result(db.transaction('meta').objectStore('meta').get('state')))) || {};

// Another tab may have saved something newer, so change only what is in the patch.
export async function patchMeta(patch) {
  if (!db) return;
  const transaction = db.transaction('meta', 'readwrite');
  const store = transaction.objectStore('meta');
  const request = store.get('state');
  request.onsuccess = () => store.put({ ...request.result, ...patch }, 'state');
  await finished(transaction);
}
