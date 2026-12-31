import { editHighlight } from '../lib/library';
import { parseTags, readField } from '../lib/text';
import type { Highlight } from '../types';
import { field } from './classes';
import { EditForm } from './EditForm';

interface TagFormProps {
  highlight: Highlight;
  onClose: () => void;
}

export function TagForm({ highlight, onClose }: TagFormProps) {
  const save = (data: FormData) => {
    editHighlight(highlight.id, { tags: parseTags(readField(data, 'tags')) });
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
