import { Link, useParams } from '@tanstack/react-router';
import { EmptyState } from '../components/EmptyState.jsx';
import { HighlightList } from '../components/HighlightList.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SearchBox } from '../components/SearchBox.jsx';
import { useLibrary } from '../hooks/useLibrary.js';
import { useSearch } from '../hooks/useSearch.js';
import { plural } from '../lib/text.js';

export function AllScreen() {
  const { highlights, tags } = useLibrary();
  return (
    <ListScreen
      title="All highlights"
      highlights={highlights}
      emptyText="Highlights appear here as you save them."
    >
      <nav className="chips" aria-label="Favourites and tags">
        <Link to="/favourites">Favourites</Link>
        {tags.map(({ name }) => (
          <Link key={name} to="/tag/$tag" params={{ tag: name }} dir="auto">
            #{name}
          </Link>
        ))}
      </nav>
    </ListScreen>
  );
}

export function FavouritesScreen() {
  const { highlights } = useLibrary();
  return (
    <ListScreen
      title="Favourites"
      highlights={highlights.filter(highlight => highlight.favorite)}
      emptyText="Press the star on any highlight to keep it here."
    />
  );
}

export function TagScreen() {
  const { tag } = useParams({ from: '/tag/$tag' });
  const { highlights } = useLibrary();
  return (
    <ListScreen
      title={`#${tag}`}
      highlights={highlights.filter(highlight => highlight.tags.includes(tag))}
      emptyText="No highlights have this tag."
    />
  );
}

// children: shown between the header and the list.
function ListScreen({ title, highlights, emptyText, children }) {
  const { sourceById } = useLibrary();
  const { query, setQuery, results } = useSearch(highlights, sourceById);
  const hasHighlights = highlights.length > 0;
  return (
    <>
      <PageHeader title={title} subtitle={plural(results.length, 'highlight')}>
        {hasHighlights && <SearchBox label="Search" value={query} onChange={setQuery} />}
      </PageHeader>
      {children}
      {results.length ? (
        <div className="feed">
          <HighlightList highlights={results} sourceById={sourceById} showSource />
        </div>
      ) : (
        <EmptyState
          text={hasHighlights ? 'Nothing matches. Try fewer or shorter words.' : emptyText}
        />
      )}
    </>
  );
}
