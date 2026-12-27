const CACHE_NAME = 'my-money-sar-v10';
const APP_BASE = new URL(self.registration.scope);
const APP_SHELL = [
  new URL('./', APP_BASE).href,
  new URL('./index.html', APP_BASE).href,
  new URL('./manifest.json', APP_BASE).href,
  new URL('./icons/icon-192.png', APP_BASE).href,
  new URL('./icons/icon-512.png', APP_BASE).href,
  new URL('./assets/login-design.webp', APP_BASE).href
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Cache each shell resource independently; one failed asset must not
    // prevent installation of the app's offline worker.
    await Promise.all(APP_SHELL.map(async url => {
      try {
        const response = await fetch(url, { cache: 'reload' });
        if (response && response.ok && response.type !== 'opaque') {
          await cache.put(url, response);
        }
      } catch (_) {
        // Continue installing; available resources remain cached.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // GitHub Pages repositories share one origin. Delete only this app's
    // older caches, never caches belonging to another repository/app.
    await Promise.all(keys
      .filter(key => key.startsWith('my-money-sar-') && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(APP_BASE.href)) return;

  const isNavigation = request.mode === 'navigate' ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/');

  if (isNavigation) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
          await cache.put(new URL('./index.html', APP_BASE).href, response.clone());
        }
        return response;
      } catch (_) {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(request)) ||
          (await cache.match(new URL('./index.html', APP_BASE).href)) ||
          (await cache.match(APP_BASE.href)) ||
          new Response('Offline copy unavailable. Open the app once while connected to the internet.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    } catch (_) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
