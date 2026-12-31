import { Link } from '@tanstack/react-router';
import { memo, useState } from 'react';
import { deleteHighlights, editHighlight } from '../lib/library';
import { drawShareCard } from '../lib/shareCard';
import { safeUrl, siteName } from '../lib/text';
import { copyText } from '../lib/toast';
import type { Highlight, Source } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { iconButton } from './classes';
import { Icon } from './Icon';
import { Note } from './Note';
import { NoteForm } from './NoteForm';
import { Passage } from './Passage';
import { PassageForm } from './PassageForm';
import { type QuickAction, QuickActions } from './QuickActions';
import { RelatedDialog } from './RelatedDialog';
import { ShareDialog } from './ShareDialog';
import { SourceImage } from './SourceImage';
import { TagForm } from './TagForm';

const LEAVE_TIME = 190; // just under the 200 ms fade below
const QUIET_LINK = 'hover:text-ink hover:underline';

type FormName = 'text' | 'note' | 'tags';

interface HighlightCardProps {
  highlight: Highlight;
  source: Source;
  showSource: boolean; // also say where it came from, for lists that mix sources
  isSelecting: boolean;
  isSelected: boolean;
  onToggle: (id: string) => void;
}

export const HighlightCard = memo(function HighlightCard({
  highlight,
  source,
  showSource,
  isSelecting,
  isSelected,
  onToggle,
}: HighlightCardProps) {
  const [openForm, setOpenForm] = useState<FormName | null>(null);
  const [openDialog, setOpenDialog] = useState<'related' | 'share' | 'delete' | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const { id, text, note, color, tags, location } = highlight;
  const closeForm = () => setOpenForm(null);
  const closeDialog = () => setOpenDialog(null);

  const remove = () => {
    setIsLeaving(true);
    setTimeout(() => {
      setIsLeaving(false); // in case it is brought back
      deleteHighlights([id]);
    }, LEAVE_TIME);
  };

  return (
    <article
      className={`group relative glass arrive lazy-draw-45 mb-4 rounded-[18px] px-5.5 pt-5 pb-3 phone:px-4 phone:pt-4 phone:pb-2 ${
        isLeaving
          ? 'pointer-events-none translate-x-7 scale-97 opacity-0 transition duration-200 ease-in'
          : ''
      } ${isSelected ? 'outline-2 outline-accent' : ''}`}
    >
      {isSelecting && (
        <SelectBox label={text || note} isSelected={isSelected} onToggle={() => onToggle(id)} />
      )}
      {openForm === 'text' && <PassageForm highlight={highlight} onClose={closeForm} />}
      {text && openForm !== 'text' && (
        <Passage color={color} className="text-[19px] leading-[1.72] phone:text-[18px]">
          {text}
        </Passage>
      )}
      {openForm === 'note' ? (
        <NoteForm highlight={highlight} onClose={closeForm} />
      ) : (
        note && <EditableNote text={note} onEdit={() => setOpenForm('note')} />
      )}
      {openForm === 'tags' && <TagForm highlight={highlight} onClose={closeForm} />}
      <footer className="mt-2.5 flex min-h-8.5 flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-soft">
        {showSource && <SourceLinks source={source} />}
        {location && <span>{source.kind === 'book' ? `Location ${location}` : location}</span>}
        {tags.map(tag => (
          <Link key={tag} className={QUIET_LINK} to="/tag/$tag" params={{ tag }}>
            #{tag}
          </Link>
        ))}
        {!isSelecting && (
          <Actions
            highlight={highlight}
            source={source}
            onOpenForm={setOpenForm}
            onFindRelated={() => setOpenDialog('related')}
            onShare={() => setOpenDialog('share')}
            onDelete={() => setOpenDialog('delete')}
          />
        )}
      </footer>
      {openDialog === 'related' && <RelatedDialog highlight={highlight} onClosed={closeDialog} />}
      {openDialog === 'share' && (
        <ShareDialog
          label={text || note}
          fileName="highlight.png"
          draw={canvas => drawShareCard(canvas, highlight, source)}
          onClosed={closeDialog}
        />
      )}
      {openDialog === 'delete' && (
        <ConfirmDialog
          title="Delete this highlight?"
          text="It is deleted on all your devices."
          confirmLabel="Delete"
          onConfirm={remove}
          onClosed={closeDialog}
        />
      )}
    </article>
  );
});

