import { siteName } from '../lib/text.js';
import { SourceImage } from './SourceImage.jsx';

const COLORS = ['#27357e', '#84303f', '#1f5b56', '#8a5a12', '#573a72', '#3b4a5a'];
const MAX_FLAGS = 13;

// A source drawn as a volume, with coloured flags at its edge standing for its highlights.
// isShared: this cover grows into, or shrinks from, the source's page.
export function Cover({ source, highlights, isShared = false }) {
  const style = {
    '--k': COLORS[Number.parseInt(source.id.slice(0, 6), 16) % COLORS.length],
    viewTransitionName: isShared ? 'cover' : undefined,
  };
  return (
    <div className={source.kind === 'book' ? 'cover' : 'cover sheet'} style={style}>
      <Flags highlights={highlights} />
      <div className="face">
        <strong dir="auto">{source.title}</strong>
        <span dir="auto">{source.author || siteName(source.url)}</span>
        <SourceImage url={source.cover} />
      </div>
    </div>
  );
}

function Flags({ highlights }) {
  const flags = pickEvenly(highlights, MAX_FLAGS);
  const spacing = 86 / Math.max(flags.length, 6);
  return (
    <div className="flags">
      {flags.map((highlight, index) => (
        <i
          key={highlight.id}
          className={highlight.color}
          style={{ top: `${6 + (index + 0.5) * spacing}%` }}
        />
      ))}
    </div>
  );
}

function pickEvenly(list, max) {
  if (list.length <= max) return list;
  return Array.from({ length: max }, (_, index) => list[Math.floor((index * list.length) / max)]);
}
