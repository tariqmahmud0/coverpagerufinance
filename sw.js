// Service Worker for Academic Cover Page Generator (RU Finance)
const CACHE_NAME = 'ru-cover-page-v4';
const CORE_ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './404.html',
    './assets/icons/favicon.ico',
    './assets/icons/favicon.png',
    './assets/icons/favicon-16x16.png',
    './assets/icons/favicon-32x32.png',
    './assets/icons/favicon-48x48.png',
    './assets/icons/apple-touch-icon.png',
    './assets/icons/apple-touch-icon-76x76.png',
    './assets/icons/apple-touch-icon-120x120.png',
    './assets/icons/apple-touch-icon-152x152.png',
    './assets/icons/apple-touch-icon-180x180.png',
    './assets/icons/icon-192.png',
    './assets/icons/icon-384.png',
    './assets/icons/icon-512.png',
    './assets/images/RU_Official_Logo.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            await Promise.allSettled(
                CORE_ASSETS.map((asset) => cache.add(asset))
            );
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const url = new URL(event.request.url);
    const isSameOrigin = url.origin === self.location.origin;

    // Network-first for HTML navigations and same-origin files so updates apply immediately while keeping offline fallback
    if (event.request.mode === 'navigate' || event.request.headers.get('accept')?.includes('text/html') || isSameOrigin) {
        event.respondWith(
            fetch(event.request).then((networkResponse) => {
                if (networkResponse && networkResponse.ok && isSameOrigin) {
                    const responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
                }
                return networkResponse;
            }).catch(() => {
                return caches.match(event.request).then((cached) => {
                    if (cached) return cached;
                    if (event.request.headers.get('accept')?.includes('text/html')) {
                        return caches.match('./index.html');
                    }
                });
            })
        );
        return;
    }

    // Cache-first with network fallback for external static resources (fonts, CDN scripts)
    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) return cachedResponse;
            return fetch(event.request).then((networkResponse) => {
                if (networkResponse && networkResponse.ok) {
                    const responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
                }
                return networkResponse;
            });
        })
    );
});
