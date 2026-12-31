import { useRef, useState } from 'react';
import { useLibrary } from '../hooks/useLibrary';
import { mergeSources } from '../lib/library';
import { fold } from '../lib/text';
import type { Source } from '../types';
import { Button } from './Button';
import { field } from './classes';
import { Dialog } from './Dialog';

interface MergeDialogProps {
  source: Source;
  onClosed: () => void;
}

// Moves the highlights of this source into another one, for something that was saved twice.
export function MergeDialog({ source, onClosed }: MergeDialogProps) {
  const { sources } = useLibrary();
  const [query, setQuery] = useState('');
  const target = useRef<Source>(null);
  const matches = sources.filter(
    other => other.id !== source.id && fold(`${other.title} ${other.author}`).includes(fold(query)),
  );

  // Waits for the closing animation, because merging removes this source from the library.
  const finish = () => {
    onClosed();
    if (target.current) mergeSources(source, target.current);
  };

  return (
    <Dialog label="Merge" onClosed={finish}>
      {close => (
        <div className="grid gap-3">
          <h2 className="text-[19px] font-semibold">Merge with another</h2>
          <p className="text-soft">
            The highlights of “<span dir="auto">{source.title}</span>” move to the one you choose,
            which keeps its own title.
          </p>
          <input
            className={field}
            type="search"
            aria-label="Find a book or article"
            placeholder="Find a book or article"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
          <ul className="max-h-[40vh] overflow-y-auto">
            {matches.map(other => (
              <li key={other.id}>
                <button
                  type="button"
                  className="block min-h-11 w-full rounded-xl px-3 py-2 text-start hover:bg-hover"
                  onClick={() => {
                    target.current = other;
                    close();
                  }}
                >
                  <span dir="auto" className="block font-medium">
                    {other.title}
                  </span>
                  {other.author && (
                    <small dir="auto" className="block text-sm text-soft">
                      {other.author}
                    </small>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {!matches.length && <p className="text-soft">Nothing matches.</p>}
          <div className="ms-auto">
            <Button isQuiet onClick={close}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
