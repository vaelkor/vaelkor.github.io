/* Trame — service worker : réseau d'abord (sans cache HTTP), cache en secours hors ligne. */
const CACHE = 'trame-v7';
const FICHIERS = ['./', 'index.html', 'style.css?v=2', 'js/app.js?v=7', 'js/son.js?v=2', 'js/projet.js?v=2', 'js/lecteur.js?v=2', 'js/format.js?v=3', 'morceaux/forge-d-acier.trame', 'morceaux/pluie-d-automne.trame', 'morceaux/nuit-sans-soleil.trame', 'morceaux/rives-de-tuonela.trame', 'morceaux/heure-la-plus-noire.trame', 'morceaux/ceux-qui-ne-meurent-pas.trame', 'manifest.webmanifest', 'icon.svg',
  '../orchestre/js/audio.js?v=2', '../orchestre/js/util.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).catch(() => { }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('trame-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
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
