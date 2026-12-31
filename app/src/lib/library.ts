import { Store } from '@tanstack/react-store';
import type { Highlight, NewHighlight, NewSource, Source, TableName, TableRows } from '../types';
import { makeHighlightId, makeSourceId } from './ids';
import { clearRows, readRows, writeRows } from './storage';
import { clean, isColor, plural, squash } from './text';
import { errorMessage, showToast } from './toast';

// All rows, including deleted ones, which other devices still need to hear about.
// Rows are never changed in place: an edit puts a new object in the map.
const tables: { [T in TableName]: Map<string, TableRows[T]> } = {
  sources: new Map(),
  highlights: new Map(),
};
const TABLE_NAMES: TableName[] = ['sources', 'highlights'];

export interface Library {
  highlights: Highlight[]; // newest first
  sources: Source[];
  bySource: Map<string, Highlight[]>; // in reading order
  highlightById: Map<string, Highlight>;
  sourceById: Map<string, Source>;
  tags: { name: string; count: number }[];
  collections: string[];
}

// What the screens show. It is rebuilt by refreshLibrary, after rows change.
export const libraryStore = new Store(buildLibrary());
let isStale = false;

const editListeners = new Set<() => void>();
export const onLocalEdit = (listener: () => void) => editListeners.add(listener);

function buildLibrary(): Library {
  const highlights: Highlight[] = [];
  const bySource = new Map<string, Highlight[]>();
  const tagCounts = new Map<string, number>();

  for (const highlight of tables.highlights.values()) {
    const source = tables.sources.get(highlight.source_id);
    if (highlight.deleted || !source || source.deleted) continue;
    highlights.push(highlight);
    const siblings = bySource.get(source.id);
    if (siblings) siblings.push(highlight);
    else bySource.set(source.id, [highlight]);
    for (const tag of highlight.tags) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
  }

  highlights.sort((a, b) => b.created_at - a.created_at);

  const newest = new Map<string, number>();
  const sources: Source[] = [];
  for (const [id, list] of bySource) {
    newest.set(
      id,
      list.reduce((latest, h) => Math.max(latest, h.created_at), 0),
    );
    const source = tables.sources.get(id);
    if (source) sources.push(source);
    list.sort((a, b) => position(a) - position(b) || a.created_at - b.created_at);
  }
  const newestIn = (source: Source) => newest.get(source.id) ?? 0;
  sources.sort((a, b) => newestIn(b) - newestIn(a));

  return {
    highlights,
    sources,
    bySource,
    highlightById: new Map(highlights.map(h => [h.id, h])),
    sourceById: new Map(sources.map(s => [s.id, s])),
    tags: [...tagCounts]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    collections: [...new Set(sources.flatMap(source => source.collections))].sort((a, b) =>
      a.localeCompare(b),
    ),
  };
}

const position = (highlight: Highlight) => Number(highlight.location.match(/\d+/)?.[0] ?? 0);

export function refreshLibrary() {
  if (!isStale) return;
  isStale = false;
  libraryStore.setState(buildLibrary);
}

function publishEdit() {
  refreshLibrary();
  for (const listener of editListeners) listener();
}

// Rows saved by an older version of Gloss lack the newest columns.
const NEW_COLUMNS: { [T in TableName]: Partial<TableRows[T]> } = {
  sources: { collections: [], merged_into: null },
  highlights: {},
};

async function loadTable<T extends TableName>(table: T) {
  for (const row of await readRows(table)) {
    tables[table].set(row.id, { ...NEW_COLUMNS[table], ...row });
  }
}

