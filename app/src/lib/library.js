import { Store } from '@tanstack/react-store';
import { makeHighlightId, makeSourceId } from './ids.js';
import { clearRows, readRows, writeRows } from './storage.js';
import { COLORS, clean, squash } from './text.js';
import { showToast } from './toast.js';

// All rows, including deleted ones, which other devices still need to hear about.
// Rows are never changed in place: an edit puts a new object in the map.
const tables = { sources: new Map(), highlights: new Map() };

// What the screens show. It is rebuilt by refreshLibrary, after rows change.
export const libraryStore = new Store(buildLibrary());
let isStale = false;

const editListeners = new Set();
export const onLocalEdit = listener => editListeners.add(listener);

function buildLibrary() {
  const highlights = [];
  const bySource = new Map();
  const tagCounts = new Map();

  for (const highlight of tables.highlights.values()) {
    const source = tables.sources.get(highlight.source_id);
    if (highlight.deleted || !source || source.deleted) continue;
    highlights.push(highlight);
    if (!bySource.has(source.id)) bySource.set(source.id, []);
    bySource.get(source.id).push(highlight);
    for (const tag of highlight.tags) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
  }

  highlights.sort((a, b) => b.created_at - a.created_at);

  const newest = new Map();
  for (const [id, list] of bySource) {
    newest.set(
      id,
      list.reduce((latest, h) => Math.max(latest, h.created_at), 0),
    );
    list.sort((a, b) => position(a) - position(b) || a.created_at - b.created_at);
  }
  const sources = [...bySource.keys()]
    .map(id => tables.sources.get(id))
    .sort((a, b) => newest.get(b.id) - newest.get(a.id));

  return {
    highlights,
    sources,
    bySource,
    highlightById: new Map(highlights.map(h => [h.id, h])),
    sourceById: new Map(sources.map(s => [s.id, s])),
    tags: [...tagCounts]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
  };
}

const position = highlight => parseInt(highlight.location.match(/\d+/)?.[0] ?? 0, 10);

export function refreshLibrary() {
  if (!isStale) return;
  isStale = false;
  libraryStore.setState(buildLibrary);
}

function publishEdit() {
  refreshLibrary();
  for (const listener of editListeners) listener();
}

export async function loadLibrary() {
  for (const table of Object.keys(tables)) {
    for (const row of await readRows(table)) tables[table].set(row.id, row);
  }
  isStale = true;
  refreshLibrary();
}

export async function clearLibrary() {
  for (const table of Object.values(tables)) table.clear();
  isStale = true;
  refreshLibrary();
  await clearRows();
}

// ---- rows, as sync sees them ----
export const getRow = (table, id) => tables[table].get(id);
export const getUnsyncedRows = table => [...tables[table].values()].filter(row => row.dirty);
export const countUnsynced = () =>
  getUnsyncedRows('sources').length + getUnsyncedRows('highlights').length;

// Call refreshLibrary afterwards to show the change.
export function saveRows(table, rows) {
  if (rows.length) isStale = true;
  for (const row of rows) tables[table].set(row.id, row);
  return writeRows(table, rows);
}

// ---- editing ----
const changed = (row, patch) => ({
  ...row,
  ...patch,
  updated_at: Math.max(Date.now(), row.updated_at + 1),
  dirty: 1,
});

async function editRow(table, id, patch) {
  const row = getRow(table, id);
  if (!row) return;
  const saved = saveRows(table, [changed(row, patch)]);
  publishEdit();
  try {
    await saved;
  } catch (error) {
    showToast(error.message);
  }
}
export const editHighlight = (id, patch) => editRow('highlights', id, patch);
export const editSource = (id, patch) => editRow('sources', id, patch);

// ---- adding ----
const newSource = (id, source) => ({
  id,
  title: source.title,
  author: clean(source.author),
  kind: source.kind,
  url: source.url || '',
  cover: source.cover || '',
  created_at: Date.now(),
  updated_at: Date.now(),
  deleted: false,
  dirty: 1,
});

const newHighlight = (id, sourceId, item, previous) => ({
  id,
  source_id: sourceId,
  text: item.text,
  note: item.note,
  color: COLORS.includes(item.color) ? item.color : 'yellow',
  tags: item.tags || [],
  location: String(item.location || ''),
  favorite: Boolean(item.favorite),
  review_at: 0,
  review_step: 0,
  created_at: item.created_at || Date.now(),
  updated_at: Math.max(Date.now(), (previous?.updated_at || 0) + 1),
  deleted: false,
  dirty: 1,
});

// What to change on a highlight you already have. Returns null when there is nothing new.
function mergePatch(existing, item, isLive) {
  if (!isLive) return item.note && !existing.note && !existing.deleted ? { note: item.note } : null;

  const tags = [...new Set([...existing.tags, ...(item.tags || [])])];
  const hasNewNote = item.note && !existing.note.includes(item.note);
  const note = hasNewNote ? [existing.note, item.note].filter(Boolean).join('\n') : existing.note;
  return hasNewNote || tags.length > existing.tags.length ? { note, tags } : null;
}

// items: [{ source: { title, author, kind, url, cover }, source_id?, text, note, color, tags, ... }]
// live: typed by hand just now, so it may bring back something deleted and add to what is there.
// Imports (not live) never overwrite edits and never bring back deleted highlights.
export async function addHighlights(items, { live = false } = {}) {
  const sources = new Map();
  const highlights = new Map();
  let added = 0;
  let merged = 0;

  for (const rawItem of items) {
    const item = { ...rawItem, text: clean(rawItem.text), note: clean(rawItem.note) };
    if (!item.text && !item.note) continue;

    const source = {
      ...item.source,
      title: squash(clean(item.source.title)) || item.source.url || 'Quick notes',
      kind: item.source.kind || 'article',
    };
    const sourceId = item.source_id || (await makeSourceId(source));
    const knownSource = sources.get(sourceId) || getRow('sources', sourceId);
    if (!knownSource) sources.set(sourceId, newSource(sourceId, source));
    else if (knownSource.deleted && live) {
      sources.set(sourceId, changed(knownSource, { deleted: false }));
    }

    const id = await makeHighlightId(sourceId, item.text, item.note);
    const existing = highlights.get(id) || getRow('highlights', id);
    if (!existing || (existing.deleted && live)) {
      highlights.set(id, newHighlight(id, sourceId, item, existing));
      added++;
      continue;
    }
    const patch = mergePatch(existing, item, live);
    if (patch) {
      highlights.set(id, changed(existing, patch));
      merged++;
    }
  }

  try {
    await saveRows('sources', [...sources.values()]);
    await saveRows('highlights', [...highlights.values()]);
  } finally {
    publishEdit();
  }
  return { added, merged };
}
