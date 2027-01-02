import { askBackground, type SaveResult } from '../messages';
import { type Book, readBooks, readHighlights, wait } from './notebook';

const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;

interface ImportOptions {
  site?: string; // see notebook.ts
  isEverything?: boolean; // or else only books with new highlights
  onBook?: (title: string, index: number, total: number) => void;
}

// Brings Kindle highlights into Gloss, and returns a sentence about how it went.
export async function importBooks({ site, isEverything = false, onBook }: ImportOptions = {}) {
  const importedDates = await askBackground('kindleDates', {});
  if (!importedDates) throw new Error('Gloss could not start. Reload this page and try again.');
  const books = await readBooks(site);
  if (!books.length) {
    throw new Error(
      'No books with highlights were found here. Check that you are signed in to the right Amazon account.',
    );
  }

  const isNew = ({ asin, date }: Book) => !date || importedDates[asin] !== date;
  const wanted = isEverything ? books : books.filter(isNew);
  let count = 0;
  let hidden = 0;
  let result: SaveResult = { ok: true };
  for (const [index, book] of wanted.entries()) {
    onBook?.(book.title, index, wanted.length);
    const found = await readHighlights(book, site);
    count += found.items.length;
    hidden += found.hidden;
    if (found.items.length) result = await askBackground('save', { items: found.items });
    await askBackground('setKindleDate', { asin: book.asin, date: dateToRemember(book.date) });
    await wait(250);
  }
  return summary(count, wanted.length, hidden, result);
}

// A highlight made later today carries the same date, so recent books are read again next time.
function dateToRemember(date: string) {
  const age = Date.now() - Date.parse(date.replace(/^\w+,?\s+(?=\w+ \d)/, ''));
  return age >= TWO_DAYS ? date : '';
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function summary(count: number, books: number, hidden: number, result: SaveResult) {
  const parts = [
    books
      ? `Done. Read ${plural(count, 'highlight')} from ${plural(books, 'book')}.`
      : 'You are up to date.',
  ];
  if (hidden) parts.push(`Amazon hides ${hidden} because the publisher limits copying.`);
  if (!result.ok) {
    parts.push(
      result.error === 'not-connected'
        ? 'They are waiting in the extension. Connect it to Gloss to finish.'
        : 'They will be sent when the connection is back.',
    );
  }
  return parts.join(' ');
}
