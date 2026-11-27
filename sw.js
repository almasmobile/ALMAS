const CACHE_NAME = 'almas-v16';

const ASSETS = [
  './', './index.html', './apple.html', './transfer.html',
  './subscription.html', './gallery-dump.html', './gift.html', './laptop.html', './repair.html',
  './update.html', './backup-restore.html', './forgot-password.html',
  './new-order.html', './404.html', './assets/style.css', './assets/app.js',
  './assets/logo-black.png', './assets/icon-192.png', './assets/icon-512.png',
  './assets/apple-touch-icon.png', './assets/favicon-32.png',
  './assets/fonts/Estedad-Variable.woff2', './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(ASSETS.map(asset => cache.add(asset)));
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('almas-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Serve cached site assets immediately, while refreshing the cache in background.
// This keeps repeat visits fast without removing or reducing visual effects.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const updatePromise = caches.open(CACHE_NAME).then(async cache => {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  });
  event.waitUntil(updatePromise.then(() => undefined).catch(() => undefined));

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      return await updatePromise;
    } catch (error) {
      if (request.mode === 'navigate') {
        const fallback = await cache.match('./404.html');
        if (fallback) return fallback;
      }
      return new Response('Offline', { status: 503, statusText: 'Offline' });
    }
  })());
});
