/* Passe-Passe — service worker : réseau d'abord (toujours la dernière version), cache en secours hors ligne,
 * et réception du menu « Partager » d'Android (share_target) sans aucun serveur : tout reste sur l'appareil. */
const CACHE = 'passe-passe-v1';
const FICHIERS = ['./', 'index.html', 'style.css?v=1', 'js/peerjs.min.js?v=1', 'js/qr.js?v=1', 'js/outils.js?v=1', 'js/reseau.js?v=1', 'js/app.js?v=1', 'manifest.webmanifest?v=1', 'icon.svg?v=1', 'icon-192.png?v=1', 'icon-512.png?v=1'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('passe-passe-v') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function recevoirPartage(req) {
  const scope = self.registration.scope;
  try {
    const fd = await req.formData();
    const c = await caches.open('passe-passe-partage');
    for (const k of await c.keys()) await c.delete(k);
    const meta = { title: fd.get('title') || '', text: fd.get('text') || '', url: fd.get('url') || '' };
    await c.put(new Request(scope + '__partage/meta'), new Response(JSON.stringify(meta), { headers: { 'content-type': 'application/json' } }));
    let i = 0;
    for (const f of fd.getAll('fichiers')) {
      if (!f || typeof f === 'string') continue;
      await c.put(new Request(scope + '__partage/f' + (i++)), new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-nom': encodeURIComponent(f.name || 'fichier') } }));
    }
  } catch (e) { /* on ouvre l'appli quand même */ }
  return Response.redirect(scope + '?partage=1', 303);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;
  if (req.method === 'POST' && u.pathname.endsWith('/partage')) { e.respondWith(recevoirPartage(req)); return; }
  if (req.method !== 'GET') return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then(r => {
      if (r.ok && r.type === 'basic') { const copie = r.clone(); caches.open(CACHE).then(c => c.put(req, copie)); }
      return r;
    }).catch(() => caches.match(req).then(r => r || caches.match(req, { ignoreSearch: true })).then(r => r || (req.mode === 'navigate' ? caches.match('./') : Response.error())))
  );
});
