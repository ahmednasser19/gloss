import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { onThisDay, summarizeYear, yearsWithHighlights } from '../lib/calendar';
import { hideWords } from '../lib/hiddenWords';
import { addHighlights, clearLibrary, libraryStore } from '../lib/library';
import { findRelated } from '../lib/related';
import { refreshReview, resetReview, setReviewMode } from '../lib/review';
import { toastStore } from '../lib/toast';
import { book, openApp } from './helpers';

const QUOTE = 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.';
const DAY = 24 * 60 * 60 * 1000;

const library = () => libraryStore.state;
const byText = (text: string) => {
  const found = library().highlights.find(highlight => highlight.text === text);
  if (!found) throw new Error(`No highlight “${text}”`);
  return found;
};

beforeEach(async () => {
  await clearLibrary();
  resetReview();
  setReviewMode('read');
  toastStore.setState(() => null);
});

describe('hidden words', () => {
  const hiddenIn = (text: string) =>
    hideWords(text)?.flatMap(part => (part.isHidden ? [part.text] : []));

  test('are the important ones, and the passage stays the same', () => {
    expect(hiddenIn(QUOTE)).toEqual(['repeatedly', 'Excellence']);
    expect(
      hideWords(QUOTE)
        ?.map(part => part.text)
        .join(''),
    ).toBe(QUOTE);
  });

  test('are hidden everywhere, and work in Arabic', () => {
    expect(hiddenIn('Discipline is hard, but discipline is freedom')).toEqual([
      'Discipline',
      'discipline',
    ]);
    expect(hiddenIn('القراءة تفتح أبواب المعرفة للجميع')).toHaveLength(1);
  });

  test('are left out when a passage is too short', () => {
    expect(hideWords('Know thyself')).toBeNull();
    expect(hideWords('')).toBeNull();
  });
});

