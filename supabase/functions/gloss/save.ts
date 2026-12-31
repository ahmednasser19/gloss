// Saves what the iPhone shortcut sends, and answers with a sentence for its notification.
import type { Article } from './article.ts';

export interface SaveReply {
  data: unknown; // how many highlights were saved, or what went wrong
  isOk: boolean;
}

export interface Server {
  // Runs a function in the database, which checks the connection code.
  run: (name: 'capture' | 'quick_capture', fields: Record<string, unknown>) => Promise<SaveReply>;
  findArticle: (address: string) => Promise<Article>;
}

// The shortcut looks for "only a link" in this answer, and then asks for the passage.
const ONLY_LINK = 'Not saved: only a link was shared. Select some text first.';

const text = (value: unknown) => (typeof value === 'string' ? value : '');

export async function saveFromPhone(body: Record<string, unknown>, server: Server) {
  const code = text(body.code).trim();
  if (!code) return 'Not saved: the code is missing. Copy it in Gloss, under Settings.';

  const shared = text(body.text);
  const quote = readKindleQuote(shared);
  if (quote) return explain(await server.run('capture', { p_code: code, p_items: [quote] }));

  // The shortcut asks for a name or a link when an app shares only text.
  const answer = text(body.title).trim();
  const pictureText = text(body.pictureText);
  let link = linkIn(text(body.link)) || linkIn(shared) || linkIn(answer);
  let title = linkIn(answer) ? '' : answer;
  if (link && !title && !pictureText) {
    // Saving nothing checks the code, so strangers cannot make the server open pages.
    const check = await server.run('quick_capture', { p_code: code });
    if (!check.isOk) return explain(check);
    ({ title, link } = await server.findArticle(link));
    if (isOnlyTitle(shared.replace(/https?:\/\/\S+/gi, ''), title)) return ONLY_LINK;
  }

  return explain(
    await server.run('quick_capture', {
      p_code: code,
      p_text: shared.replace(/\s*https?:\/\/\S+\s*$/i, ''),
      p_url: link,
      p_title: title,
      p_image_text: pictureText,
    }),
  );
}

// iPhones may glue other letters to a Medium address, which ends in 12 fixed characters.
const linkIn = (words: string) =>
  (words.match(/https?:\/\/\S+/i)?.[0] ?? '').replace(
    /^(https?:\/\/[^?#]*-[0-9a-f]{12})[a-z]+$/,
    '$1',
  );

// Sharing a whole article often sends its title along with the link.
function isOnlyTitle(words: string, title: string) {
  const tidy = (value: string) => value.replace(/\s+/g, ' ').trim().toLowerCase();
  const [a, b] = [tidy(words), tidy(title)];
  if (!a) return true;
  if (!b) return false;
  const isMostOfTitle = b.startsWith(a) && a.length > b.length * 0.6;
  const isTitleAndSite = a.includes(b) && a.length < b.length + 60;
  return isMostOfTitle || isTitleAndSite;
}

// The Kindle app shares: “Passage” (from "Title" by Author), and a link to the shop.
export function readKindleQuote(shared: string) {
  if (!/https?:\/\/(a\.co|amzn\.\w+|(\w+\.)?amazon\.[\w.]+)\//i.test(shared)) return null;
  const found =
    shared.match(/^\s*["“](.+)["”]\s*\(from ["“](.+?)["”] by (.+?)\)/s) ??
    shared.match(/^\s*["“](.+)["”]\s*[-—–]\s*(.+?) by ([^\n]+)/s);
  if (!found) return null;
  const [passage, title, author] = found.slice(1).map(part => part.trim());
  return { text: passage, live: true, source: { kind: 'book', title, author } };
}

function explain({ data, isOk }: SaveReply) {
  if (isOk) return data === 0 ? 'Not saved: select some text first.' : 'Saved ✓';
  switch ((data as { code?: string } | null)?.code) {
    case '28000':
      return 'Not saved: this code no longer works. Get a new one in Gloss, under Settings.';
    case '22023':
      return ONLY_LINK;
    default:
      console.error('Saving failed', data);
      return 'Not saved: the server had a problem. Try again later.';
  }
}
