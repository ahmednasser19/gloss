import type { CapturedItem, Color, Connection, Mark } from './types';

export interface KindleSync {
  site: string; // such as https://read.amazon.com
  triedAt: number;
  doneAt: number;
  error: string; // why the last try failed
}

// Everything the extension remembers. Only the background script and the popup can read it.
export interface Stored {
  conn?: Connection;
  queue: CapturedItem[]; // waiting to be sent
  refused: CapturedItem[]; // the database would not take these
  error: string;
  pages: Record<string, Mark[]>; // marks by page address
  color: Color;
  paused: string[]; // sites where the bar stays hidden
  kindle: Record<string, string>; // book id: date of its last imported highlight
  kindleSync?: KindleSync; // missing until the first import by hand
}

const EMPTY: Stored = {
  queue: [],
  refused: [],
  error: '',
  pages: {},
  color: 'yellow',
  paused: [],
  kindle: {},
};

export const readStored = async (): Promise<Stored> => ({
  ...EMPTY,
  ...(await chrome.storage.local.get<Partial<Stored>>(null)),
});

export const writeStored = (patch: Partial<Stored>) => chrome.storage.local.set(patch);

// One change at a time, so two tabs never overwrite each other.
let lastChange: Promise<unknown> = Promise.resolve();

export function changeStored(change: (stored: Stored) => Partial<Stored>): Promise<void> {
  const run = async () => writeStored(change(await readStored()));
  const next = lastChange.then(run, run);
  lastChange = next;
  return next;
}

// Waits for changes that were asked for earlier.
export const readSettled = async () => {
  await lastChange.catch(() => {});
  return readStored();
};
