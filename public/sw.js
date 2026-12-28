const CACHE_NAME = 'p2p-transfer-cache-v2';
const ASSETS_TO_CACHE = [
    '/',
    '/index.html',
    '/favicon.ico',
    '/style.css',
    '/js/bundle.js',
    '/manifest.json',
    '/assets/icon-192.png',
    '/assets/icon-512.png',
    '/socket.io/socket.io.js'
];

// Install Event - Pre-cache assets
self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[Service Worker] Pre-caching static assets');
                return cache.addAll(ASSETS_TO_CACHE);
            })
    );
});

// Activate Event - Clean up old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cache) => {
                    if (cache !== CACHE_NAME) {
                        console.log('[Service Worker] Deleting old cache:', cache);
                        return caches.delete(cache);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

const streamMap = new Map();

// Fetch Event - Serve cached assets or fetch from network (Stale-While-Revalidate)
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Intercept streaming downloads
    if (url.pathname.startsWith('/stream-download/')) {
        const streamData = streamMap.get(url.pathname);
        if (streamData) {
            streamMap.delete(url.pathname);
            event.respondWith(new Response(streamData.stream, {
                headers: streamData.headers
            }));
            return;
        } else {
            event.respondWith(new Response('Stream expired or invalid', { status: 404 }));
            return;
        }
    }

    // Only handle GET requests
    if (event.request.method !== 'GET') return;

    // Exclude Socket.io polling and WebSocket upgrade requests, but allow socket.io.js client library
    if (url.pathname.startsWith('/socket.io/') && !url.pathname.endsWith('socket.io.js')) {
        return;
    }

    // Exclude API requests from being intercepted and cached
    if (url.pathname.startsWith('/api/')) {
        return;
    }

    event.respondWith(
        caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
            if (cachedResponse) {
                // Fetch in background to update the cache (Stale-While-Revalidate)
                fetch(event.request)
                    .then((networkResponse) => {
                        if (networkResponse.status === 200) {
                            caches.open(CACHE_NAME).then((cache) => {
                                cache.put(event.request, networkResponse);
                            });
                        }
                    })
                    .catch(() => {
                        // Ignore background fetch errors (e.g., offline mode)
                    });
                return cachedResponse;
            }

            // Fetch from network and dynamically cache new GET requests (like Google Fonts)
            return fetch(event.request).then((response) => {
                if (!response || response.status !== 200 || response.type !== 'basic' && !event.request.url.includes('fonts.')) {
                    return response;
                }

                const responseToCache = response.clone();
                caches.open(CACHE_NAME).then((cache) => {
                    cache.put(event.request, responseToCache);
                });

                return response;
            });
        })
    );
});

// Message Event - Skip waiting when requested by the client or set up streams
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    } else if (event.data && event.data.type === 'create-stream') {
        const port = event.ports[0];
        const { url, headers } = event.data;

        const stream = new ReadableStream({
            start(controller) {
                port.onmessage = ({ data }) => {
                    if (data === 'end') {
                        controller.close();
                        port.close();
                    } else if (data === 'abort') {
                        controller.error('Aborted by peer');
                        port.close();
                    } else {
                        controller.enqueue(new Uint8Array(data));
                    }
                };
            },
            cancel() {
                port.postMessage('abort');
                port.close();
            }
        });

        streamMap.set(url, { stream, headers });
        port.postMessage('ready');
    }
});

