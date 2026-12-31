import { type SubmitEvent, useState } from 'react';
import { deleteHighlights, editHighlights } from '../lib/library';
import { type Color, parseTags, plural, readField } from '../lib/text';
import type { Highlight } from '../types';
import { Button } from './Button';
import { ColorPicker } from './ColorPicker';
import { ConfirmDialog } from './ConfirmDialog';
import { field, textLink } from './classes';

interface SelectionBarProps {
  selected: Highlight[];
  total: number;
  onSelectAll: () => void;
  onClear: () => void;
  onDone: () => void;
}

// What you can do with all ticked highlights at once.
export function SelectionBar({ selected, total, onSelectAll, onClear, onDone }: SelectionBarProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isTagging, setIsTagging] = useState(false);
  const ids = selected.map(highlight => highlight.id);
  const isAllSelected = selected.length === total;
  const isAllFavorite = selected.every(highlight => highlight.favorite);
  const sharedColor = selected.every(({ color }) => color === selected[0]?.color)
    ? (selected[0]?.color ?? null)
    : null;

  const recolor = (color: Color) => editHighlights(ids, () => ({ color }));
  const toggleFavorite = () => editHighlights(ids, () => ({ favorite: !isAllFavorite }));

  const addTags = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const added = parseTags(readField(new FormData(event.currentTarget), 'tags'));
    if (added.length) {
      editHighlights(ids, ({ tags }) => ({ tags: [...new Set([...tags, ...added])] }));
    }
    setIsTagging(false);
  };

  const remove = () => {
    deleteHighlights(ids);
    onDone();
  };

  return (
    <section
      aria-label="Selected highlights"
      className="fixed inset-x-0 bottom-6 z-6 mx-auto grid w-[min(620px,calc(100vw-24px))] gap-2.5 rounded-3xl border border-rim bg-surface p-4 shadow-[0_14px_34px_-12px_#0005] phone:bottom-[calc(94px+env(safe-area-inset-bottom))]"
    >
      <div className="flex flex-wrap items-center gap-x-4.5">
        <b className="font-semibold" role="status">
          {selected.length} selected
        </b>
        <button type="button" className={textLink} onClick={isAllSelected ? onClear : onSelectAll}>
          {isAllSelected ? 'Clear' : `Select all ${total}`}
        </button>
        <button type="button" className={`ms-auto ${textLink}`} onClick={onDone}>
          Done
        </button>
      </div>
      <fieldset disabled={!selected.length} className="min-w-0 disabled:opacity-50">
        {isTagging ? (
          <form className="flex gap-2.5" onSubmit={addTags}>
            <input
              className={field}
              name="tags"
              aria-label="Tags to add"
              placeholder="Tags, separated by commas"
            />
            <Button type="submit">Add</Button>
          </form>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <ColorPicker value={sharedColor} onChange={recolor} />
            <Button isQuiet onClick={() => setIsTagging(true)}>
              Tag
            </Button>
            <Button isQuiet onClick={toggleFavorite}>
              {isAllFavorite && selected.length ? 'Unstar' : 'Star'}
            </Button>
            <Button isQuiet onClick={() => setIsDeleting(true)}>
              Delete
            </Button>
          </div>
        )}
      </fieldset>
      {isDeleting && (
        <ConfirmDialog
          title={`Delete ${plural(ids.length, 'highlight')}?`}
          text="This deletes them on all your devices."
          confirmLabel="Delete"
          onConfirm={remove}
          onClosed={() => setIsDeleting(false)}
        />
      )}
    </section>
  );
}
