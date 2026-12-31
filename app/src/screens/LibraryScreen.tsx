import { Link } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { Button } from '../components/Button';
import { chip, primaryButton, quietButton } from '../components/classes';
import { EmptyState } from '../components/EmptyState';
import { HighlightList } from '../components/HighlightList';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { SearchBox } from '../components/SearchBox';
import { SegmentedControl } from '../components/SegmentedControl';
import { Volume } from '../components/Volume';
import { useAccountEmail } from '../hooks/useAccount';
import { useLibrary } from '../hooks/useLibrary';
import { useSearch } from '../hooks/useSearch';
import { openAddDialog } from '../lib/addDialog';
import { remainingIds, reviewStore } from '../lib/review';
import { type KindFilter, setShelf, shelfStore } from '../lib/shelf';
import { plural } from '../lib/text';
import type { Highlight, Source } from '../types';

const KINDS: { value: KindFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'book', label: 'Books' },
  { value: 'article', label: 'Articles' },
  { value: 'note', label: 'Notes' },
];

export function LibraryScreen() {
  const { highlights, sources, bySource, sourceById, collections } = useLibrary();
  const { query, setQuery, results, isSearching } = useSearch(highlights, sourceById);
  const { kind, collection: chosen } = useStore(shelfStore, shelf => shelf);
  const collection = collections.includes(chosen) ? chosen : ''; // it may have been emptied

  if (!highlights.length) return <Welcome />;

  const subtitle = isSearching
    ? plural(results.length, 'result')
    : `${plural(highlights.length, 'highlight')} from ${plural(sources.length, 'source')}`;

  return (
    <>
      <PageHeader title="Library" subtitle={subtitle}>
        <SearchBox label="Search everything" value={query} onChange={setQuery} />
        {!isSearching && (
          <SegmentedControl
            options={KINDS}
            value={kind}
            onChange={value => setShelf({ kind: value })}
          />
        )}
      </PageHeader>
      {isSearching ? (
        <SearchResults results={results} sourceById={sourceById} />
      ) : (
        <>
          <ReviewInvitation />
          {collections.length > 0 && <CollectionChips names={collections} chosen={collection} />}
          <Shelf
            sources={sources.filter(
              source =>
                (kind === 'all' || source.kind === kind) &&
                (!collection || source.collections.includes(collection)),
            )}
            bySource={bySource}
          />
        </>
      )}
    </>
  );
}

// The first thing to do each day. It goes away once today’s set is finished.
function ReviewInvitation() {
  const count = useStore(reviewStore, set => remainingIds(set).length);
  if (!count) return null;
  return (
    <Link
      to="/review"
      className="glass arrive mb-8 flex items-center gap-4 rounded-[20px] p-4 transition duration-200 ease-spring active:scale-98"
    >
      <span className="glossy grid size-11 flex-none place-items-center rounded-xl text-on-accent">
        <Icon name="review" />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block font-semibold">Today’s review</b>
        <span className="text-soft">{plural(count, 'highlight')} to read again</span>
      </span>
      <span className="font-semibold text-accent">Start</span>
    </Link>
  );
}

function CollectionChips({ names, chosen }: { names: string[]; chosen: string }) {
  return (
    <fieldset
      aria-label="Collections"
      className="-mt-2 mb-7 flex min-w-0 gap-2 overflow-x-auto [scrollbar-width:none]"
    >
      {['', ...names].map(name => (
        <button
          key={name}
          type="button"
          dir="auto"
          className={chip}
          aria-pressed={name === chosen}
          onClick={() => setShelf({ collection: name })}
        >
          {name || 'Everything'}
        </button>
      ))}
    </fieldset>
  );
}

interface SearchResultsProps {
  results: Highlight[];
  sourceById: Map<string, Source>;
}

function SearchResults({ results, sourceById }: SearchResultsProps) {
  if (!results.length) return <EmptyState text="Nothing matches. Try fewer or shorter words." />;
  return (
    <div className="max-w-180">
      <HighlightList highlights={results} sourceById={sourceById} showSource />
    </div>
  );
}

interface ShelfProps {
  sources: Source[];
  bySource: Map<string, Highlight[]>;
}

function Shelf({ sources, bySource }: ShelfProps) {
  if (!sources.length) return <EmptyState text="Nothing of this kind yet." />;
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(158px,1fr))] gap-8.5 max-[560px]:grid-cols-2 max-[560px]:gap-7">
      {sources.map(source => (
        <Volume key={source.id} source={source} highlights={bySource.get(source.id) ?? []} />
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
      <Link className={primaryButton} to="/settings" hash="import">
        Import highlights
      </Link>
      <Button isQuiet onClick={openAddDialog}>
        Add one by hand
      </Button>
      {!email && (
        <Link className={quietButton} to="/settings">
          Sign in to sync
        </Link>
      )}
    </EmptyState>
  );
}
