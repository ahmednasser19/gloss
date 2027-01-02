import type { CapturedItem, Color, Mark } from './types';

export type SaveResult = { ok: true } | { ok: false; error: string };

export interface PageState {
  marks: Mark[];
  color: Color;
  isPaused: boolean;
}

// What pages and the popup may ask the background script, and what it answers.
// Pages cannot read the extension's storage, so they get only what these requests give them.
export interface Requests {
  save: { ask: { items: CapturedItem[] }; answer: SaveResult };
  pageState: { ask: { page: string }; answer: PageState | null };
  mark: { ask: { page: string; mark: Mark }; answer: null };
  unmark: { ask: { page: string; text: string }; answer: null };
  setColor: { ask: { color: Color }; answer: null };
  kindleDates: { ask: object; answer: Record<string, string> };
  setKindleDate: { ask: { asin: string; date: string }; answer: null };
  kindleDone: { ask: { error: string }; answer: { isDaily: boolean } };
  flush: { ask: object; answer: SaveResult };
  retry: { ask: object; answer: SaveResult };
}
export type RequestType = keyof Requests;

export const askBackground = <T extends RequestType>(
  type: T,
  ask: Requests[T]['ask'],
): Promise<Requests[T]['answer']> => chrome.runtime.sendMessage({ ...ask, type });

// What the popup and the background script may ask a page.
export interface PageRequests {
  highlight: { ask: object; answer: { ok: boolean } };
  page: { ask: object; answer: { marks: Mark[]; host: string } };
  jump: { ask: { text: string }; answer: { ok: boolean } };
  refresh: { ask: object; answer: { ok: boolean } };
}

export const askPage = <T extends keyof PageRequests>(
  tabId: number,
  type: T,
  ask: PageRequests[T]['ask'],
): Promise<PageRequests[T]['answer']> =>
  chrome.tabs.sendMessage(tabId, { ...ask, type }, { frameId: 0 });
