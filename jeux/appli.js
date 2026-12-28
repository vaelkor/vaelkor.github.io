'use strict';
// Installation (PC, Android, iPhone) et mise à jour automatique de l'appli Nuit blanche.
if(!robot){ const appli=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true||/NuitBlancheAppli/.test(navigator.userAgent), bouton=$('installer'); let invite=null;
  if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
  const iphone=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  const AIDE=iphone?'Dans Safari : touche Partager (le carré avec une flèche), puis « Sur l’écran d’accueil ».':'Ouvre le menu du navigateur (⋮ ou …), puis « Installer l’application » ou « Ajouter à l’écran d’accueil ». Sur PC, il faut Chrome ou Edge.';
  bouton.hidden=appli; $('pc').hidden=appli||!/Windows/.test(navigator.userAgent);
  addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); invite=e; });
  addEventListener('appinstalled',()=>{ bouton.hidden=true; $('installe').textContent='✅ C’est installé ! Cherche l’icône Nuit blanche.'; });
  bouton.onclick=async()=>{ if(!invite){ $('installe').textContent=AIDE; return; } const i=invite; invite=null; i.prompt(); await i.userChoice; };
  // Une nouvelle version en ligne ? On recharge, mais jamais pendant qu'on est dans un salon ou qu'on écrit.
  const scripts=t=>[...t.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).join(), ici=[...document.querySelectorAll('script[src]')].map(s=>s.getAttribute('src')).join(); let vu=Date.now();
  const verifier=async()=>{ if(S||code||document.hidden||Date.now()-vu<60000) return; vu=Date.now(); try{ const r=await fetch('./',{cache:'no-cache'}); if(!r.ok) return; const la=scripts(await r.text()); if(la&&la!==ici&&!S&&!code&&!document.activeElement?.matches('input,textarea')&&!document.querySelector('dialog[open]')) location.reload(); }catch{} };
  document.addEventListener('visibilitychange',verifier); setInterval(verifier,300000); }
