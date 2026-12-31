import { useCallback, useState } from 'react';
import type { Highlight } from '../types';

// Which highlights are ticked. Ones hidden by a search are never part of `selected`.
export function useSelection(highlights: Highlight[]) {
  const [isSelecting, setIsSelecting] = useState(false);
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());

  const toggle = useCallback((id: string) => {
    setIds(current => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  return {
    isSelecting,
    selected: isSelecting ? highlights.filter(highlight => ids.has(highlight.id)) : [],
    isSelected: (id: string) => ids.has(id),
    toggle,
    start: () => setIsSelecting(true),
    stop: () => {
      setIsSelecting(false);
      setIds(new Set());
    },
    selectAll: () => setIds(new Set(highlights.map(highlight => highlight.id))),
    clear: () => setIds(new Set()),
  };
}
