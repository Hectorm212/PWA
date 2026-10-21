
const CACHE_NAME = 'devconnect-shell-v2';

const STATIC_ASSETS = [
    './',
    './index.html',
    './css/styles.css',
    '../src/js/app.js',
    './manifest.json',
    './images/icon-192x192.png',
    './images/icon-512x512.png'
];

// INSTALACIÓN: precargar archivos locales
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(STATIC_ASSETS))
            .then(() => self.skipWaiting())
    );
});

// ACTIVACIÓN: eliminar cachés antiguas
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(names => Promise.all(
                names
                    .filter(name =>
                        name.startsWith('devconnect-shell-') &&
                        name !== CACHE_NAME
                    )
                    .map(name => caches.delete(name))
            ))
            .then(() => self.clients.claim())
    );
});

// FETCH: estrategia Cache First
self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);

    // Solo peticiones GET del mismo origen
    if (
        request.method !== 'GET' ||
        url.origin !== self.location.origin
    ) {
        return;
    }

    event.respondWith(
        caches.match(request)
            .then(cachedResponse => {
                // 1. Buscar primero en caché
                if (cachedResponse) {
                    console.log('SW: Desde caché:', request.url);
                    return cachedResponse;
                }

                // 2. Si no existe, consultar la red
                console.log('SW: Desde red:', request.url);

                return fetch(request)
                    .then(response => {
                        // Guardar respuestas válidas para futuras visitas
                        if (response.ok) {
                            const responseCopy = response.clone();

                            caches.open(CACHE_NAME)
                                .then(cache =>
                                    cache.put(request, responseCopy)
                                );
                        }

                        return response;
                    });
            })
            .catch(async error => {
                console.error('SW: Error de red:', error);

                // 3. Si falla una navegación, intentar mostrar index.html
                if (request.mode === 'navigate') {
                    const fallback = await caches.match('./index.html');

                    if (fallback) {
                        return fallback;
                    }
                }

                return new Response(
                    'Recurso no disponible sin conexión.',
                    {
                        status: 503,
                        headers: {
                            'Content-Type': 'text/plain; charset=utf-8'
                        }
                    }
                );
            })
    );
});
