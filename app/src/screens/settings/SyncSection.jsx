import { useStore } from '@tanstack/react-store';
import { useAccountEmail } from '../../hooks/useAccount.js';
import { countUnsynced } from '../../lib/library.js';
import { signOut, syncNow, syncStore } from '../../lib/sync.js';
import { showToast } from '../../lib/toast.js';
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
    <section>
      <h2>Sync</h2>
      <p>
        {email
          ? `Signed in as ${email}. ${STATUS_TEXT[status]}`
          : 'Sign in on each device to see the same library everywhere.'}
      </p>
      {error && <p className="err">{error}</p>}
      {email ? (
        <div className="row">
          <button type="button" className="btn quiet" onClick={syncNow}>
            Sync now
          </button>
          <button type="button" className="btn quiet" onClick={syncAndSignOut}>
            Sign out
          </button>
        </div>
      ) : (
        <SignInForm />
      )}
    </section>
  );
}
