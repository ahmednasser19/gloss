import { type ChangeEvent, useRef, useState } from 'react';
import { useImportFiles } from '../../hooks/useImportFiles';
import { IMPORT_TYPES } from '../../lib/importers/index';
import { Section, SectionText } from './Section';

export function ImportSection() {
  const inputRef = useRef<HTMLInputElement>(null);
  const importFiles = useImportFiles();
  const [isImporting, setIsImporting] = useState(false);

  const importChosen = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])];
    event.target.value = ''; // so the same file can be chosen again
    setIsImporting(true);
    await importFiles(files);
    setIsImporting(false);
  };

  return (
    <Section id="import" title="Import">
      <SectionText>Importing the same file twice never creates duplicates.</SectionText>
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
        className="mt-4 block w-full rounded-2xl border-[1.5px] border-dashed border-soft p-5.5 text-start text-soft transition hover:border-accent hover:bg-glass-strong"
        disabled={isImporting}
        onClick={() => inputRef.current?.click()}
      >
        <b className="block font-semibold text-ink">
          {isImporting ? 'Importing…' : 'Choose files or drop them here'}
        </b>
        Kindle “My Clippings.txt”, a notebook exported from the Kindle app (.html), your Medium
        archive (.zip), a Readwise export (.csv) or a Gloss backup (.json)
      </button>
    </Section>
  );
}
