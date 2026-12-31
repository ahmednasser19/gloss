import { PageHeader } from '../../components/PageHeader.jsx';
import { AppearanceSection } from './AppearanceSection.jsx';
import { ExportSection } from './ExportSection.jsx';
import { ExtensionSection } from './ExtensionSection.jsx';
import { ImportSection } from './ImportSection.jsx';
import { ShortcutSection } from './ShortcutSection.jsx';
import { SyncSection } from './SyncSection.jsx';

export function SettingsScreen() {
  return (
    <div className="max-w-170">
      <PageHeader title="Settings" />
      <SyncSection />
      <ExtensionSection />
      <ShortcutSection />
      <ImportSection />
      <ExportSection />
      <AppearanceSection />
    </div>
  );
}
