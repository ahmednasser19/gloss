# Gloss

A private home for everything you highlight. Gloss collects passages and notes from Kindle, Medium, any website and PDFs, and keeps them in sync on iPhone, iPad, Mac and PC.

- **Capture:** a Chrome and Edge extension, a Kindle notebook import, and an iPhone Share menu shortcut
- **Organise:** notes, colours, tags, favourites, collections and fast search
- **Remember:** a short daily review to read, listen to, or fill in from memory, with a reminder on your phone
- **Look back:** related highlights, what you saved on this day, and a summary of your year
- **Use:** share a highlight as a picture
- **Own your data:** works offline, syncs through your own Supabase project, and exports to Markdown or a backup file

Built with TypeScript, React, TanStack Router, Store and Query, Tailwind CSS, Radix (the base of shadcn/ui), Motion, Vite, Biome and Supabase.

# Setup

About 15 minutes, once. Do steps 1 to 4 on the PC or the MacBook.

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
| `kindle` | Reads your Kindle notebook |
| `popup.ts` | The window behind the toolbar icon |

## Security

- Every row in the database belongs to one account, and only that account can read it.
- The server function answers only when you are signed in, with two exceptions: the shortcut can save with a connection code, and the timer can send reminders that are due.
- Reminders contain no text from your library.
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

In Gloss, open **Settings > Set up the shortcut**: copy your code, add the shortcut, and paste the code when it asks. Then, in your reading apps:

- **New Yorker, Substack, Reddit and most others:** copy the passage, share the article, and choose **Save to Gloss**. It asks which passage, with the copied text filled in. Gloss finds the title and picture.
- **Medium:** highlight, share it as a picture, and choose **Save to Gloss**. The shortcut reads the passage, author and title from the picture.
- **Safari:** select text, tap Share, and choose **Save to Gloss**.
- **Kindle app:** share a quote as text, not as a picture. To bring in everything, also from a Kindle device, use the extension (step 4).

You can also share only a selected passage. It then asks for the article’s link or name, and saves to “Quick notes” if you leave that empty.

### The iPhone shortcut

This is needed once, and again only when the shortcut changes. `app/scripts/makeShortcut.ts` describes the shortcut, and `npm run shortcut` writes it to `app/public`. It holds no code: each device asks for its own.

1. Put the server function (step 6) and the app online.
2. On a Mac that is signed in to iCloud, run this in Terminal, with your own web address:

   ```sh
   cd ~/Downloads && curl -fO https://gloss-eight-taupe.vercel.app/save-to-gloss.shortcut && plutil -convert binary1 save-to-gloss.shortcut && shortcuts sign --mode anyone --input save-to-gloss.shortcut --output "Save to Gloss.shortcut" && open "Save to Gloss.shortcut"
   ```

3. Add it **without** typing a code. Then share it from the Shortcuts app with **Copy iCloud Link**.
4. Put that link in `app/src/config.ts` and put the app online again.

## 6. Pictures and reminders (optional)

These need the server function in `supabase/functions/gloss`. Both fit in Supabase’s free plan.

1. Put it online: `npx supabase functions deploy gloss --project-ref <your project>`.
2. **Reminders:** put your project’s address in `database/reminders.sql` and run it in the SQL Editor. Then turn the reminder on in **Settings** on each device.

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
