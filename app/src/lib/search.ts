import type { Highlight, Source } from '../types';
import { fold } from './text';

// Rows are replaced when edited, so a remembered text stays correct for as long as both rows live.
const remembered = new WeakMap<Highlight, { source?: Source; text: string }>();

export function searchText(highlight: Highlight, source?: Source) {
  const known = remembered.get(highlight);
  if (known && known.source === source) return known.text;
  const parts = [
    highlight.text,
    highlight.note,
    highlight.tags.join(' '),
    source?.title,
    source?.author,
  ];
  const text = fold(parts.join(' '));
  remembered.set(highlight, { source, text });
  return text;
}

// Keeps the highlights that contain every word of the query.
export function searchHighlights(
  highlights: Highlight[],
  sourceById: Map<string, Source>,
  query: string,
) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return highlights;
  return highlights.filter(highlight => {
    const text = searchText(highlight, sourceById.get(highlight.source_id));
    return words.every(word => text.includes(word));
  });
}
