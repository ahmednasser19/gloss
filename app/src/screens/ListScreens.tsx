import { Link, useParams } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { EmptyState } from '../components/EmptyState';
import { HighlightList } from '../components/HighlightList';
import { PageHeader } from '../components/PageHeader';
import { SearchBox } from '../components/SearchBox';
import { useLibrary } from '../hooks/useLibrary';
import { useSearch } from '../hooks/useSearch';
import { plural } from '../lib/text';
import type { Highlight } from '../types';

const CHIP = 'flex-none rounded-xl border border-rim bg-glass-strong px-3.25 py-2 font-medium';

export function AllScreen() {
  const { highlights, tags } = useLibrary();
  return (
    <ListScreen
      title="All highlights"
      highlights={highlights}
      emptyText="Highlights appear here as you save them."
    >
      <nav
        aria-label="Favourites and tags"
        className="hidden phone:-mx-5 phone:-mt-2.5 phone:mb-6 phone:flex phone:gap-2 phone:overflow-x-auto phone:px-5 phone:[scrollbar-width:none]"
      >
        <Link className={CHIP} to="/favourites">
          Favourites
        </Link>
        {tags.map(({ name }) => (
          <Link key={name} className={CHIP} to="/tag/$tag" params={{ tag: name }} dir="auto">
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

interface ListScreenProps {
  title: string;
  highlights: Highlight[];
  emptyText: string;
  children?: ReactNode; // shown between the header and the list
}

function ListScreen({ title, highlights, emptyText, children }: ListScreenProps) {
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
        <div className="max-w-180">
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
