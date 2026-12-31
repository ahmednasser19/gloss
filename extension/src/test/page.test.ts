import { beforeEach, expect, test, vi } from 'vitest';
import { parseConnection } from '../connection';
import { pageKey, readSource } from '../content/pageInfo';
import { findMark, readContext, readText } from '../content/pageText';

beforeEach(() => {
  document.head.innerHTML = '';
  document.body.innerHTML = '';
});

const codeFor = (value: object) => `gloss_${btoa(JSON.stringify(value))}`;

test('connection codes must be complete and use https', () => {
  const conn = { u: 'https://x.supabase.co', k: 'key', c: 'code' };
  expect(parseConnection(` ${codeFor(conn)} `)).toEqual(conn);
  expect(parseConnection(codeFor({ ...conn, u: 'http://x.example' }))).toBeNull();
  expect(parseConnection(codeFor({ ...conn, c: '' }))).toBeNull();
  expect(parseConnection('nonsense')).toBeNull();
});

test('the same article has the same key with and without tracking', () => {
  expect(pageKey('https://m.com/a/?utm_source=x&id=2&source=rss#top')).toBe(
    'https://m.com/a/?id=2',
  );
  expect(pageKey('https://m.com/a/?gi=1')).toBe('https://m.com/a');
});

test('a page’s details are read, and only web pictures are kept', () => {
  document.head.innerHTML = `
    <meta property="og:title" content="A story"><meta name="author" content="Sam Roe">
    <meta property="og:image" content="javascript:alert(1)">`;
  expect(readSource('https://a.example')).toEqual({
    kind: 'article',
    title: 'A story',
    author: 'Sam Roe',
    url: 'https://a.example',
    cover: '',
  });
});

test('marked text is found again when the markup changed, in the right place', () => {
  document.body.innerHTML = '<p>first word here</p><p>second word there</p>';
  const node = document.querySelectorAll('p')[1].firstChild as Text;
  const selected = document.createRange();
  selected.setStart(node, 7);
  selected.setEnd(node, 11);
  const mark = { text: 'word', ...readContext(selected) };

  document.body.innerHTML = '<div>first word here second\n <b>wo</b>rd there</div>';
  const found = findMark(readText(), mark);
  expect(found?.toString()).toBe('word');
  expect(found?.startContainer.parentElement?.tagName).toBe('B');
});

test('selecting text and pressing a colour marks and saves it', async () => {
  const roots: ShadowRoot[] = [];
  const attach = Element.prototype.attachShadow;
  vi.spyOn(Element.prototype, 'attachShadow').mockImplementation(function (this: Element, init) {
    expect(init.mode).toBe('closed');
    const root = attach.call(this, init);
    roots.push(root);
    return root;
  });
  vi.stubGlobal('Highlight', Set);
  vi.stubGlobal('CSS', { highlights: new Map() });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  Range.prototype.getClientRects = () => [new DOMRect(0, 0, 10, 10)] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 10, 10);
  const sendMessage = vi.fn(async ({ type }: { type: string }) => {
    if (type === 'pageState') return { marks: [], color: 'yellow', isPaused: false };
    return type === 'save' ? { ok: true } : null;
  });
  const runtime = { id: 'gloss', sendMessage, onMessage: { addListener: vi.fn() } };
  vi.stubGlobal('chrome', { runtime });

  document.body.innerHTML = '<p>Fear is the mind-killer</p>';
  await import('../content/index');
  getSelection()?.selectAllChildren(document.body.firstElementChild as Element);
  const release = Object.assign(new Event('pointerup', { bubbles: true }), {
    pointerType: 'mouse',
  });
  document.body.dispatchEvent(release);

  const pink = await vi.waitFor(() => {
    const buttons = [...roots[0].querySelectorAll('button')];
    expect(buttons).toHaveLength(6);
    return buttons[1];
  });
  pink.click();
  await vi.waitFor(() => {
    const [message] = sendMessage.mock.calls.map(([sent]) => sent).filter(m => m.type === 'save');
    expect(message).toMatchObject({
      items: [{ text: 'Fear is the mind-killer', color: 'pink', live: true }],
    });
  });
  expect((CSS.highlights as unknown as Map<string, Set<Range>>).get('gloss-pink')?.size).toBe(1);
});
