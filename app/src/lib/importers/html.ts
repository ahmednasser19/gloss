import type { NewHighlight, NewSource } from '../../types';
import { clean } from '../text';
import { parseDate, readableAuthors } from './shared';

export function readHtml(text: string) {
  const page = new DOMParser().parseFromString(text, 'text/html');
  return page.querySelector('.bookTitle') ? readKindleNotebook(page) : readMediumHighlights(page);
}

// The notebook exported from the Kindle app on iPhone, iPad and Android.
function readKindleNotebook(page: Document) {
  const source: NewSource = {
    kind: 'book',
    title: page.querySelector('.bookTitle')?.textContent ?? '',
    author: readableAuthors(clean(page.querySelector('.authors')?.textContent)),
  };
  const items: NewHighlight[] = [];
  for (const heading of page.querySelectorAll('.noteHeading')) {
    const text = findText(heading);
    if (!text) continue;
    const color = heading
      .querySelector('[class*="highlight_"]')
      ?.className.match(/highlight_(\w+)/)?.[1];
    const location = heading.textContent?.match(/(\d+)\s*$/)?.[1] || '';
    const previous = items.at(-1);
    if (color) items.push({ source, text, color, location });
    else if (previous?.text && !previous.note) previous.note = text;
    else items.push({ source, text: '', note: text, location });
  }
  return items;
}

// The text belonging to a heading: the next .noteText before another heading.
function findText(heading: Element) {
  let element = heading.nextElementSibling;
  while (element && !element.matches('.noteText, .noteHeading'))
    element = element.nextElementSibling;
  return element?.matches('.noteText') ? (element.textContent ?? '') : '';
}

// Medium does not say which article each highlight came from, so they arrive together.
function readMediumHighlights(page: Document): NewHighlight[] {
  const join = (nodes: NodeListOf<Element>, separator: string) =>
    [...nodes].map(node => node.textContent).join(separator);
  return [...page.querySelectorAll('li.h-entry')]
    .map(entry => ({
      source: { kind: 'article' as const, title: 'Medium highlights' },
      text:
        join(entry.querySelectorAll('.markup--highlight'), ' ') ||
        join(entry.querySelectorAll('.graf'), '\n'),
      created_at: parseDate(
        (entry.querySelector('time')?.textContent || '').replace(/\s*(am|pm)$/i, ' $1'),
      ),
    }))
    .filter(item => item.text);
}
