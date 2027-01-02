# Gloss

A private home for everything you highlight. Save passages from Kindle, Medium, Substack, Reddit, The New Yorker and any website, and find them again on your iPhone, iPad, Mac and PC.

- **Save** with a Chrome or Edge extension, or the Share menu on iPhone and iPad
- **Organise** with notes, colours, tags, favourites and collections
- **Remember** with a short daily review
- **Own your data:** it works offline, uses your own free database, and exports to Markdown

Each person runs their own copy. It is free: it fits the free plans of [Supabase](https://supabase.com) and [Vercel](https://vercel.com).

## Set it up 

You need [Node.js](https://nodejs.org) 24 or newer.

**1. Create your database.** Make a free Supabase project. Then:

- **SQL Editor:** paste all of [`database/setup.sql`](database/setup.sql) and press **Run**.
- **Authentication > Users > Add user:** choose an email and password, with **Auto confirm** on. This is your Gloss sign-in.
- **Authentication settings:** turn off new sign-ups.

**2. Connect Gloss to it.** Copy the **Project URL** and the **publishable key** from Supabase. Never use the secret key.

```sh
git clone https://github.com/ahmednasser19/gloss.git
cd gloss/app
npm install
npm run setup -- https://yourproject.supabase.co your-publishable-key
```

**3. Put it online.**

```sh
npx vercel login
npx vercel --prod
```

Open the address you get, and sign in under **Settings**.

**4. Add the server function.** It finds titles and pictures, and saves from the iPhone. In the `gloss` folder, with the first part of your Project URL as the name:

```sh
npx supabase login
npx supabase functions deploy gloss --project-ref yourproject
```

For daily reminders, also run [`database/reminders.sql`](database/reminders.sql) in the SQL Editor.

## Install it

- **iPhone and iPad:** open your address in Safari, then Share > **Add to Home Screen**.
- **Mac and PC:** press the install icon in the address bar of Chrome or Edge.

### Browser extension

1. In the `extension` folder, run `npm install` and `npm run build`.
2. Open `chrome://extensions` or `edge://extensions`, turn on **Developer mode**, press **Load unpacked**, and choose the `extension` folder.
3. In Gloss, open **Settings > Create extension code**, and paste the code into the extension.

### iPhone and iPad

Apple only accepts shortcuts signed on a Mac, so do this once:

1. In Terminal, with your own address in both places:

   ```sh
   curl -fsS https://your-address/sign-shortcut.sh | sh -s https://your-address
   ```

2. Add the shortcut **without** a code. Right-click it, and choose **Share > Copy iCloud Link**.
3. Paste the link after `shortcut:` in `app/src/config.ts`, and run `npx vercel --prod` again.
4. On your iPhone, in Gloss: **Settings > Set up the shortcut**.

No Mac? Leave the link empty, and Settings shows how to build the shortcut by hand.

## Use it

| From | How |
| --- | --- |
| Any website | Select text and pick a colour, or press Alt+H |
| Kindle | On your computer: **Add & Sync > Sync now**. After the first time, it syncs every day while the browser is open |
| Medium app | Share a highlight, then **Save to Gloss** |
| Substack, Reddit, New Yorker and other apps | Copy the passage, share the article, then **Save to Gloss** |
| Older highlights | **Settings > Import**: Kindle, Medium and Readwise files |

A free Supabase project pauses after about a week without use. Your highlights stay, and you can resume it in the Supabase dashboard. Make a backup now and then with **Settings > Export backup**.

More about importing, security and working on the code: [docs/details.md](docs/details.md).

## Licence

[MIT](LICENSE)
