import { callServer, request } from './sync';

// A daily notification on this device. The server function sends it (supabase/functions/gloss).

export const canRemind = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const row = (endpoint: string) => `reminders?endpoint=eq.${encodeURIComponent(endpoint)}`;

async function getSubscription() {
  if (!canRemind()) return null;
  const worker = await navigator.serviceWorker.getRegistration();
  return (await worker?.pushManager.getSubscription()) ?? null;
}

// "20:30" and back, as minutes after midnight.
export function toMinutes(time: string) {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
}
export const toTime = (minutes: number) =>
  [Math.floor(minutes / 60), minutes % 60].map(part => String(part).padStart(2, '0')).join(':');

// The time of this device's reminder, or null when it has none.
export async function readReminder() {
  const subscription = await getSubscription();
  if (!subscription) return null;
  const path = `${row(subscription.endpoint)}&select=at_minute`;
  const [saved] = await request<{ at_minute: number }[]>(path);
  return saved ? toTime(saved.at_minute) : null;
}

export async function turnOnReminder(time: string) {
  // First, because iPhones only show this question right after a tap.
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Notifications are off for Gloss. Allow them in your device’s settings.');
  }
  const worker = await navigator.serviceWorker.getRegistration();
  if (!worker) throw new Error('Reminders work only in the installed app.');

  let subscription = await worker.pushManager.getSubscription();
  if (!subscription) {
    const { key } = await callServer<{ key: string }>({ action: 'reminder-key' });
    subscription = await worker.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: key,
    });
  }
  await request('reminders?on_conflict=endpoint', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      endpoint: subscription.endpoint,
      at_minute: toMinutes(time),
      time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      last_sent: null,
    },
  });
}

export async function turnOffReminder() {
  const subscription = await getSubscription();
  if (!subscription) return;
  await request(row(subscription.endpoint), { method: 'DELETE' });
  await subscription.unsubscribe();
}

export async function testReminder() {
  const subscription = await getSubscription();
  if (!subscription) throw new Error('Turn on the reminder first.');
  const { endpoint } = subscription;
  const { isSent } = await callServer<{ isSent: boolean }>({ action: 'test-reminder', endpoint });
  if (!isSent) throw new Error('This device refused the reminder. Turn it off and on again.');
}
