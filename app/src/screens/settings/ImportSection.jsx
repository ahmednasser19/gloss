import { useRef, useState } from 'react';
import { IMPORT_TYPES } from '../../lib/importers/index.js';
import { importFiles } from '../../lib/importFiles.js';

export function ImportSection() {
  const inputRef = useRef(null);
  const [isImporting, setIsImporting] = useState(false);

  const importChosen = async event => {
    const files = [...event.target.files];
    event.target.value = ''; // so the same file can be chosen again
    setIsImporting(true);
    await importFiles(files);
    setIsImporting(false);
  };

  return (
    <section id="import">
      <h2>Import</h2>
      <p>Importing the same file twice never creates duplicates.</p>
      <input
        ref={inputRef}
        type="file"
        hidden
        multiple
        accept={IMPORT_TYPES}
        aria-label="Files to import"
        onChange={importChosen}
      />
      <button
        type="button"
        className="drop"
        disabled={isImporting}
        onClick={() => inputRef.current.click()}
      >
        <b>{isImporting ? 'Importing…' : 'Choose files or drop them here'}</b>
        Kindle “My Clippings.txt”, a notebook exported from the Kindle app (.html), your Medium
        archive (.zip), a Readwise export (.csv) or a Gloss backup (.json)
      </button>
    </section>
  );
}
