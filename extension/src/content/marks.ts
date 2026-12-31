import { askBackground } from '../messages';
import type { CapturedItem, Color, Mark } from '../types';
import { pageKey, readSource } from './pageInfo';
import { readContext } from './pageText';

// False in pages left open while the extension was updated.
export const isConnected = () => Boolean(chrome.runtime?.id);

// The marks on the current page. onChange runs after every change, to paint them.
export function createMarks(onChange: (marks: Mark[]) => void) {
  let page = pageKey();
  let marks: Mark[] = [];
  let color: Color = 'yellow';
  let isPaused = false;
  let loading: Promise<void> = Promise.resolve();

  const send = (item: Omit<CapturedItem, 'source'>) =>
    askBackground('save', { items: [{ live: true, source: readSource(page), ...item }] });

  function change(next: Mark[]) {
    marks = next;
    onChange(marks);
  }

  async function load() {
    const before = marks;
    const state = await askBackground('pageState', { page });
    if (!state || marks !== before) return; // changed here, or on another article, meanwhile
    ({ color, isPaused } = state);
    if (JSON.stringify(state.marks) !== JSON.stringify(marks)) change(state.marks);
  }

  // Reads the marks again: they may have changed in another tab.
  function refresh() {
    if (isConnected()) loading = load().catch(() => {});
    return loading;
  }

  // Some sites open another article without loading a new page.
  function followPage() {
    if (pageKey() === page) return false;
    page = pageKey();
    change([]);
    refresh();
    return true;
  }

  function put(mark: Mark) {
    const index = marks.findIndex(other => other.text === mark.text);
    change(index < 0 ? [...marks, mark] : marks.with(index, mark));
    askBackground('mark', { page, mark });
  }

  // Marks a selection. newColor: null keeps the colour of a mark that already exists.
  async function add(text: string, range: Range, newColor: Color | null) {
    followPage();
    await loading;
    const existing = marks.find(mark => mark.text === text);
    if (existing && !newColor) return { mark: existing, saved: null };

    if (newColor && newColor !== color) {
      color = newColor;
      askBackground('setColor', { color });
    }
    const mark: Mark = existing
      ? { ...existing, color }
      : { text, color, note: '', at: Date.now(), ...readContext(range) };
    put(mark);
    return { mark, saved: send({ text, color, created_at: mark.at }) };
  }

  return {
    refresh,
    followPage,
    add,
    list: () => marks,
    lastColor: () => color,
    isPaused: () => isPaused,

    recolor(mark: Mark, newColor: Color) {
      put({ ...mark, color: newColor });
      send({ text: mark.text, color: newColor, created_at: mark.at });
    },

    // The note is sent only when it was edited here: Gloss may hold a newer one.
    setNote(mark: Mark, note: string) {
      put({ ...mark, note });
      send({ text: mark.text, color: mark.color, created_at: mark.at, note });
    },

    remove({ text }: Mark) {
      change(marks.filter(mark => mark.text !== text));
      askBackground('unmark', { page, text });
      send({ text, deleted: true });
    },
  };
}
