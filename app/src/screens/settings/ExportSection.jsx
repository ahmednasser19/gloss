import { Button } from '../../components/Button.jsx';
import { useLibrary } from '../../hooks/useLibrary.js';
import { downloadFile, libraryToMarkdown, toBackup } from '../../lib/exporters.js';
import { ButtonRow, Section, SectionText } from './Section.jsx';

export function ExportSection() {
  const library = useLibrary();
  const exportMarkdown = () =>
    downloadFile('gloss-highlights.md', libraryToMarkdown(library), 'text/markdown');
  const exportBackup = () =>
    downloadFile('gloss-backup.json', toBackup(library), 'application/json');
  return (
    <Section title="Export">
      <SectionText>Your highlights are yours. Take them out at any time.</SectionText>
      <ButtonRow>
        <Button isQuiet onClick={exportMarkdown}>
          Export Markdown
        </Button>
        <Button isQuiet onClick={exportBackup}>
          Export backup
        </Button>
      </ButtonRow>
    </Section>
  );
}
