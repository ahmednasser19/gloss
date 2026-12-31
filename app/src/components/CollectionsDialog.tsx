import type { SubmitEvent } from 'react';
import { useLibrary } from '../hooks/useLibrary';
import { editSource } from '../lib/library';
import { parseTags, readField } from '../lib/text';
import type { Source } from '../types';
import { Button } from './Button';
import { field } from './classes';
import { Dialog } from './Dialog';
import { FormField } from './FormField';

interface CollectionsDialogProps {
  source: Source;
  onClosed: () => void;
}

// Chooses which collections a book or article is in. A collection exists while something is in it.
export function CollectionsDialog({ source, onClosed }: CollectionsDialogProps) {
  const { collections } = useLibrary();

  const save = (event: SubmitEvent<HTMLFormElement>, close: () => void) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const chosen = data.getAll('collection').map(String);
    const added = parseTags(readField(data, 'new'));
    editSource(source.id, { collections: [...new Set([...chosen, ...added])] });
    close();
  };

  return (
    <Dialog label="Collections" onClosed={onClosed}>
      {close => (
        <form className="grid gap-3" onSubmit={event => save(event, close)}>
          <h2 className="text-[19px] font-semibold">Collections</h2>
          {collections.length > 0 && (
            <ul className="max-h-[40vh] overflow-y-auto">
              {collections.map(name => (
                <li key={name}>
                  <label className="flex min-h-11 items-center gap-3 rounded-xl px-2 hover:bg-hover">
                    <input
                      type="checkbox"
                      name="collection"
                      value={name}
                      className="size-5 flex-none accent-accent"
                      defaultChecked={source.collections.includes(name)}
                    />
                    <span dir="auto">{name}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <FormField label="New collection">
            <input className={field} name="new" dir="auto" placeholder="For example Health" />
          </FormField>
          <div className="ms-auto flex gap-2.5">
            <Button isQuiet onClick={close}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
