import { useStore } from '@tanstack/react-store';
import { Button } from '../../components/Button.jsx';
import { useAccountEmail } from '../../hooks/useAccount.js';
import { countUnsynced } from '../../lib/library.js';
import { signOut, syncNow, syncStore } from '../../lib/sync.js';
import { showToast } from '../../lib/toast.js';
import { ButtonRow, Section, SectionText } from './Section.jsx';
import { SignInForm } from './SignInForm.jsx';

const STATUS_TEXT = {
  off: '',
  ok: 'Everything is up to date.',
  syncing: 'Syncing…',
  offline: 'You are offline. Changes will sync when you reconnect.',
  error: 'Sync has a problem.',
};

async function syncAndSignOut() {
  await syncNow();
  if (countUnsynced()) showToast('Some changes are not synced yet. They stay on this device.');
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
