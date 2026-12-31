import { Link } from '@tanstack/react-router';
import { memo, useState } from 'react';
import { editHighlight } from '../lib/library';
import { safeUrl, siteName } from '../lib/text';
import { copyText, showToast } from '../lib/toast';
import type { Highlight, Source } from '../types';
import { Icon, type IconName } from './Icon';
import { Note } from './Note';
import { NoteForm } from './NoteForm';
import { Passage } from './Passage';
import { PassageForm } from './PassageForm';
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
  const [isSharing, setIsSharing] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const { id, text, note, color, tags, location } = highlight;
  const closeForm = () => setOpenForm(null);

  const remove = () => {
    setIsLeaving(true);
    setTimeout(() => {
      editHighlight(id, { deleted: true });
      const undo = () => editHighlight(id, { deleted: false });
      showToast('Highlight deleted', { label: 'Undo', onClick: undo });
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
            onShare={() => setIsSharing(true)}
            onDelete={remove}
          />
        )}
      </footer>
      {isSharing && (
        <ShareDialog highlight={highlight} source={source} onClosed={() => setIsSharing(false)} />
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

// Clicking the note edits it: a shortcut for the note button below.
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
  onShare: () => void;
  onDelete: () => void;
}

function Actions({ highlight, source, onOpenForm, onShare, onDelete }: ActionsProps) {
  const { id, text, note, favorite } = highlight;
  const origin = [source.title, source.author].filter(Boolean).join(', ');
  return (
    <div className="ms-auto flex opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
      {text && <IconButton icon="edit" label="Edit text" onClick={() => onOpenForm('text')} />}
      <IconButton
        icon="note"
        label={note ? 'Edit note' : 'Add note'}
        onClick={() => onOpenForm('note')}
      />
      <IconButton icon="tag" label="Edit tags" onClick={() => onOpenForm('tags')} />
      <IconButton
        icon="star"
        label="Favourite"
        pressed={favorite}
        onClick={() => editHighlight(id, { favorite: !favorite })}
      />
      <IconButton
        icon="copy"
        label="Copy"
        onClick={() => copyText(`${text || note}\n\n${origin}`)}
      />
      <IconButton icon="share" label="Share as a picture" onClick={onShare} />
      <IconButton icon="trash" label="Delete" onClick={onDelete} />
    </div>
  );
}

interface IconButtonProps {
  icon: IconName;
  label: string;
  pressed?: boolean;
  onClick: () => void;
}

function IconButton({ icon, label, pressed, onClick }: IconButtonProps) {
  return (
    <button
      type="button"
      className="grid size-9 place-items-center rounded-[10px] text-soft transition duration-200 ease-spring hover:bg-hover hover:text-ink active:scale-95 aria-pressed:text-accent aria-pressed:[&_svg]:fill-current touch:h-11 touch:w-10"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={onClick}
    >
      <Icon name={icon} className="size-4.5" />
    </button>
  );
}
