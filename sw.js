// Service worker Mamma Mia Calzone — proposition Didier, sprint 0.
// Précache du shell, cache-first versionné pour a/ et s/, mise à jour seulement
// sur message explicite (proposée entre deux journées, décision Samuel).
const VERSION = 'mmc-20261214-proposition1';
const SHELL = ['./', 'index.html', 'manifest.json', 'a/sprites.json', 'a/assis.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).catch(() => {})); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'MAJ') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const asset = /\/(a|s)\//.test(u.pathname);
  e.respondWith(caches.match(e.request, { ignoreSearch: asset }).then(hit => {
    const reseau = fetch(e.request).then(r => { if (r.ok) { const copie = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copie)); } return r; }).catch(() => hit);
    return asset && hit ? hit : (reseau.then(r => r || hit));
  }));
});
