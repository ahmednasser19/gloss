import { Store } from '@tanstack/react-store';

// How screens move when you navigate. The animations themselves are in styles/motion.css.

const TAB_ORDER = ['/', '/review', '/all', '/favourites', '/tag', '/source', '/settings'];
const section = path => `/${path.split('/')[1]}`;

export const prefersLessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// The source whose cover grows into its page, and shrinks back on return.
export const openedSourceStore = new Store(null);
export const setOpenedSource = id => openedSourceStore.setState(() => id);

const isCoverChange = (from, to) =>
  [section(from), section(to)].sort().join() === '/,/source' && 'startViewTransition' in document;

// After an edge swipe the browser has already animated the page.
let wasSwiped = false;
window.addEventListener('popstate', event => {
  wasSwiped = Boolean(event.hasUAVisualTransition);
  setTimeout(() => {
    wasSwiped = false;
  }, 500);
});

// 'forward', 'back' or 'none': the way a new screen slides in.
export function screenDirection(from, to) {
  if (wasSwiped || isCoverChange(from, to)) return 'none';
  return TAB_ORDER.indexOf(section(to)) >= TAB_ORDER.indexOf(section(from)) ? 'forward' : 'back';
}

// For TanStack Router: only opening and closing a source uses the browser's view transitions.
export function coverTransition({ fromLocation, toLocation }) {
  if (!fromLocation || wasSwiped || prefersLessMotion()) return false;
  return isCoverChange(fromLocation.pathname, toLocation.pathname) ? ['cover'] : false;
}
