/* On mange quoi ce soir ? · service worker (portée : ce dossier uniquement) */
var CACHE = 'on-mange-quoi-v1';
var FILES = ['./', './index.html', './style.css', './ingredients.js', './recettes-plats-1.js', './recettes-plats-2.js', './recettes-plats-3.js',
  './recettes-desserts-1.js', './recettes-desserts-2.js', './logique.js', './app.js', './icon.svg', './icon-192.png', './icon-512.png', './manifest.webmanifest'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('on-mange-quoi-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.indexOf(new URL('./', self.registration.scope).pathname) !== 0) return;
  /* réseau d'abord (mises à jour), cache si hors ligne */
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('./index.html'); });
  }));
});
