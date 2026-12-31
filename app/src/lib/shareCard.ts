import type { Highlight, Source } from '../types';
import type { YearSummary } from './calendar';
import { type Color, plural } from './text';

// Draws pictures for sharing: a highlight, or a year.

const WIDTH = 1080;
const MARGIN = 96;
const MIN_HEIGHT = 1080;
const MAX_HEIGHT = 1920;
const TOP = 150;
const FOOTER = 330; // room for the title, the author and the name of the app
const LINE_HEIGHT = 1.5;
const SIZES = [64, 56, 48, 42, 36, 32];

const BARS: Record<Color, string> = {
  yellow: '#ffd83d',
  pink: '#ff8db8',
  blue: '#6fbcff',
  green: '#84d66a',
  orange: '#ffa94d',
};
const RIGHT_TO_LEFT = /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufefc]/u;

type Measure = (text: string) => number;

export function wrapText(text: string, width: number, measure: Measure) {
  const lines: string[] = [];
  for (const paragraph of text.split(/\n+/)) {
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const longer = line ? `${line} ${word}` : word;
      if (measure(longer) <= width) {
        line = longer;
        continue;
      }
      if (line) lines.push(line);
      line = word;
      // A word wider than the picture, or a language without spaces, is cut where it no longer fits.
      while (measure(line) > width) {
        const letters = [...line];
        let count = letters.length - 1;
        while (count > 1 && measure(letters.slice(0, count).join('')) > width) count--;
        lines.push(letters.slice(0, count).join(''));
        line = letters.slice(count).join('');
        if (letters.length <= 1) break;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

// The largest letters that still fit. A very long passage ends in "…".
export function fitText(text: string, measureAt: (size: number) => Measure) {
  const room = MAX_HEIGHT - TOP - FOOTER;
  const width = WIDTH - MARGIN * 2 - 44;
  for (const size of SIZES) {
    const lines = wrapText(text, width, measureAt(size));
    const fitting = Math.floor(room / (size * LINE_HEIGHT));
    if (lines.length <= fitting) return { size, lines };
    if (size === SIZES.at(-1)) {
      const last = `${lines[fitting - 1]?.replace(/\s*\S*$/, '')}…`;
      return { size, lines: [...lines.slice(0, fitting - 1), last] };
    }
  }
  return { size: 32, lines: [] };
}

const quoteFont = (size: number) => `500 ${size}px Literata, 'Geeza Pro', Georgia, serif`;
const TITLE_FONT = '600 38px Hanken, system-ui, sans-serif';
const SMALL_FONT = '400 32px Hanken, system-ui, sans-serif';

const loadFonts = () =>
  Promise.all([quoteFont(48), TITLE_FONT, SMALL_FONT].map(font => document.fonts.load(font)));

export async function drawShareCard(
  canvas: HTMLCanvasElement,
  highlight: Highlight,
  source: Source,
) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const passage = highlight.text || highlight.note;
  await loadFonts();

  const measureAt = (size: number) => (text: string) => {
    context.font = quoteFont(size);
    return context.measureText(text).width;
  };
  const { size, lines } = fitText(passage, measureAt);
  const textHeight = lines.length * size * LINE_HEIGHT;
  canvas.width = WIDTH;
  canvas.height = Math.max(MIN_HEIGHT, Math.ceil(TOP + textHeight + FOOTER)); // this also clears it

  drawBackground(context, canvas.height);

  const isRightToLeft = RIGHT_TO_LEFT.test(passage);
  const start = isRightToLeft ? WIDTH - MARGIN : MARGIN;
  const inwards = isRightToLeft ? -1 : 1;
  context.direction = isRightToLeft ? 'rtl' : 'ltr';
  context.textAlign = 'start';
  context.textBaseline = 'middle';

  const top = TOP + (canvas.height - TOP - FOOTER - textHeight) / 2;
  context.fillStyle = BARS[highlight.color];
  context.beginPath();
  context.roundRect(isRightToLeft ? start - 10 : start, top, 10, textHeight, 5);
  context.fill();

  context.fillStyle = '#f3f4fa';
  context.font = quoteFont(size);
  lines.forEach((line, index) => {
    context.fillText(line, start + inwards * 44, top + (index + 0.5) * size * LINE_HEIGHT);
  });

  const width = WIDTH - MARGIN * 2;
  context.font = TITLE_FONT;
  context.fillText(cut(context, source.title, width), start, canvas.height - 212);
  context.fillStyle = '#b3b9cc';
  context.font = SMALL_FONT;
  if (source.author) {
    context.fillText(cut(context, source.author, width), start, canvas.height - 158);
  }
  context.fillText('Gloss', start, canvas.height - 82);
}

const YEAR_HEIGHT = 1350;

export async function drawYearCard(canvas: HTMLCanvasElement, summary: YearSummary) {
  const context = canvas.getContext('2d');
  if (!context) return;
  await loadFonts();
  canvas.width = WIDTH;
  canvas.height = YEAR_HEIGHT;
  drawBackground(context, YEAR_HEIGHT);

  const { year, count, sourceCount, streak, topSources, topics } = summary;
  const width = WIDTH - MARGIN * 2;
  let y = 110;
  const write = (text: string, font: string, color: string, space: number) => {
    context.font = font;
    context.fillStyle = color;
    y += space;
    context.fillText(cut(context, text, width), MARGIN, y);
  };
  const writeList = (title: string, items: string[]) => {
    if (!items.length) return;
    write(title, SMALL_FONT, '#b3b9cc', 120);
    for (const item of items) write(item, TITLE_FONT, '#f3f4fa', 62);
  };

  write(`My ${year} in highlights`, quoteFont(68), '#f3f4fa', 60);
  write(plural(count, 'highlight'), quoteFont(56), BARS.yellow, 150);
  write(`from ${plural(sourceCount, 'source')}`, quoteFont(48), '#f3f4fa', 80);
  if (streak > 1) write(`${streak} days in a row`, quoteFont(48), '#f3f4fa', 80);
  writeList(
    'Most highlighted',
    topSources.map(({ source }) => source.title),
  );
  writeList('Often about', topics.length ? [topics.join(', ')] : []);
  context.font = SMALL_FONT;
  context.fillStyle = '#b3b9cc';
  context.fillText('Gloss', MARGIN, YEAR_HEIGHT - 82);
}

function drawBackground(context: CanvasRenderingContext2D, height: number) {
  context.fillStyle = '#12141b';
  context.fillRect(0, 0, WIDTH, height);
  const glow = (x: number, y: number, color: string) => {
    const light = context.createRadialGradient(x, y, 0, x, y, 900);
    light.addColorStop(0, color);
    light.addColorStop(1, `${color}00`);
    context.fillStyle = light;
    context.fillRect(0, 0, WIDTH, height);
  };
  glow(0, 0, '#26337a');
  glow(WIDTH, height * 0.4, '#4a2240');
}

function cut(context: CanvasRenderingContext2D, text: string, width: number) {
  if (context.measureText(text).width <= width) return text;
  let short = text;
  while (short && context.measureText(`${short}…`).width > width) short = short.slice(0, -1);
  return `${short.trimEnd()}…`;
}
