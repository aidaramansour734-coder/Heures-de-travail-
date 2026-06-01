const CACHE_NAME = 'time-tracker-v1';
const FILES_TO_CACHE = [
    '/',
    '/index.html',
    '/manifest.json'
];

// Installation du Service Worker
self.addEventListener('install', (event) => {
    console.log('Service Worker installing...');
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('Caching core files');
            return cache.addAll(FILES_TO_CACHE).catch((err) => {
                console.log('Cache addAll error:', err);
            });
        })
    );
    self.skipWaiting();
});

// Activation du Service Worker
self.addEventListener('activate', (event) => {
    console.log('Service Worker activating...');
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Stratégie de mise en cache: Network First, Fallback to Cache
self.addEventListener('fetch', (event) => {
    const { request } = event;

    if (request.method !== 'GET') {
        return;
    }

    event.respondWith(
        fetch(request)
            .then((response) => {
                if (response && response.status === 200) {
                    const responseToCache = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(request, responseToCache);
                    });
                }
                return response;
            })
            .catch(() => {
                return caches.match(request).then((cachedResponse) => {
                    if (cachedResponse) {
                        return cachedResponse;
                    }
                    return new Response(
                        `<html>
                            <head>
                                <meta charset="utf-8">
                                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                                <title>Hors ligne</title>
                                <style>
                                    body {
                                        background: linear-gradient(135deg, #FFFFFF 0%, #E8F1FF 100%);
                                        color: #1F2937;
                                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                                        display: flex;
                                        justify-content: center;
                                        align-items: center;
                                        min-height: 100vh;
                                        margin: 0;
                                    }
                                    .message {
                                        text-align: center;
                                        padding: 2rem;
                                    }
                                    h1 { font-size: 2rem; margin-bottom: 1rem; color: #4B7FDC; }
                                    p { color: #6B7280; margin: 0.5rem 0; }
                                </style>
                            </head>
                            <body>
                                <div class="message">
                                    <h1>📡 Vous êtes hors ligne</h1>
                                    <p>Vérifiez votre connexion internet</p>
                                    <p>Vos données de pointage sont sauvegardées</p>
                                </div>
                            </body>
                        </html>`,
                        { 
                            status: 503, 
                            statusText: 'Service Unavailable',
                            headers: new Headers({
                                'Content-Type': 'text/html; charset=utf-8'
                            })
                        }
                    );
                });
            })
    );
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});
