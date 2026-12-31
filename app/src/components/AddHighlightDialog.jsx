import { useParams } from '@tanstack/react-router';
import { useState } from 'react';
import { useLibrary } from '../hooks/useLibrary.js';
import { closeAddDialog } from '../lib/addDialog.js';
import { addHighlights } from '../lib/library.js';
import { getPreference, setPreference } from '../lib/preferences.js';
import { clean, parseTags, safeUrl, siteName } from '../lib/text.js';
import { showToast } from '../lib/toast.js';
import { ColorPicker } from './ColorPicker.jsx';
import { Dialog } from './Dialog.jsx';

const MAX_SUGGESTIONS = 200;

export function AddHighlightDialog() {
  const { sources, sourceById } = useLibrary();
  const { sourceId } = useParams({ strict: false });
  const [color, setColor] = useState(getPreference('color') || 'yellow');

  const pickColor = next => {
    setColor(next);
    setPreference('color', next);
  };

  const save = async (event, close) => {
    event.preventDefault();
    const form = event.currentTarget;
    const item = readForm(new FormData(form), sources);
    if (!clean(item.text) && !clean(item.note)) return form.elements.text.focus();
    try {
      showToast(resultMessage(await addHighlights([{ ...item, color }], { live: true })));
    } catch (error) {
      showToast(error.message);
    }
    close();
  };

  return (
    <Dialog label="Add a highlight" onClosed={closeAddDialog}>
      {close => (
        <form onSubmit={event => save(event, close)}>
          <h2>Add a highlight</h2>
          <label>
            Passage
            <textarea name="text" dir="auto" />
          </label>
          <label>
            Note
            <textarea name="note" dir="auto" className="short" />
          </label>
          <label>
            Book or article
            <input
              className="field"
              name="title"
              dir="auto"
              list="titles"
              autoComplete="off"
              defaultValue={sourceById.get(sourceId)?.title}
            />
          </label>
          <datalist id="titles">
            {sources.slice(0, MAX_SUGGESTIONS).map(source => (
              <option key={source.id} value={source.title} />
            ))}
          </datalist>
          <details>
            <summary>Author, link and tags</summary>
            <label>
              Author
              <input className="field" name="author" dir="auto" />
            </label>
            <label>
              Link
              <input className="field" name="url" type="url" placeholder="https://" />
            </label>
            <label>
              Tags, separated by commas
              <input className="field" name="tags" dir="auto" />
            </label>
          </details>
          <div className="row">
            <ColorPicker value={color} onChange={pickColor} />
            <div className="row end">
              <button type="button" className="btn quiet" onClick={close}>
                Cancel
              </button>
              <button type="submit" className="btn">
                Add
              </button>
            </div>
          </div>
        </form>
      )}
    </Dialog>
  );
}

function readForm(data, sources) {
  const title = data.get('title').trim();
  const url = safeUrl(data.get('url').trim());
  const known = sources.find(source => source.title === title);
  const kind = url ? 'article' : title ? 'book' : 'note';
  return {
    source_id: known?.id,
    source: known || {
      title: title || siteName(url) || 'Quick notes',
      author: data.get('author'),
      url,
      kind,
    },
    text: data.get('text'),
    note: data.get('note'),
    tags: parseTags(data.get('tags')),
  };
}

function resultMessage({ added, merged }) {
  if (added) return 'Highlight added';
  return merged ? 'Added to the highlight you already have' : 'You already have this highlight';
}
