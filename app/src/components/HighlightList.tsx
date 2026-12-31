import { useGrowingCount } from '../hooks/useGrowingCount';
import { useSelection } from '../hooks/useSelection';
import type { Highlight, Source } from '../types';
import { textLink } from './classes';
import { HighlightCard } from './HighlightCard';
import { SelectionBar } from './SelectionBar';

interface HighlightListProps {
  highlights: Highlight[];
  sourceById: Map<string, Source>;
  showSource?: boolean;
}

export function HighlightList({ highlights, sourceById, showSource = false }: HighlightListProps) {
  const { count, endRef } = useGrowingCount();
  const selection = useSelection(highlights);
  const { isSelecting } = selection;
  return (
    <>
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          className={textLink}
          onClick={isSelecting ? selection.stop : selection.start}
        >
          {isSelecting ? 'Stop selecting' : 'Select'}
        </button>
      </div>
      {highlights.slice(0, count).map(highlight => {
        const source = sourceById.get(highlight.source_id);
        return (
          source && (
            <HighlightCard
              key={highlight.id}
              highlight={highlight}
              source={source}
              showSource={showSource}
              isSelecting={isSelecting}
              isSelected={isSelecting && selection.isSelected(highlight.id)}
              onToggle={selection.toggle}
            />
          )
        );
      })}
      {/* A new key makes the browser check again whether the end is near. */}
      {highlights.length > count && <div key={count} ref={endRef} className="h-15" />}
      {isSelecting && (
        <>
          <div className="h-40" /> {/* so the bar never covers the last highlight */}
          <SelectionBar
            selected={selection.selected}
            total={highlights.length}
            onSelectAll={selection.selectAll}
            onClear={selection.clear}
            onDone={selection.stop}
          />
        </>
      )}
    </>
  );
}
