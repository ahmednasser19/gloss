import type { CapturedItem, Color } from '../types';

// Reads your own Kindle notebook, page by page, with the sign-in this browser already has.
// site: the address of the Kindle site. Empty on that site itself.

const MAX_TRIES = 4;
const PAUSE = 250; // milliseconds between pages, to go easy on Amazon

export interface Book {
  asin: string;
  title: string;
  author: string;
  cover: string;
  date: string; // when it was last highlighted, in words
}

export const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const textOf = (parent: ParentNode, selector: string) =>
  parent.querySelector(selector)?.textContent?.trim() ?? '';
const readValue = (parent: ParentNode, selector: string) =>
  parent.querySelector(selector)?.getAttribute('value') ?? '';

async function loadPage(site: string, query: string): Promise<Document> {
  for (let tries = 1; ; tries++) {
    const response = await fetch(`${site}/notebook${query}`, { credentials: 'include' });
    if (response.redirected && /signin|\/ap\//.test(response.url)) {
      throw new Error('Amazon asked you to sign in again. Sign in, then try once more.');
    }
    if (response.ok) {
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (page.querySelector('input[type=password], #captchacharacters')) {
        throw new Error('Amazon wants to check it is you. Reload this page, then try again.');
      }
      return page;
    }
    if (tries >= MAX_TRIES) {
      throw new Error(`Amazon could not load the notebook (${response.status}). Try again later.`);
    }
    await wait(750 * 2 ** tries);
  }
}

export async function readBooks(site = ''): Promise<Book[]> {
  const books = new Map<string, Book>();
  const seen = new Set<string>();
  let token = '';
  do {
    seen.add(token);
    const page = await loadPage(site, token ? `?library=list&token=${token}` : '');
    for (const element of page.querySelectorAll('.kp-notebook-library-each-book')) {
      books.set(element.id, readBook(element));
    }
    token = readValue(page, '.kp-notebook-library-next-page-start');
  } while (token && !seen.has(token));
  return [...books.values()];
}

const readBook = (element: Element): Book => ({
  asin: element.id,
  title: textOf(element, 'h2') || element.id,
  author: textOf(element, 'p.kp-notebook-searchable').replace(/^[^:]*:\s*/, ''),
  cover: (element.querySelector('img')?.src ?? '').replace(/\._S[XY]\d+\./, '._SY400.'),
  date: readValue(element, '[id^="kp-notebook-annotated-date"]'),
});

// hidden: how many highlights Amazon holds back because the publisher limits copying.
export async function readHighlights({ asin, title, author, cover }: Book, site = '') {
  const source = { kind: 'book' as const, title, author, cover };
  const items: CapturedItem[] = [];
  const seen = new Set<string>();
  let hidden = 0;
  let token = '';
  let limitState = '';
  do {
    seen.add(token);
    // Amazon's tokens go back exactly as they came.
    const page = await loadPage(
      site,
      `?asin=${encodeURIComponent(asin)}&contentLimitState=${limitState}&token=${token}`,
    );
    for (const row of page.querySelectorAll('.a-row.a-spacing-base')) {
      const text = textOf(row, '#highlight');
      const note = readNote(row);
      if (text || note) {
        const location = readValue(row, '#kp-annotation-location');
        items.push({ source, text, note, color: readColor(row), location });
      } else if (row.querySelector('.kp-notebook-highlight')) hidden++;
    }
    token = readValue(page, '.kp-notebook-annotations-next-page-start');
    limitState = readValue(page, '.kp-notebook-content-limit-state');
    if (token) await wait(PAUSE);
  } while (token && !seen.has(token));
  return { items, hidden };
}

function readNote(row: Element) {
  const note = row.querySelector('#note');
  for (const lineBreak of note?.querySelectorAll('br') ?? []) lineBreak.replaceWith('\n');
  return note?.textContent?.trim() ?? '';
}

function readColor(row: Element) {
  const classes = row.querySelector('.kp-notebook-highlight')?.className ?? '';
  const [, color = 'yellow'] =
    classes.match(/kp-notebook-highlight-(yellow|pink|blue|orange)/) ?? [];
  return color as Color;
}
