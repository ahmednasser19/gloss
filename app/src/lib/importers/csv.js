import { parseTags, safeUrl } from '../text.js';
import { parseDate } from './shared.js';

// Column names we understand, starting with Readwise's.
const COLUMNS = {
  text: ['highlight', 'text', 'quote'],
  title: ['book title', 'title', 'source'],
  author: ['book author', 'author'],
  amazonId: ['amazon book id'],
  note: ['note', 'notes'],
  color: ['color', 'colour'],
  tags: ['tags'],
  location: ['location'],
  date: ['highlighted at', 'date'],
  url: ['url', 'source url'],
};

export function readCsv(text) {
  const [header = [], ...rows] = parseRows(text);
  const names = header.map(name => name.trim().toLowerCase());
  const indexes = Object.entries(COLUMNS).map(([field, options]) => [
    field,
    names.findIndex(name => options.includes(name)),
  ]);
  if (indexes[0][1] < 0) throw new Error('No “Highlight” or “Text” column found in this CSV.');

  return rows
    .map(row => Object.fromEntries(indexes.map(([field, index]) => [field, row[index] || ''])))
    .filter(record => record.text)
    .map(toItem);
}

function toItem(record) {
  const isBook = Boolean(record.amazonId) || !record.url;
  return {
    source: {
      kind: isBook ? 'book' : 'article',
      title: record.title || 'Imported highlights',
      author: record.author,
      url: isBook ? '' : safeUrl(record.url),
    },
    text: record.text,
    note: record.note,
    color: record.color.toLowerCase(),
    location: record.location,
    tags: parseTags(record.tags),
    created_at: parseDate(record.date),
  };
}

// Handles quoted cells, which may contain commas, line breaks and doubled quotes.
function parseRows(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let isQuoted = false;

  const endCell = () => {
    row.push(cell);
    cell = '';
  };
  const endRow = () => {
    endCell();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (isQuoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else isQuoted = false;
    } else if (char === '"') isQuoted = true;
    else if (char === ',') endCell();
    else if (char === '\n') endRow();
    else if (char !== '\r') cell += char;
  }
  if (cell || row.length) endRow();
  return rows;
}
