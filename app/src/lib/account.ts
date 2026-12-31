import { Store } from '@tanstack/react-store';
import type { Session } from '../types';
import { type AccountState, patchMeta, readMeta } from './storage';

export const accountStore = new Store<AccountState>({});
let channel: BroadcastChannel | null = null;

export async function loadAccount() {
  const meta = await readMeta();
  accountStore.setState(() => meta);
}

export function updateAccount(patch: AccountState) {
  accountStore.setState(account => ({ ...account, ...patch }));
  // Losing this only means signing in or downloading again, so a full disk is not worth an error.
  return patchMeta(patch).catch(() => {});
}

export async function setSession(session: Session | null, more: AccountState = {}) {
  await updateAccount({ session, ...more });
  channel?.postMessage({ session, uid: accountStore.state.uid });
}

// Other open tabs follow along, so signing out in one signs out all of them.
export function followOtherTabs(onChange: () => void) {
  if (!('BroadcastChannel' in window)) return;
  channel = new BroadcastChannel('gloss');
  channel.onmessage = ({ data }: MessageEvent<AccountState>) => {
    const account = accountStore.state;
    if (account.uid && account.uid !== data.uid) {
      window.location.reload();
      return;
    }
    accountStore.setState(() => ({ ...account, ...data }));
    onChange();
  };
}
