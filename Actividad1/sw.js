// sw.js - Service Worker Completo con Precaché e Intercepción Fetch

const CACHE_NAME = 'devconnect-shell-v6';
const STATIC_ASSETS = [
    './',
    './index.html',
    './css/style.css',
    './js/app.js',
    './js/db.js',
    './js/firebase-config.js',
    './manifest.json',
    './images/tulipan192.png',
    './images/tulipan512.png',
    'https://cdn.jsdelivr.net/npm/idb@7/build/umd.js',
    'https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// FASE DE INSTALACIÓN (Precaché del App Shell)
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('SW: Guardando recursos estáticos en la caché...');
                return cache.addAll(STATIC_ASSETS);
            })
            .then(() => {
                console.log('SW: Todos los archivos fueron almacenados.');
                return self.skipWaiting();
            })
    );
});

// FASE DE ACTIVACIÓN (Toma de control y limpieza)
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.map(key => {
                    if (key !== CACHE_NAME) {
                        return caches.delete(key);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// FASE FETCH: Estrategia Cache First (Caché primero con respaldo en Red)
self.addEventListener('fetch', event => {
    // Ignora extensiones de Chrome para evitar errores raros
    if (!event.request.url.startsWith('http')) return;

    event.respondWith(
        caches.match(event.request)
            .then(responseInCache => {
                // 1. Si está en caché, lo entrega desde el disco
                if (responseInCache) {
                    console.log('SW: Sirviendo desde Caché ->', event.request.url);
                    return responseInCache;
                }

                // 2. Si no está en caché, lo busca en internet
                console.log('SW: No está en caché. Buscando en Red ->', event.request.url);
                return fetch(event.request);
            })
            .catch(error => {
                console.error('SW: Error en fetch y recurso no disponible en caché:', error);
            })
    );
});

// Importamos la librería idb dentro del Service Worker usando importScripts
importScripts('https://cdn.jsdelivr.net/npm/idb@7/build/umd.js');

self.addEventListener('sync', event => {
    console.log('[SW] Evento Sync disparado:', event.tag);

    if (event.tag === 'sync-nuevos-posts') {
        // event.waitUntil asegura que el SW no se duerma hasta procesar la cola
        event.waitUntil(enviarPostsEncolados());
    }
});

async function enviarPostsEncolados() {
    try {
        // Abrimos la base de datos desde el Service Worker
        const db = await idb.openDB('devconnect-db', 2);
        const postsPendientes = await db.getAll('sync-posts');

        console.log(`[SW] Procesando ${postsPendientes.length} publicaciones pendientes...`);

        for (const post of postsPendientes) {
            try {
                // Simulamos la llamada HTTP hacia el servidor (ej. mockapi, firebase o backend propio)
                console.log('[SW] Sincronizando con el servidor ->', post.contenido);

                // En un entorno real se haría:
                // await fetch('[suspicious link removed]', {
                //     method: 'POST',
                //     body: JSON.stringify(post),
                //     headers: { 'Content-Type': 'application/json' }
                // });

                // Una vez confirmado el envío al servidor, lo eliminamos de la cola
                const tx = db.transaction('sync-posts', 'readwrite');
                await tx.objectStore('sync-posts').delete(post.id);
                await tx.done;
                console.log(`[SW] Post ${post.id} sincronizado y eliminado de la cola.`);
            } catch (errorEnvio) {
                console.error('[SW] Error al enviar post individual:', errorEnvio);
                // Si el servidor falla, lanzamos el error para que el navegador vuelva a reintentar el sync más tarde
                throw errorEnvio;
            }
        }
    } catch (error) {
        console.error('[SW] Error general en el proceso de Background Sync:', error);
        throw error;
    }
}