interface SelectBoxProps {
  label: string;
  isSelected: boolean;
  onToggle: () => void;
}

// Covers the whole card, so pressing it anywhere ticks it.
function SelectBox({ label, isSelected, onToggle }: SelectBoxProps) {
  return (
    <label className="absolute inset-0 z-1 cursor-pointer rounded-[18px]">
      <input
        type="checkbox"
        className="absolute end-4 bottom-3.5 size-5.5 accent-accent"
        aria-label={`Select “${label.slice(0, 80)}”`}
        checked={isSelected}
        onChange={onToggle}
      />
    </label>
  );
}

// Clicking the note edits it: a shortcut for the same action in the menu.
function EditableNote({ text, onEdit }: { text: string; onEdit: () => void }) {
  const editUnlessSelecting = () => {
    if (!String(window.getSelection())) onEdit();
  };
  return (
    <Note className="mt-3 cursor-text text-base" onClick={editUnlessSelecting}>
      {text}
    </Note>
  );
}

function SourceLinks({ source }: { source: Source }) {
  const site = siteName(safeUrl(source.url));
  return (
    <>
      <Link
        className={`max-w-full truncate font-semibold ${QUIET_LINK}`}
        to="/source/$sourceId"
        params={{ sourceId: source.id }}
      >
        {source.kind !== 'book' && (
          <SourceImage
            url={source.cover}
            className="me-2 inline h-7 w-11 rounded-md object-cover"
          />
        )}
        {source.title}
      </Link>
      {site ? (
        <a
          className={QUIET_LINK}
          href={source.url}
          target="_blank"
          rel="noopener"
          title="Open original"
        >
          {site}
        </a>
      ) : (
        source.author && <span dir="auto">{source.author}</span>
      )}
    </>
  );
}

interface ActionsProps {
  highlight: Highlight;
  source: Source;
  onOpenForm: (form: FormName) => void;
  onFindRelated: () => void;
  onShare: () => void;
  onDelete: () => void;
}

function Actions({
  highlight,
  source,
  onOpenForm,
  onFindRelated,
  onShare,
  onDelete,
}: ActionsProps) {
  const { id, text, note, tags, favorite } = highlight;
  const origin = [source.title, source.author].filter(Boolean).join(', ');
  const actions: QuickAction[] = [
    { icon: 'note', label: note ? 'Edit note' : 'Add note', onClick: () => onOpenForm('note') },
    {
      icon: 'tag',
      label: tags.length ? 'Edit tags' : 'Add tags',
      onClick: () => onOpenForm('tags'),
    },
    { icon: 'link', label: 'Find related', onClick: onFindRelated },
    { icon: 'copy', label: 'Copy', onClick: () => copyText(`${text || note}\n\n${origin}`) },
    { icon: 'share', label: 'Share as a picture', onClick: onShare },
    { icon: 'trash', label: 'Delete', isDanger: true, onClick: onDelete },
  ];
  if (text)
    actions.unshift({ icon: 'edit', label: 'Edit text', onClick: () => onOpenForm('text') });
  return (
    <div className="-me-2 ms-auto flex">
      <button
        type="button"
        className={iconButton}
        aria-label="Favourite"
        aria-pressed={favorite}
        onClick={() => editHighlight(id, { favorite: !favorite })}
      >
        <Icon name="star" className="size-4.5" />
      </button>
      <QuickActions label="More actions" actions={actions} />
    </div>
  );
}
