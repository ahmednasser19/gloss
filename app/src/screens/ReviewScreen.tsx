import { Link } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { Button } from '../components/Button';
import { primaryButton, textLink } from '../components/classes';
import { EmptyState } from '../components/EmptyState';
import { Note } from '../components/Note';
import { PageHeader } from '../components/PageHeader';
import { Passage } from '../components/Passage';
import { useLibrary } from '../hooks/useLibrary';
import { useShortcuts } from '../hooks/useShortcuts';
import type { Library } from '../lib/library';
import {
  addMoreToReview,
  goBackInReview,
  hideFromReview,
  markReviewed,
  remainingIds,
  reviewStore,
} from '../lib/review';
import { plural } from '../lib/text';
import { showToast } from '../lib/toast';
import type { Highlight, Source } from '../types';

const LONG_TEXT = 420;

export function ReviewScreen() {
  const library = useLibrary();
  const set = useStore(reviewStore, value => value);
  const total = set.ids.length;

  if (!total) return <NothingToReview hasHighlights={library.highlights.length > 0} />;

  const highlight = library.highlightById.get(remainingIds(set)[0] ?? '');
  const source = highlight && library.sourceById.get(highlight.source_id);
  if (!highlight || !source) return <Finished library={library} count={total} />;

  return (
    <div className="mx-auto flex max-w-180 flex-col phone:min-h-[calc(100dvh-160px-env(safe-area-inset-top)-env(safe-area-inset-bottom))]">
      <PageHeader title="Review" subtitle="A few of your highlights to read again today" />
      <Progress position={set.done.length + 1} total={total} />
      <ReviewCard key={highlight.id} highlight={highlight} source={source} />
      <Controls highlight={highlight} isFirst={!set.done.length} />
    </div>
  );
}

function Progress({ position, total }: { position: number; total: number }) {
  return (
    <div className="mb-4 flex items-center gap-3.5 text-sm text-soft">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
        <div
          className="h-full origin-left rounded-full bg-accent transition-transform duration-300 ease-smooth"
          style={{ transform: `scaleX(${position / total})` }}
        />
      </div>
      <span role="status">
        {position} of {total}
      </span>
    </div>
  );
}

function ReviewCard({ highlight, source }: { highlight: Highlight; source: Source }) {
  const { text, note, color } = highlight;
  const passage = text || note;
  const textSize = passage.length > LONG_TEXT ? 'text-[19px]' : 'text-[clamp(21px,2.6vw,27px)]';
  return (
    <article className="glass flex min-h-72 animate-turn flex-col rounded-3xl px-9.5 py-9 phone:px-5.5 phone:py-6.5">
      <Passage color={color} className={`leading-[1.62] ${textSize}`}>
        {passage}
      </Passage>
      {text && note && <Note className="mt-5.5 text-[17px]">{note}</Note>}
      <Link
        className="mt-auto block pt-6.5 text-soft hover:underline"
        to="/source/$sourceId"
        params={{ sourceId: source.id }}
        dir="auto"
      >
        {[source.title, source.author].filter(Boolean).join(', ')}
      </Link>
    </article>
  );
}

function Controls({ highlight, isFirst }: { highlight: Highlight; isFirst: boolean }) {
  const next = () => markReviewed(highlight);
  const hide = () => {
    const undo = hideFromReview(highlight);
    showToast('It won’t come up in Review again', { label: 'Undo', onClick: undo });
  };
  useShortcuts({ ArrowRight: next, ArrowLeft: goBackInReview });

  return (
    <div className="pt-5 phone:mt-auto">
      <div className="grid grid-cols-[1fr_2fr] gap-2.5">
        <Button isQuiet disabled={isFirst} onClick={goBackInReview}>
          Back
        </Button>
        <Button onClick={next}>Next</Button>
      </div>
      <div className="mt-2 text-center">
        <button type="button" className={textLink} onClick={hide}>
          Don’t show this one again
        </button>
      </div>
    </div>
  );
}

function Finished({ library, count }: { library: Library; count: number }) {
  const showMore = () => {
    if (!addMoreToReview(library)) showToast('You have seen everything for now');
  };
  return (
    <EmptyState
      title="Done for today"
      text={`You read ${plural(count, 'highlight')} again. Come back tomorrow for more.`}
    >
      <Link className={primaryButton} to="/">
        Back to Library
      </Link>
      <Button isQuiet onClick={showMore}>
        Show me more
      </Button>
    </EmptyState>
  );
}

function NothingToReview({ hasHighlights }: { hasHighlights: boolean }) {
  return hasHighlights ? (
    <EmptyState
      title="Nothing to review today"
      text="You are up to date. Your highlights come back here after a while."
    />
  ) : (
    <EmptyState
      title="Nothing to review yet"
      text="Save a few highlights, and some of them will come up here every day to read again."
    />
  );
}
