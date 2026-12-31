import { Link, useParams } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Cover } from '../components/Cover.jsx';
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
    <div className="read">
      <Link className="back" to="/">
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
    <header className="head">
      <Cover source={source} highlights={highlights} isShared />
      <div>
        <h1 dir="auto">{source.title}</h1>
        {origin && <p dir="auto">{origin}</p>}
        <p>{plural(highlights.length, 'highlight')}</p>
        <div className="links">
          {url && (
            <a className="link" href={url} target="_blank" rel="noopener">
              Open original
            </a>
          )}
          <button
            type="button"
            className="link"
            onClick={() => copyText(toMarkdown(source, highlights), 'Copied as Markdown')}
          >
            Copy as Markdown
          </button>
          <button type="button" className="link" onClick={() => setIsEditing(true)}>
            Edit details
          </button>
        </div>
      </div>
      {isEditing && <EditSourceDialog source={source} onClosed={() => setIsEditing(false)} />}
    </header>
  );
}
