/* Sillon — service worker : réseau d'abord (sans cache HTTP), cache en secours hors ligne */
const CACHE = 'sillon-v7';
const FICHIERS = ['./', 'index.html', 'style.css?v=7', 'js/util.js?v=7', 'js/dsp.js?v=7', 'js/sonie.js?v=7', 'js/demo.js?v=7', 'js/state.js?v=7', 'js/fx.js?v=7', 'js/engine.js?v=7',
  'js/studio.js?v=7', 'js/effets.js?v=7', 'js/outils.js?v=7', 'js/mashup.js?v=7', 'js/dj.js?v=7', 'js/transition.js?v=7', 'js/live.js?v=7', 'js/sampler.js?v=7', 'js/visu.js?v=7', 'js/projet.js?v=7', 'js/tutos.js?v=7', 'js/pro.js?v=7', 'js/app.js?v=7', 'js/passerelle.js?v=7', '../commun/pont.js',
  'js/worker.js?v=7', 'js/worklets.js?v=7', 'manifest.webmanifest', 'icon.svg?v=7', 'icon-192.png', 'icon-512.png'];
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
