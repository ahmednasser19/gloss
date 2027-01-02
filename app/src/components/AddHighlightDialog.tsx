import { useParams } from '@tanstack/react-router';
import { type SubmitEvent, useState } from 'react';
import { useLibrary } from '../hooks/useLibrary';
import { closeAddDialog } from '../lib/addDialog';
import { addHighlights } from '../lib/library';
import { getPreference, setPreference } from '../lib/preferences';
import { type Color, clean, isColor, parseTags, readField, safeUrl, siteName } from '../lib/text';
import { errorMessage, showToast } from '../lib/toast';
import type { NewHighlight, Source } from '../types';
import { Button } from './Button';
import { ColorPicker } from './ColorPicker';
import { field, textArea } from './classes';
import { Dialog } from './Dialog';
import { FormField } from './FormField';

const MAX_SUGGESTIONS = 200;

export function AddHighlightDialog() {
  const { sources, sourceById } = useLibrary();
  const { sourceId } = useParams({ strict: false });
  const lastColor = getPreference('color');
  const [color, setColor] = useState<Color>(isColor(lastColor) ? lastColor : 'yellow');

  const pickColor = (next: Color) => {
    setColor(next);
    setPreference('color', next);
  };

  const save = async (event: SubmitEvent<HTMLFormElement>, close: () => void) => {
    event.preventDefault();
    const form = event.currentTarget;
    const item = readForm(new FormData(form), sources);
    if (!clean(item.text) && !clean(item.note)) {
      form.querySelector('textarea')?.focus();
      return;
    }
    try {
      showToast(resultMessage(await addHighlights([{ ...item, color }], { live: true })));
    } catch (error) {
      showToast(errorMessage(error));
    }
    close();
  };

  return (
    <Dialog title="Add a highlight" onClosed={closeAddDialog}>
      {close => (
        <form className="grid gap-3" onSubmit={event => save(event, close)}>
          <FormField label="Passage">
            <textarea
              name="text"
              dir="auto"
              className={`${textArea} min-h-30 font-read text-[17px]`}
            />
          </FormField>
          <p className="hidden text-sm text-soft touch:block">
            To speak, tap the microphone on the keyboard. To scan a page, tap the empty field twice,
            then AutoFill and Scan Text.
          </p>
          <FormField label="Note">
            <textarea name="note" dir="auto" className={`${textArea} min-h-15`} />
          </FormField>
          <FormField label="Book or article">
            <input
              className={field}
              name="title"
              dir="auto"
              list="titles"
              autoComplete="off"
              defaultValue={sourceId && sourceById.get(sourceId)?.title}
            />
          </FormField>
          <datalist id="titles">
            {sources.slice(0, MAX_SUGGESTIONS).map(source => (
              <option key={source.id} value={source.title} />
            ))}
          </datalist>
          <details>
            <summary className="text-soft">Author, link and tags</summary>
            <div className="mt-3 grid gap-3">
              <FormField label="Author">
                <input className={field} name="author" dir="auto" />
              </FormField>
              <FormField label="Link">
                <input className={field} name="url" type="url" placeholder="https://" />
              </FormField>
              <FormField label="Tags, separated by commas">
                <input className={field} name="tags" dir="auto" />
              </FormField>
            </div>
          </details>
          <div className="flex flex-wrap items-center gap-2.5">
            <ColorPicker value={color} onChange={pickColor} />
            <div className="ms-auto flex gap-2.5">
              <Button isQuiet onClick={close}>
                Cancel
              </Button>
              <Button type="submit">Add</Button>
            </div>
          </div>
        </form>
      )}
    </Dialog>
  );
}

function readForm(data: FormData, sources: Source[]): NewHighlight {
  const title = readField(data, 'title').trim();
  const url = safeUrl(readField(data, 'url').trim());
  const known = sources.find(source => source.title === title);
  const kind = url ? 'article' : title ? 'book' : 'note';
  return {
    source_id: known?.id,
    source: known || {
      title: title || siteName(url) || 'Quick notes',
      author: readField(data, 'author'),
      url,
      kind,
    },
    text: readField(data, 'text'),
    note: readField(data, 'note'),
    tags: parseTags(readField(data, 'tags')),
  };
}

function resultMessage({ added, merged }: { added: number; merged: number }) {
  if (added) return 'Highlight added';
  return merged ? 'Added to the highlight you already have' : 'You already have this highlight';
}
