// Finds the title of an article, and its address without the extras that sharing adds.
import {
  attribute,
  decode,
  type Fetch,
  feedAddress,
  followLinks,
  mediumId,
  readPage,
} from './picture.ts';

export interface Article {
  title: string;
  link: string;
  isExact: boolean; // or else the title is a guess from the address
}

export async function findArticle(address: string, fetchPage: Fetch = fetch): Promise<Article> {
  if (isOn(address, 'reddit.com')) return findRedditPost(address, fetchPage);
  const id = mediumId(address);
  if (id) {
    // Medium does not let programs open its articles, but offers a feed with the latest ones.
    const feed = await readPage(feedAddress(address), fetchPage);
    return describe(titleInFeed(feed?.text ?? '', id), address);
  }
  const page = await readPage(address, fetchPage);
  if (!page) return describe('', address);
  return describe(titleInPage(page.text), ownAddress(page.text, page.url) || address);
}

const describe = (title: string, link: string): Article => ({
  title: title || titleInAddress(link),
  link,
  isExact: title !== '',
});

const isOn = (address: string, site: string) =>
  URL.canParse(address) && `.${new URL(address).hostname}`.endsWith(`.${site}`);

// Reddit's pages have no title for programs, but its description for embedding does.
async function findRedditPost(address: string, fetchPage: Fetch): Promise<Article> {
  const followed = await followLinks(address, fetchPage);
  await followed?.response.body?.cancel();
  const { origin, pathname } = new URL(followed?.url ?? address);
  const link = origin + pathname;
  const about = await readPage(
    `https://www.reddit.com/oembed?url=${encodeURIComponent(link)}`,
    fetchPage,
  );
  return describe(titleInDescription(about?.text ?? ''), link);
}

function titleInDescription(json: string) {
  try {
    return String(JSON.parse(json).title ?? '');
  } catch {
    return '';
  }
}

function titleInFeed(feed: string, id: string) {
  const item = feed.split('<item>').find(part => part.includes(`/p/${id}<`)) ?? '';
  const title = item.match(/<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/title>/s)?.[1] ?? '';
  return decode(title).trim();
}

export function titleInPage(page: string) {
  for (const [tag] of page.matchAll(/<meta\s[^>]*>/gi)) {
    if (/^og:title$/i.test(attribute(tag, 'property'))) return attribute(tag, 'content');
  }
  return decode(page.match(/<title[^>]*>([^<]*)/i)?.[1] ?? '').trim();
}

// Many addresses end in the title: /p/how-to-share-your-work becomes "How to share your work".
export function titleInAddress(address: string) {
  if (!URL.canParse(address)) return '';
  const last = new URL(address).pathname.split('/').filter(Boolean).at(-1) ?? '';
  const words = last.replace(/-[0-9a-f]{12}$/, '').split(/[-_]+/);
  if (words.length < 3) return '';
  const title = words.join(' ');
  return title[0].toUpperCase() + title.slice(1);
}

// What the page calls its own address, if that is the same page.
function ownAddress(page: string, address: string) {
  const tag = page.match(/<link\s[^>]*rel=["']canonical["'][^>]*>/i)?.[0] ?? '';
  const own = attribute(tag, 'href');
  if (!URL.canParse(own)) return '';
  const place = (url: string) => new URL(url).hostname + new URL(url).pathname;
  return place(own) === place(address) ? own : '';
}
