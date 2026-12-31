import { Outlet, useMatches, useNavigate } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { useState } from 'react';
import { AddHighlightDialog } from '../components/AddHighlightDialog.jsx';
import { Navigation } from '../components/Navigation.jsx';
import { SEARCH_ID } from '../components/SearchBox.jsx';
import { Toast } from '../components/Toast.jsx';
import { useFileDrop } from '../hooks/useFileDrop.js';
import { useShortcuts } from '../hooks/useShortcuts.js';
import { addDialogStore, openAddDialog } from '../lib/addDialog.js';
import { importFiles } from '../lib/importFiles.js';
import { screenDirection } from '../lib/motion.js';

export function RootLayout() {
  const isAdding = useStore(addDialogStore, isOpen => isOpen);
  const navigate = useNavigate();

  const search = async () => {
    if (!document.getElementById(SEARCH_ID)) await navigate({ to: '/' });
    document.getElementById(SEARCH_ID)?.focus();
  };

  useFileDrop(importFiles);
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

const ENTER = {
  forward: 'animate-slide-forward',
  back: 'animate-slide-back',
  none: '',
  opening: '', // each part arrives by itself: see arrive in styles/utilities.css
};

// A new key for each address restarts the entrance animation.
function Screen() {
  const path = useMatches({ select: matches => matches.at(-1).pathname });
  const [shown, setShown] = useState({ path, direction: 'opening' });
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
