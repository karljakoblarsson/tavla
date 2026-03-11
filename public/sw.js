const CACHE = 'tavla-v2';

async function cacheUrlsInBackground(urls) {
  const cache = await caches.open(CACHE);
  await Promise.allSettled(
    urls.map(async (url) => {
      try {
        // Skip if already cached
        const existing = await cache.match(url);
        if (existing) return;

        const response = await fetch(url, { cache: 'no-cache' });
        if (response.ok) {
          await cache.put(url, response);
        }
      } catch {
        // ignore errors (e.g., offline)
      }
    })
  );
}

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(cache => cache.add('/').catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

// Handle messages from the page
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'CACHE_URLS') {
    const urls = e.data.urls || [];
    cacheUrlsInBackground(urls);
  }
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    Promise.all([
      clients.claim(),
      caches.keys().then(keys =>
        Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
      ),
    ])
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);

  // For navigation requests
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then(async response => {
          if (response.ok) {
            const clone = response.clone();
            const cache = await caches.open(CACHE);
            // Cache both the specific URL and root
            await cache.put(e.request, clone.clone());
            await cache.put('/', clone);
          }
          return response;
        })
        .catch(async () => {
          // Offline: try specific URL first, then root
          const cached = await caches.match(e.request);
          if (cached) return cached;
          const root = await caches.match('/');
          if (root) return root;
          return new Response('<html><body>Offline</body></html>', {
            headers: { 'Content-Type': 'text/html' },
            status: 200,
          });
        })
    );
    return;
  }

  // For same-origin assets, cache-first then network
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(e.request, { ignoreVary: true }).then(async cached => {
        if (cached) return cached;

        try {
          const response = await fetch(e.request);
          if (response.ok) {
            const clone = response.clone();
            const cache = await caches.open(CACHE);
            await cache.put(e.request, clone);
          }
          return response;
        } catch {
          return new Response('', { status: 504 });
        }
      })
    );
    return;
  }

  // External requests: network only
  e.respondWith(
    fetch(e.request).catch(() => new Response('', { status: 504 }))
  );
});
