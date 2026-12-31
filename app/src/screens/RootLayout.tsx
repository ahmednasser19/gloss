import { Outlet, useMatches, useNavigate } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { useState } from 'react';
import { AddHighlightDialog } from '../components/AddHighlightDialog';
import { Navigation } from '../components/Navigation';
import { SEARCH_ID } from '../components/SearchBox';
import { Toast } from '../components/Toast';
import { useFileDrop } from '../hooks/useFileDrop';
import { useImportFiles } from '../hooks/useImportFiles';
import { useShortcuts } from '../hooks/useShortcuts';
import { addDialogStore, openAddDialog } from '../lib/addDialog';
import { type ScreenDirection, screenDirection } from '../lib/motion';

export function RootLayout() {
  const isAdding = useStore(addDialogStore, isOpen => isOpen);
  const navigate = useNavigate();

  const search = async () => {
    if (!document.getElementById(SEARCH_ID)) await navigate({ to: '/' });
    document.getElementById(SEARCH_ID)?.focus();
  };

  useFileDrop(useImportFiles());
  useShortcuts({ n: openAddDialog, '/': search });

  return (
    <div className="grid min-h-dvh grid-cols-[232px_minmax(0,1fr)] phone:block">
      <Navigation />
      <Screen />
      {isAdding && <AddHighlightDialog />}
      <Toast />
    </div>
  );
}

const ENTER: Record<ScreenDirection | 'opening', string> = {
  forward: 'animate-slide-forward',
  back: 'animate-slide-back',
  none: '',
  opening: '', // each part arrives by itself: see arrive in styles/utilities.css
};

// A new key for each address restarts the entrance animation.
function Screen() {
  const path = useMatches({ select: matches => matches.at(-1)?.pathname ?? '/' });
  const [shown, setShown] = useState<{ path: string; direction: keyof typeof ENTER }>({
    path,
    direction: 'opening',
  });
  if (path !== shown.path) setShown({ path, direction: screenDirection(shown.path, path) });

  return (
    <main
      key={shown.path}
      data-enter={shown.direction}
      className={`w-full max-w-310 px-[clamp(20px,5vw,72px)] pt-11 pb-24 phone:pt-[calc(22px+env(safe-area-inset-top))] phone:pr-[max(20px,env(safe-area-inset-right))] phone:pb-[calc(116px+env(safe-area-inset-bottom))] phone:pl-[max(20px,env(safe-area-inset-left))] ${ENTER[shown.direction]}`}
    >
      <Outlet />
    </main>
  );
}
