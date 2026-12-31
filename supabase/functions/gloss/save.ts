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
  findByPassage: (passage: string) => Promise<Article | null>;
}

// The shortcut looks for "only a link" in this answer, and then asks for the passage.
const ONLY_LINK = 'Not saved: only a link was shared. Select some text first.';

const SAVED = 'Saved ✓';
const SAVED_AS_NOTE =
  'Saved ✓ in Quick notes. To add the article too, copy the passage and share the article.';

const text = (value: unknown) => (typeof value === 'string' ? value : '');

export async function saveFromPhone(body: Record<string, unknown>, server: Server) {
  const code = text(body.code).trim();
  if (!code) return 'Not saved: the code is missing. Copy it in Gloss, under Settings.';

  const shared = text(body.text);
  const quote = readKindleQuote(shared);
  if (quote) return explain(await server.run('capture', { p_code: code, p_items: [quote] }));

  // Saving nothing checks the code, so strangers cannot make the server open pages.
  const check = await server.run('quick_capture', { p_code: code });
  if (!check.isOk) return explain(check);

  const save = (words: string, { title, link }: Pick<Article, 'title' | 'link'>, picture = '') =>
    server.run('quick_capture', {
      p_code: code,
      p_text: words,
      p_url: link,
      p_title: title,
      p_image_text: picture,
    });

  // The shortcut asks for a name or a link when an app shares only text.
  const answer = text(body.title).trim();
  const words = shared.replace(/https?:\/\/\S+/gi, '').replace(/^\s*Image\s*$/gim, '').trim();
  const pictureText = text(body.pictureText);
  const link = linkIn(text(body.link)) || linkIn(shared) || linkIn(answer);

  if (link) {
    const article = await server.findArticle(link);
    if (!isOnlyTitle(words, article.title)) return explain(await save(words, article));
    if (!pictureText.trim()) return ONLY_LINK;
    // Without the exact title, the one in the picture is better.
    const title = article.isExact ? article.title : '';
    const picture = markTitle(pictureText, article);
    return explain(await save(shared, { title, link: article.link }, picture));
  }

  // iPhones also turn plain text into a picture, but the text itself has no reading mistakes.
  if (!words) return explain(await save('', { title: answer, link }, pictureText));
  if (answer) return explain(await save(words, { title: answer, link }));
  const article = await server.findByPassage(words);
  const reply = explain(await save(words, article ?? { title: '', link }));
  return reply === SAVED && !article ? SAVED_AS_NOTE : reply;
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

// Medium's pictures end with a dash and the title, and below it the site. The dash is easily misread,
// so this puts it back, with the exact title if that is known.
export function markTitle(pictureText: string, { title, isExact }: Article) {
  const lines = pictureText.split(/[\r\n]+/).filter(line => line.trim());
  const site = lines.findLastIndex(line => /^\s*[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?\s*$/i.test(line));
  const wordsOf = (line: string) => line.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const known = new Set(wordsOf(title));
  const isTitle = (line: string) => {
    const words = wordsOf(line);
    const same = words.filter(word => known.has(word)).length;
    return /^\s*[—–-]/.test(line) || (same >= 2 && same >= words.length * (isExact ? 0.7 : 0.33));
  };
  const start = lines.findIndex((line, i) => i >= site - 3 && i >= 1 && i < site && isTitle(line));
  if (start < 0) return pictureText;
  const read = lines.slice(start, site).join(' ').replace(/^\s*[—–-]+\s*/, '');
  return [...lines.slice(0, start), `— ${isExact ? title : read}`, ...lines.slice(site)].join('\n');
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
  if (isOk) return data === 0 ? 'Not saved: select some text first.' : SAVED;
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
