import type { NewHighlight } from '../../types';
import { clean } from '../text';
import { parseDate, readableAuthors } from './shared';

// Kindle's "My Clippings.txt". The words depend on the Kindle's language.
const BOOKMARK = /bookmark|marcador|signet|lesezeichen|segnalibro/i;
const NOTE = /\bnote\b|\bnota\b|\bnotiz\b|ملاحظة/i;

interface Entry {
  item: NewHighlight & { text: string };
  isNote: boolean;
  from: number;
  to: number;
}

export function readClippings(text: string) {
  const entries = text
    .split(/^={6,}\s*$/m)
    .map(readEntry)
    .filter(entry => entry !== null);
  const highlights = keepLongest(entries.filter(entry => !entry.isNote));

  for (const entry of entries.filter(other => other.isNote)) {
    const { item, from } = entry;
    const match = highlights.find(
      h => from && isSameBook(h.item, item) && h.from <= from && from <= h.to,
    );
    if (match) match.item.note = [match.item.note, item.text].filter(Boolean).join('\n');
    else highlights.push({ ...entry, item: { ...item, text: '', note: item.text } });
  }
  return highlights.map(h => h.item);
}

function readEntry(block: string): Entry | null {
  const lines = block.replace(/\r/g, '').trim().split('\n');
  if (lines.length < 2) return null;
  const [heading, details, ...body] = lines;
  const text = clean(body.join('\n'));
  if (!text || BOOKMARK.test(details)) return null;

  const { from, to } = readRange(details);
  return {
    isNote: NOTE.test(details),
    from,
    to,
    item: {
      source: readBook(clean(heading)),
      text,
      location: from ? String(from) : '',
      created_at: parseDate(
        details
          .split('|')
          .at(-1)
          ?.replace(/^.*?\bon\b\s+\w+,\s*/, ''),
      ),
    },
  };
}

// "Title (Author)"
function readBook(heading: string): NewHighlight['source'] {
  const [, title = heading, author = ''] =
    heading.match(/^(.*)\s\(((?:[^()]|\([^()]*\))*)\)$/) || [];
  return { kind: 'book', title, author: readableAuthors(author) };
}

// The last range before the date. Older Kindles shorten its end: "1406-07" means 1406 to 1407.
function readRange(details: string) {
  const place = details.split('|').slice(0, -1).join('|');
  const [, start = '0', end = start] = [...place.matchAll(/(\d+)(?:-(\d+))?/g)].pop() || [];
  const isShortened = Number(end) < Number(start) && end.length < start.length;
  return {
    from: Number(start),
    to: Number(isShortened ? start.slice(0, -end.length) + end : end),
  };
}

const isSameBook = (a: NewHighlight, b: NewHighlight) => a.source.title === b.source.title;

// Kindle logs a new entry each time you adjust a highlight. Keep the longest.
function keepLongest(entries: Entry[]) {
  const kept: Entry[] = [];
  for (const entry of entries) {
    const { text } = entry.item;
    const index = kept.findIndex(
      other =>
        isSameBook(other.item, entry.item) &&
        other.from <= entry.to &&
        entry.from <= other.to &&
        (other.item.text.includes(text) || text.includes(other.item.text)),
    );
    if (index < 0) kept.push(entry);
    else if (text.length >= kept[index].item.text.length) kept[index] = entry;
  }
  return kept;
}
