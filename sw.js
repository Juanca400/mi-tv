// Guarda la app en el teléfono para que abra rápido. Los canales y las películas siempre necesitan internet.
// Mi Música y Mi TV comparten dominio en GitHub Pages: aquí solo se borran cachés viejas de Mi TV.
const PREFIX = 'mi-tv-';
const CACHE = PREFIX + 'v4';
const ASSETS = [
  './', './index.html', './style.css', './channels.js', './app.js', './manifest.webmanifest',
  './vendor/hls.light.min.js', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' })
    .then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
