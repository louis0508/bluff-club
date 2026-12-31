// 自動產生。
const cacheName = "bluffology-45e1d0b693fff010";
const files = ["./","index.html","style.css","engine.js","app.js","question-bank.js","hero.webp","manifest.webmanifest","icon-192.png","icon-512.png"];
const scope = new URL(self.registration.scope);
const assetURLs = new Set(files.map(file => new URL(file, scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName)
    .then(cache => cache.addAll(files.map(file => new Request(new URL(file, scope), { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('bluffology-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith(scope.pathname + 'api/')) return;
  if (event.request.mode === 'navigate') {
    // Network first so a new version shows up right away; cache keeps it playable offline.
    event.respondWith(fetch(event.request).catch(() => caches.match(new URL('index.html', scope).href)));
    return;
  }
  const clean = url.origin + url.pathname;
  if (assetURLs.has(clean)) {
    event.respondWith(fetch(event.request).then(res => {
      if (res.ok) caches.open(cacheName).then(cache => cache.put(clean, res.clone()));
      return res;
    }).catch(() => caches.match(clean)));
  }
});
