/* Pulsar — service worker : réseau d'abord (sans cache HTTP), cache en secours hors ligne.
   Les musiques (MP3) sont gardées dans le cache dès qu'on les a jouées une fois :
   ensuite elles marchent sans connexion (pas de gros téléchargement à la première visite). */
const CACHE = 'pulsar-v1';
const FICHIERS = ['./', 'index.html', 'style.css?v=1', 'js/app.js?v=1', 'js/analyse.js', 'js/audio.js', 'js/jeu.js', 'js/stockage.js', 'js/worker.js',
  'manifest.webmanifest', 'icon.svg', '../commun/pont.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FICHIERS.map(f => c.add(f).catch(() => { })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pulsar-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;
  if (req.headers.has('range')) return;          // lecture partielle : on laisse le navigateur faire
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then(r => {
      if (r.ok && r.status === 200) { const copie = r.clone(); caches.open(CACHE).then(c => c.put(req, copie)); }
      return r;
    }).catch(() => caches.match(req).then(r => r || caches.match(req, { ignoreSearch: true })).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
