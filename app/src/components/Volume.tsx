import { Link } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { useState } from 'react';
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
  const count = plural(highlights.length, 'highlight');
  const closeDialog = () => setOpenDialog(null);

  return (
    <div className="arrive lazy-draw-76 relative -m-3.5 self-start">
      <Link
        className="block p-3.5"
        to="/source/$sourceId"
        params={{ sourceId: source.id }}
        onClick={() => setOpenedSource(source.id)}
      >
        <Cover source={source} isShared={isOpened} />
        <small dir="auto" className="mt-3 block truncate pe-9 text-sm text-soft">
          {[siteName(source.url), count].filter(Boolean).join(' · ')}
        </small>
      </Link>
      <div className="absolute end-1.5 bottom-1.5 touch:bottom-0.5">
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
