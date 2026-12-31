export const COLORS = ['yellow', 'pink', 'blue', 'green', 'orange'];

const ODD_SPACES = /[\u00a0\u2000-\u200a\u202f]/g;
// Null characters, invisible marks and halves of a cut emoji. The database refuses some of these.
// biome-ignore lint/suspicious/noControlCharactersInRegex: null characters are what we look for.
const UNWANTED = /[\u0000\u200b\ufeff]|[\ud800-\udfff]/gu;

export const clean = text => (text || '').replace(ODD_SPACES, ' ').replace(UNWANTED, '').trim();

export const squash = text => (text || '').replace(/[ \t\n\r\f\v]+/g, ' ').trim();

// Removes case, accents and Arabic vowel marks, so search ignores them.
export const fold = text =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u0652]/g, '');

export const plural = (count, word) => `${count.toLocaleString()} ${word}${count === 1 ? '' : 's'}`;

export const safeUrl = url => (/^https?:\/\//i.test(url || '') ? url : '');

export function siteName(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function parseTags(text) {
  const tags = (text || '').split(',').map(tag => clean(tag).replace(/^#/, ''));
  return [...new Set(tags.filter(Boolean))];
}
