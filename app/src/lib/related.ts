import type { Highlight } from '../types';
import type { Library } from './library';
import { fold } from './text';
import { keywords } from './words';

// Finds highlights about the same thing in other books and articles, by the words they share.

const MAX_RESULTS = 5;
const MIN_SHARED = 2;

// "habits" and "habit", or "learning" and "learned", count as the same word.
const stem = (word: string) =>
  word.length > 5 ? word.replace(/(ing|ed|es|s)$/, '') : word.replace(/s$/, '');

// Rows are replaced when edited, so remembered words stay correct.
const remembered = new WeakMap<Highlight, Set<string>>();

function wordsOf(highlight: Highlight) {
  const known = remembered.get(highlight);
  if (known) return known;
  const words = new Set(keywords(`${highlight.text} ${highlight.note}`).map(stem));
  for (const tag of highlight.tags) words.add(`#${fold(tag)}`);
  remembered.set(highlight, words);
  return words;
}

export function findRelated({ highlights }: Library, highlight: Highlight) {
  const words = wordsOf(highlight);
  const counts = new Map<string, number>();
  for (const other of highlights) {
    for (const word of wordsOf(other)) {
      if (words.has(word)) counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  // A rare word in common says more than one that is everywhere in your library.
  const weight = (word: string) => Math.log(1 + highlights.length / (counts.get(word) ?? 1));

  return highlights
    .filter(other => other.source_id !== highlight.source_id)
    .map(other => {
      const otherWords = wordsOf(other);
      const shared = [...words].filter(word => otherWords.has(word));
      const isRelated = shared.length >= MIN_SHARED || shared.some(word => word.startsWith('#'));
      const total = shared.reduce((sum, word) => sum + weight(word), 0);
      return { highlight: other, score: isRelated ? total / Math.sqrt(otherWords.size) : 0 };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map(result => result.highlight);
}
