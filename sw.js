// 自動產生。
const cacheName = "bluffology-a64c125c611a4fcb";
const files = ["./","index.html","style.css","engine.js","fit.js","faces.js","motion.js","sound.js","app.js","question-bank.js","poster.webp","manifest.webmanifest","icon-192.png","icon-512.png"];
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
  // 字型抓過一次就留著：第二次打開不用等，沒網路也有同一套字
  if (url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com') {
    event.respondWith(caches.open('bluff-fonts').then(async cache => {
      const hit = await cache.match(event.request);
      if (hit) return hit;
      const res = await fetch(event.request);
      if (res.ok || res.type === 'opaque') cache.put(event.request, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== self.location.origin || url.pathname.startsWith(scope.pathname + 'api/')) return;
  if (event.request.mode === 'navigate') {
    // Network first so a new version shows up right away; cache keeps it playable offline.
    event.respondWith(fetch(event.request).catch(() => caches.match(new URL('index.html', scope).href)));
    return;
  }
  const clean = url.origin + url.pathname;
  if (assetURLs.has(clean)) {
    event.respondWith(fetch(event.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(cacheName).then(cache => cache.put(clean, copy)); }
      return res;
    }).catch(() => caches.match(clean)));
  }
});
