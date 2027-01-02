# More about Gloss

To set it up, see the [README](../README.md).

## Bring in older highlights (Settings > Import)

- **Kindle books you added yourself:** `My Clippings.txt` from the Kindle's `documents` folder, over USB.
- **Kindle app on iPhone or iPad:** open the book's notebook, export it, and import the `.html` file.
- **Medium:** Settings > Security and apps > Download your information, then import the zip. Medium does not say which article each highlight came from, so they arrive together as “Medium highlights”.
- **Readwise:** its CSV export.

## Good to know

- An extension code can only add, change or delete highlights. It cannot read your library. Disconnect one at any time in Settings.
- Keyboard: `n` add, `/` search, `→` next and `←` back in Review.
- Kindle books on another Amazon store: open that store’s notebook page, for example `lesen.amazon.de/notebook`.
- Kindle syncs from Chrome or Edge on a computer, once a day while the browser is open. The first time, press **Add & Sync > Sync now**. If Amazon signs you out, the extension's window says so.
- PDFs in the browser: select text, right-click, **Save to Gloss**.
- The Kindle app on iPhone: share a quote as text, not as a picture.

## Security

- Every row in the database belongs to one account, and only that account can read it.
- The server function answers only when you are signed in, with two exceptions: the shortcut can save with a connection code, and the timer can send reminders that are due.
- Reminders contain no text from your library.
- Scripts in web pages cannot read the extension's connection code or your other highlights.
- `app/vercel.json` tells browsers to run only the app's own scripts and to talk only to your Supabase project. `npm run setup` changes it there too.

## Folders

| Folder | What it is |
| --- | --- |
| `app` | The app, made with React and TypeScript. |
| `extension` | The browser extension. You load this folder into Chrome or Edge. |
| `database` | `setup.sql` creates your private database. `reminders.sql` starts the reminder timer. |
| `supabase` | The server function: article pictures and reminders. |

## Working on the app

You need Node.js. In the `app` folder:

| Command | What it does |
| --- | --- |
| `npm install` | Installs what the app needs (once) |
| `npm run dev` | Opens the app at http://localhost:8321 and updates it as you edit |
| `npm test` | Runs the tests |
| `npm run format` | Checks and tidies the code with Biome |
| `npm run build` | Checks the types and creates `app/dist`, the finished app |

The app uses React with TanStack Router (addresses), Store (shared state) and Query (connection codes). It is styled with Tailwind CSS: the classes are in the components, and lists used more than once are in `components/classes.ts`. Menus and dialogs follow shadcn/ui: Radix does the behaviour and the classes are our own. Motion (Framer Motion) animates dialogs, messages and review cards; it loads just after the app opens.

| Folder in `app/src` | What it holds |
| --- | --- |
| `screens` | One file per screen; `settings` has one per section |
| `components` | Pieces shared by the screens |
| `hooks` | Shared React behaviour |
| `lib` | Everything without React: the library, sync, review, importers |
| `styles` | The Tailwind setup: `colors.css` holds the colours, `theme.css` the fonts and slide animations, `utilities.css` our own classes such as `glass` |
| `test` | The tests |

## Working on the extension

In the `extension` folder, `npm install` (once) and `npm run build` create `extension/build`, which the browser loads. `npm test` and `npm run format` work as in the app. After a build, press the reload arrow on the browser's extensions page.

| Folder in `extension/src` | What it holds |
| --- | --- |
| `background` | Keeps the highlights, sends them, and decides what a page may ask for |
| `content` | Runs in web pages: the small bar, the marks, and finding text again |
| `kindle` | Reads your Kindle notebook: by hand in its own page, and daily in an invisible one |
| `popup.ts` | The window behind the toolbar icon |

## The iPhone shortcut

`app/scripts/makeShortcut.ts` describes the shortcut, and `npm run shortcut` writes it to `app/public`. It holds no code: each device asks for its own. After a change, sign it again as in the README.
