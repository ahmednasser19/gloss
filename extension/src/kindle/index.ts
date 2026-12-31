import { createElement } from '../dom';
import { askBackground, type SaveResult } from '../messages';
import { type Book, readBooks, readHighlights, wait } from './notebook';

const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;

const STYLE = `
  div {
    position: fixed; right: 22px; bottom: 22px; z-index: 99999; width: 290px; padding: 14px 16px;
    background: #20232e; color: #fff; border-radius: 14px; box-shadow: 0 8px 30px #0004;
    font: 500 15px/1.45 system-ui, "Segoe UI", sans-serif;
  }
  button {
    width: 100%; margin-top: 10px; padding: 9px 14px; border: 0; border-radius: 9px;
    background: #a9b6ff; color: #161a33; font: inherit; font-weight: 650; cursor: pointer;
  }
  button.quiet { margin-top: 4px; padding: 4px; background: none; color: #c9cddb; font-weight: 500; }
  button:disabled { opacity: 0.55; cursor: default; }
  progress { display: block; width: 100%; height: 6px; margin-top: 10px; accent-color: #ffd83d; }
  [hidden] { display: none; }
`;

function start() {
  const status = createElement('span', { role: 'status' });
  const progress = createElement('progress', { hidden: true, value: 0 });
  const newOnly = createElement('button', { onclick: () => run(false) }, 'Import new highlights');
  const everything = createElement(
    'button',
    { className: 'quiet', onclick: () => run(true) },
    'Import everything again',
  );
  const say = (text: string) => {
    status.textContent = text;
  };
  say('Bring your Kindle highlights into Gloss.');

  const host = document.createElement('gloss-kindle');
  host
    .attachShadow({ mode: 'closed' })
    .append(
      createElement('style', { textContent: STYLE }),
      createElement('div', {}, status, progress, newOnly, everything),
    );
  document.documentElement.append(host);

  async function run(isEverything: boolean) {
    newOnly.disabled = everything.disabled = true;
    progress.hidden = false;
    progress.value = 0;
    try {
      say('Looking through your library…');
      say(await importBooks(isEverything, say, progress));
    } catch (error) {
      say(error instanceof Error ? error.message : 'Something went wrong. Try again.');
    }
    newOnly.disabled = everything.disabled = false;
  }
}

async function importBooks(
  isEverything: boolean,
  say: (text: string) => void,
  progress: HTMLProgressElement,
) {
  const importedDates = await askBackground('kindleDates', {});
  if (!importedDates) throw new Error('Gloss could not start. Reload this page and try again.');
  const books = await readBooks();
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
    say(`${index + 1} of ${wanted.length}: ${book.title.slice(0, 70)}`);
    const found = await readHighlights(book);
    count += found.items.length;
    hidden += found.hidden;
    if (found.items.length) result = await askBackground('save', { items: found.items });
    await askBackground('setKindleDate', { asin: book.asin, date: dateToRemember(book.date) });
    progress.value = (index + 1) / wanted.length;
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

if (location.pathname.startsWith('/notebook')) start();
