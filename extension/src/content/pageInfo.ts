import type { CapturedItem } from '../types';

// Reads what a page says about itself: title, author, address and main picture.

const TRACKING = /([?&])(utm_[^=&]*|source|sk|gi|fbclid|gclid|mc_cid|mc_eid)=[^&]*/g;
const MAX_TITLE = 400;
const MAX_ADDRESS = 2000;

// The address without tracking, so the same article always has the same key.
export const pageKey = (address = location.href) =>
  address
    .replace(/#.*$/, '')
    .replace(TRACKING, '$1')
    .replace(/&+/g, '&')
    .replace('?&', '?')
    .replace(/[?&]+$/, '')
    .replace(/\/+$/, '');

function readMeta(...names: string[]) {
  for (const name of names) {
    const selector = `meta[property="${name}"],meta[name="${name}"]`;
    const content = document.querySelector<HTMLMetaElement>(selector)?.content?.trim();
    if (content) return content;
  }
  return '';
}

const isWebAddress = (text: string) => /^https?:\/\//.test(text);

// The article's share image, or else the first large picture in the article.
function readCover() {
  const shared = readMeta(
    'og:image:secure_url',
    'og:image',
    'og:image:url',
    'twitter:image',
    'twitter:image:src',
  );
  const address = shared || findLargeImage();
  if (!address) return '';
  try {
    const { href } = new URL(address, location.href);
    return isWebAddress(href) && href.length <= MAX_ADDRESS ? href : '';
  } catch {
    return '';
  }
}

function findLargeImage() {
  const images = [...document.querySelectorAll<HTMLImageElement>('article img, main img')];
  const large = images.find(image => image.naturalWidth >= 400 && image.naturalHeight >= 200);
  return large?.currentSrc || large?.src || '';
}

export function readSource(url: string): CapturedItem['source'] {
  const title =
    readMeta('og:title', 'twitter:title', 'citation_title') || document.title || location.hostname;
  const author = readMeta('author', 'article:author', 'twitter:creator', 'citation_author');
  return {
    kind: 'article',
    title: [...title].slice(0, MAX_TITLE).join(''), // whole characters, so no emoji is cut in two
    author: isWebAddress(author) ? '' : author,
    url,
    cover: readCover(),
  };
}
