import type { Highlight, Source } from '../types';
import type { Library } from './library';
import { siteName } from './text';

// Where highlights came from, worked out from what is already in the library.
export type Origin = 'kindle' | 'medium';

// Only Kindle highlights carry a place in the book.
const isFrom: Record<Origin, (highlight: Highlight, source: Source) => boolean> = {
  kindle: (highlight, source) => source.kind === 'book' && highlight.location !== '',
  medium: (_, source) => siteName(source.url) === 'Medium',
};

// When the newest highlight from there was made, or undefined when there is none.
export function newestFrom(origin: Origin, { highlights, sourceById }: Library) {
  return highlights.find(highlight => {
    const source = sourceById.get(highlight.source_id);
    return source && isFrom[origin](highlight, source);
  })?.created_at;
}

const DAY = 24 * 60 * 60 * 1000;
const inWords = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

// "today", "3 days ago", or the date when it is longer than a month ago.
export function showAge(time: number, now = Date.now()) {
  const midnight = (moment: number) => new Date(moment).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(now) - midnight(time)) / DAY);
  if (days > 30) return new Date(time).toLocaleDateString('en', { dateStyle: 'medium' });
  return inWords.format(-Math.max(days, 0), 'day');
}
