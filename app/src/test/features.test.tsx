import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  findPicture,
  isPublicAddress,
  pictureInPage,
} from '../../../supabase/functions/gloss/picture';
import { authorization, createKeys } from '../../../supabase/functions/gloss/vapid';
import { accountStore } from '../lib/account';
import { chooseHighlights, readAnswer } from '../lib/ask';
import { toBackup } from '../lib/exporters';
import { sourceKey } from '../lib/ids';
import { readBackup } from '../lib/importers/backup';
import { addHighlights, clearLibrary, libraryStore } from '../lib/library';
import { findMissingPictures } from '../lib/pictures';
import { toMinutes, toTime } from '../lib/reminders';
import { fitText, wrapText } from '../lib/shareCard';
import { setShelf } from '../lib/shelf';
import { toastStore } from '../lib/toast';
import { book, openApp } from './helpers';

const library = () => libraryStore.state;
const titles = () => library().sources.map(source => source.title);
const signIn = () =>
  accountStore.setState(() => ({
    session: {
      access: 't',
      refresh: 'r',
      exp: Date.now() + 9e6,
      uid: 'u',
      email: 'me@example.com',
    },
  }));

beforeEach(async () => {
  await clearLibrary();
  localStorage.clear();
  accountStore.setState(() => ({}));
  setShelf({ kind: 'all', collection: '' });
  toastStore.setState(() => null);
});

test('volumes of a series stay apart, editions of a book do not', () => {
  const key = (title: string) => sourceKey(book(title));
  expect(key('Saga (Volume 1)')).not.toBe(key('Saga (Volume 2)'));
  expect(key('Naruto (1)')).not.toBe(key('Naruto (2)'));
  expect(key('Dune (Dune Chronicles, Book 1)')).toBe('book:dune (dune chronicles, book 1)');
  expect(key('Emma (Penguin Classics)')).toBe(key('Emma'));
  expect(key('Emma (2003 edition)')).toBe(key('EMMA'));
});

// Opens the library and one of the actions behind a card's three dots.
async function chooseAction(title: string, action: string) {
  const { user } = openApp();
  const button = await screen.findByRole('button', { name: `Actions for ${title}` });
  await user.click(button);
  await user.click(within(button.parentElement as HTMLElement).getByText(action));
  return user;
}

describe('merging', () => {
  test('moves the highlights, follows later imports, and can be undone', async () => {
    const wrong = { source: book('Dune: Kindle', 'Herbert'), text: 'Fear' };
    await addHighlights([wrong, { source: book('Dune'), text: 'Spice' }]);
    const user = await chooseAction('Dune: Kindle', 'Merge with…');
    await user.click(await screen.findByRole('button', { name: 'Dune' }));
    await waitFor(() => expect(titles()).toEqual(['Dune']));
    expect(library().highlights).toHaveLength(2);
    expect(library().sources[0]?.author).toBe('Herbert');

    // The old name keeps leading to the new one, without duplicates.
    await addHighlights([wrong, { ...wrong, text: 'New one' }]);
    expect(titles()).toEqual(['Dune']);
    expect(library().highlights).toHaveLength(3);

    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(titles().sort()).toEqual(['Dune', 'Dune: Kindle']));
    expect(library().sources.find(source => source.title === 'Dune')?.author).toBe('');
  });

  test('a backup made afterwards brings nothing in twice', async () => {
    await addHighlights([{ source: book('Dune'), text: 'Fear' }]);
    const items = readBackup(toBackup(library()));
    expect(await addHighlights(items)).toEqual({ added: 0, merged: 0 });
    expect(items[0]?.id).toBe(library().highlights[0]?.id);
  });
});

test('collections can be chosen and used to filter the library', async () => {
  await addHighlights([
    { source: book('Dune'), text: 'one' },
    { source: book('Emma'), text: 'two' },
  ]);
  const user = await chooseAction('Dune', 'Collections');
  await user.type(screen.getByLabelText('New collection'), 'Sci-fi, Classics');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await user.click(await screen.findByRole('button', { name: 'Sci-fi' }));
  expect(screen.queryByRole('link', { name: /Emma/ })).toBeNull();
  expect(screen.getByRole('link', { name: /Dune/ })).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Everything' }));
  expect(screen.getByRole('link', { name: /Emma/ })).toBeTruthy();
});

