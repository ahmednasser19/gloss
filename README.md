# Gloss

A private home for everything you highlight. Gloss collects passages and notes from Kindle, Medium, any website and PDFs, and keeps them in sync on iPhone, iPad, Mac and PC.

- **Capture:** a Chrome and Edge extension, a Kindle notebook import, and an iPhone Share menu shortcut
- **Organise:** notes, colours, tags, favourites, collections and fast search
- **Remember:** a short daily review of your highlights, with a reminder on your phone
- **Use:** share a highlight as a picture, or ask questions about everything you saved
- **Own your data:** works offline, syncs through your own Supabase project, and exports to Markdown or a backup file

Built with TypeScript, React, TanStack Router, Store and Query, Tailwind CSS, Vite, Biome and Supabase.

# Setup

About 15 minutes, once. Do steps 1 to 4 on the PC or the MacBook.

| Folder | What it is |
| --- | --- |
| `app` | The app, made with React and TypeScript. |
| `extension` | The browser extension. You load this folder into Chrome or Edge. |
| `database` | `setup.sql` creates your private database. `reminders.sql` starts the reminder timer. |
| `supabase` | The server function: article pictures, reminders and questions. |

## Working on the app

You need Node.js. In the `app` folder:

| Command | What it does |
| --- | --- |
| `npm install` | Installs what the app needs (once) |
| `npm run dev` | Opens the app at http://localhost:8321 and updates it as you edit |
| `npm test` | Runs the tests |
| `npm run format` | Checks and tidies the code with Biome |
| `npm run build` | Checks the types and creates `app/dist`, the finished app |

The app uses React with TanStack Router (addresses), Store (shared state) and Query (connection codes). It is styled with Tailwind CSS: the classes are in the components, and lists used more than once are in `components/classes.ts`.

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
| `kindle` | Reads your Kindle notebook |
| `popup.ts` | The window behind the toolbar icon |

## Security

- Every row in the database belongs to one account, and only that account can read it.
- The server function answers only when you are signed in. Its reminder timer needs no sign-in, but can only send reminders that are due.
- Reminders contain no text from your library. Questions send your highlights to Anthropic, only when you press **Ask**.
- Scripts in web pages cannot read the extension's connection code or your other highlights.
- `app/vercel.json` tells browsers to run only the app's own scripts and to talk only to your Supabase project. If you change the address in `app/src/config.ts`, change it there too. A test checks that they match.

## 1. Create your database

1. Make a free project at https://supabase.com and wait until it is ready.
2. Open **SQL Editor**, paste all of `database/setup.sql`, and press **Run**.
3. Open **Authentication > Users > Add user**. Enter an email and a password, and turn on **Auto confirm**. This is your Gloss sign-in.
4. In the Authentication sign-in settings, turn off new sign-ups, so nobody else can make an account.

## 2. Put the app online

1. In Supabase, copy the **Project URL** and the **publishable key** (called **anon** in older projects). Never use the secret key.
2. Open `app/src/config.ts` in a text editor, paste both between the quotes, and save.
3. In the `app` folder, run `npx vercel login` once, then `npx vercel --prod`. You get a web address.

To update the app later, run `npx vercel --prod` again. On Netlify, run `npm run build` and drag `app/dist` onto your project.

## 3. Install it on your devices

Open your web address and sign in under **Settings**.

- **Windows:** in Edge or Chrome, press the install icon in the address bar.
- **MacBook:** in Chrome, press the install icon. In Safari, choose File > Add to Dock.
- **iPhone and iPad:** in Safari, tap Share > Add to Home Screen. Open Gloss from the new icon and sign in there.

## 4. Add the extension (Chrome or Edge, on each computer)

1. In the `extension` folder, run `npm install` and `npm run build`. Keep the folder where it is: the browser reads it from there, and moving it starts a new, empty extension.
2. Open `chrome://extensions` or `edge://extensions` and turn on **Developer mode**.
3. Press **Load unpacked** and choose the `extension` folder.
4. In Gloss, open **Settings > Create extension code**, copy the code, and paste it into the extension.

Then:

- **Any website or Medium:** select text and pick a colour, or press Alt+H (Option+H on a Mac). Click a highlight to add a note, change its colour or delete it.
- **PDFs in the browser:** select text, right-click, **Save to Gloss**.
- **Kindle:** press **Import Kindle highlights** in the extension, sign in to Amazon, then press **Import new highlights** on that page. If your books are on another Amazon store, open that store's notebook page instead, for example `lesen.amazon.de/notebook`.

## 5. Save from iPhone and iPad

In Gloss, open **Settings > Set up the shortcut** and follow the steps. After that you can select text in an app, tap Share, and choose **Save to Gloss**. Medium shares a highlight as a picture, so the shortcut reads the passage, author and title from it. Other apps usually share only the text: type the article’s name when asked, or leave it empty to save to “Quick notes”.

## 6. Pictures, reminders and questions (optional)

These need the server function in `supabase/functions/gloss`.

1. Put it online: `npx supabase functions deploy gloss --project-ref <your project>`.
2. **Reminders:** put your project’s address in `database/reminders.sql` and run it in the SQL Editor. Then turn the reminder on in **Settings** on each device.
3. **Questions:** create a key at https://platform.claude.com and save it in Supabase under **Edge Functions > Secrets** as `ANTHROPIC_API_KEY`. Each question costs a little, so set a monthly spend limit there too. Never put this key in the app.

Article pictures need nothing more. Medium only shares pictures of a writer’s or publication’s latest articles.

## Bring in older highlights (Settings > Import)

- **Kindle books you added yourself:** `My Clippings.txt` from the Kindle's `documents` folder, over USB.
- **Kindle app on iPhone or iPad:** open the book's notebook, export it, and import the `.html` file.
- **Medium:** Settings > Security and apps > Download your information, then import the zip. Medium does not say which article each highlight came from, so they arrive together as “Medium highlights”.
- **Readwise:** its CSV export.

## Good to know

- A free Supabase project pauses after about a week without use. Resume it from the Supabase dashboard. Your data stays, and each device keeps its own copy meanwhile.
- The free plan has no automatic backups. Use **Settings > Export backup** now and then.
- An extension code can only add, change or delete highlights. It cannot read your library. Disconnect one at any time in Settings.
- Keyboard: `n` add, `/` search, `→` next and `←` back in Review.
