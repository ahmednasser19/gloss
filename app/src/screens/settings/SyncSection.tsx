import { useStore } from '@tanstack/react-store';
import { Button } from '../../components/Button';
import { useAccountEmail } from '../../hooks/useAccount';
import { countUnsynced } from '../../lib/library';
import { turnOffReminder } from '../../lib/reminders';
import { type SyncStatus, signOut, syncNow, syncStore } from '../../lib/sync';
import { showToast } from '../../lib/toast';
import { ButtonRow, Section, SectionText } from './Section';
import { SignInForm } from './SignInForm';

const STATUS_TEXT: Record<SyncStatus, string> = {
  off: '',
  ok: 'Everything is up to date.',
  syncing: 'Syncing…',
  offline: 'You are offline. Changes will sync when you reconnect.',
  error: 'Sync has a problem.',
};

async function syncAndSignOut() {
  await syncNow();
  if (countUnsynced()) showToast('Some changes are not synced yet. They stay on this device.');
  await turnOffReminder().catch(() => {}); // offline: it stops when this device is next signed in
  await signOut();
}

export function SyncSection() {
  const email = useAccountEmail();
  const { status, error } = useStore(syncStore, sync => sync);
  return (
    <Section title="Sync">
      <SectionText>
        {email
          ? `Signed in as ${email}. ${STATUS_TEXT[status]}`
          : 'Sign in on each device to see the same library everywhere.'}
      </SectionText>
      {error && <SectionText isError>{error}</SectionText>}
      {email ? (
        <ButtonRow>
          <Button isQuiet onClick={syncNow}>
            Sync now
          </Button>
          <Button isQuiet onClick={syncAndSignOut}>
            Sign out
          </Button>
        </ButtonRow>
      ) : (
        <SignInForm />
      )}
    </Section>
  );
}
