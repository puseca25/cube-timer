// Cube timer: offline support.
// The page itself is fetched fresh when online (so updates arrive) and served
// from the cache when offline; everything else the app needs is cached on first use,
// served from the cache, and refreshed in the background each time it's used.
const V = 'cube-timer-v3';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'vendor/scrambler.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const keep = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); caches.open(V).then(x => x.put(req, c)); } return res; };

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET') return;
  if (u.origin === location.origin) {
    if (req.mode === 'navigate') {
      const app = /\/(index\.html)?$/.test(u.pathname);   // only the app's own page replaces the cached copy
      e.respondWith(fetch(req).then(r => app && r.ok ? keep('index.html', r) : r)
        .catch(() => app ? caches.match('index.html') : caches.match(req)));
    } else {
      // the cached copy answers at once and a fresh one is fetched behind it, so a new scramble
      // engine or icon arrives by the next visit without the cache name having to change
      const fresh = fetch(req, { cache: 'no-cache' }).then(r => keep(req, r));
      fresh.catch(() => {});   // offline: the cached copy (or the failure below) is the answer
      e.respondWith(caches.match(req).then(m => { if (m) { e.waitUntil(fresh.catch(() => {})); return m; } return fresh; }));
    }
    return;
  }
  // fonts: cache first, so the app keeps its look offline
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => keep(req, r))));
  }
  // anything else (GitHub sync) always goes to the network
});
