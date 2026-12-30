// Everything is a fixed file, so cache it all and work with no connection.
const CACHE = 'how-wrong-v1';
const FILES = ['./', './index.html', './about.html', './css/style.css',
  './js/data.js', './js/parse.js', './js/honest.js', './js/scene.js', './js/agent.js',
  './icon.svg', './app.webmanifest'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
