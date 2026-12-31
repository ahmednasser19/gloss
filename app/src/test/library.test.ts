import { beforeEach, expect, test } from 'vitest';
import { toBackup } from '../lib/exporters';
import { readBackup } from '../lib/importers/backup';
import { readClippings } from '../lib/importers/clippings';
import { readCsv } from '../lib/importers/csv';
import { readHtml } from '../lib/importers/html';
import { addHighlights, clearLibrary, editSource, libraryStore } from '../lib/library';
import { clean, siteName } from '../lib/text';
import type { NewSource } from '../types';
import { book } from './helpers';

const library = () => libraryStore.state;
beforeEach(clearLibrary);

test('ids match the ones made before and in setup.sql', async () => {
  const source: NewSource = {
    kind: 'article',
    title: 'Art',
    url: 'https://www.ex.com/a?utm_source=x',
  };
  await addHighlights([{ source, text: 'Second' }]);
  expect(library().sources[0]?.id).toBe('9094269d-233a-21dd-aa16-bc8cfd94ba89');
});

test('importing twice adds nothing the second time', async () => {
  const items = [{ source: book('Dune'), text: 'Fear' }];
  expect(await addHighlights(items)).toEqual({ added: 1, merged: 0 });
  expect(await addHighlights(items)).toEqual({ added: 0, merged: 0 });
});

test('adding a passage again by hand keeps both notes and all tags', async () => {
  const item = { source: book('Dune'), text: 'Fear', note: 'first', tags: ['a'] };
  await addHighlights([item]);
  await addHighlights([{ ...item, note: 'second', tags: ['b'] }], { live: true });
  expect(library().highlights[0]).toMatchObject({ note: 'first\nsecond', tags: ['a', 'b'] });
});

test('a backup of a renamed book does not make a second copy', async () => {
  await addHighlights([{ source: book('Dune'), text: 'Fear' }]);
  await editSource(library().sources[0]?.id ?? '', { title: 'Renamed' });
  const { added } = await addHighlights(readBackup(toBackup(library())));
  expect(added).toBe(0);
  expect(library().sources).toHaveLength(1);
});

test('a backup keeps only values the database accepts', () => {
  const [item] = readBackup(
    JSON.stringify([
      {
        source: { title: 7, kind: 'podcast', url: 'javascript:alert(1)' },
        text: 'a',
        note: { bad: true },
        tags: 'x',
        created_at: '2024-01-01T00:00:00Z',
      },
    ]),
  );
  expect(item).toMatchObject({ note: '', tags: [], created_at: Date.UTC(2024, 0, 1) });
  expect(item?.source).toMatchObject({ title: '7', kind: 'article', url: '' });
});

test('cut emoji and null characters are removed', () => {
  expect(clean('a\ud83d\u0000b 😀')).toBe('ab 😀');
});

const clipping = (kind: string, place: string, text: string) =>
  `Dune (Herbert, Frank)\n- Your ${kind} | ${place} | Added on Monday, January 1, 2024 10:00:00 AM\n\n${text}\n==========\n`;

test('Kindle notes join their highlight, also with shortened ranges', () => {
  const items = readClippings(
    clipping('Highlight', 'Loc. 1406-07', 'Fear') + clipping('Note', 'Loc. 1407', 'My note'),
  );
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({ text: 'Fear', note: 'My note', location: '1406' });
  expect(items[0]?.source).toEqual({ kind: 'book', title: 'Dune', author: 'Frank Herbert' });
});

test('Kindle keeps the longest version of an adjusted highlight', () => {
  const items = readClippings(
    clipping('Highlight', 'Loc. 10-12', 'Fear is') +
      clipping('Highlight', 'Loc. 10-13', 'Fear is the mind-killer'),
  );
  expect(items.map(item => item.text)).toEqual(['Fear is the mind-killer']);
});

test('Kindle app notebooks', () => {
  const [item] = readHtml(
    `<div class="bookTitle">Dune</div><div class="authors">Herbert, Frank</div>
     <div class="noteHeading">Highlight (<span class="highlight_pink">pink</span>) - Location 12</div>
     <div class="noteText">Fear</div>
     <div class="noteHeading">Note - Location 12</div><div class="noteText">Mine</div>`,
  );
  expect(item).toMatchObject({ text: 'Fear', note: 'Mine', color: 'pink', location: '12' });
});

test('Readwise CSV with quotes, commas and line breaks', () => {
  const [item] = readCsv(
    'Highlight,Book Title,Amazon Book ID,Tags\r\n"Say ""hi"",\nthen go",Dune,X1,"a, b"\r\n',
  );
  expect(item).toMatchObject({ text: 'Say "hi",\nthen go', tags: ['a', 'b'] });
  expect(item?.source.kind).toBe('book');
});

test('Medium articles are called Medium, also on a publication’s own address', () => {
  expect(siteName('https://medium.com/@sam/a-story-38995b0b3644')).toBe('Medium');
  expect(siteName('https://sam.medium.com/a-story-38995b0b3644?source=x')).toBe('Medium');
  expect(siteName('https://levelup.gitconnected.com/a-story-a14606b77c30')).toBe('Medium');
  expect(siteName('https://www.nytimes.com/2026/12/31/world/a-story.html')).toBe('nytimes.com');
  expect(siteName('https://notmedium.com/a')).toBe('notmedium.com');
  expect(siteName('')).toBe('');
});
