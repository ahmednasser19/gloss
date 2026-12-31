import { Link, type LinkProps, useLocation } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { type MouseEvent, useLayoutEffect, useRef } from 'react';
import { useAccountEmail } from '../hooks/useAccount';
import { useLibrary } from '../hooks/useLibrary';
import { openAddDialog } from '../lib/addDialog';
import { prefersLessMotion } from '../lib/motion';
import { remainingIds, reviewStore } from '../lib/review';
import { type SyncStatus, syncStore } from '../lib/sync';
import { Icon, type IconName, Logo } from './Icon';

const MAX_TAGS = 12;

const ITEM =
  'relative flex w-full items-center gap-2.75 rounded-xl px-2.5 py-2 text-start font-medium transition duration-200 ease-spring active:scale-95 phone:flex-col phone:gap-0.5 phone:px-1 phone:py-1.25 phone:text-center phone:text-[12.5px]';
const LINK = `${ITEM} text-soft hover:bg-hover phone:w-16.5 phone:hover:bg-transparent`;
const CURRENT_LINK =
  'data-current:text-ink data-[status=active]:text-ink phone:data-current:text-accent phone:data-[status=active]:text-accent';

export function Navigation() {
  const { tags } = useLibrary();
  const email = useAccountEmail();
  const remaining = useStore(reviewStore, set => remainingIds(set).length);
  const { navRef, pillRef } = usePill();

  return (
    <nav
      ref={navRef}
      aria-label="Main"
      className="glass-bar sticky top-0 flex h-dvh flex-col gap-0.75 overflow-y-auto border-e border-rim px-3 py-5.5 phone:fixed phone:inset-x-0 phone:top-auto phone:bottom-[calc(10px+env(safe-area-inset-bottom)*0.6)] phone:z-5 phone:mx-auto phone:h-auto phone:w-[min(460px,calc(100vw-24px))] phone:flex-row phone:items-center phone:justify-around phone:gap-0 phone:overflow-visible phone:rounded-3xl phone:border phone:px-2 phone:py-1.5 phone:shadow-[0_14px_34px_-12px_#0005]"
    >
      <span
        ref={pillRef}
        className="glass-raised pointer-events-none absolute top-0 left-0 rounded-xl duration-350 ease-smooth data-ready:transition-[transform,width,height] phone:rounded-[17px]"
      />
      <Link
        to="/"
        className="flex items-center gap-2.25 px-2.5 pt-1 pb-5 font-read text-[21px] leading-none font-semibold phone:hidden"
      >
        <Logo />
        Gloss
      </Link>
      <button
        type="button"
        className={`${ITEM} glossy mb-3 text-on-accent hover:brightness-106 phone:order-3 phone:mb-0 phone:h-10.5 phone:w-12.5 phone:justify-center phone:rounded-2xl`}
        onClick={openAddDialog}
      >
        <Icon name="plus" className="size-5 phone:size-5.75" />
        <span className="phone:sr-only">Add highlight</span>
      </button>
      <NavLink to="/" icon="shelf" label="Library" place="phone:order-1" />
      <NavLink to="/review" icon="review" label="Review" count={remaining} place="phone:order-2" />
      <NavLink to="/all" icon="all" label="Highlights" place="phone:order-4" />
      <div className="mt-4.5 flex flex-col phone:hidden">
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
      <div className="mt-auto pt-3.5 phone:contents">
        {email && <SyncLink />}
        <NavLink to="/settings" icon="gear" label="Settings" place="phone:order-5" />
      </div>
    </nav>
  );
}

interface NavLinkProps extends Pick<LinkProps, 'to' | 'params'> {
  label: string;
  icon?: IconName;
  count?: number;
  place?: string; // the order in the bar on phones
}

function NavLink({ to, params, icon, label, count = 0, place = '' }: NavLinkProps) {
  const pathname = useLocation({ select: location => location.pathname });
  const isLibraryPage = to === '/' && /^\/(source|year)\b/.test(pathname);

  // Pressing the tab you are already on goes back to the top, as in other phone apps.
  const scrollToTop = (event: MouseEvent<HTMLAnchorElement>) => {
    const isHere = event.currentTarget.dataset.status === 'active'; // set by TanStack Router
    if (!isHere) return;
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: prefersLessMotion() ? 'auto' : 'smooth' });
  };

  return (
    <Link
      className={`${LINK} ${CURRENT_LINK} ${place}`}
      data-tab
      to={to}
      params={params}
      activeOptions={{ exact: true }}
      data-current={isLibraryPage || undefined}
      onClick={scrollToTop}
    >
      {icon && <Icon name={icon} className="size-5 phone:size-5.75" />}
      <span dir="auto">{label}</span>
      {count > 0 && <b className="ms-auto text-sm font-medium phone:hidden">{count}</b>}
    </Link>
  );
}

const SYNC_LABELS: Record<SyncStatus, string> = {
  ok: 'Synced',
  syncing: 'Syncing',
  offline: 'Offline',
  error: 'Sync problem',
  off: 'Not synced',
};

const SYNC_DOTS: Record<SyncStatus, string> = {
  ok: 'bg-[#45a55a]',
  syncing: 'animate-pulse bg-accent',
  offline: 'bg-soft',
  error: 'bg-danger',
  off: 'bg-soft',
};

function SyncLink() {
  const status = useStore(syncStore, sync => sync.status);
  return (
    <Link className={`${LINK} phone:hidden`} to="/settings">
      <i className={`mx-1.5 size-2 rounded-full ${SYNC_DOTS[status]}`} />
      <span>{SYNC_LABELS[status]}</span>
    </Link>
  );
}

// Slides the glass indicator behind the current tab.
function usePill() {
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const pill = pillRef.current;
    if (!nav || !pill) return;

    const move = () => {
      const current = nav.querySelector<HTMLElement>(
        '[data-tab]:is([data-status="active"], [data-current])',
      );
      // On phones, screens without a tab of their own belong to “Highlights”.
      const target = current?.offsetWidth
        ? current
        : nav.querySelector<HTMLElement>('[href="/all"]');
      if (!target) return;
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
    const frame = requestAnimationFrame(() => {
      pill.dataset.ready = 'true';
    }); // no glide at first

    return () => {
      mutations.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return { navRef, pillRef };
}
