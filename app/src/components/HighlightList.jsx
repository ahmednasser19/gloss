import { useGrowingCount } from '../hooks/useGrowingCount.js';
import { HighlightCard } from './HighlightCard.jsx';

export function HighlightList({ highlights, sourceById, showSource = false }) {
  const { count, endRef } = useGrowingCount();
  return (
    <>
      {highlights.slice(0, count).map(highlight => (
        <HighlightCard
          key={highlight.id}
          highlight={highlight}
          source={sourceById.get(highlight.source_id)}
          showSource={showSource}
        />
      ))}
      {/* A new key makes the browser check again whether the end is near. */}
      {highlights.length > count && <div key={count} ref={endRef} className="list-end" />}
    </>
  );
}
