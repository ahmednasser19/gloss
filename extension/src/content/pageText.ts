import type { Mark } from '../types';

// Finds highlighted text again after a page reloads.
// Spaces are ignored on both sides, so line breaks and markup changes do not matter.

const SKIPPED = /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|SELECT|TEMPLATE)$/;
const CONTEXT = 32; // characters remembered on each side of a mark

// The page's text without spaces, and where each of its characters is.
interface TextMap {
  text: string;
  nodes: Text[];
  offsets: number[];
}

export function readText(): TextMap {
  const map: TextMap = { text: '', nodes: [], offsets: [] };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, node =>
    SKIPPED.test(node.parentNode?.nodeName ?? '')
      ? NodeFilter.FILTER_REJECT
      : NodeFilter.FILTER_ACCEPT,
  );
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    for (let offset = 0; offset < node.data.length; offset++) {
      const character = node.data[offset];
      if (/\s/.test(character)) continue;
      map.text += character;
      map.nodes.push(node);
      map.offsets.push(offset);
    }
  }
  return map;
}

const withoutSpaces = (text: string) => text.replace(/\s+/g, '');

type Place = Pick<Mark, 'text' | 'before' | 'after'>;

// When the text appears more than once, the place whose surroundings match best wins.
export function findMark(map: TextMap, mark: Place): Range | null {
  const wanted = withoutSpaces(mark.text);
  if (!wanted) return null;

  let best = -1;
  let bestScore = -1;
  for (let at = map.text.indexOf(wanted); at >= 0; at = map.text.indexOf(wanted, at + 1)) {
    const score =
      countSameBefore(map.text, at, mark.before) +
      countSameAfter(map.text, at + wanted.length, mark.after);
    if (score > bestScore) {
      best = at;
      bestScore = score;
    }
  }
  if (best < 0) return null;

  const last = best + wanted.length - 1;
  const range = document.createRange();
  range.setStart(map.nodes[best], map.offsets[best]);
  range.setEnd(map.nodes[last], map.offsets[last] + 1);
  return range;
}

function countSameBefore(text: string, at: number, before: string) {
  let count = 0;
  while (count < before.length && text[at - 1 - count] === before[before.length - 1 - count]) {
    count++;
  }
  return count;
}

function countSameAfter(text: string, at: number, after: string) {
  let count = 0;
  while (count < after.length && text[at + count] === after[count]) count++;
  return count;
}

// The text around a selection, to recognise the place later.
export function readContext(range: Range): Pick<Mark, 'before' | 'after'> {
  const map = readText();
  const start = map.nodes.findIndex(
    (node, index) => range.comparePoint(node, map.offsets[index]) >= 0,
  );
  if (start < 0 || range.comparePoint(map.nodes[start], map.offsets[start]) > 0) {
    return { before: '', after: '' };
  }
  const end = start + withoutSpaces(range.toString()).length;
  return {
    before: map.text.slice(Math.max(0, start - CONTEXT), start),
    after: map.text.slice(end, end + CONTEXT),
  };
}
