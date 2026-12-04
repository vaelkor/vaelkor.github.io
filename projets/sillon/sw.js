/* Sillon — service worker : réseau d'abord (sans cache HTTP), cache en secours hors ligne */
const CACHE = 'sillon-v1';
const FICHIERS = ['./', 'index.html', 'style.css?v=1', 'js/util.js?v=1', 'js/dsp.js?v=1', 'js/demo.js?v=1', 'js/state.js?v=1', 'js/fx.js?v=1', 'js/engine.js?v=1',
  'js/studio.js?v=1', 'js/effets.js?v=1', 'js/outils.js?v=1', 'js/mashup.js?v=1', 'js/dj.js?v=1', 'js/sampler.js?v=1', 'js/visu.js?v=1', 'js/projet.js?v=1', 'js/app.js?v=1',
  'js/worker.js?v=1', 'js/worklets.js?v=1', 'manifest.webmanifest', 'icon.svg?v=1', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).catch(() => { }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sillon-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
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
    }).catch(() => caches.match(req).then(r => r || caches.match(req, { ignoreSearch: true })).then(r => r || caches.match('index.html')))
  );
});