describe('remember mode', () => {
  beforeEach(async () => {
    await addHighlights([{ source: book('Ethics'), text: QUOTE, note: 'my note' }]);
    refreshReview(library());
  });

  const reveal = async () => {
    const { user } = openApp('/review');
    await user.click(await screen.findByRole('button', { name: 'Remember' }));
    expect(screen.getAllByRole('img', { name: 'hidden word' })).toHaveLength(2);
    expect(screen.queryByText('my note')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Show answer' }));
    expect(screen.getByText('Excellence')).toBeTruthy();
    expect(screen.getByText('my note')).toBeTruthy();
    return user;
  };

  test('brings a known one back later', async () => {
    const user = await reveal();
    await user.click(screen.getByRole('button', { name: 'I knew it' }));
    expect(await screen.findByText('Done for today')).toBeTruthy();
    expect(byText(QUOTE).review_step).toBe(1);
    expect(byText(QUOTE).review_at).toBeGreaterThan(Date.now() + 6 * DAY);
  });

  test('brings a missed one back tomorrow', async () => {
    const user = await reveal();
    await user.click(screen.getByRole('button', { name: 'Not yet' }));
    expect(await screen.findByText('Done for today')).toBeTruthy();
    expect(byText(QUOTE).review_step).toBe(0);
    expect(byText(QUOTE).review_at).toBeGreaterThan(Date.now());
    expect(byText(QUOTE).review_at).toBeLessThan(Date.now() + DAY);
  });
});

describe('listening', () => {
  class Utterance {
    lang = '';
    onend?: () => void;
    onerror?: () => void;
    text: string;
    constructor(text: string) {
      this.text = text;
    }
  }
  let spoken: Utterance[] = [];

  beforeEach(async () => {
    spoken = [];
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
    vi.stubGlobal('speechSynthesis', {
      speak: (utterance: Utterance) => spoken.push(utterance),
      cancel: () => {},
    });
    await addHighlights([
      { source: book('Dune'), text: 'First one. Second one.' },
      { source: book('كتاب'), text: 'القراءة نور' },
    ]);
    refreshReview(library());
  });

  test('reads every card, in its own language, and moves on by itself', async () => {
    const { user } = openApp('/review');
    await user.click(await screen.findByRole('button', { name: 'Listen' }));
    const first = spoken;
    spoken = [];
    first.at(-1)?.onend?.();
    await waitFor(() => expect(screen.getByText('2 of 2')).toBeTruthy());
    const all = [...first, ...spoken].map(({ text, lang }) => [text, lang]);
    expect(all.sort()).toEqual(
      [
        ['First one.', 'en'],
        ['Second one.', 'en'],
        ['Dune', 'en'],
        ['القراءة نور', 'ar'],
        ['كتاب', 'ar'],
      ].sort(),
    );
    spoken.at(-1)?.onend?.();
    expect(await screen.findByText('Done for today')).toBeTruthy();
  });

  test('stops when asked, and says so when the device cannot do it', async () => {
    const { user } = openApp('/review');
    await user.click(await screen.findByRole('button', { name: 'Listen' }));
    const stopped = spoken.at(-1);
    await user.click(screen.getByRole('button', { name: 'Stop' }));
    stopped?.onend?.(); // Safari reports a stopped one as finished
    expect(screen.getByText('1 of 2')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Listen' }));
    spoken.at(-1)?.onerror?.();
    expect(await screen.findByText('This device could not read it aloud')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Listen' })).toBeTruthy();
  });
});

describe('related highlights', () => {
  beforeEach(() =>
    addHighlights([
      { source: book('Atomic Habits'), text: 'Small habits compound into remarkable results' },
      { source: book('Atomic Habits'), text: 'Habits compound, results follow' },
      { source: book('Money'), text: 'Tiny savings compounded give remarkable results' },
      { source: book('Dune'), text: 'Fear is the mind-killer', tags: ['courage'] },
      { source: book('Emma'), text: 'Badly done, indeed', tags: ['Courage'] },
    ]),
  );

  test('share words or a tag, and come from other sources', () => {
    const related = (text: string) => findRelated(library(), byText(text)).map(h => h.text);
    expect(related('Small habits compound into remarkable results')).toEqual([
      'Tiny savings compounded give remarkable results',
    ]);
    expect(related('Fear is the mind-killer')).toEqual(['Badly done, indeed']);
  });

  test('open from the menu of a highlight', async () => {
    const { user, router } = openApp(`/source/${byText('Badly done, indeed').source_id}`);
    await user.click(await screen.findByRole('button', { name: 'More actions' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Find related' }));
    const dialog = await screen.findByRole('dialog', { name: 'Related highlights' });
    await user.click(within(dialog).getByRole('link', { name: /mind-killer/ }));
    const { source_id } = byText('Fear is the mind-killer');
    await waitFor(() => expect(router.state.location.pathname).toBe(`/source/${source_id}`));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.body.style.pointerEvents).not.toBe('none');
  });
});

describe('looking back', () => {
  const at = (year: number, month: number, day: number) =>
    new Date(year, month - 1, day, 12).getTime();
  const save = (title: string, text: string, created_at: number, tags: string[] = []) =>
    addHighlights([{ source: book(title), text, created_at, tags }]);

  test('finds the oldest promise first: a year, half a year, a month', async () => {
    const now = new Date(2026, 6, 15, 9);
    const label = () => onThisDay(library().highlights, now)?.label;
    expect(label()).toBeUndefined();
    await save('A', 'yesterday', at(2026, 7, 14));
    expect(label()).toBeUndefined();
    await save('A', 'month', at(2026, 6, 15));
    expect(label()).toBe('One month ago today');
    await save('A', 'half', at(2026, 1, 15));
    expect(label()).toBe('Six months ago today');
    await save('A', 'years', at(2024, 7, 15));
    expect(label()).toBe('2 years ago today');
    // 31 February does not exist, so 3 March is not “a month ago”.
    await save('A', 'march', at(2025, 3, 3));
    expect(onThisDay([byText('march')], new Date(2025, 2, 31))).toBeNull();
  });

  test('sums up a year', async () => {
    await save('Dune', 'one', at(2025, 12, 31), ['fear']);
    await save('Dune', 'two', at(2025, 3, 1), ['fear', 'desert']);
    await save('Emma', 'three', at(2025, 2, 28));
    await save('Emma', 'other year', at(2024, 2, 28));
    expect(yearsWithHighlights(library().highlights)).toEqual([2025, 2024]);
    const summary = summarizeYear(library(), 2025);
    expect(summary).toMatchObject({ count: 3, sourceCount: 2, streak: 2 });
    expect(summary.topics).toEqual(['fear', 'desert']);
    expect(summary.topSources[0]).toMatchObject({ source: { title: 'Dune' }, count: 2 });
  });

  test('the year can be opened from the library, and changed', async () => {
    await save('Dune', 'one', at(2025, 5, 5));
    await save('Emma', 'two', at(2024, 5, 5));
    const { user } = openApp();
    await user.click(await screen.findByRole('link', { name: 'Look back at your year' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Your 2025' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: '2024' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Your 2024' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Emma/ })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Dune/ })).toBeNull();
  });
});
