import { editHighlight } from '../lib/library.js';
import { parseTags } from '../lib/text.js';
import { field } from './classes.js';
import { EditForm } from './EditForm.jsx';

export function TagForm({ highlight, onClose }) {
  const save = data => {
    editHighlight(highlight.id, { tags: parseTags(data.get('tags')) });
    onClose();
  };
  const input = (
    <input
      className={field}
      name="tags"
      aria-label="Tags"
      placeholder="Tags, separated by commas"
      defaultValue={highlight.tags.join(', ')}
    />
  );
  return <EditForm field={input} saveLabel="Save tags" onSave={save} onCancel={onClose} />;
}
