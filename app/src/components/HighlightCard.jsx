import { Link } from '@tanstack/react-router';
import { memo, useState } from 'react';
import { editHighlight } from '../lib/library.js';
import { safeUrl, siteName } from '../lib/text.js';
import { copyText, showToast } from '../lib/toast.js';
import { Icon } from './Icon.jsx';
import { NoteForm } from './NoteForm.jsx';
import { SourceImage } from './SourceImage.jsx';
import { TagForm } from './TagForm.jsx';

const LEAVE_TIME = 190; // matches .leaving in styles/motion.css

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
    <article className={isLeaving ? 'hl leaving' : 'hl'}>
      {text && (
        <blockquote dir="auto">
          <mark className={color}>{text}</mark>
        </blockquote>
      )}
      {openForm === 'note' ? (
        <NoteForm highlight={highlight} onClose={closeForm} />
      ) : (
        note && <Note text={note} onEdit={() => setOpenForm('note')} />
      )}
      {openForm === 'tags' && <TagForm highlight={highlight} onClose={closeForm} />}
      <footer className="meta">
        {showSource && <SourceLinks source={source} />}
        {location && <span>{source.kind === 'book' ? `Location ${location}` : location}</span>}
        {tags.map(tag => (
          <Link key={tag} to="/tag/$tag" params={{ tag }}>
            #{tag}
          </Link>
        ))}
        <Actions highlight={highlight} source={source} onOpenForm={setOpenForm} onDelete={remove} />
      </footer>
    </article>
  );
});

function Note({ text, onEdit }) {
  const editUnlessSelecting = () => {
    if (!String(window.getSelection())) onEdit();
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a shortcut for the note button below.
    // biome-ignore lint/a11y/useKeyWithClickEvents: keyboards use the note button.
    <div className="note" onClick={editUnlessSelecting}>
      <span dir="auto">{text}</span>
    </div>
  );
}

function SourceLinks({ source }) {
  const site = siteName(safeUrl(source.url));
  return (
    <>
      <Link className="from" to="/source/$sourceId" params={{ sourceId: source.id }}>
        {source.kind !== 'book' && <SourceImage url={source.cover} className="thumb" />}
        {source.title}
      </Link>
      {site ? (
        <a href={source.url} target="_blank" rel="noopener" title="Open original">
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
    <div className="acts">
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
      className="ic"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  );
}
