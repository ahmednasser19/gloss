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
    <>
      <Navigation />
      <Screen />
      {isAdding && <AddHighlightDialog />}
      <Toast />
    </>
  );
}

// A new key for each address restarts the entrance animation in styles/motion.css.
function Screen() {
  const path = useMatches({ select: matches => matches.at(-1).pathname });
  const [shown, setShown] = useState({ path, direction: 'opening' });
  if (path !== shown.path) setShown({ path, direction: screenDirection(shown.path, path) });

  return (
    <main key={shown.path} data-enter={shown.direction}>
      <Outlet />
    </main>
  );
}
