import { Link } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { useState } from 'react';
import { Button } from '../components/Button';
import { TINTS, textLink } from '../components/classes';
import { EmptyState } from '../components/EmptyState';
import { Note } from '../components/Note';
import { Passage } from '../components/Passage';
import { useLibrary } from '../hooks/useLibrary';
import { useShortcuts } from '../hooks/useShortcuts';
import type { Library } from '../lib/library';
import {
  type Answer,
  addMoreToReview,
  answerReview,
  type ReviewSet,
  remainingIds,
  reviewGap,
  reviewStore,
} from '../lib/review';
import { plural } from '../lib/text';
import { showToast } from '../lib/toast';
import type { Highlight, Source } from '../types';

const LONG_TEXT = 420;
const CARD = 'glass animate-turn rounded-3xl px-9.5 py-10 phone:px-5.5 phone:py-6.5';

export function ReviewScreen() {
  const library = useLibrary();
  const set = useStore(reviewStore, value => value);

  if (!set.ids.length) {
    return (
      <EmptyState
        title="Nothing to review yet"
        text="Save a few highlights and a short set will be ready here every day."
      />
    );
  }

  const highlight = library.highlightById.get(remainingIds(set)[0] ?? '');
  const source = highlight && library.sourceById.get(highlight.source_id);
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-150px)] max-w-180 flex-col gap-6 phone:min-h-[calc(100dvh-160px-env(safe-area-inset-top)-env(safe-area-inset-bottom))]">
      <ProgressBar set={set} highlightById={library.highlightById} />
      {highlight && source ? (
        <ReviewCard key={highlight.id} highlight={highlight} source={source} />
      ) : (
        <Finished library={library} count={set.ids.length} />
      )}
    </div>
  );
}

interface ProgressBarProps {
  set: ReviewSet;
  highlightById: Map<string, Highlight>;
}

function ProgressBar({ set, highlightById }: ProgressBarProps) {
  return (
    <div
      className="mb-auto flex gap-1.25"
      role="img"
      aria-label={`${set.done.length} of ${set.ids.length} reviewed`}
    >
      {set.ids.map(id => {
        const color = highlightById.get(id)?.color || 'yellow';
        const fill = set.done.includes(id)
          ? 'bg-(--tint) bg-linear-to-b from-white/50 to-transparent to-60%'
          : 'bg-line';
        return <i key={id} className={`h-2 flex-1 rounded-full ${TINTS[color]} ${fill}`} />;
      })}
    </div>
  );
}

function ReviewCard({ highlight, source }: { highlight: Highlight; source: Source }) {
  const [isNoteShown, setIsNoteShown] = useState(false);
  const { text, note, color } = highlight;
  const passage = text || note;
  const hiddenNote = text && note;

  const answers: { id: Answer; label: string; when: string }[] = [
    { id: 'soon', label: 'Soon', when: 'In 2 days' },
    { id: 'later', label: 'Later', when: `In ${plural(reviewGap(highlight), 'day')}` },
    { id: 'never', label: 'I know this', when: 'Stop showing it' },
  ];
  const showNote = () => setIsNoteShown(true);

  useShortcuts({
    1: () => answerReview(highlight, 'soon'),
    2: () => answerReview(highlight, 'later'),
    3: () => answerReview(highlight, 'never'),
    ' ': showNote,
  });

  return (
    <>
      <div className={CARD}>
        <Passage
          color={color}
          className={`leading-[1.62] ${passage.length > LONG_TEXT ? 'text-[19px]' : 'text-[clamp(21px,2.6vw,27px)]'}`}
        >
          {passage}
        </Passage>
        {hiddenNote &&
          (isNoteShown ? (
            <Note className="mt-5.5 text-[17px]">{note}</Note>
          ) : (
            <button type="button" className={`mt-5 ${textLink}`} onClick={showNote}>
              Show my note
            </button>
          ))}
        <Link
          className="mt-6.5 block text-soft hover:underline"
          to="/source/$sourceId"
          params={{ sourceId: source.id }}
          dir="auto"
        >
          {[source.title, source.author].filter(Boolean).join(', ')}
        </Link>
      </div>
      <div className="mt-auto grid grid-cols-3 gap-2.5">
        {answers.map(answer => (
          <button
            key={answer.id}
            type="button"
            className="glass rounded-2xl px-2.5 py-3.25 font-semibold transition duration-200 ease-spring hover:-translate-y-0.5 active:translate-y-0 active:scale-96"
            onClick={() => answerReview(highlight, answer.id)}
          >
            {answer.label}
            <small className="block text-sm font-normal text-soft">{answer.when}</small>
          </button>
        ))}
      </div>
    </>
  );
}

function Finished({ library, count }: { library: Library; count: number }) {
  const reviewMore = () => {
    if (!addMoreToReview(library)) showToast('You have seen everything that is due');
  };
  return (
    <>
      <div className={CARD}>
        <h1 className="font-read text-[34px] leading-[1.12] font-semibold phone:text-[30px]">
          That’s today’s set
        </h1>
        <p className="mt-2.5 mb-6 text-soft">
          You reviewed {plural(count, 'highlight')}. A new set is ready tomorrow.
        </p>
        <Button isQuiet onClick={reviewMore}>
          Review more now
        </Button>
      </div>
      <div className="mt-auto" />
    </>
  );
}
