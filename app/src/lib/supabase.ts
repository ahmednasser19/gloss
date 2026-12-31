import { CONFIG } from '../config.js';

// The few Supabase calls Gloss needs, so no client library is required.

const BASE_URL = CONFIG.url.replace(/\/+$/, '');
const API_KEY = CONFIG.key;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

const readJson = response => response.json().catch(() => ({}));

// grant: 'password' or 'refresh_token'.
export async function requestSession(grant, body) {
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

export async function requestRest(path, accessToken, { method = 'GET', body, prefer } = {}) {
  const response = await fetch(`${BASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: API_KEY,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(prefer && { Prefer: prefer }),
    },
    body: body && JSON.stringify(body),
  });
  if (response.ok) return method === 'GET' ? response.json() : null;

  const data = await readJson(response);
  const isMissingTable = data.code === 'PGRST205' || data.code === '42P01';
  throw new ApiError(
    isMissingTable
      ? 'The database tables are missing. Run setup.sql in Supabase.'
      : data.message || `Sync failed (${response.status})`,
    response.status,
  );
}

// Codes let the extension and the iPhone shortcut save highlights without a password.
export const extensionCode = code =>
  `gloss_${btoa(JSON.stringify({ u: BASE_URL, k: API_KEY, c: code }))}`;
export const shortcutDetails = code => ({
  url: `${BASE_URL}/rest/v1/rpc/quick_capture`,
  key: API_KEY,
  code,
});
