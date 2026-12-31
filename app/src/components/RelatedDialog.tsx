import { Link } from '@tanstack/react-router';
import { useLibrary } from '../hooks/useLibrary';
import { findRelated } from '../lib/related';
import type { Highlight } from '../types';
import { Dialog } from './Dialog';
import { Passage } from './Passage';

interface RelatedDialogProps {
  highlight: Highlight;
  onClosed: () => void;
}

export function RelatedDialog({ highlight, onClosed }: RelatedDialogProps) {
  const library = useLibrary();
  const related = findRelated(library, highlight);
  return (
    <Dialog title="Related highlights" onClosed={onClosed}>
      {() =>
        related.length ? (
          <ul className="grid gap-3">
            {related.map(({ id, source_id, text, note, color }) => (
              <li key={id}>
                <Link
                  to="/source/$sourceId"
                  params={{ sourceId: source_id }}
                  className="block rounded-2xl bg-hover px-4 py-3.5 transition duration-200 active:scale-98"
                >
                  <Passage color={color} className="line-clamp-5 text-[17px] leading-relaxed">
                    {text || note}
                  </Passage>
                  <span dir="auto" className="mt-2 block truncate text-sm text-soft">
                    {library.sourceById.get(source_id)?.title}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-soft">
            Nothing similar in your other books and articles yet. This gets better as your library
            grows.
          </p>
        )
      }
    </Dialog>
  );
}
