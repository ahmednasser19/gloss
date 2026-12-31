import { editSource } from '../lib/library.js';
import { clean, squash } from '../lib/text.js';
import { Dialog } from './Dialog.jsx';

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
        <form onSubmit={event => save(event, close)}>
          <h2>Edit details</h2>
          <label>
            Title
            <input className="field" name="title" dir="auto" defaultValue={source.title} />
          </label>
          <label>
            Author
            <input className="field" name="author" dir="auto" defaultValue={source.author} />
          </label>
          <label>
            Kind
            <select className="field" name="kind" defaultValue={source.kind}>
              <option value="book">Book</option>
              <option value="article">Article</option>
              <option value="note">Notes</option>
            </select>
          </label>
          <div className="row end">
            <button type="button" className="btn quiet" onClick={close}>
              Cancel
            </button>
            <button type="submit" className="btn">
              Save details
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
