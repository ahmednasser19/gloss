import { Link } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { useLibrary } from '../hooks/useLibrary';
import { onThisDay } from '../lib/calendar';
import { remainingIds, reviewStore } from '../lib/review';
import { plural } from '../lib/text';
import { Icon } from './Icon';

const CARD =
  'glass flex min-w-0 flex-1 basis-75 items-center gap-4 rounded-[20px] p-4 transition duration-200 ease-spring active:scale-98';

// What there is to do and see today. Each card is only there when it has something to show.
export function TodayCards() {
  const { highlights, sourceById } = useLibrary();
  const toReview = useStore(reviewStore, set => remainingIds(set).length);
  const memory = onThisDay(highlights);
  if (!toReview && !memory) return null;

  return (
    <div className="arrive mb-8 flex flex-wrap gap-3.5">
      {toReview > 0 && (
        <Link to="/review" className={CARD}>
          <span className="glossy grid size-11 flex-none place-items-center rounded-xl text-on-accent">
            <Icon name="review" />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block font-semibold">Today’s review</b>
            <span className="text-soft">{plural(toReview, 'highlight')} to read again</span>
          </span>
          <span className="font-semibold text-accent">Start</span>
        </Link>
      )}
      {memory && (
        <Link
          to="/source/$sourceId"
          params={{ sourceId: memory.highlight.source_id }}
          className={CARD}
        >
          <span className="min-w-0 flex-1">
            <b className="block font-semibold">{memory.label}</b>
            <span dir="auto" className="line-clamp-2 font-read">
              {memory.highlight.text || memory.highlight.note}
            </span>
            <span dir="auto" className="block truncate text-sm text-soft">
              {sourceById.get(memory.highlight.source_id)?.title}
            </span>
          </span>
        </Link>
      )}
    </div>
  );
}
