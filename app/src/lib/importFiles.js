import { readImportFile } from './importers/index.js';
import { addHighlights } from './library.js';
import { plural } from './text.js';
import { showToast } from './toast.js';

export async function importFiles(files) {
  let added = 0;
  let found = 0;
  const problems = [];
  for (const file of files) {
    try {
      const items = await readImportFile(file);
      found += items.length;
      added += (await addHighlights(items)).added;
    } catch (error) {
      problems.push(`${file.name}: ${error.message}`);
    }
  }

  if (problems.length) showToast(problems[0]);
  else if (added) {
    const openLibrary = () => {
      window.location.hash = 'library';
    };
    showToast(`${plural(added, 'highlight')} added`, {
      label: 'Open library',
      onClick: openLibrary,
    });
  } else showToast(found ? 'You already have all of these' : 'No highlights found in this file');
}
