// ============================================================
// YacoPlayer - Service Worker con sistema de actualizaciones
// ============================================================

const APP_VERSION = '1.0.0';
const CACHE_NAME = `yacoplayer-v${APP_VERSION}`;
const VERSION_CHECK_INTERVAL = 10 * 60 * 1000; // 10 minutos

const ASSETS = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './manifest.json',
    './version.json',
    './icons/icon-72x72.png',
    './icons/icon-96x96.png',
    './icons/icon-128x128.png',
    './icons/icon-144x144.png',
    './icons/icon-152x152.png',
    './icons/icon-192x192.png',
    './icons/icon-384x384.png',
    './icons/icon-512x512.png',
    './icons/apple-touch-icon.png',
    './icons/favicon-32x32.png',
    './icons/favicon-16x16.png'
];

// ========== INSTALACIÓN ==========
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

// ========== ACTIVACIÓN ==========
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys.filter((key) => key !== CACHE_NAME && key.startsWith('yacoplayer-'))
                    .map((key) => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

// ========== FETCH ==========
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    event.respondWith(
        caches.match(event.request).then((cached) => {
            const networkFetch = fetch(event.request)
                .then((response) => {
                    if (response && response.status === 200) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                    }
                    return response;
                })
                .catch(() => cached);

            return cached || networkFetch;
        })
    );
});

// ========== VERIFICACIÓN DE ACTUALIZACIONES ==========
async function checkForUpdates() {
    try {
        const response = await fetch('/version.json?' + Date.now(), {
            cache: 'no-store',
            headers: { 'Cache-Control': 'no-cache' }
        });

        if (!response.ok) return;

        const remote = await response.json();
        const currentVersion = parseInt(APP_VERSION.split('.').join(''));

        if (remote.version_code > currentVersion) {
            const clientsList = await self.clients.matchAll({
                includeUncontrolled: true,
                type: 'window'
            });

            clientsList.forEach((client) => {
                client.postMessage({
                    type: 'UPDATE_AVAILABLE',
                    version: remote.version,
                    release_notes: remote.release_notes,
                    force_update: remote.force_update || false
                });
            });
        }
    } catch (error) {
        console.error('[YacoPlayer] Error checking update:', error);
    }
}

// ========== MENSAJES ==========
self.addEventListener('message', (event) => {
    if (event.data.type === 'CHECK_UPDATE') {
        checkForUpdates();
    }

    if (event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

// ========== VERIFICACIÓN PERIÓDICA ==========
checkForUpdates();
setInterval(checkForUpdates, VERSION_CHECK_INTERVAL);
