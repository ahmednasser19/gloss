import { Link } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { AnimatePresence, type PanInfo } from 'motion/react';
import * as m from 'motion/react-m';
import { useState } from 'react';
import { Button } from '../components/Button';
import { primaryButton, textLink } from '../components/classes';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { ReviewCard } from '../components/ReviewCard';
import { SegmentedControl } from '../components/SegmentedControl';
import { useLibrary } from '../hooks/useLibrary';
import { useListening } from '../hooks/useListening';
import { useIsPhone } from '../hooks/useMediaQuery';
import { useShortcuts } from '../hooks/useShortcuts';
import { hideWords } from '../lib/hiddenWords';
import type { Library } from '../lib/library';
import {
  addMoreToReview,
  goBackInReview,
  hideFromReview,
  markForgotten,
  markReviewed,
  type ReviewMode,
  remainingIds,
  reviewModeStore,
  reviewStore,
  setReviewMode,
} from '../lib/review';
import { canReadAloud } from '../lib/speech';
import { plural } from '../lib/text';
import { showToast } from '../lib/toast';
import type { Highlight, Source } from '../types';

const MODES: { value: ReviewMode; label: string }[] = [
  { value: 'read', label: 'Read' },
  { value: 'remember', label: 'Remember' },
];
const SUBTITLES: Record<ReviewMode, string> = {
  read: 'A few of your highlights to read again today',
  remember: 'Fill in the hidden words from memory',
};

const SWIPE_DISTANCE = 90;
const SWIPE_SPEED = 500;

export function ReviewScreen() {
  const library = useLibrary();
  const set = useStore(reviewStore, value => value);
  const mode = useStore(reviewModeStore, value => value);
  const total = set.ids.length;

  if (!total) return <NothingToReview hasHighlights={library.highlights.length > 0} />;

  const highlight = library.highlightById.get(remainingIds(set)[0] ?? '');
  const source = highlight && library.sourceById.get(highlight.source_id);
  if (!highlight || !source) return <Finished library={library} count={total} />;

  return (
    <div className="mx-auto flex max-w-180 flex-col phone:min-h-[calc(100dvh-160px-env(safe-area-inset-top)-env(safe-area-inset-bottom))]">
      <PageHeader title="Review" subtitle={SUBTITLES[mode]}>
        <SegmentedControl options={MODES} value={mode} onChange={setReviewMode} />
      </PageHeader>
      <Progress position={set.done.length + 1} total={total} />
      <CardStack highlight={highlight} source={source} isFirst={!set.done.length} mode={mode} />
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
  mode: ReviewMode;
}

function CardStack({ highlight, source, isFirst, mode }: CardStackProps) {
  const [direction, setDirection] = useState<Direction>(1);
  const [revealedId, setRevealedId] = useState('');
  const isPhone = useIsPhone();
  const isReading = mode === 'read';
  // Null as well when a passage is too short for gaps: then you just read it.
  const parts = isReading ? null : hideWords(highlight.text);
  const isRevealed = revealedId === highlight.id;
  const isAsking = parts !== null && !isRevealed;

  const next = () => {
    setDirection(1);
    markReviewed(highlight);
  };
  const forget = () => {
    setDirection(1);
    markForgotten(highlight);
  };
  const reveal = () => setRevealedId(highlight.id);
  const goBack = () => {
    if (isFirst) return;
    setDirection(-1);
    setRevealedId('');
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
  const { isListening, toggleListening } = useListening(
    `${highlight.text || highlight.note}\n${source.title}`,
    isReading,
    next,
  );
  useShortcuts({ ArrowRight: isAsking ? reveal : next, ArrowLeft: goBack });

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
            drag={isPhone && isReading ? 'x' : false}
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={finishSwipe}
          >
            <ReviewCard
              highlight={highlight}
              source={source}
              parts={parts}
              isRevealed={isRevealed}
            />
          </m.div>
        </AnimatePresence>
      </div>
      <div className="pt-5 phone:mt-auto">
        {parts && isRevealed ? (
          <div className="grid grid-cols-2 gap-2.5">
            <Button isQuiet onClick={forget}>
              Not yet
            </Button>
            <Button onClick={next}>I knew it</Button>
          </div>
        ) : (
          <div className="grid grid-cols-[1fr_2fr] gap-2.5">
            <Button isQuiet disabled={isFirst} onClick={goBack}>
              Back
            </Button>
            <Button onClick={isAsking ? reveal : next}>{isAsking ? 'Show answer' : 'Next'}</Button>
          </div>
        )}
        <div className="mt-2 flex flex-wrap justify-center gap-x-6">
          {isReading && canReadAloud() && (
            <button type="button" className={textLink} onClick={toggleListening}>
              <Icon name={isListening ? 'stop' : 'sound'} />
              {isListening ? 'Stop' : 'Listen'}
            </button>
          )}
          <button type="button" className={textLink} onClick={hide}>
            Don’t show this one again
          </button>
        </div>
      </div>
    </>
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
