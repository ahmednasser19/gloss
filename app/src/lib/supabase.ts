import { CONFIG } from '../config';
import type { Session } from '../types';

// The few Supabase calls Gloss needs, so no client library is required.

const BASE_URL = CONFIG.url.replace(/\/+$/, '');
const API_KEY = CONFIG.key;

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const readJson = (response: Response) => response.json().catch(() => ({}));

export async function requestSession(
  grant: 'password' | 'refresh_token',
  body: Record<string, string>,
): Promise<Session> {
  const response = await fetch(`${BASE_URL}/auth/v1/token?grant_type=${grant}`, {
    method: 'POST',
    headers: { apikey: API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await readJson(response);
  if (!response.ok) {
    const message = data.msg || data.error_description || data.message;
    throw new ApiError(message || `Sign-in failed (${response.status})`, response.status);
  }
  return {
    access: data.access_token,
    refresh: data.refresh_token,
    exp: Date.now() + data.expires_in * 1000,
    uid: data.user.id,
    email: data.user.email,
  };
}

// Ends this device's session on the server too, so its tokens stop working.
export const endSession = (accessToken: string) =>
  fetch(`${BASE_URL}/auth/v1/logout?scope=local`, {
    method: 'POST',
    headers: { apikey: API_KEY, Authorization: `Bearer ${accessToken}` },
  });

export interface RestOptions {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  prefer?: string;
}

// T: what the server answers with. Only GET requests answer with anything.
export async function requestRest<T>(
  path: string,
  accessToken: string,
  { method = 'GET', body, prefer }: RestOptions = {},
): Promise<T> {
  const response = await fetch(`${BASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: API_KEY,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(prefer && { Prefer: prefer }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.ok) return method === 'GET' ? response.json() : (null as T);

  const data = await readJson(response);
  const isMissingTable = data.code === 'PGRST205' || data.code === '42P01';
  throw new ApiError(
    isMissingTable
      ? 'The database tables are missing. Run setup.sql in Supabase.'
      : data.message || `Sync failed (${response.status})`,
    response.status,
  );
}

// Our own function on the server: supabase/functions/gloss.
export async function requestFunction<T>(body: { action: string }, accessToken: string) {
  const response = await fetch(`${BASE_URL}/functions/v1/gloss`, {
    method: 'POST',
    headers: { apikey: API_KEY, Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(body),
  });
  const data = await readJson(response);
  if (response.ok) return data as T;
  const message = response.status === 404 ? 'The server function is not online yet.' : data.message;
  throw new ApiError(message || `The server had a problem (${response.status})`, response.status);
}

// Codes let the extension and the iPhone shortcut save highlights without a password.
export const extensionCode = (code: string) =>
  `gloss_${btoa(JSON.stringify({ u: BASE_URL, k: API_KEY, c: code }))}`;
export const shortcutDetails = (code: string) => ({
  url: `${BASE_URL}/rest/v1/rpc/quick_capture`,
  key: API_KEY,
  code,
});
