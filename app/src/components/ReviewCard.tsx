import { Link } from '@tanstack/react-router';
import type { Part } from '../lib/hiddenWords';
import type { Highlight, Source } from '../types';
import { Note } from './Note';
import { Passage } from './Passage';

const LONG_TEXT = 420;

interface ReviewCardProps {
  highlight: Highlight;
  source: Source;
  parts: Part[] | null; // the passage with gaps, in Remember mode
  isRevealed: boolean;
}

export function ReviewCard({ highlight, source, parts, isRevealed }: ReviewCardProps) {
  const { text, note, color } = highlight;
  const passage = text || note;
  const textSize = passage.length > LONG_TEXT ? 'text-[19px]' : 'text-[clamp(21px,2.6vw,27px)]';
  const isAsking = parts !== null && !isRevealed;
  return (
    <article className="glass flex min-h-72 flex-col rounded-3xl px-9.5 py-9 phone:px-5.5 phone:py-6.5">
      <Passage color={color} className={`leading-[1.62] ${textSize}`}>
        {parts ? <Gaps parts={parts} isRevealed={isRevealed} /> : passage}
      </Passage>
      {/* The note could give the answer away. */}
      {text && note && !isAsking && <Note className="mt-5.5 text-[17px]">{note}</Note>}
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

function Gaps({ parts, isRevealed }: { parts: Part[]; isRevealed: boolean }) {
  let position = 0;
  return parts.map(({ text, isHidden }) => {
    const key = position;
    position += text.length;
    if (!isHidden) return text;
    if (isRevealed) {
      return (
        <b key={key} className="font-bold underline decoration-accent decoration-2">
          {text}
        </b>
      );
    }
    return (
      <span
        key={key}
        role="img"
        aria-label="hidden word"
        className="rounded-md bg-ink/75 text-transparent select-none"
      >
        {text}
      </span>
    );
  });
}
