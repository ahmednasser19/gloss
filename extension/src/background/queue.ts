import type { SaveResult } from '../messages';
import { changeStored, readStored, writeStored } from '../storage';
import type { CapturedItem, Connection } from '../types';

// Queue first, send second: a highlight is never lost if you are offline or not connected yet.

const BATCH = 200;
const MAX_REFUSALS = 3;
const INVALID_CODE = '28000'; // the error raised by capture() in database/setup.sql

// The database cannot store null characters or half of a cut emoji.
// biome-ignore lint/suspicious/noControlCharactersInRegex: null characters are what we look for.
const UNSTORABLE = /\u0000|[\ud800-\udfff]/gu;
const tidy = (text = '') => text.replace(UNSTORABLE, '');

const tidyItem = (item: CapturedItem): CapturedItem => ({
  ...item,
  text: tidy(item.text),
  ...(item.note !== undefined && { note: tidy(item.note) }),
  source: { ...item.source, title: tidy(item.source.title), author: tidy(item.source.author) },
});

export async function saveItems(items: CapturedItem[]) {
  await changeStored(({ queue }) => ({ queue: [...queue, ...items.map(tidyItem)] }));
  return sendQueue();
}

// Tries refused items once more, after connecting again or updating the extension.
export async function retryRefused() {
  await changeStored(({ queue, refused }) => ({ queue: [...queue, ...refused], refused: [] }));
  return sendQueue();
}

let sending: Promise<SaveResult> | null = null;
let isAskedAgain = false;

// One send at a time. Anything queued meanwhile is sent before this counts as finished.
export function sendQueue(): Promise<SaveResult> {
  if (sending) isAskedAgain = true;
  else {
    sending = sendUntilDone().finally(() => {
      sending = null;
    });
  }
  return sending;
}

async function sendUntilDone() {
  let result: SaveResult;
  do {
    isAskedAgain = false;
    result = await sendBatches();
  } while (isAskedAgain && result.ok);
  return result;
}

async function sendBatches(): Promise<SaveResult> {
  const { conn } = await readStored();
  if (!conn) return { ok: false, error: 'not-connected' };

  let size = BATCH;
  let refusals = 0;
  for (;;) {
    const batch = (await readStored()).queue.slice(0, size);
    if (!batch.length) {
      await writeStored({ error: '' });
      return { ok: true };
    }

    const response = await post(conn, batch);
    if (!response) {
      retryIn(1);
      return { ok: false, error: 'offline' };
    }
    if (response.ok) {
      await removeSent(batch.length);
      size = Math.min(BATCH, size * 2);
      refusals = 0;
      continue;
    }

    const { code, message } = await response.json().catch(() => ({}));
    const isDataRefused = [400, 413, 422].includes(response.status) && code !== INVALID_CODE;
    if (isDataRefused && refusals < MAX_REFUSALS) {
      // Halve the batch until the bad item is alone, then set it aside so the rest get through.
      // Several bad items in a row mean the problem is elsewhere, so stop.
      if (batch.length > 1) size = Math.ceil(batch.length / 2);
      else {
        refusals++;
        await removeSent(1, batch);
      }
      continue;
    }

    const error =
      code === INVALID_CODE
        ? 'This connection was removed. Create a new code in Gloss.'
        : message || `Could not save (${response.status})`;
    await writeStored({ error });
    retryIn(5);
    return { ok: false, error };
  }
}

const post = ({ u, k, c }: Connection, items: CapturedItem[]) =>
  fetch(`${u}/rest/v1/rpc/capture`, {
    method: 'POST',
    credentials: 'omit',
    headers: { apikey: k, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_code: c, p_items: items }),
  }).catch(() => null);

const removeSent = (count: number, newlyRefused: CapturedItem[] = []) =>
  changeStored(({ queue, refused }) => ({
    queue: queue.slice(count),
    refused: [...refused, ...newlyRefused],
  }));

const retryIn = (delayInMinutes: number) => chrome.alarms.create('retry', { delayInMinutes });
