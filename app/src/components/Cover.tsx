import type { CSSProperties } from 'react';
import { siteName } from '../lib/text';
import type { Highlight, Source } from '../types';
import { TINTS } from './classes';
import { SourceImage } from './SourceImage';

const BOOK_COLORS = ['#27357e', '#84303f', '#1f5b56', '#8a5a12', '#573a72', '#3b4a5a'];
const MAX_FLAGS = 13;

const BOOK_FACE =
  'rounded-l-[5px] rounded-r-[10px] bg-(--book) text-white shadow-[inset_7px_0_0_#0000001f,0_8px_14px_-8px_var(--shade)]';
// Articles and notes look like a sheet of paper, with the picture above the title.
const SHEET_FACE =
  'rounded-[10px] bg-surface text-ink shadow-[inset_0_0_0_1px_var(--line),0_8px_14px_-8px_var(--shade)]';

interface CoverProps {
  source: Source;
  highlights: Highlight[];
  isShared?: boolean; // this cover grows into, or shrinks from, the source's page
  isCompact?: boolean; // the small version at the top of that page
}

// A source drawn as a volume, with coloured flags at its edge standing for its highlights.
export function Cover({ source, highlights, isShared = false, isCompact = false }: CoverProps) {
  const isBook = source.kind === 'book';
  const isPictureOnTop = !isBook && !isCompact;
  const style = {
    '--book': BOOK_COLORS[Number.parseInt(source.id.slice(0, 6), 16) % BOOK_COLORS.length],
    viewTransitionName: isShared ? 'cover' : undefined,
  } as CSSProperties;
  const face = [
    'group/face cover-shine absolute inset-0 z-1 flex flex-col overflow-hidden',
    isBook ? BOOK_FACE : SHEET_FACE,
    isCompact ? 'p-2.5' : 'px-3.75 py-4',
    isPictureOnTop && 'has-[img]:pt-[calc(58.7%+12px)]',
  ];
  const title = [
    'line-clamp-6 font-read leading-[1.22] font-semibold wrap-anywhere',
    isCompact ? 'text-xs' : isBook ? 'ps-1.25 text-lg' : 'text-[17px]',
    isPictureOnTop && 'group-has-[img]/face:line-clamp-4 group-has-[img]/face:text-base',
  ];

  return (
    <div
      className={`relative aspect-3/4 ${isCompact ? 'w-28 flex-none phone:w-21' : 'cover-lean'}`}
      style={style}
    >
      <Flags highlights={highlights} />
      <div className={joinClasses(face)}>
        <strong dir="auto" className={joinClasses(title)}>
          {source.title}
        </strong>
        {!isCompact && (
          <span
            dir="auto"
            className={`mt-auto truncate text-[13.5px] opacity-85 ${isBook ? 'ps-1.25' : ''}`}
          >
            {source.author || siteName(source.url)}
          </span>
        )}
        <SourceImage
          url={source.cover}
          className={`absolute inset-x-0 top-0 w-full object-cover ${isPictureOnTop ? 'h-[44%]' : 'h-full'}`}
        />
      </div>
    </div>
  );
}

const joinClasses = (classes: (string | false)[]) => classes.filter(Boolean).join(' ');

function Flags({ highlights }: { highlights: Highlight[] }) {
  const flags = pickEvenly(highlights, MAX_FLAGS);
  const spacing = 86 / Math.max(flags.length, 6);
  return flags.map((highlight, index) => (
    <i
      key={highlight.id}
      className={`absolute -right-2.25 h-1.75 w-6.5 rounded-r-[3px] bg-(--tint) bg-linear-to-b from-white/50 to-transparent to-60% ${TINTS[highlight.color]}`}
      style={{ top: `${6 + (index + 0.5) * spacing}%` }}
    />
  ));
}

function pickEvenly<T>(list: T[], max: number): T[] {
  if (list.length <= max) return list;
  return Array.from({ length: max }, (_, index) => list[Math.floor((index * list.length) / max)]);
}
