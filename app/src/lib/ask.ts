import type { Highlight } from '../types';
import type { Library } from './library';
import { searchText } from './search';
import { callServer } from './sync';
import { fold } from './text';

const MAX_HIGHLIGHTS = 400;
const MAX_CHARACTERS = 300_000;

// Everything, or in a large library the highlights that share the most words with the question.
export function chooseHighlights({ highlights, sourceById }: Library, question: string) {
  const words = [...new Set(fold(question).match(/[\p{L}\p{N}]{3,}/gu) ?? [])];
  const score = (highlight: Highlight) => {
    const text = searchText(highlight, sourceById.get(highlight.source_id));
    return words.filter(word => text.includes(word)).length;
  };
  const ranked =
    highlights.length > MAX_HIGHLIGHTS
      ? highlights
          .map(highlight => ({ highlight, score: score(highlight) }))
          .sort((a, b) => b.score - a.score)
          .map(({ highlight }) => highlight)
      : highlights;

  let characters = 0;
  return ranked.slice(0, MAX_HIGHLIGHTS).filter(({ text, note }) => {
    characters += text.length + note.length;
    return characters <= MAX_CHARACTERS;
  });
}

export interface Answer {
  text: string;
  cited: Highlight[]; // [1] in the text is the first of these
  searched: number;
}

// The answer points to highlights by their number in the list we sent. Counts them again from 1.
export function readAnswer(answer: string, sent: Highlight[]): Omit<Answer, 'searched'> {
  const cited: Highlight[] = [];
  const text = answer.replace(/ ?\[(\d+(?:\s*,\s*\d+)*)\]/g, (_match, numbers: string) => {
    const found = numbers.split(',').flatMap(number => sent[Number(number) - 1] ?? []);
    for (const highlight of found) if (!cited.includes(highlight)) cited.push(highlight);
    const places = [...new Set(found.map(highlight => cited.indexOf(highlight) + 1))];
    return places.length ? ` [${places.join(', ')}]` : '';
  });
  return { text, cited };
}

export async function ask(library: Library, question: string): Promise<Answer> {
  const chosen = chooseHighlights(library, question);
  const { answer } = await callServer<{ answer: string }>({
    action: 'ask',
    question,
    highlights: chosen.map(({ source_id, text, note }) => {
      const source = library.sourceById.get(source_id);
      return { title: source?.title ?? '', author: source?.author ?? '', text, note };
    }),
  });
  return { ...readAnswer(answer, chosen), searched: chosen.length };
}
