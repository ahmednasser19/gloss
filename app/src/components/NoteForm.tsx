import { editHighlight } from '../lib/library.js';
import { clean } from '../lib/text.js';
import { ColorPicker } from './ColorPicker.jsx';
import { textArea } from './classes.js';
import { EditForm } from './EditForm.jsx';

export function NoteForm({ highlight, onClose }) {
  const save = data => {
    editHighlight(highlight.id, { note: clean(data.get('note')) });
    onClose();
  };
  const field = (
    <textarea
      name="note"
      className={`${textArea} min-h-21`}
      dir="auto"
      aria-label="Note"
      placeholder="Write a note"
      defaultValue={highlight.note}
    />
  );
  return (
    <EditForm field={field} saveLabel="Save note" onSave={save} onCancel={onClose}>
      <ColorPicker
        value={highlight.color}
        onChange={color => editHighlight(highlight.id, { color })}
      />
    </EditForm>
  );
}
