// Finds the main picture and the title of an article.

const MAX_BYTES = 1_500_000;
const MAX_REDIRECTS = 5;
const TIMEOUT = 8000;
const USER_AGENT = 'Gloss/1.0 (personal highlights app)';

type Fetch = (url: string, options: RequestInit) => Promise<Response>;

// Returns '' when the site has no picture or does not allow reading the page.
export async function findPicture(address: string, fetchPage: Fetch = fetch) {
  const read = (url: string) => readPage(url, fetchPage);
  const id = mediumId(address);
  if (id) {
    // Medium does not let programs open its articles, but offers a feed with the latest ones.
    const feed = await read(feedAddress(address));
    const picture = feed && pictureInFeed(feed.text, id);
    if (picture) return picture;
  }
  const page = await read(address);
  return page ? pictureInPage(page.text, page.url) : '';
}

// Returns '' when the page cannot be read.
export async function findTitle(address: string, fetchPage: Fetch = fetch) {
  const page = await readPage(address, fetchPage);
  return page ? titleInPage(page.text) : '';
}

// Only ordinary public web addresses, never something inside the server's own network.
export function isPublicAddress(address: string) {
  if (!URL.canParse(address)) return false;
  const { protocol, hostname, port, username } = new URL(address);
  const isName = /^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(hostname); // so no numbers like 10.0.0.1
  const isLocal = /\.(local|internal|localhost|lan|home|arpa)$/i.test(hostname);
  return /^https?:$/.test(protocol) && isName && !isLocal && !port && !username;
}

async function readPage(address: string, fetchPage: Fetch) {
  let url = address;
  try {
    for (let step = 0; step <= MAX_REDIRECTS; step++) {
      if (!isPublicAddress(url)) return null;
      const response = await fetchPage(url, {
        redirect: 'manual', // every next address is checked too
        headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/rss+xml' },
        signal: AbortSignal.timeout(TIMEOUT),
      });
      const next = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && next) {
        await response.body?.cancel();
        url = new URL(next, url).href;
        continue;
      }
      if (response.ok) return { url, text: await readStart(response) };
      await response.body?.cancel();
      return null;
    }
  } catch {
    // Offline, too slow, or not a web page: then there is no picture.
  }
  return null;
}

async function readStart(response: Response) {
  if (!response.body) return '';
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  for await (const part of response.body) {
    text += decoder.decode(part, { stream: true });
    size += part.length;
    if (size > MAX_BYTES) break;
  }
  return text;
}

// Medium articles end in a 12-character id, also on a publication's own address.
const mediumId = (address: string) =>
  URL.canParse(address) ? new URL(address).pathname.match(/-([0-9a-f]{12})$/)?.[1] : undefined;

function feedAddress(address: string) {
  const { origin, hostname, pathname } = new URL(address);
  const isMedium = hostname === 'medium.com' || hostname === 'www.medium.com';
  return isMedium ? `https://medium.com/feed/${pathname.split('/')[1]}` : `${origin}/feed`;
}

export function pictureInFeed(feed: string, id: string) {
  const item = feed.split('<item>').find(part => part.includes(`/p/${id}<`)) ?? '';
  const pictures = [...item.matchAll(/<img[^>]+src="([^"]+)"/g)].map(match => decode(match[1]));
  return pictures.find(url => isPublicAddress(url) && !url.includes('/_/stat')) ?? '';
}

export function pictureInPage(page: string, address: string) {
  for (const [tag] of page.matchAll(/<meta\s[^>]*>/gi)) {
    const name = attribute(tag, 'property') || attribute(tag, 'name');
    if (!/^(og:image(:url|:secure_url)?|twitter:image(:src)?)$/i.test(name)) continue;
    const content = attribute(tag, 'content');
    if (!content || !URL.canParse(content, address)) continue;
    const url = new URL(content, address).href;
    const isLogo = /logo|placeholder/i.test(url.split('/').at(-1) ?? '');
    if (isPublicAddress(url) && !isLogo) return url;
  }
  return '';
}

export function titleInPage(page: string) {
  for (const [tag] of page.matchAll(/<meta\s[^>]*>/gi)) {
    if (/^og:title$/i.test(attribute(tag, 'property'))) return attribute(tag, 'content');
  }
  return decode(page.match(/<title[^>]*>([^<]*)/i)?.[1] ?? '').trim();
}

function attribute(tag: string, name: string) {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return decode(match?.[2] ?? match?.[3] ?? '').trim();
}

const decode = (text: string) =>
  text
    .replace(/&#(\d{1,6});/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]{1,5});/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, '&');
