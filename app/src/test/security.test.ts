import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { CONFIG } from '../config';

const { headers } = JSON.parse(readFileSync('vercel.json', 'utf8'));
const policy: string = headers[0].headers.find(
  (header: { key: string }) => header.key === 'Content-Security-Policy',
).value;

test('the live site may only talk to itself and to your Supabase project', () => {
  expect(policy).toContain(`connect-src 'self' ${CONFIG.url};`);
});

test('only files from the site itself may run as scripts', () => {
  expect(policy).toContain("script-src 'self';");
  const page = readFileSync('index.html', 'utf8');
  expect(page.match(/<script(?![^>]*\ssrc=)/g)).toBeNull();
});

test('the app never holds a secret Supabase key', () => {
  expect(CONFIG.key).not.toMatch(/^sb_secret_|service_role/);
});
