import type { ReactNode } from 'react';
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
      <Group title="General">
        <SyncSection />
        <ReminderSection />
        <AppearanceSection />
      </Group>
      <Group title="Save from other places">
        <ShortcutSection />
        <ExtensionSection />
      </Group>
      <Group title="Your data">
        <ImportSection />
        <ExportSection />
      </Group>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-9">
      <h2 className="mb-3 px-1 font-semibold text-soft">{title}</h2>
      {children}
    </section>
  );
}
