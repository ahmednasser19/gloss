import { editHighlight } from '../lib/library';
import { clean, readField } from '../lib/text';
import type { Highlight } from '../types';
import { textArea } from './classes';
import { EditForm } from './EditForm';

interface PassageFormProps {
  highlight: Highlight;
  onClose: () => void;
}

export function PassageForm({ highlight, onClose }: PassageFormProps) {
  const save = (data: FormData) => {
    const text = clean(readField(data, 'text'));
    if (text && text !== highlight.text) editHighlight(highlight.id, { text });
    onClose();
  };
  const field = (
    <textarea
      name="text"
      className={`${textArea} min-h-30 font-read text-[17px]`}
      dir="auto"
      required
      aria-label="Highlighted text"
      defaultValue={highlight.text}
    />
  );
  return <EditForm field={field} saveLabel="Save text" onSave={save} onCancel={onClose} />;
}
