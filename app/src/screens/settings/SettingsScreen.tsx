import { PageHeader } from '../../components/PageHeader';
import { AppearanceSection } from './AppearanceSection';
import { ExportSection } from './ExportSection';
import { ExtensionSection } from './ExtensionSection';
import { ImportSection } from './ImportSection';
import { ReminderSection } from './ReminderSection';
import { ShortcutSection } from './ShortcutSection';
import { SyncSection } from './SyncSection';

export function SettingsScreen() {
  return (
    <div className="max-w-170">
      <PageHeader title="Settings" />
      <SyncSection />
      <ReminderSection />
      <ExtensionSection />
      <ShortcutSection />
      <ImportSection />
      <ExportSection />
      <AppearanceSection />
    </div>
  );
}
