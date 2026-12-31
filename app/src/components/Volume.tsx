import { Link } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { type PointerEvent, useState } from 'react';
import { deleteHighlights } from '../lib/library';
import { openedSourceStore, setOpenedSource } from '../lib/motion';
import { plural, siteName } from '../lib/text';
import type { Highlight, Source } from '../types';
import { CollectionsDialog } from './CollectionsDialog';
import { ConfirmDialog } from './ConfirmDialog';
import { Cover } from './Cover';
import { EditSourceDialog } from './EditSourceDialog';
import { MergeDialog } from './MergeDialog';
import { QuickActions } from './QuickActions';

interface VolumeProps {
  source: Source;
  highlights: Highlight[];
}

// One source on the library shelf.
export function Volume({ source, highlights }: VolumeProps) {
  const [openDialog, setOpenDialog] = useState<'edit' | 'collections' | 'merge' | 'delete' | null>(
    null,
  );
  const isOpened = useStore(openedSourceStore, id => id === source.id);
  const site = siteName(source.url);
  const origin = source.kind === 'book' ? source.author : site || source.author;
  const count = plural(highlights.length, 'highlight');
  const closeDialog = () => setOpenDialog(null);

  return (
    <div className="arrive lazy-draw-88 relative -m-3.5 self-start">
      <Link
        className="block p-3.5"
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
          <small dir="auto" className="mt-0.75 block truncate pe-9 text-sm text-soft">
            {origin}
          </small>
        )}
        <small className="text-sm text-soft">{count}</small>
      </Link>
      <div className="absolute end-1.5 bottom-1.5">
        <QuickActions
          label={`Actions for ${source.title}`}
          actions={[
            { icon: 'note', label: 'Edit details', onClick: () => setOpenDialog('edit') },
            {
              icon: 'folder',
              label: 'Collections',
              onClick: () => setOpenDialog('collections'),
            },
            { icon: 'merge', label: 'Merge with…', onClick: () => setOpenDialog('merge') },
            {
              icon: 'trash',
              label: 'Delete',
              isDanger: true,
              onClick: () => setOpenDialog('delete'),
            },
          ]}
        />
      </div>
      {openDialog === 'edit' && <EditSourceDialog source={source} onClosed={closeDialog} />}
      {openDialog === 'collections' && <CollectionsDialog source={source} onClosed={closeDialog} />}
      {openDialog === 'merge' && <MergeDialog source={source} onClosed={closeDialog} />}
      {openDialog === 'delete' && (
        <ConfirmDialog
          title={`Delete “${source.title}”?`}
          text={`This deletes it from your library, with its ${count}, on all your devices.`}
          confirmLabel="Delete"
          onConfirm={() => deleteHighlights(highlights.map(highlight => highlight.id))}
          onClosed={closeDialog}
        />
      )}
    </div>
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
