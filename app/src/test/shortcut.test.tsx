import { readFileSync } from 'node:fs';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { titleInPage } from '../../../supabase/functions/gloss/picture';
import { saveFromPhone } from '../../../supabase/functions/gloss/save';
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
    expect(modes.filter(mode => mode === '0')).toHaveLength(2);
    expect(modes.filter(mode => mode === '2')).toHaveLength(2);
  });
});

describe('saving from the phone', () => {
  const noTitle = async () => '';
  const answer = (data: unknown, isOk = true) =>
    saveFromPhone({ code: ' abc\n', text: 'Hi', link: 7 }, async () => ({ data, isOk }), noTitle);

  test('passes everything on, without spaces around the code', async () => {
    const capture = vi.fn(async () => ({ data: 1, isOk: true }));
    const body = { code: ' abc\n', text: 'Hi', link: 7, title: 'Dune', pictureText: 'Words' };
    expect(await saveFromPhone(body, capture, noTitle)).toBe('Saved ✓');
    expect(capture).toHaveBeenCalledWith({
      p_code: 'abc',
      p_text: 'Hi',
      p_url: '',
      p_title: 'Dune',
      p_image_text: 'Words',
    });
  });

  test('looks up the title when a link was pasted as the answer', async () => {
    const capture = vi.fn(async (_fields: Record<string, string>) => ({ data: 1, isOk: true }));
    const link = 'https://www.newyorker.com/magazine/a-story';
    const body = { code: 'abc', text: 'Hi', title: ` ${link} ` };
    await saveFromPhone(body, capture, async address => (address === link ? 'A Story' : ''));
    expect(capture.mock.lastCall?.[0]).toMatchObject({ p_url: link, p_title: 'A Story' });
  });

  test('never opens a page for somebody without a valid code', async () => {
    const findTitle = vi.fn(noTitle);
    const refuse = async () => ({ data: { code: '28000' }, isOk: false });
    const body = { code: 'bad', text: 'Hi', link: 'https://a.test/b' };
    expect(await saveFromPhone(body, refuse, findTitle)).toMatch(/no longer works/);
    expect(findTitle).not.toHaveBeenCalled();
  });

  test('reads the title of a page', () => {
    const page = `<title>x</title><meta property="og:title" content="Burry&#x27;s Bet &amp; more">`;
    expect(titleInPage(page)).toBe("Burry's Bet & more");
    expect(titleInPage('<title data-a="1"> Only this </title>')).toBe('Only this');
  });

  test('says in plain words what went wrong', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await answer(0)).toMatch(/select some text/);
    expect(await answer({ code: '28000' }, false)).toMatch(/no longer works/);
    expect(await answer({ code: '22023' }, false)).toMatch(/only a link/);
    expect(await answer({ code: 'XX000' }, false)).toMatch(/server had a problem/);
    expect(await saveFromPhone({}, vi.fn(), noTitle)).toMatch(/code is missing/);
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
    await user.click(await screen.findByRole('button', { name: 'Copy my code' }));
    expect(await navigator.clipboard.readText()).toMatch(/^[0-9a-f]{48}$/);
    expect(screen.getByRole('link', { name: 'Add the shortcut' }).getAttribute('href')).toBe(link);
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
