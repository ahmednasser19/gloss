import { fold } from './text.js';

// Rows are replaced when edited, so a remembered text stays correct for as long as both rows live.
const remembered = new WeakMap();

function searchText(highlight, source) {
  const known = remembered.get(highlight);
  if (known?.source === source) return known.text;
  const parts = [
    highlight.text,
    highlight.note,
    highlight.tags.join(' '),
    source.title,
    source.author,
  ];
  const text = fold(parts.join(' '));
  remembered.set(highlight, { source, text });
  return text;
}

// Keeps the highlights that contain every word of the query.
export function searchHighlights(highlights, sourceById, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return highlights;
  return highlights.filter(highlight => {
    const text = searchText(highlight, sourceById.get(highlight.source_id));
    return words.every(word => text.includes(word));
  });
}
