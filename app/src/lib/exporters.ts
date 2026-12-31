import type { Highlight, NewHighlight, Source } from '../types';
import type { Library } from './library';

export function toBackup({ highlights, sourceById }: Library) {
  const items = highlights.flatMap((h): NewHighlight[] => {
    const source = sourceById.get(h.source_id);
    if (!source) return [];
    const { title, author, kind, url, cover, collections } = source;
    return [
      {
        id: h.id,
        source_id: h.source_id,
        source: { title, author, kind, url, cover, collections },
        text: h.text,
        note: h.note,
        color: h.color,
        tags: h.tags,
        location: h.location,
        favorite: h.favorite,
        created_at: h.created_at,
      },
    ];
  });
  return JSON.stringify({ app: 'gloss', version: 1, items }, null, 1);
}

function highlightToMarkdown({ text, note, tags }: Highlight) {
  const quote = text
    .split('\n')
    .map(line => `> ${line}`)
    .join('\n');
  const hashtags = tags.map(tag => `#${tag.replace(/\s+/g, '-')}`).join(' ');
  return [text && quote, note, hashtags].filter(Boolean).join('\n\n');
}

export function toMarkdown(source: Source, highlights: Highlight[]) {
  const heading = [`# ${source.title}`, source.author, source.url].filter(Boolean).join('\n');
  return `${[heading, ...highlights.map(highlightToMarkdown)].join('\n\n')}\n`;
}

export const libraryToMarkdown = ({ sources, bySource }: Library) =>
  sources.map(source => toMarkdown(source, bySource.get(source.id) ?? [])).join('\n');

export function downloadFile(name: string, content: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
