const CACHE_NAME = 'baracabin-v3';
const ASSETS = [
  './', './index.html', './styles.css?v=3', './script.js?v=3', './manifest.json',
  './assets/logo-baracabin.jpg', './assets/icon-192.png', './assets/icon-512.png',
  './assets/menu-ayam.jpeg', './assets/menu-daging.jpeg', './assets/menu-full.jpeg',
  './assets/open-reservasi.jpeg', './assets/hero-place.jpeg'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('./index.html')));
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then(response => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
