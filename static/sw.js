const CACHE = 'koshly-v12.3-shell';
const ASSETS = [
  '/',
  '/transactions',
  '/import',
  '/analytics',
  '/forecast',
  '/lab',
  '/pulse',
  '/shield',
  '/news',
  '/notifications',
  '/budgets',
  '/goals',
  '/family',
  '/portfolio',
  '/insights',
  '/assistant',
  '/arcade',
  '/settings',
  '/privacy',
  '/terms',
  '/guidelines',
  '/security',
  '/static/style.css',
  '/static/manifest.webmanifest',
  '/static/icon.svg',
  '/static/js/crypto.js',
  '/static/js/native-bridge.js',
  '/static/js/i18n.js',
  '/static/js/core.js',
  '/static/js/agent.js',
  '/static/js/locker.js',
  '/static/js/arcade.js',
  '/static/js/features.js',
  '/static/js/lab.js',
  '/static/js/v9.js',
  '/static/js/v10.js',
  '/static/js/notifications.js',
  '/static/js/ux.js',
  '/static/js/tour.js',
  '/static/js/pages.js',
  '/static/libs/apexcharts/apexcharts.css',
  '/static/libs/apexcharts/apexcharts.min.js',
  '/static/libs/flatpickr/flatpickr.min.css',
  '/static/libs/flatpickr/flatpickr.min.js',
  '/static/libs/bootstrap-icons/bootstrap-icons.css',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
