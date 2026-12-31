import { editHighlight } from '../lib/library.js';
import { parseTags } from '../lib/text.js';
import { EditForm } from './EditForm.jsx';

export function TagForm({ highlight, onClose }) {
  const save = data => {
    editHighlight(highlight.id, { tags: parseTags(data.get('tags')) });
    onClose();
  };
  const field = (
    <input
      className="field"
      name="tags"
      aria-label="Tags"
      placeholder="Tags, separated by commas"
      defaultValue={highlight.tags.join(', ')}
    />
  );
  return <EditForm field={field} saveLabel="Save tags" onSave={save} onCancel={onClose} />;
}
