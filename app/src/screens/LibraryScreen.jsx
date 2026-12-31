import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { EmptyState } from '../components/EmptyState.jsx';
import { HighlightList } from '../components/HighlightList.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SearchBox } from '../components/SearchBox.jsx';
import { SegmentedControl } from '../components/SegmentedControl.jsx';
import { Volume } from '../components/Volume.jsx';
import { useAccountEmail } from '../hooks/useAccount.js';
import { useLibrary } from '../hooks/useLibrary.js';
import { useSearch } from '../hooks/useSearch.js';
import { openAddDialog } from '../lib/addDialog.js';
import { plural } from '../lib/text.js';

const KINDS = [
  { value: 'all', label: 'All' },
  { value: 'book', label: 'Books' },
  { value: 'article', label: 'Articles' },
  { value: 'note', label: 'Notes' },
];

export function LibraryScreen() {
  const { highlights, sources, bySource, sourceById } = useLibrary();
  const { query, setQuery, results, isSearching } = useSearch(highlights, sourceById);
  const [kind, setKind] = useState('all');

  if (!highlights.length) return <Welcome />;

  const subtitle = isSearching
    ? plural(results.length, 'result')
    : `${plural(highlights.length, 'highlight')} from ${plural(sources.length, 'source')}`;

  return (
    <>
      <PageHeader title="Library" subtitle={subtitle}>
        <SearchBox label="Search everything" value={query} onChange={setQuery} />
        {!isSearching && <SegmentedControl options={KINDS} value={kind} onChange={setKind} />}
      </PageHeader>
      {isSearching ? (
        <SearchResults results={results} sourceById={sourceById} />
      ) : (
        <Shelf
          sources={sources.filter(source => kind === 'all' || source.kind === kind)}
          bySource={bySource}
        />
      )}
    </>
  );
}

function SearchResults({ results, sourceById }) {
  if (!results.length) return <EmptyState text="Nothing matches. Try fewer or shorter words." />;
  return (
    <div className="feed">
      <HighlightList highlights={results} sourceById={sourceById} showSource />
    </div>
  );
}

function Shelf({ sources, bySource }) {
  if (!sources.length) return <EmptyState text="Nothing of this kind yet." />;
  return (
    <div className="shelf">
      {sources.map(source => (
        <Volume key={source.id} source={source} highlights={bySource.get(source.id)} />
      ))}
    </div>
  );
}

function Welcome() {
  const email = useAccountEmail();
  return (
    <EmptyState
      title="Start your library"
      text="Bring in what you have already highlighted, connect the browser extension, or write down a passage by hand."
    >
      <Link className="btn" to="/settings" hash="import">
        Import highlights
      </Link>
      <button type="button" className="btn quiet" onClick={openAddDialog}>
        Add one by hand
      </button>
      {!email && (
        <Link className="btn quiet" to="/settings">
          Sign in to sync
        </Link>
      )}
    </EmptyState>
  );
}
