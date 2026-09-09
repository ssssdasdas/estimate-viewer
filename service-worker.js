const CACHE = 'estimate-pwa-v2';
const APP_SHELL = [
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(k => k !== CACHE).map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;

  if (req.method !== 'GET') return;

  // HTML 화면은 항상 최신 서버본 우선
  if (req.mode === 'navigate' || req.destination === 'document') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'no-store' });

        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE);
          await cache.put('./index.html', fresh.clone());
        }

        return fresh;
      } catch (e) {
        return (
          (await caches.match('./index.html')) ||
          Response.error()
        );
      }
    })());

    return;
  }

  // 아이콘 등 로컬 파일
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cached = await caches.match(req, {
        ignoreSearch: true
      });

      const update = fetch(req, {
        cache: 'no-cache'
      }).then(async res => {
        if (res && res.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(req, res.clone());
        }

        return res;
      }).catch(() => null);

      return cached || (await update) || Response.error();
    })());

    return;
  }

  // CDN 라이브러리
  event.respondWith((async () => {
    try {
      const fresh = await fetch(req);

      if (fresh) {
        const cache = await caches.open(CACHE);
        cache.put(req, fresh.clone()).catch(() => {});
      }

      return fresh;
    } catch (e) {
      return (
        (await caches.match(req)) ||
        Response.error()
      );
    }
  })());
});
