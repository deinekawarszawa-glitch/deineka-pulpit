// DEINEKA Pulpit — service worker v6.4.0
// ZMIANA 05.11.2026: cache v6.4.0 (nowe zakładki Należności / Prognoza / Plan vs fakt).
// Cache'uje szkielet aplikacji (offline start). Zapytania do API idą zawsze siecią.
//
// ZMIANA 26.07.2026: nazwa cache podbita do v6.3.4 (wymusza pobranie index.html
//  z polem wyszukiwania zamowien [S1]).
//
// ZMIANA 25.07.2026:
//  - nazwa cache podbita do v6.2.1 (stary cache kasowany przy aktywacji),
//  - HTML (nawigacja) pobierany strategią network-first — telefon dostaje nową
//    wersję aplikacji od razu; offline nadal działa z kopii w cache.

const CACHE = 'deineka-pwa-v6.4.0';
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

  const htmlowy = e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('.html');

  if (htmlowy) {
    // network-first: zawsze świeża wersja aplikacji, cache tylko jako zapas offline
    e.respondWith(
      fetch(e.request).then(odp => {
        const kopia = odp.clone();
        caches.open(CACHE).then(c => c.put(e.request, kopia)).catch(() => {});
        return odp;
      }).catch(() => caches.match(e.request, { ignoreSearch: true })
                       .then(r => r || caches.match('./index.html')))
    );
    return;
  }

  // reszta (ikony, manifest) — cache-first
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(r =>
      r || fetch(e.request).then(odp => {
        const kopia = odp.clone();
        caches.open(CACHE).then(c => c.put(e.request, kopia)).catch(() => {});
        return odp;
      }).catch(() => caches.match('./index.html'))
    )
  );
});
