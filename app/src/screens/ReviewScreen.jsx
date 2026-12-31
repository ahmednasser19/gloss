import { Link } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { useState } from 'react';
import { EmptyState } from '../components/EmptyState.jsx';
import { useLibrary } from '../hooks/useLibrary.js';
import { useShortcuts } from '../hooks/useShortcuts.js';
import {
  addMoreToReview,
  answerReview,
  remainingIds,
  reviewGap,
  reviewStore,
} from '../lib/review.js';
import { plural } from '../lib/text.js';
import { showToast } from '../lib/toast.js';

const LONG_TEXT = 420;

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

  const highlight = library.highlightById.get(remainingIds(set)[0]);
  return (
    <div className="review">
      <ProgressBar set={set} highlightById={library.highlightById} />
      {highlight ? (
        <ReviewCard
          key={highlight.id}
          highlight={highlight}
          source={library.sourceById.get(highlight.source_id)}
        />
      ) : (
        <Finished library={library} count={set.ids.length} />
      )}
    </div>
  );
}

function ProgressBar({ set, highlightById }) {
  return (
    <div className="bar" role="img" aria-label={`${set.done.length} of ${set.ids.length} reviewed`}>
      {set.ids.map(id => {
        const color = highlightById.get(id)?.color || 'yellow';
        return <i key={id} className={set.done.includes(id) ? `${color} on` : color} />;
      })}
    </div>
  );
}

function ReviewCard({ highlight, source }) {
  const [isNoteShown, setIsNoteShown] = useState(false);
  const { text, note, color } = highlight;
  const passage = text || note;
  const hiddenNote = text && note;

  const answers = [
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
      <div className={passage.length > LONG_TEXT ? 'card long' : 'card'}>
        <blockquote dir="auto">
          <mark className={color}>{passage}</mark>
        </blockquote>
        {hiddenNote &&
          (isNoteShown ? (
            <div className="note">
              <span dir="auto">{note}</span>
            </div>
          ) : (
            <button type="button" className="link" onClick={showNote}>
              Show my note
            </button>
          ))}
        <Link className="src" to="/source/$sourceId" params={{ sourceId: source.id }} dir="auto">
          {[source.title, source.author].filter(Boolean).join(', ')}
        </Link>
      </div>
      <div className="answers">
        {answers.map(answer => (
          <button key={answer.id} type="button" onClick={() => answerReview(highlight, answer.id)}>
            {answer.label}
            <small>{answer.when}</small>
          </button>
        ))}
      </div>
    </>
  );
}

function Finished({ library, count }) {
  const reviewMore = () => {
    if (!addMoreToReview(library)) showToast('You have seen everything that is due');
  };
  return (
    <>
      <div className="card">
        <h1>That’s today’s set</h1>
        <p>You reviewed {plural(count, 'highlight')}. A new set is ready tomorrow.</p>
        <button type="button" className="btn quiet" onClick={reviewMore}>
          Review more now
        </button>
      </div>
      <div className="answers" />
    </>
  );
}
