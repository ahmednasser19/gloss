// The build fills in the version and file list (see vite.config.js).
// Every file comes from this device first, so the app opens instantly and offline.
const CACHE = 'gloss-__VERSION__';
const FILES = __FILES__;

self.addEventListener('install', event => {
  const requests = FILES.map(file => new Request(file, { cache: 'reload' }));
  event.waitUntil(
    caches
      .open(CACHE)
      .then(cache => cache.addAll(requests))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(names => Promise.all(names.filter(name => name !== CACHE).map(name => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const key = request.mode === 'navigate' ? '/' : request;
  event.respondWith(caches.match(key).then(saved => saved ?? fetch(request)));
});

// The daily reminder. It arrives empty, so the words are here.
self.addEventListener('push', event => {
  event.waitUntil(
    self.registration.showNotification('Time to review', {
      body: 'A few of your highlights are ready to read again.',
      icon: '/icons/icon-192.png',
      tag: 'review', // replaces yesterday's, if it is still there
    }),
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const open = async () => {
    const [page] = await self.clients.matchAll({ type: 'window' });
    if (!page) return self.clients.openWindow('/review');
    await page.focus();
    return page.navigate('/review');
  };
  event.waitUntil(open());
});
