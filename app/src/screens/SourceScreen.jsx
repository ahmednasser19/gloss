import { Link, useParams } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Cover } from '../components/Cover.jsx';
import { textLink } from '../components/classes.js';
import { EditSourceDialog } from '../components/EditSourceDialog.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { HighlightList } from '../components/HighlightList.jsx';
import { Icon } from '../components/Icon.jsx';
import { useLibrary } from '../hooks/useLibrary.js';
import { toMarkdown } from '../lib/exporters.js';
import { setOpenedSource } from '../lib/motion.js';
import { plural, safeUrl, siteName } from '../lib/text.js';
import { copyText } from '../lib/toast.js';

export function SourceScreen() {
  const { sourceId } = useParams({ from: '/source/$sourceId' });
  const { sourceById, bySource } = useLibrary();
  const source = sourceById.get(sourceId);
  const title = source?.title;

  useEffect(() => setOpenedSource(sourceId), [sourceId]);
  useEffect(() => {
    document.title = title || 'Gloss';
    return () => {
      document.title = 'Gloss';
    };
  }, [title]);

  return (
    <div className="mx-auto max-w-180">
      <Link
        to="/"
        className="mb-6.5 inline-flex min-h-8 items-center gap-1.5 font-medium text-soft hover:text-ink phone:mb-4"
      >
        <Icon name="back" />
        Library
      </Link>
      {source ? (
        <>
          <SourceHeader source={source} highlights={bySource.get(sourceId)} />
          <HighlightList highlights={bySource.get(sourceId)} sourceById={sourceById} />
        </>
      ) : (
        <EmptyState title="This source is empty" text="Its highlights were deleted." />
      )}
    </div>
  );
}

function SourceHeader({ source, highlights }) {
  const [isEditing, setIsEditing] = useState(false);
  const url = safeUrl(source.url);
  const origin = source.author || siteName(url);
  return (
    <header className="arrive mb-9 flex items-end gap-6.5 phone:items-start phone:gap-5">
      <Cover source={source} highlights={highlights} isShared isCompact />
      <div>
        <h1
          dir="auto"
          className="font-read text-[34px] leading-[1.12] font-semibold tracking-[-0.015em] text-balance phone:text-[25px]"
        >
          {source.title}
        </h1>
        {origin && (
          <p dir="auto" className="mt-2 text-soft">
            {origin}
          </p>
        )}
        <p className="text-soft">{plural(highlights.length, 'highlight')}</p>
        <div className="mt-3.5 flex flex-wrap gap-x-4.5 gap-y-1">
          {url && (
            <a className={textLink} href={url} target="_blank" rel="noopener">
              Open original
            </a>
          )}
          <button
            type="button"
            className={textLink}
            onClick={() => copyText(toMarkdown(source, highlights), 'Copied as Markdown')}
          >
            Copy as Markdown
          </button>
          <button type="button" className={textLink} onClick={() => setIsEditing(true)}>
            Edit details
          </button>
        </div>
      </div>
      {isEditing && <EditSourceDialog source={source} onClosed={() => setIsEditing(false)} />}
    </header>
  );
}
