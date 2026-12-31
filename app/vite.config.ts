import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// Writes sw.js after each build, listing every file so the app also opens offline.
function serviceWorker(): Plugin {
  return {
    name: 'gloss-service-worker',
    apply: 'build',
    writeBundle({ dir }) {
      if (!dir) return;
      const files = readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile() && entry.name !== 'sw.js' && entry.name !== '_redirects')
        .map(entry => join(entry.parentPath, entry.name))
        .sort();
      const hash = createHash('sha256');
      for (const file of files) hash.update(readFileSync(file));
      const urls = files.map(file => file.slice(dir.length).replaceAll('\\', '/'));

      const template = readFileSync(join(import.meta.dirname, 'src/serviceWorker.js'), 'utf8');
      const code = template
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__FILES__', JSON.stringify(urls.map(url => (url === '/index.html' ? '/' : url))));
      writeFileSync(join(dir, 'sw.js'), code);
    },
  };
}

// The preview sends the same security headers as the live site.
const { headers } = JSON.parse(readFileSync(join(import.meta.dirname, 'vercel.json'), 'utf8'));
const securityHeaders = Object.fromEntries(
  headers[0].headers.map(({ key, value }: { key: string; value: string }) => [key, value]),
);

export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorker()],
  // `npm run dev` and `npm run preview` keep the same address, so your local library stays available.
  server: { port: 8321, strictPort: true },
  preview: { port: 8321, strictPort: true, headers: securityHeaders },
  test: { environment: 'jsdom', setupFiles: './src/test/setup.ts' },
});
