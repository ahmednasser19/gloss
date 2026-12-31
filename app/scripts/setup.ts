// Points Gloss at your own Supabase project: npm run setup -- <project URL> <publishable key>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIG } from '../src/config.ts';

const [url = '', key = ''] = process.argv.slice(2).map(value => value.trim().replace(/\/+$/, ''));

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}
if (!/^https:\/\/[a-z0-9.-]+$/.test(url) || !key)
  stop('Use: npm run setup -- https://yourproject.supabase.co your-publishable-key');
if (key.startsWith('sb_secret_')) stop('That is the secret key. Use the publishable key.');

const changes = {
  '../src/config.ts': [
    [CONFIG.url, url],
    [CONFIG.key, key],
    [`shortcut: '${CONFIG.shortcut}'`, "shortcut: ''"], // it saves to the old project
  ],
  '../vercel.json': [[CONFIG.url, url]],
  '../public/save-to-gloss.shortcut': [[CONFIG.url, url]],
  '../../database/reminders.sql': [[CONFIG.url, url]],
};
for (const [file, replacements] of Object.entries(changes)) {
  const path = join(import.meta.dirname, file);
  let text = readFileSync(path, 'utf8');
  for (const [from, to] of replacements) text = text.replaceAll(from, () => to);
  writeFileSync(path, text);
}
console.log(`Gloss now uses ${url}`);
