import { readFileSync } from 'node:fs';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  findArticle,
  titleInAddress,
  titleInPage,
} from '../../../supabase/functions/gloss/article';
import { findByPassage } from '../../../supabase/functions/gloss/feeds';
import { markTitle, readKindleQuote, saveFromPhone } from '../../../supabase/functions/gloss/save';
import { shortcutFile } from '../../scripts/makeShortcut';
import { CONFIG } from '../config';
import { accountStore } from '../lib/account';
import { openApp } from './helpers';

describe('the shortcut file', () => {
  const page = new DOMParser().parseFromString(shortcutFile, 'text/xml');
  const strings = [...page.querySelectorAll('string')].map(node => node.textContent);

  test('is valid and up to date (if not: npm run shortcut)', () => {
    expect(page.querySelector('parsererror')).toBeNull();
    const saved = readFileSync('public/save-to-gloss.shortcut', 'utf8').replaceAll('\r\n', '\n');
    expect(saved).toBe(shortcutFile);
  });

  test('sends to this project, and holds no key or code', () => {
    expect(strings).toContain(`${CONFIG.url}/functions/v1/gloss`);
    expect(shortcutFile).not.toContain(CONFIG.key);
    expect(shortcutFile).not.toMatch(/[0-9a-f]{48}/);
  });

  test('only uses results of steps that exist, and closes every If', () => {
    const valuesOf = (key: string) =>
      [...page.querySelectorAll('key')]
        .filter(node => node.textContent === key)
        .map(node => node.nextElementSibling?.textContent);
    const made = valuesOf('UUID');
    expect(new Set(made).size).toBe(made.length);
    for (const used of valuesOf('OutputUUID')) expect(made).toContain(used);
    const modes = valuesOf('WFControlFlowMode');
    expect(modes.filter(mode => mode === '0')).toHaveLength(3);
    expect(modes.filter(mode => mode === '2')).toHaveLength(3);
  });
});

