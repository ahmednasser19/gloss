import { editSource } from '../lib/library.js';
import { clean, squash } from '../lib/text.js';
import { Button } from './Button.jsx';
import { field } from './classes.js';
import { Dialog } from './Dialog.jsx';
import { FormField } from './FormField.jsx';

export function EditSourceDialog({ source, onClosed }) {
  const save = (event, close) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    editSource(source.id, {
      title: squash(clean(data.get('title'))) || 'Untitled',
      author: clean(data.get('author')),
      kind: data.get('kind'),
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
