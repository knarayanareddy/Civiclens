const CACHE_VERSION = 'v3';
const CACHE = `civiclens-${CACHE_VERSION}`;
const TILE_CACHE = `civiclens-tiles-${CACHE_VERSION}`;
const MAX_TILE_ENTRIES = 250;
const PRECACHE_URLS = [
  '/',
  '/index.html',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== TILE_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trimTiles(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_TILE_ENTRIES) return;
  await Promise.all(keys.slice(0, keys.length - MAX_TILE_ENTRIES).map(key => cache.delete(key)));
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Network-first for map tiles with a bounded, versioned cache.
  if (url.hostname === 'tile.openstreetmap.org') {
    event.respondWith(
      caches.match(event.request).then(cached => cached || fetch(event.request).then(resp => {
        if (resp.ok) {
          const clone = resp.clone();
          event.waitUntil(caches.open(TILE_CACHE).then(async cache => {
            await cache.put(event.request, clone);
            await trimTiles(cache);
          }));
        }
        return resp;
      }))
    );
    return;
  }

  // App shell / same-origin assets: network-first with cache fallback.
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then(resp => {
        if (resp.ok) {
          const clone = resp.clone();
          event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, clone)));
        }
        return resp;
      })
      .catch(() => caches.match(event.request).then(cached => cached || caches.match('/index.html')))
  );
});

function safeNotificationUrl(value) {
  if (typeof value !== 'string') return '/';
  // Only accept same-origin relative paths. Reject protocol-relative and external URLs.
  if (!value.startsWith('/') || value.startsWith('//')) return '/';
  try {
    const parsed = new URL(value, self.location.origin);
    if (parsed.origin !== self.location.origin) return '/';
    return parsed.pathname + parsed.search + parsed.hash;
  } catch {
    return '/';
  }
}

// Push notification handler
self.addEventListener('push', (event) => {
  let data = { title: 'CivicLens', body: 'You have a new update', url: '/' };
  try {
    const parsed = event.data?.json();
    if (parsed && typeof parsed === 'object') {
      data = {
        title: typeof parsed.title === 'string' && parsed.title ? parsed.title.slice(0, 120) : data.title,
        body: typeof parsed.body === 'string' ? parsed.body.slice(0, 500) : data.body,
        url: safeNotificationUrl(parsed.url),
      };
    }
  } catch {
    // Malformed push payload: show a safe generic notification instead of throwing.
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      vibrate: [100, 50, 100],
      data: data.url,
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = safeNotificationUrl(event.notification.data);
  event.waitUntil(clients.openWindow(target));
});
