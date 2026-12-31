import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import { loadAccount } from './lib/account.js';
import { loadLibrary } from './lib/library.js';
import { applyTheme, getPreference } from './lib/preferences.js';
import { startReview } from './lib/review.js';
import { openStorage } from './lib/storage.js';
import { startSync } from './lib/sync.js';
import { showToast } from './lib/toast.js';
import { createAppRouter } from './router.jsx';
import './styles/index.css';

applyTheme(getPreference('theme'));

try {
  await openStorage();
  await loadLibrary();
  await loadAccount();
} catch {
  showToast('This browser is blocking local storage, so changes may not be kept.');
}
startReview();
startSync();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App router={createAppRouter()} />
  </StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js');
