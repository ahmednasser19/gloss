import type { Highlight, Source } from '../types';
import type { Library } from './library';
import { keywords } from './words';

// Looks back at what you saved: on this day, and in a whole year.

const DAY = 24 * 60 * 60 * 1000;
const MAX_TOP = 3;
const MAX_TOPICS = 5;

// ---- on this day ----
export interface Memory {
  label: string;
  highlight: Highlight;
}

// Something saved exactly some years ago, or else half a year or a month ago.
export function onThisDay(highlights: Highlight[], now = new Date()): Memory | null {
  const oldest = highlights.at(-1);
  if (!oldest) return null;
  const findAt = (yearsAgo: number, monthsAgo: number) => {
    const day = new Date(now.getFullYear() - yearsAgo, now.getMonth() - monthsAgo, now.getDate());
    if (day.getDate() !== now.getDate()) return undefined; // there is no 31 February
    const start = day.getTime();
    const end = new Date(start).setDate(day.getDate() + 1);
    const found = highlights.filter(h => h.created_at >= start && h.created_at < end);
    return found[now.getFullYear() % (found.length || 1)];
  };

  const years = now.getFullYear() - new Date(oldest.created_at).getFullYear();
  for (let ago = 1; ago <= years; ago++) {
    const highlight = findAt(ago, 0);
    if (highlight) {
      return { label: ago === 1 ? 'One year ago today' : `${ago} years ago today`, highlight };
    }
  }
  const halfYear = findAt(0, 6);
  if (halfYear) return { label: 'Six months ago today', highlight: halfYear };
  const month = findAt(0, 1);
  return month ? { label: 'One month ago today', highlight: month } : null;
}

// ---- a year ----
const yearOf = (highlight: Highlight) => new Date(highlight.created_at).getFullYear();

// Newest first.
export const yearsWithHighlights = (highlights: Highlight[]) =>
  [...new Set(highlights.map(yearOf))].sort((a, b) => b - a);

export interface YearSummary {
  year: number;
  count: number;
  sourceCount: number;
  streak: number; // the most days in a row with something saved
  topSources: { source: Source; count: number }[];
  topics: string[];
}

export function summarizeYear({ highlights, sourceById }: Library, year: number): YearSummary {
  const saved = highlights.filter(highlight => yearOf(highlight) === year);
  const bySource = countAll(saved.map(highlight => highlight.source_id));
  const tags = countAll(saved.flatMap(highlight => highlight.tags));
  // Without tags, the words that come back in several highlights say what the year was about.
  const words = countAll(saved.flatMap(highlight => [...new Set(keywords(highlight.text))]));
  const topics = tags.length ? tags : words.filter(({ count }) => count > 1);

  return {
    year,
    count: saved.length,
    sourceCount: bySource.length,
    streak: longestStreak(saved),
    topSources: bySource.slice(0, MAX_TOP).flatMap(({ value, count }) => {
      const source = sourceById.get(value);
      return source ? [{ source, count }] : [];
    }),
    topics: topics.slice(0, MAX_TOPICS).map(({ value }) => value),
  };
}

// Most frequent first.
function countAll(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count);
}

function longestStreak(highlights: Highlight[]) {
  const dayNumbers = highlights.map(({ created_at }) => {
    const date = new Date(created_at);
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY;
  });
  const days = new Set(dayNumbers);
  let longest = 0;
  for (const day of days) {
    if (days.has(day - 1)) continue; // not the first day of a streak
    let length = 1;
    while (days.has(day + length)) length++;
    longest = Math.max(longest, length);
  }
  return longest;
}
