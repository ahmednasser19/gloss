export const COLORS = ['yellow', 'pink', 'blue', 'green', 'orange'] as const;
export type Color = (typeof COLORS)[number];

export const isColor = (value: unknown): value is Color => COLORS.includes(value as Color);

type MaybeText = string | null | undefined;

const ODD_SPACES = /[\u00a0\u2000-\u200a\u202f]/g;
// Null characters, invisible marks and halves of a cut emoji. The database refuses some of these.
// biome-ignore lint/suspicious/noControlCharactersInRegex: null characters are what we look for.
const UNWANTED = /[\u0000\u200b\ufeff]|[\ud800-\udfff]/gu;

export const clean = (text: MaybeText) =>
  (text || '').replace(ODD_SPACES, ' ').replace(UNWANTED, '').trim();

export const squash = (text: MaybeText) => (text || '').replace(/[ \t\n\r\f\v]+/g, ' ').trim();

// Removes case, accents and Arabic vowel marks, so search ignores them.
export const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u0652]/g, '');

export const plural = (count: number, word: string) =>
  `${count.toLocaleString()} ${word}${count === 1 ? '' : 's'}`;

export const safeUrl = (url: MaybeText) => (url && /^https?:\/\//i.test(url) ? url : '');

// Medium publications can have their own address, such as levelup.gitconnected.com.
// Their articles still end in Medium's 12-character id.
const MEDIUM_ARTICLE = /-[0-9a-f]{12}$/;

// The site's name for people: "Medium", or an address such as "nytimes.com".
export function siteName(url: string) {
  try {
    const { hostname, pathname } = new URL(url);
    const isMedium = /(^|\.)medium\.com$/.test(hostname) || MEDIUM_ARTICLE.test(pathname);
    return isMedium ? 'Medium' : hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function parseTags(text: MaybeText) {
  const tags = (text || '').split(',').map(tag => clean(tag).replace(/^#/, ''));
  return [...new Set(tags.filter(Boolean))];
}

// The text typed into a form field.
export function readField(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === 'string' ? value : '';
}
