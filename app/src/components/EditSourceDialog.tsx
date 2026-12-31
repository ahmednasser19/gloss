import type { SubmitEvent } from 'react';
import { editSource } from '../lib/library';
import { clean, readField, squash } from '../lib/text';
import type { Source, SourceKind } from '../types';
import { Button } from './Button';
import { field } from './classes';
import { Dialog } from './Dialog';
import { FormField } from './FormField';

interface EditSourceDialogProps {
  source: Source;
  onClosed: () => void;
}

export function EditSourceDialog({ source, onClosed }: EditSourceDialogProps) {
  const save = (event: SubmitEvent<HTMLFormElement>, close: () => void) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    editSource(source.id, {
      title: squash(clean(readField(data, 'title'))) || 'Untitled',
      author: clean(readField(data, 'author')),
      kind: readField(data, 'kind') as SourceKind,
    });
    close();
  };

  return (
    <Dialog label="Edit details" onClosed={onClosed}>
      {close => (
        <form className="grid gap-3" onSubmit={event => save(event, close)}>
          <h2 className="text-[19px] font-semibold">Edit details</h2>
          <FormField label="Title">
            <input className={field} name="title" dir="auto" defaultValue={source.title} />
          </FormField>
          <FormField label="Author">
            <input className={field} name="author" dir="auto" defaultValue={source.author} />
          </FormField>
          <FormField label="Kind">
            <select className={field} name="kind" defaultValue={source.kind}>
              <option value="book">Book</option>
              <option value="article">Article</option>
              <option value="note">Notes</option>
            </select>
          </FormField>
          <div className="ms-auto flex gap-2.5">
            <Button isQuiet onClick={close}>
              Cancel
            </Button>
            <Button type="submit">Save details</Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
