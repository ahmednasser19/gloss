import { fold } from './text';
import { isKeyword } from './words';

// Remember mode: hides a few words of a passage, for you to fill in from memory.

const MIN_WORDS = 5; // shorter passages would give nothing to go by
const MIN_LETTERS = 4;
const WORDS_PER_GAP = 12;
const MAX_GAPS = 4;

export interface Part {
  text: string;
  isHidden: boolean;
}

// Intl.Segmenter finds the words in every language, also those written without spaces.
const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' });

// Returns null when no word is worth hiding. The same passage always gets the same gaps.
export function hideWords(text: string): Part[] | null {
  const segments = [...segmenter.segment(text)];
  const wordCount = segments.filter(({ isWordLike }) => isWordLike).length;
  const candidates = segments
    .filter(({ segment, isWordLike }) => isWordLike && segment.length >= MIN_LETTERS)
    .map(({ segment }) => segment)
    .filter(isKeyword);
  if (wordCount < MIN_WORDS || !candidates.length) return null;

  const count = Math.min(MAX_GAPS, candidates.length, Math.ceil(wordCount / WORDS_PER_GAP));
  const hidden = new Set<string>();
  for (let gap = 0; gap < count; gap++) {
    // One from each stretch of the passage, so the gaps are spread out.
    const start = Math.floor((gap * candidates.length) / count);
    const end = Math.floor(((gap + 1) * candidates.length) / count);
    hidden.add(fold(longest(candidates.slice(start, end))));
  }

  const parts: Part[] = [];
  for (const { segment } of segments) {
    const isHidden = hidden.has(fold(segment)); // everywhere, or the answer would be visible
    const last = parts.at(-1);
    if (last && !isHidden && !last.isHidden) last.text += segment;
    else parts.push({ text: segment, isHidden });
  }
  return parts;
}

const longest = (words: string[]) =>
  words.reduce((best, word) => (word.length > best.length ? word : best), '');
