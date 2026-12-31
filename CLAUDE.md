# Gloss

A private app for one person's highlights: a React web app (installed on iPhone, iPad, Mac and PC), a Chrome and Edge extension, an iPhone shortcut, and a Supabase project. `README.md` explains the setup, and `docs/details.md` what each folder holds.

## Commands

Run in `app` or `extension`:

- `npm test`: all tests. One file: `npx vitest run src/test/app.test.tsx`
- `npm run lint`: Biome. `npm run format` also fixes.
- `npm run build`: checks the types and builds
- `npm run dev` (app only): http://localhost:8321

Before a commit, all three must pass in the folder you changed.

## Rules

- **Free only.** No paid services, API keys or paid plans. Everything fits the free plans of Vercel and Supabase.
- **Simple for people.** Short, plain words in the interface. Give a feature one clear place, and show it only when it has something to show. Deleting asks first and can be undone.
- **iPhone and iPad first.** Keep the first download small, make touch targets at least 44 px (`touch:min-h-11`), and respect reduced motion.
- **Simple code.** Small functions with clear names, and comments only for what the code cannot say. Use Biome, not Prettier or ESLint. Use TanStack Router, Store and Query before other libraries.
- **Pushing to `main` puts the app live** within about a minute. Ask first. The same goes for changes to the live database or server function.
- Never commit or show a secret key, password or connection code. The address and publishable key in `app/src/config.ts` are public by design.

## How it works

- **Local first.** `lib/library.ts` keeps all rows in memory and in IndexedDB, and `lib/sync.ts` exchanges them with Supabase. The newest `updated_at` wins. Rows are never changed in place, and deleted rows stay, marked `deleted`.
- **Ids come from the content** (SHA-256), so importing twice adds nothing. `lib/ids.ts` and `database/setup.sql` must compute the same ids: change both together.
- **A new column** goes in `setup.sql`, `types.ts` and `NEW_COLUMNS` in `lib/library.ts`, because older saved rows lack it.
- **`setup.sql` can be run again safely.** Keep it that way.
- **`capture` and `quick_capture`** are open to anyone with a connection code. The extension uses the first, the iPhone shortcut the second. Installed shortcuts keep calling `quick_capture`, so never rename or remove its parameters.
- **The server function** `supabase/functions/gloss` finds article pictures, sends reminders, and saves what the iPhone shortcut sends (`save`, answered with a sentence for its notification). `database/reminders.sql` calls it every 5 minutes.
- **The iPhone shortcut** is made by `app/scripts/makeShortcut.ts` (`npm run shortcut`), signed on a Mac, and shared as an iCloud link in `app/src/config.ts`. Installed copies cannot be updated, so keep accepting the fields they send.
- **`src/serviceWorker.js`** becomes `sw.js` during the build and makes the app open offline.

## Traps

- The security rules in `app/vercel.json` block inline `<style>` and scripts. Dropdown menus stay `modal={false}` for that reason. React's `style` prop is fine.
- Use `m.div` from `motion/react-m`, never `motion.div`: the animations load after the app opens.
- The Supabase address is in several files: `npm run setup` changes them all.
- On iPhone, sharing and reading aloud only start directly from a tap.
- Medium refuses requests for its pages. Its feed works, for the latest articles only.
- Medium shares a highlight as a picture, so the shortcut reads the text from it and `quick_capture` finds the author and title.
- Tests run in jsdom, which has no layout. They cannot tell whether a screen looks right.
