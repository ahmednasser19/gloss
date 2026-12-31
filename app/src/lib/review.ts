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
  if (!isSame) saveSet({ ...set, ids, done: set.done.filter(id => ids.includes(id)) });
}

export const remainingIds = (set: ReviewSet) => set.ids.filter(id => !set.done.includes(id));

function setReviewed(id: string, isReviewed: boolean) {
  const set = reviewStore.state;
  const others = set.done.filter(doneId => doneId !== id);
  saveSet({ ...set, done: isReviewed ? [...others, id] : others });
}

// Goes to the next one. This one comes back after 7 days, then 14, 28... up to 180.
export function markReviewed(highlight: Highlight) {
  const { id, review_at, review_step } = highlight;
  setReviewed(id, true);
  // After going back, a highlight already has its next date.
  if (review_at === NEVER || review_at > Date.now()) return;
  const days = Math.min(180, 7 * 2 ** review_step);
  editHighlight(id, { review_at: Date.now() + (days - 0.5) * DAY, review_step: review_step + 1 });
}

// This one comes back tomorrow, and starts again from the shortest wait.
export function markForgotten({ id }: Highlight) {
  setReviewed(id, true);
  editHighlight(id, { review_at: Date.now() + 0.5 * DAY, review_step: 0 });
}

// Returns a function that undoes it.
export function hideFromReview({ id, review_at }: Highlight) {
  setReviewed(id, true);
  editHighlight(id, { review_at: NEVER });
  return () => {
    editHighlight(id, { review_at });
    setReviewed(id, false);
  };
}

export function goBackInReview() {
  const last = reviewStore.state.done.at(-1);
  if (last) setReviewed(last, false);
}

// Returns false when nothing else is due.
export function addMoreToReview(library: Library) {
  const set = reviewStore.state;
  const extra = pickDue(library, SET_SIZE, set.ids);
  if (extra.length) saveSet({ ...set, ids: [...set.ids, ...extra] });
  return extra.length > 0;
}

// ---- read, or fill in the gaps ----
export type ReviewMode = 'read' | 'remember';

export const reviewModeStore = new Store<ReviewMode>(
  getPreference('reviewMode') === 'remember' ? 'remember' : 'read',
);
export function setReviewMode(mode: ReviewMode) {
  setPreference('reviewMode', mode);
  reviewModeStore.setState(() => mode);
}

export const resetReview = () => saveSet(emptySet());

// Keeps today's set in step with the library, and starts a new one after midnight.
export function startReview() {
  const refresh = () => refreshReview(libraryStore.state);
  refresh();
  libraryStore.subscribe(refresh);
  document.addEventListener('visibilitychange', refresh);
}
