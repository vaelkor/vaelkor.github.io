/* Sillon — service worker : réseau d'abord (sans cache HTTP), cache en secours hors ligne */
const CACHE = 'sillon-v6';
const FICHIERS = ['./', 'index.html', 'style.css?v=6', 'js/util.js?v=6', 'js/dsp.js?v=6', 'js/sonie.js?v=6', 'js/demo.js?v=6', 'js/state.js?v=6', 'js/fx.js?v=6', 'js/engine.js?v=6',
  'js/studio.js?v=6', 'js/effets.js?v=6', 'js/outils.js?v=6', 'js/mashup.js?v=6', 'js/dj.js?v=6', 'js/transition.js?v=6', 'js/live.js?v=6', 'js/sampler.js?v=6', 'js/visu.js?v=6', 'js/projet.js?v=6', 'js/tutos.js?v=6', 'js/pro.js?v=6', 'js/app.js?v=6',
  'js/worker.js?v=6', 'js/worklets.js?v=6', 'manifest.webmanifest', 'icon.svg?v=6', 'icon-192.png', 'icon-512.png'];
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
