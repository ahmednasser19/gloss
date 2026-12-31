import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { loadAccount } from './lib/account';
import { loadLibrary } from './lib/library';
import { startPictures } from './lib/pictures';
import { applyTheme, getPreference } from './lib/preferences';
import { startReview } from './lib/review';
import { openStorage } from './lib/storage';
import { startSync } from './lib/sync';
import { showToast } from './lib/toast';
import { createAppRouter } from './router';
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
startPictures();

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element.');
createRoot(root).render(
  <StrictMode>
    <App router={createAppRouter()} />
  </StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js');
