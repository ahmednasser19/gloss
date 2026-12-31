import { useLibrary } from '../../hooks/useLibrary.js';
import { downloadFile, libraryToMarkdown, toBackup } from '../../lib/exporters.js';

export function ExportSection() {
  const library = useLibrary();
  const exportMarkdown = () =>
    downloadFile('gloss-highlights.md', libraryToMarkdown(library), 'text/markdown');
  const exportBackup = () =>
    downloadFile('gloss-backup.json', toBackup(library), 'application/json');
  return (
    <section>
      <h2>Export</h2>
      <p>Your highlights are yours. Take them out at any time.</p>
      <div className="row">
        <button type="button" className="btn quiet" onClick={exportMarkdown}>
          Export Markdown
        </button>
        <button type="button" className="btn quiet" onClick={exportBackup}>
          Export backup
        </button>
      </div>
    </section>
  );
}
