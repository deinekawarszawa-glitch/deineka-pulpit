// DEINEKA Pulpit — service worker v6.2
// Cache'uje szkielet aplikacji (offline start). Zapytania do API idą zawsze siecią.

const CACHE = 'deineka-pwa-v1';
const PLIKI = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PLIKI)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // API (inna domena) — zawsze sieć
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(r =>
      r || fetch(e.request).then(odp => {
        const kopia = odp.clone();
        caches.open(CACHE).then(c => c.put(e.request, kopia));
        return odp;
      }).catch(() => caches.match('./index.html'))
    )
  );
});
