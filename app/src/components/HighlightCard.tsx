import { Link } from '@tanstack/react-router';
import { memo, useState } from 'react';
import { editHighlight } from '../lib/library.js';
import { safeUrl, siteName } from '../lib/text.js';
import { copyText, showToast } from '../lib/toast.js';
import { Icon } from './Icon.jsx';
import { Note } from './Note.jsx';
import { NoteForm } from './NoteForm.jsx';
import { Passage } from './Passage.jsx';
import { SourceImage } from './SourceImage.jsx';
import { TagForm } from './TagForm.jsx';

const LEAVE_TIME = 190; // just under the 200 ms fade below
const QUIET_LINK = 'hover:text-ink hover:underline';

// showSource: also say where it came from, for lists that mix sources.
export const HighlightCard = memo(function HighlightCard({ highlight, source, showSource }) {
  const [openForm, setOpenForm] = useState(null); // 'note', 'tags' or null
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
      className={`group glass arrive lazy-draw-45 mb-4 rounded-[18px] px-5.5 pt-5 pb-3 phone:px-4 phone:pt-4 phone:pb-2 ${
        isLeaving
          ? 'pointer-events-none translate-x-7 scale-97 opacity-0 transition duration-200 ease-in'
          : ''
      }`}
    >
      {text && (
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
        <Actions highlight={highlight} source={source} onOpenForm={setOpenForm} onDelete={remove} />
      </footer>
    </article>
  );
});

// Clicking the note edits it: a shortcut for the note button below.
function EditableNote({ text, onEdit }) {
  const editUnlessSelecting = () => {
    if (!String(window.getSelection())) onEdit();
  };
  return (
    <Note className="mt-3 cursor-text text-base" onClick={editUnlessSelecting}>
      {text}
    </Note>
  );
}

function SourceLinks({ source }) {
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

function Actions({ highlight, source, onOpenForm, onDelete }) {
  const { id, text, note, favorite } = highlight;
  const origin = [source.title, source.author].filter(Boolean).join(', ');
  return (
    <div className="ms-auto flex opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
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
      <IconButton icon="trash" label="Delete" onClick={onDelete} />
    </div>
  );
}

function IconButton({ icon, label, pressed, onClick }) {
  return (
    <button
      type="button"
      className="grid size-9 place-items-center rounded-[10px] text-soft transition duration-200 ease-spring hover:bg-hover hover:text-ink active:scale-95 aria-pressed:text-accent aria-pressed:[&_svg]:fill-current touch:size-11"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={onClick}
    >
      <Icon name={icon} className="size-4.5" />
    </button>
  );
}
