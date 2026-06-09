/* ULTRACODE Command Center — service worker
   Offline-capable: precaches the app shell, runtime-caches the CDN deps
   (Tailwind, Alpine, Google Fonts) so the cockpit works with no network. */

const CACHE = 'ultracode-v1';

const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './tools/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) =>
      // addAll fails the whole install if one entry 404s — add individually instead.
      Promise.allSettled(CORE.map((u) => c.add(u)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isNavigation = req.mode === 'navigate';

  // Navigations: network-first, fall back to cached shell (works offline).
  if (isNavigation) {
    event.respondWith(
      fetch(req)
        .then((res) => { cachePut(req, res.clone()); return res; })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  // Everything else (same-origin assets + CDN): stale-while-revalidate.
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) cachePut(req, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});

function cachePut(req, res) {
  // Don't try to cache chrome-extension:// etc.
  if (!/^https?:/.test(req.url)) return;
  caches.open(CACHE).then((c) => c.put(req, res)).catch(() => {});
}
