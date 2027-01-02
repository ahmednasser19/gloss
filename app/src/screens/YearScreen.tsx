import { Link } from '@tanstack/react-router';
import { type ReactNode, useState } from 'react';
import { Button } from '../components/Button';
import { chip } from '../components/classes';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { ShareDialog } from '../components/ShareDialog';
import { useLibrary } from '../hooks/useLibrary';
import { summarizeYear, yearsWithHighlights } from '../lib/calendar';
import { drawYearCard } from '../lib/shareCard';
import { plural } from '../lib/text';

export function YearScreen() {
  const library = useLibrary();
  const [chosen, setChosen] = useState<number | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const years = yearsWithHighlights(library.highlights);
  const year = chosen !== null && years.includes(chosen) ? chosen : years[0];

  if (year === undefined) {
    return <EmptyState title="Your year" text="Save a few highlights, then come back here." />;
  }

  const summary = summarizeYear(library, year);
  const { count, sourceCount, streak, topSources, topics } = summary;
  return (
    <div className="mx-auto max-w-180">
      <PageHeader title={`Your ${year}`}>
        {years.length > 1 &&
          years.map(value => (
            <button
              key={value}
              type="button"
              className={chip}
              aria-pressed={value === year}
              onClick={() => setChosen(value)}
            >
              {value}
            </button>
          ))}
      </PageHeader>
      <div className="glass arrive grid grid-cols-1 gap-8 rounded-3xl px-9.5 py-9 phone:px-5.5 phone:py-6.5">
        <p className="font-read text-[clamp(23px,3vw,30px)] leading-snug">
          You saved <b className="text-accent">{plural(count, 'highlight')}</b> from{' '}
          <b className="text-accent">{plural(sourceCount, 'source')}</b>
          {streak > 1 && (
            <>
              , with <b className="text-accent">{streak} days in a row</b> at your best
            </>
          )}
          .
        </p>
        <Part title="You highlighted these the most">
          <ol className="grid grid-cols-1 gap-1">
            {topSources.map(({ source, count: inSource }) => (
              <li key={source.id}>
                <Link
                  to="/source/$sourceId"
                  params={{ sourceId: source.id }}
                  className="flex min-h-11 items-center justify-between gap-4 hover:underline"
                >
                  <span dir="auto" className="min-w-0 truncate font-semibold">
                    {source.title}
                  </span>
                  <span className="flex-none text-soft">{plural(inSource, 'highlight')}</span>
                </Link>
              </li>
            ))}
          </ol>
        </Part>
        {topics.length > 0 && (
          <Part title="You often came back to">
            <p dir="auto" className="font-read text-xl wrap-anywhere">
              {topics.join(', ')}
            </p>
          </Part>
        )}
        <Button onClick={() => setIsSharing(true)}>Share as a picture</Button>
      </div>
      {isSharing && (
        <ShareDialog
          label={`My ${year} in highlights`}
          fileName={`my-${year}.png`}
          draw={canvas => drawYearCard(canvas, summary)}
          onClosed={() => setIsSharing(false)}
        />
      )}
    </div>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-1.5 text-soft">{title}</h2>
      {children}
    </section>
  );
}
