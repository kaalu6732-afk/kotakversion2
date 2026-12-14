const CACHE_NAME = 'kotak811-demo-v7';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './static/css/tokens.css',
  './static/css/shell.css',
  './static/css/components.css',
  './static/css/screens.css',
  './static/js/app.js',
  './static/js/api.js',
  './static/js/icons.js',
  './static/js/ui.js',
  './static/js/router.js',
  './static/assets/kotak-new-logo.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