describe('saving from the phone', () => {
  const link = 'https://www.newyorker.com/magazine/a-story';
  const article = { title: 'A Story', link, isExact: true };
  function server(reply: { data: unknown; isOk: boolean } = { data: 1, isOk: true }) {
    return {
      run: vi.fn(async (_name: string, _fields: Record<string, unknown>) => reply),
      findArticle: vi.fn(async (_address: string) => article),
      findByPassage: vi.fn(async (_passage: string): Promise<typeof article | null> => null),
    };
  }
  const saved = ({ run }: ReturnType<typeof server>) => run.mock.lastCall?.[1];

  test('passes a picture on as it is, without spaces around the code', async () => {
    const target = server();
    const body = { code: ' abc\n', text: 'Image', link: `${link}`, pictureText: 'Words' };
    expect(await saveFromPhone(body, target)).toBe('Saved ✓');
    expect(saved(target)).toMatchObject({ p_code: 'abc', p_url: link, p_image_text: 'Words' });
  });

  test('looks up the title of a link, shared or pasted as the answer', async () => {
    for (const extra of [{ link }, { title: ` ${link} ` }, { text: `A passage. ${link}` }]) {
      const target = server();
      await saveFromPhone({ code: 'abc', text: 'A passage.', ...extra }, target);
      expect(saved(target)).toMatchObject({
        p_text: 'A passage.',
        p_url: link,
        p_title: 'A Story',
      });
    }
  });

  test('finds the article when an app shares only text', async () => {
    const target = server();
    // The iPhone made a picture of the text, and misread it.
    const body = { code: 'abc', text: 'OpenAI grew.', pictureText: 'OpenAl grew.' };
    expect(await saveFromPhone(body, target)).toMatch(/Quick notes/);
    target.findByPassage.mockResolvedValue(article);
    expect(await saveFromPhone(body, target)).toBe('Saved ✓');
    expect(saved(target)).toMatchObject({
      p_text: 'OpenAI grew.',
      p_url: link,
      p_title: 'A Story',
      p_image_text: '',
    });
  });

  test('puts back the title of a Medium picture when its dash was misread', () => {
    const passage = ['Muhammad', 'Most Dockerfiles start', 'as a copy. The app works.'];
    const end = ['How to write a Secure Dockerfile for a Python App inat', 'Passes Review'];
    const picture = [...passage, ...end, 'medium.com/@msbj'].join('\n');
    const title = 'How to Write a Secure Dockerfile for a Python App That Passes Review';
    const known = markTitle(picture, { title, link, isExact: true });
    expect(known).toBe([...passage, `— ${title}`, 'medium.com/@msbj'].join('\n'));
    const guess = 'Secure dockerfile python app best practices';
    const guessed = markTitle(picture, { title: guess, link, isExact: false });
    expect(guessed).toBe([...passage, `— ${end.join(' ')}`, 'medium.com/@msbj'].join('\n'));
    expect(markTitle('Only words', { title, link, isExact: true })).toBe('Only words');
  });

  test('keeps a name that was typed', async () => {
    const target = server();
    await saveFromPhone({ code: 'abc', text: 'Fear', title: 'Dune' }, target);
    expect(saved(target)).toMatchObject({ p_title: 'Dune', p_url: '' });
  });

  test('asks for the passage when a whole article was shared', async () => {
    for (const text of [link, `A Story ${link}`, `A Story | The New Yorker\n${link}`]) {
      const target = server();
      expect(await saveFromPhone({ code: 'abc', text, link }, target)).toMatch(/only a link/);
      expect(target.run).toHaveBeenCalledTimes(1); // only checked the code
    }
    expect(shortcutFile).toContain('<string>only a link</string>');
  });

  test('never opens a page for somebody without a valid code', async () => {
    const target = server({ data: { code: '28000' }, isOk: false });
    const body = { code: 'bad', text: 'Hi', link };
    expect(await saveFromPhone(body, target)).toMatch(/no longer works/);
    expect(target.findArticle).not.toHaveBeenCalled();
  });

  test('saves a quote from the Kindle app under its book', async () => {
    const quote = '“Fear is the mind-killer.” (from "Dune" by Frank Herbert)';
    const text = `${quote}\n\nStart reading it for free: https://a.co/abc`;
    const target = server();
    await saveFromPhone({ code: 'abc', text, link: 'https://a.co/abc' }, target);
    expect(saved(target)?.p_items).toEqual([
      {
        text: 'Fear is the mind-killer.',
        live: true,
        source: { kind: 'book', title: 'Dune', author: 'Frank Herbert' },
      },
    ]);
    expect(readKindleQuote(quote)).toBeNull();
  });

  test('says in plain words what went wrong', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const answer = (data: unknown, isOk = false) =>
      saveFromPhone({ code: 'abc', text: 'Hi' }, server({ data, isOk }));
    expect(await answer(0, true)).toMatch(/select some text/);
    expect(await answer({ code: '22023' })).toMatch(/only a link/);
    expect(await answer({ code: 'XX000' })).toMatch(/server had a problem/);
    expect(await saveFromPhone({}, server())).toMatch(/code is missing/);
  });
});

