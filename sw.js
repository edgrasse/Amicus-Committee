// IDC Amicus Committee — service worker
// BUMP CACHE_VERSION ON EVERY DEPLOY (Handbook 5.3) so home-screen apps pick up the new version.
const CACHE_VERSION = 'amicus-v1.13.0';
// v1.13.0: installable app. Icons are cache-first; the page and manifest stay network-first.
const ICONS = ['icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_VERSION)
    .then(c => c.addAll(['./', './index.html', './manifest.webmanifest', ...ICONS.map(i => './' + i)]))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Network-first for the app page and the manifest (so updates show at once); cache-first for the icons.
// Worker calls (POST), Supabase files and anything from another site are never cached.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (ICONS.some(i => new URL(req.url).pathname.endsWith('/' + i))) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone(); caches.open(CACHE_VERSION).then(c => c.put(req, copy)); return res;
    })));
    return;
  }
  e.respondWith(
    fetch(req)
      .then(res => { const copy = res.clone(); caches.open(CACHE_VERSION).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
