import { useGrowingCount } from '../hooks/useGrowingCount';
import type { Highlight, Source } from '../types';
import { HighlightCard } from './HighlightCard';

interface HighlightListProps {
  highlights: Highlight[];
  sourceById: Map<string, Source>;
  showSource?: boolean;
}

export function HighlightList({ highlights, sourceById, showSource = false }: HighlightListProps) {
  const { count, endRef } = useGrowingCount();
  return (
    <>
      {highlights.slice(0, count).map(highlight => {
        const source = sourceById.get(highlight.source_id);
        return (
          source && (
            <HighlightCard
              key={highlight.id}
              highlight={highlight}
              source={source}
              showSource={showSource}
            />
          )
        );
      })}
      {/* A new key makes the browser check again whether the end is near. */}
      {highlights.length > count && <div key={count} ref={endRef} className="h-15" />}
    </>
  );
}
