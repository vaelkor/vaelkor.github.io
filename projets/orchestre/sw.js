/* Orchestre — service worker : réseau d'abord (sans cache HTTP), cache en secours hors ligne. */
const CACHE = 'orchestre-v5';
const FICHIERS = ['./', 'index.html', 'style.css?v=1', 'js/app.js?v=4', 'js/util.js', 'js/audio.js', 'js/instruments.js', 'js/vues.js', 'js/lecteur.js?v=4',
  'js/partition.js', 'js/scene.js', 'js/projet.js', 'js/demos.js', 'manifest.webmanifest', 'icon.svg?v=1', 'icon.svg', '../commun/pont.js', '../commun/morceau.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).catch(() => { }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('orchestre-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then(r => {
      if (r.ok) { const copie = r.clone(); caches.open(CACHE).then(c => c.put(req, copie)); }
      return r;
    }).catch(() => caches.match(req).then(r => r || caches.match(req, { ignoreSearch: true })).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
