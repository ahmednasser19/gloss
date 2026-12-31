import type { NewSource } from '../types';
import { squash } from './text';

// The same text always gets the same id, so importing twice never makes duplicates.
// Keep these rules the same as gloss_source_key and gloss_id in database/setup.sql.

// Leaves out words in brackets, such as an edition, but keeps a volume number.
const BRACKETS = /\((?![^)]*(?:vol|volume|book|part|#)[. ]*[0-9])(?! *[0-9]{1,3} *\))[^)]*\)/g;
const TRACKING = /([?&])(utm_[^=&]*|source|sk|gi|fbclid|gclid|mc_cid|mc_eid)=[^&]*/g;

export function sourceKey({ kind, title, url }: NewSource) {
  if (kind === 'book') return `book:${squash(title.toLowerCase().replace(BRACKETS, ' '))}`;

  const address = (url || '').trim();
  if (!address) return `title:${squash(title).toLowerCase()}`;

  const tidy = address
    .replace(/#.*$/, '')
    .replace(/^https?:\/\/(www\.)?/, '')
    .replace(TRACKING, '$1')
    .replace(/&+/g, '&')
    .replace('?&', '?')
    .replace(/[?&]+$/, '')
    .replace(/\/+$/, '');
  return `url:${tidy}`;
}

export async function sha256(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function makeId(key: string) {
  const hash = await sha256(key);
  return hash.slice(0, 32).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

export const makeSourceId = (source: NewSource) => makeId(sourceKey(source));

export const makeHighlightId = (sourceId: string, text: string, note: string) =>
  makeId(`${sourceId}|${text ? squash(text) : `note:${squash(note)}`}`);
