import { beforeEach, expect, test, vi } from 'vitest';
import { installFakeChrome } from './fakeChrome';

const conn = { u: 'https://x.supabase.co', k: 'key', c: 'code' };
const onSite = (origin: string) => ({ origin, tab: { id: 1 } });
const item = (text: string) => ({ text, source: { kind: 'article', title: 'T' } });
const mark = (text: string) => ({ text, color: 'pink', note: '', at: 1, before: '', after: '' });

let saved: string[];
beforeEach(() => {
  vi.resetModules();
  saved = [];
  vi.stubGlobal('fetch', async (_: string, { body }: { body: string }) => {
    const texts: string[] = JSON.parse(body).p_items.map((sent: { text: string }) => sent.text);
    if (texts.includes('BAD')) return Response.json({ code: '22P02' }, { status: 400 });
    saved.push(...texts);
    return Response.json(texts.length);
  });
});

async function startBackground(stored = {}) {
  const fake = installFakeChrome(stored);
  await import('../background/index');
  return fake;
}

test('scripts in web pages cannot read the storage', async () => {
  const { setAccessLevel } = await startBackground();
  expect(setAccessLevel).toHaveBeenCalledWith({ accessLevel: 'TRUSTED_CONTEXTS' });
});

test('one bad item is set aside and the rest are saved', async () => {
  const { ask, data } = await startBackground({ conn });
  const items = Array.from({ length: 450 }, (_, i) => item(i === 123 ? 'BAD' : `text ${i}`));
  expect(await ask('save', { items })).toEqual({ ok: true });
  expect(saved).toHaveLength(449);
  expect(data.queue).toHaveLength(0);
  expect(data.refused?.map(refused => refused.text)).toEqual(['BAD']);
});

test('nothing is lost when several highlights are saved at once', async () => {
  const { ask, data } = await startBackground({ conn });
  await Promise.all(['a', 'b', 'c', 'd'].map(text => ask('save', { items: [item(text)] })));
  expect(saved.sort()).toEqual(['a', 'b', 'c', 'd']);
  expect(data.queue).toHaveLength(0);
});

test('highlights wait until the extension is connected', async () => {
  const { ask, data } = await startBackground();
  expect(await ask('save', { items: [item('a')] })).toEqual({ ok: false, error: 'not-connected' });
  expect(data.queue).toHaveLength(1);
});

test('a page sees and changes only the marks of its own site', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const { ask, data } = await startBackground();
  const page = 'https://news.example/story';
  await ask('mark', { page, mark: mark('mine') }, onSite('https://news.example'));

  const evil = onSite('https://evil.example');
  expect(await ask('pageState', { page }, evil)).toBeNull();
  await ask('unmark', { page, text: 'mine' }, evil);
  await ask('mark', { page, mark: mark('theirs') }, evil);
  expect(data.pages?.[page].map(saved => saved.text)).toEqual(['mine']);

  const state = await ask('pageState', { page }, onSite('https://news.example'));
  expect(state).toMatchObject({ marks: [{ text: 'mine' }], isPaused: false });
});

test('only the Kindle page can read Kindle progress, and only the popup can retry', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const { ask } = await startBackground({ kindle: { B1: 'Monday' } });
  expect(await ask('kindleDates', {}, onSite('https://evil.example'))).toBeNull();
  expect(await ask('kindleDates', {}, onSite('https://read.amazon.com.evil.example'))).toBeNull();
  expect(await ask('kindleDates', {}, onSite('https://lesen.amazon.de'))).toEqual({ B1: 'Monday' });
  expect(await ask('retry', {}, onSite('https://evil.example'))).toMatchObject({ ok: false });
  expect(await ask('toString', {}, onSite('https://evil.example'))).toBe('ignored');
});

test('two tabs marking the same page keep both marks', async () => {
  const { ask, data } = await startBackground();
  const page = 'https://a.example/x';
  const sender = onSite('https://a.example');
  await Promise.all(['one', 'two'].map(text => ask('mark', { page, mark: mark(text) }, sender)));
  expect(data.pages?.[page].map(saved => saved.text)).toEqual(['one', 'two']);
});

test('after one import by hand, the Kindle notebook is read once a day', async () => {
  const { ask, data, ring, createDocument } = await startBackground({ conn });
  ring('kindle');
  await new Promise(resolve => setTimeout(resolve, 20));
  expect(createDocument).not.toHaveBeenCalled();

  await ask('kindleDone', { error: '' }, onSite('https://lesen.amazon.de'));
  ring('kindle');
  await new Promise(resolve => setTimeout(resolve, 20));
  expect(createDocument).not.toHaveBeenCalled(); // already done today

  if (data.kindleSync) data.kindleSync.triedAt -= 25 * 60 * 60 * 1000;
  ring('kindle');
  await vi.waitFor(() => expect(createDocument).toHaveBeenCalledTimes(1));
  expect(createDocument).toHaveBeenCalledWith(
    expect.objectContaining({ url: 'kindleDaily.html?site=https%3A%2F%2Flesen.amazon.de' }),
  );

  const daily = { url: 'chrome-extension://gloss/kindleDaily.html?site=x' };
  expect(await ask('kindleDates', {}, daily)).toEqual({});
  await ask('kindleDone', { error: 'Sign in again' }, daily);
  expect(data.kindleSync).toMatchObject({
    site: 'https://lesen.amazon.de',
    error: 'Sign in again',
  });
});

test('other pages cannot say that Kindle was synced', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const { ask, data } = await startBackground({ conn });
  await ask('kindleDone', { error: '' }, onSite('https://evil.example'));
  expect(data.kindleSync).toBeUndefined();
});
