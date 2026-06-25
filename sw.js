const CACHE_NAME = 'baracabin-v1';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './script.js',
  './manifest.json',
  './assets/logo-baracabin.jpg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/menu-ayam.jpeg',
  './assets/menu-daging.jpeg',
  './assets/menu-full.jpeg',
  './assets/open-reservasi.jpeg',
  './assets/hero-place.jpeg'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(response => response || fetch(event.request))
  );
});
