import { clean, safeUrl } from '../text.js';

const KINDS = ['book', 'article', 'note'];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const LATEST_DATE = 8.64e15;

// A Gloss backup. It may have been edited by hand or made by another program,
// so keep only values the database accepts.
export function readBackup(text) {
  const data = JSON.parse(text);
  const items = Array.isArray(data) ? data : data?.items;
  if (!Array.isArray(items)) throw new Error('This is not a Gloss backup.');
  return items.filter(item => item?.source).map(toItem);
}

const toItem = item => ({
  source_id: UUID.test(item.source_id) ? item.source_id.toLowerCase() : undefined,
  source: {
    title: toText(item.source.title),
    author: toText(item.source.author),
    kind: KINDS.includes(item.source.kind) ? item.source.kind : 'article',
    url: safeUrl(toText(item.source.url)),
    cover: safeUrl(toText(item.source.cover)),
  },
  text: toText(item.text),
  note: toText(item.note),
  color: toText(item.color),
  tags: Array.isArray(item.tags) ? item.tags.map(tag => clean(toText(tag))).filter(Boolean) : [],
  location: toText(item.location),
  favorite: item.favorite === true,
  created_at: toTime(item.created_at),
});

const toText = value => (['string', 'number'].includes(typeof value) ? String(value) : '');

function toTime(value) {
  const time = Math.round(typeof value === 'number' ? value : Date.parse(value));
  return time > 0 && time < LATEST_DATE ? time : undefined;
}
