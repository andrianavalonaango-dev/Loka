const CACHE_NAME = 'loka-du-jour-v1';
const APP_SHELL = [
    '/',
    '/index.html',
    '/app.js',
    '/supabase.js',
    '/manifest.json',
    '/public/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting()),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => Promise.all(
                cacheNames
                    .filter((cacheName) => cacheName !== CACHE_NAME)
                    .map((cacheName) => caches.delete(cacheName)),
            ))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const requestUrl = new URL(request.url);
    if (request.method !== 'GET' || requestUrl.origin !== self.location.origin) return;

    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then(async (response) => {
                    if (response.ok) {
                        await caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', response.clone()));
                    }
                    return response;
                })
                .catch(async () => {
                    const cachedPage = await caches.match('/index.html');
                    if (cachedPage) return cachedPage;
                    throw new Error('La page est indisponible hors connexion.');
                }),
        );
        return;
    }

    event.respondWith(
        caches.match(request)
            .then(async (cachedResponse) => cachedResponse || fetch(request).then(async (response) => {
                if (response.ok) {
                    await caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone()));
                }
                return response;
            })),
    );
});