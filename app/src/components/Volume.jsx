import { Link } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { openedSourceStore, setOpenedSource } from '../lib/motion.js';
import { plural, siteName } from '../lib/text.js';
import { Cover } from './Cover.jsx';

// One source on the library shelf.
export function Volume({ source, highlights }) {
  const isOpened = useStore(openedSourceStore, id => id === source.id);
  const site = siteName(source.url);
  const origin = source.kind === 'book' ? source.author : site || source.author;
  return (
    <Link
      className="vol"
      to="/source/$sourceId"
      params={{ sourceId: source.id }}
      onClick={() => setOpenedSource(source.id)}
      onPointerMove={leanTowardsPointer}
    >
      <Cover source={source} highlights={highlights} isShared={isOpened} />
      <p dir="auto">{source.title}</p>
      {origin && (
        <small className="origin" dir="auto">
          {origin}
        </small>
      )}
      <small>{plural(highlights.length, 'highlight')}</small>
    </Link>
  );
}

// The volume tilts towards the mouse and its shine follows (see styles/motion.css).
function leanTowardsPointer({ pointerType, currentTarget, clientX, clientY }) {
  if (pointerType !== 'mouse') return;
  const box = currentTarget.getBoundingClientRect();
  const x = (clientX - box.left) / box.width - 0.5;
  const y = (clientY - box.top) / box.height - 0.5;
  currentTarget.style.setProperty('--rx', `${(-y * 9).toFixed(1)}deg`);
  currentTarget.style.setProperty('--ry', `${(x * 13).toFixed(1)}deg`);
  currentTarget.style.setProperty('--shine', `${(x * 50).toFixed(0)}px`);
}
