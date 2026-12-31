import { Link } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import type { PointerEvent } from 'react';
import { openedSourceStore, setOpenedSource } from '../lib/motion';
import { plural, siteName } from '../lib/text';
import type { Highlight, Source } from '../types';
import { Cover } from './Cover';

interface VolumeProps {
  source: Source;
  highlights: Highlight[];
}

// One source on the library shelf.
export function Volume({ source, highlights }: VolumeProps) {
  const isOpened = useStore(openedSourceStore, id => id === source.id);
  const site = siteName(source.url);
  const origin = source.kind === 'book' ? source.author : site || source.author;
  return (
    <Link
      className="arrive lazy-draw-88 -m-3.5 block p-3.5"
      to="/source/$sourceId"
      params={{ sourceId: source.id }}
      onClick={() => setOpenedSource(source.id)}
      onPointerMove={leanTowardsPointer}
    >
      <Cover source={source} highlights={highlights} isShared={isOpened} />
      <p dir="auto" className="mt-3.25 line-clamp-2 leading-[1.35] font-semibold">
        {source.title}
      </p>
      {origin && (
        <small dir="auto" className="mt-0.75 block truncate text-sm text-soft">
          {origin}
        </small>
      )}
      <small className="text-sm text-soft">{plural(highlights.length, 'highlight')}</small>
    </Link>
  );
}

// The volume tilts towards the mouse and its shine follows (see cover-lean in styles/utilities.css).
function leanTowardsPointer({
  pointerType,
  currentTarget,
  clientX,
  clientY,
}: PointerEvent<HTMLElement>) {
  if (pointerType !== 'mouse') return;
  const box = currentTarget.getBoundingClientRect();
  const x = (clientX - box.left) / box.width - 0.5;
  const y = (clientY - box.top) / box.height - 0.5;
  currentTarget.style.setProperty('--rx', `${(-y * 9).toFixed(1)}deg`);
  currentTarget.style.setProperty('--ry', `${(x * 13).toFixed(1)}deg`);
  currentTarget.style.setProperty('--shine', `${(x * 50).toFixed(0)}px`);
}
