import type { NewHighlight, SourceKind } from '../../types';
import { clean, safeUrl } from '../text';

const KINDS: unknown[] = ['book', 'article', 'note'];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const LATEST_DATE = 8.64e15;

type Unknown = Record<string, unknown>;
const isObject = (value: unknown): value is Unknown => typeof value === 'object' && value !== null;

// A Gloss backup. It may have been edited by hand or made by another program,
// so keep only values the database accepts.
export function readBackup(text: string) {
  const data = JSON.parse(text);
  const items = Array.isArray(data) ? data : data?.items;
  if (!Array.isArray(items)) throw new Error('This is not a Gloss backup.');
  return items.flatMap(item =>
    isObject(item) && isObject(item.source) ? [toItem(item, item.source)] : [],
  );
}

const toItem = (item: Unknown, source: Unknown): NewHighlight => ({
  id: toId(item.id),
  source_id: toId(item.source_id),
  source: {
    title: toText(source.title),
    author: toText(source.author),
    kind: KINDS.includes(source.kind) ? (source.kind as SourceKind) : 'article',
    url: safeUrl(toText(source.url)),
    cover: safeUrl(toText(source.cover)),
    collections: toNames(source.collections),
  },
  text: toText(item.text),
  note: toText(item.note),
  color: toText(item.color),
  tags: toNames(item.tags),
  location: toText(item.location),
  favorite: item.favorite === true,
  created_at: toTime(item.created_at),
});

const toText = (value: unknown) =>
  ['string', 'number'].includes(typeof value) ? String(value) : '';

const toId = (value: unknown) =>
  UUID.test(toText(value)) ? toText(value).toLowerCase() : undefined;

const toNames = (value: unknown) =>
  Array.isArray(value) ? value.map(name => clean(toText(name))).filter(Boolean) : [];

function toTime(value: unknown) {
  const time = Math.round(typeof value === 'number' ? value : Date.parse(toText(value)));
  return time > 0 && time < LATEST_DATE ? time : undefined;
}
