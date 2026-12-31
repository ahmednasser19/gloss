// Finds the article that a passage comes from, for apps that share only the words.
import type { Article } from './article.ts';
import { decode, type Fetch, readPage } from './picture.ts';

// Public lists of the latest articles, from apps that do not say what is being read.
const FEEDS = [
  'https://www.newyorker.com/feed/magazine/rss',
  'https://www.newyorker.com/feed/everything',
];
const MAX_PAGES = 4;
const PIECE = 40; // letters that must be the same

export async function findByPassage(
  passage: string,
  fetchPage: Fetch = fetch,
): Promise<Article | null> {
  if (lettersOf(passage).length < PIECE) return null;
  const feeds = await Promise.all(FEEDS.map(feed => readPage(feed, fetchPage)));
  const articles = feeds.flatMap(feed => readFeed(feed?.text ?? ''));

  // The names in a passage usually also appear in the article's title or summary.
  const names = new Set(passage.match(/\p{Lu}[\p{L}\p{N}]{3,}/gu) ?? []);
  const score = (about: string) => [...names].filter(name => about.includes(name)).length;
  const likely = [...new Map(articles.map(article => [article.link, article])).values()]
    .map(article => ({ ...article, points: score(article.about) }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, MAX_PAGES);

  // Only an article that really has the passage in it counts.
  const pages = await Promise.all(likely.map(({ link }) => readPage(link, fetchPage)));
  const found = likely.find((_, i) => hasPassage(pages[i]?.text ?? '', passage));
  return found ? { title: found.title, link: found.link, isExact: true } : null;
}

function readFeed(feed: string) {
  const read = (item: string, tag: string) => {
    const content = item.match(new RegExp(`<${tag}>(.*?)</${tag}>`, 's'))?.[1] ?? '';
    return decode(content.replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '')).trim();
  };
  return feed
    .split('<item>')
    .slice(1)
    .map(item => ({
      title: read(item, 'title'),
      link: read(item, 'link'),
      about: decode(item),
    }))
    .filter(({ title, link }) => title && link);
}

const lettersOf = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

function hasPassage(page: string, passage: string) {
  const words = lettersOf(decode(page.replace(/<[^>]*>/g, '')));
  const letters = lettersOf(passage);
  const middle = Math.floor((letters.length - PIECE) / 2);
  return [0, middle].some(start => words.includes(letters.slice(start, start + PIECE)));
}