describe('finding an article', () => {
  const pages = (answers: Record<string, () => Response>) => async (url: string) =>
    answers[url]?.() ?? new Response('', { status: 404 });
  const moveTo = (location: string) => () =>
    new Response('', { status: 302, headers: { location } });

  test('Substack: follows the shared link and drops what sharing added', async () => {
    const post = 'https://name.substack.com/p/a-post';
    const shared = 'https://open.substack.com/pub/name/p/a-post?r=1';
    const fetchPage = pages({
      [shared]: moveTo(`${post}?r=1`),
      [`${post}?r=1`]: () =>
        new Response(`<title>A Post</title><link rel="canonical" href="${post}" />`),
    });
    expect(await findArticle(shared, fetchPage)).toEqual({
      title: 'A Post',
      link: post,
      isExact: true,
    });
  });

  test('Reddit: reads the title that it offers for embedding', async () => {
    const post = 'https://www.reddit.com/r/books/comments/1/my_favourite_book/';
    const shared = 'https://www.reddit.com/r/books/s/AbC';
    const about = `https://www.reddit.com/oembed?url=${encodeURIComponent(post)}`;
    const refuse = () => new Response('', { status: 403 });
    const moves = { [shared]: moveTo(`${post}?share_id=1`), [`${post}?share_id=1`]: refuse };
    const answer = () => Response.json({ title: 'My favourite book?' });
    expect(await findArticle(shared, pages({ ...moves, [about]: answer }))).toEqual({
      title: 'My favourite book?',
      link: post,
      isExact: true,
    });
    expect((await findArticle(shared, pages(moves))).title).toBe('My favourite book');
  });

  test('Medium: uses the feed, or else the words in the address', async () => {
    const address = 'https://medium.com/@me/on-reading-well-0123456789ab';
    const feed = '<item><title><![CDATA[On Reading Well!]]></title><guid>x/p/0123456789ab</guid>';
    const fetchPage = pages({ 'https://medium.com/feed/@me': () => new Response(feed) });
    expect((await findArticle(address, fetchPage)).title).toBe('On Reading Well!');
    expect((await findArticle(address, pages({}))).title).toBe('On reading well');
    expect(titleInAddress('https://a.test/about')).toBe('');
  });

  test('New Yorker: finds the article that has the passage in it', async () => {
    const item = (name: string) =>
      `<item><title>${name}</title><link>https://ny.test/${name}</link><description>Burry</description></item>`;
    const passage = 'When Burry launched his Substack, Nvidia had just become the “first” company';
    const fetchPage = pages({
      'https://www.newyorker.com/feed/magazine/rss': () => new Response(item('One') + item('Two')),
      'https://ny.test/One': () => new Response('Burry is only mentioned here.'),
      'https://ny.test/Two': () =>
        new Response(`<p>${passage.replace('Substack', '<a href="x">Substack</a>')}</p>`),
    });
    const found = { title: 'Two', link: 'https://ny.test/Two', isExact: true };
    expect(await findByPassage(passage, fetchPage)).toEqual(found);
    expect(await findByPassage(`Burry ${'other words '.repeat(9)}`, fetchPage)).toBeNull();
  });

  test('reads the title of a page', () => {
    const page = `<title>x</title><meta property="og:title" content="Burry&#x27;s Bet &amp; more">`;
    expect(titleInPage(page)).toBe("Burry's Bet & more");
    expect(titleInPage('<title data-a="1"> Only this </title>')).toBe('Only this');
  });
});

describe('setting it up', () => {
  const link = 'https://www.icloud.com/shortcuts/abc';
  const before = CONFIG.shortcut;
  let codes: object[] = [];

  beforeEach(() => {
    codes = [];
    accountStore.setState(() => ({
      session: { access: 't', refresh: 'r', exp: Date.now() + 9e6, uid: 'u', email: 'me@x.test' },
    }));
    vi.stubGlobal('fetch', async (_address: string, options: RequestInit = {}) => {
      if (options.method !== 'POST') return Response.json(codes);
      const { code_hash, label } = JSON.parse(String(options.body));
      const created_at = new Date().toISOString();
      codes = [{ code_hash, label, created_at, last_used_at: null }, ...codes];
      return new Response(null, { status: 201 });
    });
  });
  afterEach(() => {
    CONFIG.shortcut = before;
    accountStore.setState(() => ({}));
  });

  test('takes a code and a link, and shows when the first save arrives', async () => {
    CONFIG.shortcut = link;
    const { user } = openApp('/settings');
    await user.click(await screen.findByRole('button', { name: 'Set up the shortcut' }));
    const add = await screen.findByRole('link', { name: 'Copy code and add shortcut' });
    await user.click(add);
    expect(await navigator.clipboard.readText()).toMatch(/^[0-9a-f]{48}$/);
    expect(add.getAttribute('href')).toBe(link);
    expect(screen.getByText('Waiting for your first save…')).toBeTruthy();

    codes = codes.map(code => ({ ...code, last_used_at: new Date().toISOString() }));
    await waitFor(() => expect(screen.getByText('It works ✓')).toBeTruthy(), { timeout: 4800 });
    expect(screen.getByText(/^Last save:/)).toBeTruthy();
  });

  test('explains how to build it by hand while there is no link', async () => {
    CONFIG.shortcut = '';
    const { user } = openApp('/settings');
    await user.click(await screen.findByRole('button', { name: 'Set up the shortcut' }));
    expect(await screen.findByText('p_code (shown only once)')).toBeTruthy();
  });
});
