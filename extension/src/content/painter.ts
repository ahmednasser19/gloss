import { COLORS, type Mark } from '../types';
import { findMark, readText } from './pageText';

// Paints with the CSS Highlight API, which never touches the page's own HTML,
// so sites like Medium keep working normally. The colours are in marks.css.
export function createPainter() {
  const layers = new Map(COLORS.map(color => [color, new Highlight()]));
  for (const [color, layer] of layers) CSS.highlights.set(`gloss-${color}`, layer);
  const ranges = new Map<string, Range>();

  return {
    paint(marks: Mark[]) {
      for (const layer of layers.values()) layer.clear();
      ranges.clear();
      if (!marks.length) return;
      const text = readText();
      for (const mark of marks) {
        const range = findMark(text, mark);
        if (!range) continue;
        ranges.set(mark.text, range);
        layers.get(mark.color)?.add(range);
      }
    },

    rangeOf: (mark: Pick<Mark, 'text'>) => ranges.get(mark.text),

    // The site drew its text late, or drew it again.
    hasLost: (marks: Mark[]) =>
      marks.length > ranges.size ||
      [...ranges.values()].some(range => range.collapsed || !range.startContainer.isConnected),

    // The mark under the pointer, and the box of the line that was hit.
    findAt(marks: Mark[], x: number, y: number) {
      for (const mark of marks) {
        for (const box of ranges.get(mark.text)?.getClientRects() ?? []) {
          if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) {
            return { mark, box };
          }
        }
      }
      return null;
    },
  };
}
