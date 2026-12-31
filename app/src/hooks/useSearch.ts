import { useDeferredValue, useMemo, useState } from 'react';
import { searchHighlights } from '../lib/search';
import type { Highlight, Source } from '../types';

// Typing stays instant: React updates the results as soon as it has time.
export function useSearch(highlights: Highlight[], sourceById: Map<string, Source>) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const results = useMemo(
    () => searchHighlights(highlights, sourceById, deferredQuery),
    [highlights, sourceById, deferredQuery],
  );
  return { query, setQuery, results, isSearching: deferredQuery.trim() !== '' };
}
