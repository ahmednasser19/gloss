import { afterEach, expect, test, vi } from 'vitest';
import { readBooks, readHighlights } from '../kindle/notebook';

const requests: string[] = [];
const answerWith = (pages: string[]) =>
  vi.stubGlobal('fetch', async (address: string) => {
    requests.push(address);
    return new Response(pages.shift() ?? '');
  });
afterEach(() => {
  requests.length = 0;
});

const book = (id: string, title: string) => `
  <div class="kp-notebook-library-each-book" id="${id}"><img src="https://m.a/x._SY160.jpg">
  <h2>${title}</h2><p class="kp-notebook-searchable">By: Frank Herbert</p>
  <input id="kp-notebook-annotated-date-${id}" value="Monday January 1, 2024"></div>`;

test('books are read from every page of the library', async () => {
  answerWith([
    `${book('B1', 'Dune')}<input class="kp-notebook-library-next-page-start" value="a+b=">`,
    book('B2', 'Dune Messiah'),
  ]);
  const books = await readBooks();
  expect(books.map(({ title }) => title)).toEqual(['Dune', 'Dune Messiah']);
  expect(books[0]).toEqual({
    asin: 'B1',
    title: 'Dune',
    author: 'Frank Herbert',
    cover: 'https://m.a/x._SY400.jpg',
    date: 'Monday January 1, 2024',
  });
  expect(requests).toEqual(['/notebook', '/notebook?library=list&token=a+b=']);
});

test('highlights keep their note, colour and location, and hidden ones are counted', async () => {
  answerWith([
    `<div class="a-row a-spacing-base"><input id="kp-annotation-location" value="12">
       <div class="kp-notebook-highlight kp-notebook-highlight-blue"><span id="highlight">Fear</span></div>
       <span id="note">one<br>two</span></div>
     <div class="a-row a-spacing-base"><div class="kp-notebook-highlight"></div></div>`,
  ]);
  const { items, hidden } = await readHighlights({
    asin: 'B1',
    title: 'Dune',
    author: '',
    cover: '',
    date: '',
  });
  expect(hidden).toBe(1);
  expect(items).toEqual([
    expect.objectContaining({ text: 'Fear', note: 'one\ntwo', color: 'blue', location: '12' }),
  ]);
});

test('outside the Kindle page, requests go to the full address', async () => {
  answerWith([book('B1', 'Dune')]);
  await readBooks('https://lesen.amazon.de');
  expect(requests).toEqual(['https://lesen.amazon.de/notebook']);
});
