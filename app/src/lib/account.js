import { Store } from '@tanstack/react-store';
import { patchMeta, readMeta } from './storage.js';

// { session, uid, cursor }. uid stays after signing out: it says whose library is on this device.
export const accountStore = new Store({});
let channel = null;

export async function loadAccount() {
  const meta = await readMeta();
  accountStore.setState(() => meta);
}

export function updateAccount(patch) {
  accountStore.setState(account => ({ ...account, ...patch }));
  // Losing this only means signing in or downloading again, so a full disk is not worth an error.
  return patchMeta(patch).catch(() => {});
}

export async function setSession(session, more = {}) {
  await updateAccount({ session, ...more });
  channel?.postMessage({ session, uid: accountStore.state.uid });
}

// Other open tabs follow along, so signing out in one signs out all of them.
export function followOtherTabs(onChange) {
  if (!('BroadcastChannel' in window)) return;
  channel = new BroadcastChannel('gloss');
  channel.onmessage = ({ data }) => {
    const account = accountStore.state;
    if (account.uid && account.uid !== data.uid) return window.location.reload();
    accountStore.setState(() => ({ ...account, ...data }));
    onChange();
  };
}