export async function loadLibrary() {
  await Promise.all(TABLE_NAMES.map(loadTable));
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
export const getRow = <T extends TableName>(table: T, id: string): TableRows[T] | undefined =>
  tables[table].get(id);
export const getUnsyncedRows = <T extends TableName>(table: T): TableRows[T][] =>
  [...tables[table].values()].filter(row => row.dirty);
export const countUnsynced = () =>
  getUnsyncedRows('sources').length + getUnsyncedRows('highlights').length;

// Call refreshLibrary afterwards to show the change.
export function saveRows<T extends TableName>(table: T, rows: TableRows[T][]) {
  if (rows.length) isStale = true;
  for (const row of rows) tables[table].set(row.id, row);
  return writeRows(table, rows);
}

// ---- editing ----
const changed = <R extends Source | Highlight>(row: R, patch: Partial<R>): R => ({
  ...row,
  ...patch,
  updated_at: Math.max(Date.now(), row.updated_at + 1),
  dirty: 1 as const,
});

async function saveEdits<T extends TableName>(table: T, rows: TableRows[T][]) {
  if (!rows.length) return;
  const saved = saveRows(table, rows);
  publishEdit();
  try {
    await saved;
  } catch (error) {
    showToast(errorMessage(error));
  }
}

// Edits many highlights as one change. patchOf: what to change on each of them.
export function editHighlights(
  ids: string[],
  patchOf: (highlight: Highlight) => Partial<Highlight>,
) {
  const rows = ids.map(id => getRow('highlights', id)).filter(row => row !== undefined);
  return saveEdits(
    'highlights',
    rows.map(row => changed(row, patchOf(row))),
  );
}
export const editHighlight = (id: string, patch: Partial<Highlight>) =>
  editHighlights([id], () => patch);

// Deletes highlights and offers to undo it. A source without highlights is no longer shown.
export function deleteHighlights(ids: string[]) {
  const setDeleted = (deleted: boolean) => editHighlights(ids, () => ({ deleted }));
  setDeleted(true);
  const undo = () => setDeleted(false);
  showToast(`${plural(ids.length, 'highlight')} deleted`, { label: 'Undo', onClick: undo });
}

export async function editSource(id: string, patch: Partial<Source>) {
  const source = getRow('sources', id);
  if (source) await saveEdits('sources', [changed(source, patch)]);
}

// Moves everything from one source to another, and offers to undo it. The old source stays as a
// signpost, so highlights that arrive under its name later end up in the right place too.
export async function mergeSources(from: Source, into: Source) {
  const moved = [...tables.highlights.values()].filter(row => row.source_id === from.id);
  const signposts = [...tables.sources.values()].filter(row => row.merged_into === from.id);
  const move = async (sourceId: string, intoPatch: Partial<Source>, target: string | null) => {
    const kept = getRow('sources', into.id) ?? into;
    await saveEdits('sources', [
      changed(kept, intoPatch),
      changed(getRow('sources', from.id) ?? from, { merged_into: target }),
      ...signposts.map(row => changed(getRow('sources', row.id) ?? row, { merged_into: sourceId })),
    ]);
    await editHighlights(
      moved.map(row => row.id),
      () => ({ source_id: sourceId }),
    );
  };

  const { author, url, cover, collections, merged_into } = into;
  const completed = {
    author: author || from.author,
    url: url || from.url,
    cover: cover || from.cover,
    collections: [...new Set([...collections, ...from.collections])],
    merged_into: null,
  };
  await move(into.id, completed, into.id);
  showToast('Merged', {
    label: 'Undo',
    onClick: () => move(from.id, { author, url, cover, collections, merged_into }, null),
  });
}

// ---- adding ----
const newSource = (id: string, source: NewSource & Pick<Source, 'kind'>): Source => ({
  id,
  title: source.title,
  author: clean(source.author),
  kind: source.kind,
  url: source.url || '',
  cover: source.cover || '',
  collections: source.collections || [],
  merged_into: null,
  created_at: Date.now(),
  updated_at: Date.now(),
  deleted: false,
  dirty: 1,
});

type CleanItem = NewHighlight & { text: string; note: string };

const newHighlight = (
  id: string,
  sourceId: string,
  item: CleanItem,
  previous?: Highlight,
): Highlight => ({
  id,
  source_id: sourceId,
  text: item.text,
  note: item.note,
  color: isColor(item.color) ? item.color : 'yellow',
  tags: item.tags || [],
  location: item.location || '',
  favorite: Boolean(item.favorite),
  review_at: 0,
  review_step: 0,
  created_at: item.created_at || Date.now(),
  updated_at: Math.max(Date.now(), (previous?.updated_at || 0) + 1),
  deleted: false,
  dirty: 1,
});

// What to change on a highlight you already have. Returns null when there is nothing new.
function mergePatch(
  existing: Highlight,
  item: CleanItem,
  isLive: boolean,
): Partial<Highlight> | null {
  if (!isLive) return item.note && !existing.note && !existing.deleted ? { note: item.note } : null;

  const tags = [...new Set([...existing.tags, ...(item.tags || [])])];
  const hasNewNote = item.note && !existing.note.includes(item.note);
  const note = hasNewNote ? [existing.note, item.note].filter(Boolean).join('\n') : existing.note;
  return hasNewNote || tags.length > existing.tags.length ? { note, tags } : null;
}

// live: typed by hand just now, so it may bring back something deleted and add to what is there.
// Imports (not live) never overwrite edits and never bring back deleted highlights.
export async function addHighlights(items: NewHighlight[], { live = false } = {}) {
  const sources = new Map<string, Source>();
  const highlights = new Map<string, Highlight>();
  let added = 0;
  let merged = 0;

  for (const rawItem of items) {
    const item = { ...rawItem, text: clean(rawItem.text), note: clean(rawItem.note) };
    if (!item.text && !item.note) continue;

    const source = {
      ...item.source,
      title: squash(clean(item.source.title)) || item.source.url || 'Quick notes',
      kind: item.source.kind ?? ('article' as const),
    };
    const sourceId = item.source_id || (await makeSourceId(source));
    const knownSource = sources.get(sourceId) || getRow('sources', sourceId);
    if (!knownSource) sources.set(sourceId, newSource(sourceId, source));
    else if (knownSource.deleted && live) {
      sources.set(sourceId, changed(knownSource, { deleted: false }));
    }

    // The id still comes from the old name, so nothing is saved twice after merging.
    const id = item.id || (await makeHighlightId(sourceId, item.text, item.note));
    const shelfId = knownSource?.merged_into || sourceId;
    const existing = highlights.get(id) || getRow('highlights', id);
    if (!existing || (existing.deleted && live)) {
      highlights.set(id, newHighlight(id, shelfId, item, existing));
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
