import type { PageState, Requests, RequestType } from '../messages';
import { changeStored, readSettled } from '../storage';
import { COLORS, type Mark } from '../types';
import { finishKindleSync } from './kindle';
import { retryRefused, saveItems, sendQueue } from './queue';

type Sender = chrome.runtime.MessageSender;
type Handlers = {
  [T in RequestType]: (
    ask: Requests[T]['ask'],
    sender: Sender,
  ) => Promise<Requests[T]['answer']> | Requests[T]['answer'];
};

// The same sites that manifest.json runs kindle.js on.
const KINDLE_SITES = chrome.runtime
  .getManifest()
  .content_scripts?.find(script => script.js?.includes('build/kindle.js'))
  ?.matches?.map(pattern => new URL(pattern.replace('*', '')).origin);

// A page may only see and change marks of its own site.
function assertOwnPage(page: string, sender: Sender) {
  if (new URL(page).origin !== sender.origin) throw new Error('That is another site.');
}
function assertPopup(sender: Sender) {
  if (sender.tab) throw new Error('Only the popup may do this.');
}
const isKindlePage = (sender: Sender) => KINDLE_SITES?.includes(sender.origin ?? '') ?? false;
const isDailyPage = ({ tab, url }: Sender) =>
  !tab && url?.startsWith(chrome.runtime.getURL('kindleDaily.html'));
function assertKindle(sender: Sender) {
  if (!isKindlePage(sender) && !isDailyPage(sender))
    throw new Error('Only the Kindle page may do this.');
}

async function changeMarks(page: string, change: (marks: Mark[]) => Mark[]) {
  await changeStored(({ pages }) => {
    const { [page]: marks = [], ...others } = pages;
    const changed = change(marks);
    return { pages: changed.length ? { ...others, [page]: changed } : others };
  });
  return null;
}

const handlers: Handlers = {
  save: ({ items }) => saveItems(items),

  pageState: async ({ page }, sender): Promise<PageState> => {
    assertOwnPage(page, sender);
    const { pages, color, paused } = await readSettled();
    return { marks: pages[page] ?? [], color, isPaused: paused.includes(new URL(page).hostname) };
  },

  mark: ({ page, mark }, sender) => {
    assertOwnPage(page, sender);
    return changeMarks(page, marks => {
      const index = marks.findIndex(other => other.text === mark.text);
      return index < 0 ? [...marks, mark] : marks.with(index, mark);
    });
  },

  unmark: ({ page, text }, sender) => {
    assertOwnPage(page, sender);
    return changeMarks(page, marks => marks.filter(mark => mark.text !== text));
  },

  setColor: async ({ color }) => {
    if (COLORS.includes(color)) await changeStored(() => ({ color }));
    return null;
  },

  kindleDates: async (_, sender) => {
    assertKindle(sender);
    return (await readSettled()).kindle;
  },

  setKindleDate: async ({ asin, date }, sender) => {
    assertKindle(sender);
    await changeStored(({ kindle }) => ({ kindle: { ...kindle, [asin]: date } }));
    return null;
  },

  kindleDone: async ({ error }, sender) => {
    assertKindle(sender);
    await finishKindleSync(error, isKindlePage(sender) ? sender.origin : undefined);
    return { isDaily: Boolean((await readSettled()).conn) };
  },

  flush: (_, sender) => {
    assertPopup(sender);
    return sendQueue();
  },

  retry: (_, sender) => {
    assertPopup(sender);
    return retryRefused();
  },
};

const isRequestType = (type: unknown): type is RequestType =>
  typeof type === 'string' && Object.hasOwn(handlers, type);

async function answer<T extends RequestType>(type: T, ask: Requests[T]['ask'], sender: Sender) {
  return handlers[type](ask, sender);
}

export function listenToRequests() {
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (!isRequestType(message?.type)) return false;
    answer(message.type, message, sender).then(reply, error => {
      console.error('Gloss:', error);
      const isSaving = ['save', 'flush', 'retry'].includes(message.type);
      reply(isSaving ? { ok: false, error: String(error?.message ?? error) } : null);
    });
    return true; // the reply comes later
  });
}
