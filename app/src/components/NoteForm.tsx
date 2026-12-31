import { editHighlight } from '../lib/library';
import { clean, readField } from '../lib/text';
import type { Highlight } from '../types';
import { ColorPicker } from './ColorPicker';
import { textArea } from './classes';
import { EditForm } from './EditForm';

interface NoteFormProps {
  highlight: Highlight;
  onClose: () => void;
}

export function NoteForm({ highlight, onClose }: NoteFormProps) {
  const save = (data: FormData) => {
    editHighlight(highlight.id, { note: clean(readField(data, 'note')) });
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
