/* BeatForge — service worker (hors ligne). Réseau d'abord, cache en secours. */
const CACHE = 'beatforge-v6';
const FICHIERS = ['./', 'index.html', 'style.css', 'js/data.js', 'js/audio.js', 'js/app.js', 'js/extras.js', 'js/pro.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', '../commun/pont.js', '../commun/morceau.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('beatforge-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
