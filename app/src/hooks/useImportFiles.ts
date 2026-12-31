import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';
import { readImportFile } from '../lib/importers/index';
import { addHighlights } from '../lib/library';
import { plural } from '../lib/text';
import { errorMessage, showToast } from '../lib/toast';

// Returns a function that imports files and says how it went.
export function useImportFiles() {
  const navigate = useNavigate();
  return useCallback(
    async (files: File[]) => {
      let added = 0;
      let found = 0;
      const problems: string[] = [];
      for (const file of files) {
        try {
          const items = await readImportFile(file);
          found += items.length;
          added += (await addHighlights(items)).added;
        } catch (error) {
          problems.push(`${file.name}: ${errorMessage(error)}`);
        }
      }

      const openLibrary = { label: 'Open library', onClick: () => navigate({ to: '/' }) };
      if (problems[0]) showToast(problems[0]);
      else if (added) showToast(`${plural(added, 'highlight')} added`, openLibrary);
      else showToast(found ? 'You already have all of these' : 'No highlights found in this file');
    },
    [navigate],
  );
}