describe('pictures', () => {
  const url = 'https://site.example/story';
  const article = { source: { kind: 'article' as const, title: 'Story', url }, text: 'x' };

  test('are asked for once, and only for articles without one', async () => {
    signIn();
    const calls: string[] = [];
    vi.stubGlobal('fetch', async (_address: string, { body }: { body: string }) => {
      calls.push(JSON.parse(body).url);
      return Response.json({ cover: calls.length === 1 ? 'https://site.example/a.jpg' : '' });
    });
    await addHighlights([
      article,
      { source: { ...article.source, title: 'Other', url: `${url}-2` }, text: 'y' },
      { source: book('Dune'), text: 'z' },
    ]);
    await findMissingPictures();
    await findMissingPictures();
    expect(calls).toHaveLength(2);
    expect(library().sources.filter(source => source.cover)).toHaveLength(1);
  });

  test('are read from the page, whatever the order of its attributes', () => {
    const page = `<meta content="/img/a.jpg?w=1&amp;h=2" property="og:image">`;
    expect(pictureInPage(page, url)).toBe('https://site.example/img/a.jpg?w=1&h=2');
    expect(pictureInPage('<meta name="twitter:image" content="javascript:x">', url)).toBe('');
    expect(pictureInPage('<meta property="og:image" content="/seo-logo.jpg">', url)).toBe('');
  });

  test('of Medium articles come from its feed', async () => {
    const asked: string[] = [];
    const feed = `<item><guid>https://medium.com/p/aaaaaaaaaaaa</guid><img src="https://cdn.example/no.png"></item>
      <item><guid>https://medium.com/p/38995b0b3644</guid><img alt="" src="https://cdn.example/yes.png"></item>`;
    const picture = await findPicture(
      'https://medium.com/@sam/a-story-38995b0b3644',
      async page => {
        asked.push(page);
        return new Response(feed);
      },
    );
    expect(asked).toEqual(['https://medium.com/feed/@sam']);
    expect(picture).toBe('https://cdn.example/yes.png');
  });

  test('never make the server open a private address, also not through a redirect', async () => {
    for (const address of [
      'http://127.0.0.1/',
      'http://[::1]/',
      'http://2130706433/',
      'http://localhost/',
      'http://db.internal/',
      'https://site.example:5432/',
      'file:///etc/passwd',
    ]) {
      expect(isPublicAddress(address), address).toBe(false);
    }
    const fetchPage = vi.fn(async () => Response.redirect('http://169.254.169.254/latest'));
    expect(await findPicture(url, fetchPage)).toBe('');
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });
});

describe('sharing as a picture', () => {
  const measure = (text: string) => text.length * 10;

  test('breaks lines between words, and inside a word only when it must', () => {
    expect(wrapText('one two three', 70, measure)).toEqual(['one two', 'three']);
    expect(wrapText('abcdefghij', 40, measure)).toEqual(['abcd', 'efgh', 'ij']);
  });

  test('makes long passages smaller, and cuts only very long ones', () => {
    const measureAt = (size: number) => (text: string) => text.length * size * 0.5;
    expect(fitText('Short.', measureAt).size).toBe(64);
    const long = fitText('word '.repeat(3000), measureAt);
    expect(long.size).toBe(32);
    expect(long.lines.at(-1)).toMatch(/…$/);
  });
});

test('reminder times are kept as minutes', () => {
  expect(toMinutes('20:30')).toBe(1230);
  expect(toTime(1230)).toBe('20:30');
  expect(toTime(toMinutes('00:05'))).toBe('00:05');
});

test('reminders carry a valid signature', async () => {
  const keys = await createKeys();
  const header = await authorization('https://push.example/abc', 'https://gloss.example', keys);
  const [, token = '', key = ''] = header.match(/^vapid t=(.+), k=(.+)$/) ?? [];
  const bytes = (text: string) => Uint8Array.from(Buffer.from(text, 'base64url'));
  const [head = '', claims = '', signature = ''] = token.split('.');
  expect(JSON.parse(Buffer.from(claims, 'base64url').toString()).aud).toBe('https://push.example');
  const algorithm = { name: 'ECDSA', namedCurve: 'P-256' };
  const publicKey = await crypto.subtle.importKey('raw', bytes(key), algorithm, false, ['verify']);
  const isValid = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    publicKey,
    bytes(signature),
    new TextEncoder().encode(`${head}.${claims}`),
  );
  expect(isValid).toBe(true);
});

describe('asking', () => {
  test('numbers the cited highlights from 1 and drops wrong numbers', async () => {
    await addHighlights(['a', 'b', 'c'].map(text => ({ source: book('Dune'), text })));
    const sent = library().highlights;
    const { text, cited } = readAnswer('Yes [3]. Also [1, 3] and [99].', sent);
    expect(text).toBe('Yes [1]. Also [2, 1] and.');
    expect(cited).toEqual([sent[2], sent[0]]);
  });

  test('sends the closest highlights of a large library', async () => {
    const items = Array.from({ length: 450 }, (_, i) => ({ source: book('Dune'), text: `t ${i}` }));
    await addHighlights([
      { source: book('Habits'), text: 'Small habits', created_at: 1 },
      ...items,
    ]);
    const chosen = chooseHighlights(library(), 'What about habits?');
    expect(chosen).toHaveLength(400);
    expect(chosen[0]?.text).toBe('Small habits');
  });

  test('shows the answer with the highlights it used', async () => {
    signIn();
    await addHighlights([{ source: book('Dune'), text: 'Fear is the mind-killer' }]);
    vi.stubGlobal('fetch', async () => Response.json({ answer: 'Fear is bad [1].' }));
    const { user } = openApp('/ask');
    await user.type(await screen.findByLabelText('Your question'), 'What about fear?');
    await user.click(screen.getByRole('button', { name: 'Ask' }));
    expect(await screen.findByText('Fear is bad [1].')).toBeTruthy();
    expect(screen.getByText('Fear is the mind-killer')).toBeTruthy();
  });
});
