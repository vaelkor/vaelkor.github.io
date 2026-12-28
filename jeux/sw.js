// Appli installable : toujours la version en ligne d'abord ; la copie gardée ne sert que sans réseau.
const BOITE='nuit-blanche';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{ const r=e.request, u=new URL(r.url); if(r.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/jeux/appli/')) return;
  const page=r.mode==='navigate', cle=page?new URL('./',self.registration.scope).href:u.href;
  e.respondWith((async()=>{ try{ const x=await fetch(page?new Request(u.href,{cache:'no-cache'}):r); if(x.ok&&x.status===200){ const copie=x.clone(); e.waitUntil((async()=>{ const b=await caches.open(BOITE); if(u.search&&!page) for(const k of await b.keys()) if(new URL(k.url).pathname===u.pathname&&k.url!==cle) await b.delete(k); await b.put(cle,copie); })().catch(()=>{})); } return x; }
    catch(err){ const g=await (await caches.open(BOITE)).match(cle); if(g) return g; throw err; } })()); });
