import { Store } from '@tanstack/react-store';
import type { Highlight } from '../types';
import { editHighlight, type Library, libraryStore } from './library';
import { getPreference, setPreference } from './preferences';

const DAY = 24 * 60 * 60 * 1000;
const SET_SIZE = 8;
const NEVER = -1;

export interface ReviewSet {
  day: string;
  ids: string[];
  done: string[];
}
export type Answer = 'soon' | 'later' | 'never';

const emptySet = (day = ''): ReviewSet => ({ day, ids: [], done: [] });

export const reviewStore = new Store(readSaved());

function readSaved(): ReviewSet {
  try {
    return JSON.parse(getPreference('review') ?? '') || emptySet();
  } catch {
    return emptySet();
  }
}

function saveSet(set: ReviewSet) {
  setPreference('review', JSON.stringify(set));
  reviewStore.setState(() => set);
}

function today() {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

function pickDue(library: Library, count: number, skip: string[] = []) {
  const now = Date.now();
  return library.highlights
    .filter(h => h.review_at !== NEVER && h.review_at <= now && !skip.includes(h.id))
    .map(h => ({ id: h.id, order: Math.random() + (h.review_at ? 0 : 0.4) })) // seen ones come first
    .sort((a, b) => a.order - b.order)
    .slice(0, count)
    .map(h => h.id);
}

// Starts a new set each day, and drops highlights that were deleted.
export function refreshReview(library: Library) {
  const saved = reviewStore.state;
  const set = saved.day === today() ? saved : emptySet(today());
  const existing = set.ids.filter(id => library.highlightById.has(id));
  const ids = existing.length ? existing : pickDue(library, SET_SIZE);
  const isSame =
    set === saved && ids.length === saved.ids.length && ids.every((id, i) => id === saved.ids[i]);
  if (!isSame) saveSet({ ...set, ids });
}

export const remainingIds = (set: ReviewSet) => set.ids.filter(id => !set.done.includes(id));

// Days until a highlight comes back: 7, 14, 28... up to 180.
export const reviewGap = (highlight: Highlight) => Math.min(180, 7 * 2 ** highlight.review_step);

const answers: Record<Answer, (highlight: Highlight) => Partial<Highlight>> = {
  soon: () => ({ review_at: Date.now() + 1.5 * DAY, review_step: 0 }),
  later: highlight => ({
    review_at: Date.now() + (reviewGap(highlight) - 0.5) * DAY,
    review_step: highlight.review_step + 1,
  }),
  never: () => ({ review_at: NEVER }),
};

export function answerReview(highlight: Highlight, answer: Answer) {
  const set = reviewStore.state;
  saveSet({ ...set, done: [...set.done, highlight.id] });
  editHighlight(highlight.id, answers[answer](highlight));
}

// Returns false when nothing else is due.
export function addMoreToReview(library: Library) {
  const set = reviewStore.state;
  const extra = pickDue(library, SET_SIZE, set.ids);
  if (extra.length) saveSet({ ...set, ids: [...set.ids, ...extra] });
  return extra.length > 0;
}

export const resetReview = () => saveSet(emptySet());

// Keeps today's set in step with the library, and starts a new one after midnight.
export function startReview() {
  const refresh = () => refreshReview(libraryStore.state);
  refresh();
  libraryStore.subscribe(refresh);
  document.addEventListener('visibilitychange', refresh);
}
