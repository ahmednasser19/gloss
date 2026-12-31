import { Link } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { AnimatePresence, type PanInfo } from 'motion/react';
import * as m from 'motion/react-m';
import { useState } from 'react';
import { Button } from '../components/Button';
import { primaryButton, textLink } from '../components/classes';
import { EmptyState } from '../components/EmptyState';
import { Note } from '../components/Note';
import { PageHeader } from '../components/PageHeader';
import { Passage } from '../components/Passage';
import { useLibrary } from '../hooks/useLibrary';
import { useIsPhone } from '../hooks/useMediaQuery';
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
const SWIPE_DISTANCE = 90;
const SWIPE_SPEED = 500;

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
      <CardStack highlight={highlight} source={source} isFirst={!set.done.length} />
    </div>
  );
}

function Progress({ position, total }: { position: number; total: number }) {
  return (
    <div className="mb-4 flex items-center gap-3.5 text-sm text-soft">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
        <m.div
          className="h-full origin-left rounded-full bg-accent"
          initial={false}
          animate={{ scaleX: position / total }}
        />
      </div>
      <span role="status">
        {position} of {total}
      </span>
    </div>
  );
}

// 1: the next card comes from the right. -1: the previous one comes back from the left.
type Direction = 1 | -1;
const slide = {
  enter: (direction: Direction) => ({ opacity: 0, x: direction * 60 }),
  center: { opacity: 1, x: 0 },
  leave: (direction: Direction) => ({ opacity: 0, x: direction * -90 }),
};

interface CardStackProps {
  highlight: Highlight;
  source: Source;
  isFirst: boolean;
}

function CardStack({ highlight, source, isFirst }: CardStackProps) {
  const [direction, setDirection] = useState<Direction>(1);
  const isPhone = useIsPhone();

  const next = () => {
    setDirection(1);
    markReviewed(highlight);
  };
  const goBack = () => {
    if (isFirst) return;
    setDirection(-1);
    goBackInReview();
  };
  const hide = () => {
    setDirection(1);
    const undo = hideFromReview(highlight);
    showToast('It won’t come up in Review again', { label: 'Undo', onClick: undo });
  };
  const finishSwipe = (_event: unknown, { offset, velocity }: PanInfo) => {
    if (offset.x < -SWIPE_DISTANCE || velocity.x < -SWIPE_SPEED) next();
    else if (offset.x > SWIPE_DISTANCE || velocity.x > SWIPE_SPEED) goBack();
  };
  useShortcuts({ ArrowRight: next, ArrowLeft: goBack });

  return (
    <>
      <div className="grid">
        <AnimatePresence initial={false} custom={direction}>
          <m.div
            key={highlight.id}
            className="col-start-1 row-start-1 grid min-w-0"
            custom={direction}
            variants={slide}
            initial="enter"
            animate="center"
            exit="leave"
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            drag={isPhone ? 'x' : false}
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={finishSwipe}
          >
            <ReviewCard highlight={highlight} source={source} />
          </m.div>
        </AnimatePresence>
      </div>
      <div className="pt-5 phone:mt-auto">
        <div className="grid grid-cols-[1fr_2fr] gap-2.5">
          <Button isQuiet disabled={isFirst} onClick={goBack}>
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
    </>
  );
}

function ReviewCard({ highlight, source }: { highlight: Highlight; source: Source }) {
  const { text, note, color } = highlight;
  const passage = text || note;
  const textSize = passage.length > LONG_TEXT ? 'text-[19px]' : 'text-[clamp(21px,2.6vw,27px)]';
  return (
    <article className="glass flex min-h-72 flex-col rounded-3xl px-9.5 py-9 phone:px-5.5 phone:py-6.5">
      <Passage color={color} className={`leading-[1.62] ${textSize}`}>
        {passage}
      </Passage>
      {text && note && <Note className="mt-5.5 text-[17px]">{note}</Note>}
      <Link
        className="mt-auto block pt-6.5 text-soft hover:underline"
        to="/source/$sourceId"
        params={{ sourceId: source.id }}
        dir="auto"
        draggable={false}
      >
        {[source.title, source.author].filter(Boolean).join(', ')}
      </Link>
    </article>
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
