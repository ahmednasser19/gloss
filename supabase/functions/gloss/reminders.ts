import { isPublicAddress } from './picture.ts';
import { authorization, createKeys, type PushKeys } from './vapid.ts';

const PROJECT = Deno.env.get('SUPABASE_URL') ?? '';
const TIME_TO_LIVE = 6 * 60 * 60; // seconds a phone may be off and still get the reminder

// Uses the secret key, which may read and change everything. It never leaves the server.
async function database(path: string, options: RequestInit = {}) {
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
  const response = await fetch(`${PROJECT}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: keys.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
      'Content-Type': 'application/json',
      Prefer: 'resolution=ignore-duplicates',
    },
  });
  if (!response.ok) throw new Error(`Database: ${response.status} ${await response.text()}`);
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// Made once, the first time somebody turns reminders on.
async function getKeys(): Promise<PushKeys> {
  const read = () => database('push_keys?select=public_key,private_key');
  const [saved] = await read();
  if (saved) return saved;
  await database('push_keys', { method: 'POST', body: JSON.stringify(await createKeys()) });
  const [created] = await read();
  return created;
}

export const getPublicKey = async () => (await getKeys()).public_key;

// Returns whether the push service accepted it.
export async function sendReminder(endpoint: string) {
  if (!isPublicAddress(endpoint)) return false;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: await authorization(endpoint, PROJECT, await getKeys()),
      TTL: String(TIME_TO_LIVE),
    },
  });
  if (!response.ok) console.error('Push refused', response.status, await response.text());
  const isGone = response.status === 404 || response.status === 410;
  if (isGone) {
    // The app was removed from that device, or its notifications were turned off.
    await database(`reminders?endpoint=eq.${encodeURIComponent(endpoint)}`, { method: 'DELETE' });
  }
  return response.ok;
}

export async function sendDueReminders() {
  const due: { endpoint: string }[] = await database('rpc/claim_reminders', { method: 'POST' });
  const results = await Promise.allSettled(due.map(({ endpoint }) => sendReminder(endpoint)));
  return results.filter(result => result.status === 'fulfilled' && result.value).length;
}
