/* Sillon — service worker : réseau d'abord (sans cache HTTP), cache en secours hors ligne */
const CACHE = 'sillon-v3';
const FICHIERS = ['./', 'index.html', 'style.css?v=3', 'js/util.js?v=3', 'js/dsp.js?v=3', 'js/demo.js?v=3', 'js/state.js?v=3', 'js/fx.js?v=3', 'js/engine.js?v=3',
  'js/studio.js?v=3', 'js/effets.js?v=3', 'js/outils.js?v=3', 'js/mashup.js?v=3', 'js/dj.js?v=3', 'js/transition.js?v=3', 'js/sampler.js?v=3', 'js/visu.js?v=3', 'js/projet.js?v=3', 'js/tutos.js?v=3', 'js/app.js?v=3',
  'js/worker.js?v=3', 'js/worklets.js?v=3', 'manifest.webmanifest', 'icon.svg?v=3', 'icon-192.png', 'icon-512.png'];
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
