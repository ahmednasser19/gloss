import { Link, useLocation } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { useLayoutEffect, useRef } from 'react';
import { useAccountEmail } from '../hooks/useAccount.js';
import { useLibrary } from '../hooks/useLibrary.js';
import { openAddDialog } from '../lib/addDialog.js';
import { prefersLessMotion } from '../lib/motion.js';
import { remainingIds, reviewStore } from '../lib/review.js';
import { syncStore } from '../lib/sync.js';
import { Icon, Logo } from './Icon.jsx';

const MAX_TAGS = 12;

export function Navigation() {
  const { tags } = useLibrary();
  const email = useAccountEmail();
  const remaining = useStore(reviewStore, set => remainingIds(set).length);
  const { navRef, pillRef } = usePill();

  return (
    <nav className="nav" aria-label="Main" ref={navRef}>
      <span className="pill" ref={pillRef} />
      <Link className="brand" to="/">
        <Logo />
        Gloss
      </Link>
      <button type="button" className="item add" onClick={openAddDialog}>
        <Icon name="plus" />
        <span>Add highlight</span>
      </button>
      <NavLink to="/" icon="shelf" label="Library" />
      <NavLink to="/review" icon="review" label="Review" count={remaining} />
      <NavLink to="/all" icon="all" label="All" />
      <div className="tags">
        <NavLink to="/favourites" icon="star" label="Favourites" />
        {tags.slice(0, MAX_TAGS).map(tag => (
          <NavLink
            key={tag.name}
            to="/tag/$tag"
            params={{ tag: tag.name }}
            label={`#${tag.name}`}
            count={tag.count}
          />
        ))}
      </div>
      <div className="foot">
        {email && <SyncStatus />}
        <NavLink to="/settings" icon="gear" label="Settings" />
      </div>
    </nav>
  );
}

function NavLink({ to, params, icon, label, count }) {
  const pathname = useLocation({ select: location => location.pathname });
  const isLibraryPage = to === '/' && pathname.startsWith('/source/');

  // Pressing the tab you are already on goes back to the top, as in other phone apps.
  const scrollToTop = event => {
    const isHere = event.currentTarget.dataset.status === 'active'; // set by TanStack Router
    if (!isHere) return;
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: prefersLessMotion() ? 'auto' : 'smooth' });
  };

  return (
    <Link
      className="item"
      to={to}
      params={params}
      activeOptions={{ exact: true }}
      data-current={isLibraryPage || undefined}
      onClick={scrollToTop}
    >
      {icon && <Icon name={icon} />}
      <span dir="auto">{label}</span>
      {count > 0 && <b>{count}</b>}
    </Link>
  );
}

const SYNC_LABELS = {
  ok: 'Synced',
  syncing: 'Syncing',
  offline: 'Offline',
  error: 'Sync problem',
  off: 'Not synced',
};

function SyncStatus() {
  const status = useStore(syncStore, sync => sync.status);
  return (
    <Link className="item sync" data-sync={status} to="/settings">
      <i />
      <span>{SYNC_LABELS[status]}</span>
    </Link>
  );
}

// Slides the glass indicator behind the current tab.
function usePill() {
  const navRef = useRef(null);
  const pillRef = useRef(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const pill = pillRef.current;

    const move = () => {
      const current = nav.querySelector(
        '.item:not(.sync):is([data-status="active"], [data-current])',
      );
      // On phones, screens without a tab of their own belong to “All”.
      const target = current?.offsetWidth ? current : nav.querySelector('[href="/all"]');
      pill.style.width = `${target.offsetWidth}px`;
      pill.style.height = `${target.offsetHeight}px`;
      pill.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
    };
    move();

    // The tab changes, or the bar changes size (turning the phone, or the font arriving).
    const mutations = new MutationObserver(move);
    mutations.observe(nav, {
      subtree: true,
      childList: true,
      attributeFilter: ['data-status', 'data-current'],
    });
    const sizes = new ResizeObserver(move);
    sizes.observe(nav);
    const frame = requestAnimationFrame(() => pill.classList.add('ready')); // no glide at first

    return () => {
      mutations.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return { navRef, pillRef };
}
