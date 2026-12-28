'use strict';
// Chat vocal : le son va directement d'un joueur à l'autre (WebRTC). Le salon, déjà chiffré, sert seulement à se mettre en relation.
// « vo » = je suis dans le vocal (répété toutes les 3 s), « vs » = mise en relation entre deux joueurs. Celui qui a le plus petit identifiant appelle.
const VX={on:false,flux:null,muet:false,p:Math.random().toString(36).slice(2),gens:{},la:{},ctx:null,rate:{}};
const VX_ICE={iceServers:[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}]};
function recevoirVoix(m){ if(robot||!S?.j[m.de]||S.j[m.de].bot) return;
  if(m.ty==='vo'){ if(!m.on){ delete VX.la[m.de]; delete VX.rate[m.de]; fermerVoix(m.de); return dessinerVoix(); }
    const neuf=!VX.la[m.de]; VX.la[m.de]={t:Date.now(),mu:!!m.mu,p:String(m.p)}; if(!VX.on) return dessinerVoix();
    if(neuf) direVoix(); const g=VX.gens[m.de]; if(moi<m.de&&(!g||g.p!==String(m.p))) appeler(m.de,String(m.p)); return dessinerVoix(); }
  if(m.a!==moi||!VX.on||typeof m.sdp!=='string') return;
  if(m.q==='offre') repondre(m.de,m).catch(()=>fermerVoix(m.de));
  else { const g=VX.gens[m.de]; if(g&&g.o===m.o&&g.pc.signalingState==='have-local-offer') g.pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>fermerVoix(m.de)); } }
function direVoix(){ envoyer({ty:'vo',on:VX.on?1:0,mu:VX.muet?1:0,p:VX.p}); }
function fermerVoix(id){ const g=VX.gens[id]; if(!g) return; delete VX.gens[id]; clearTimeout(g.mort); g.pc.onconnectionstatechange=null; g.pc.close(); g.son.srcObject=null; g.src?.disconnect(); }
function relier(id,p,o){ fermerVoix(id); const pc=new RTCPeerConnection(VX_ICE), son=new Audio(), g=VX.gens[id]={pc,son,p,o,ok:false}; son.autoplay=true;
  VX.flux.getTracks().forEach(t=>pc.addTrack(t,VX.flux));
  const rate=()=>{ if(VX.gens[id]!==g) return; if(!g.ok) VX.rate[id]=(VX.rate[id]||0)+1; fermerVoix(id); dessinerVoix(); };
  g.mort=setTimeout(()=>{ if(!g.ok) rate(); },15000);
  pc.ontrack=e=>{ const f=e.streams[0]||new MediaStream([e.track]); son.srcObject=f; son.play().catch(()=>{}); g.an=oreille(f,g); };
  pc.onconnectionstatechange=()=>{ const s=pc.connectionState; if(s==='connected'){ g.ok=true; clearTimeout(g.mort); delete VX.rate[id]; } else if(s==='failed') rate(); else if(s==='disconnected'){ clearTimeout(g.mort); g.mort=setTimeout(rate,7000); } dessinerVoix(); };
  return g; }
const cheminsPrets=pc=>new Promise(ok=>{ if(pc.iceGatheringState==='complete') return ok(); const t=setTimeout(ok,2500); pc.addEventListener('icegatheringstatechange',()=>{ if(pc.iceGatheringState==='complete'){ clearTimeout(t); ok(); } }); });
async function appeler(id,p){ const o=Math.random().toString(36).slice(2), g=relier(id,p,o); try{ await g.pc.setLocalDescription(await g.pc.createOffer()); await cheminsPrets(g.pc); if(VX.gens[id]===g) envoyer({ty:'vs',q:'offre',a:id,o,p:VX.p,sdp:g.pc.localDescription.sdp}); }catch{ if(VX.gens[id]===g) fermerVoix(id); } }
async function repondre(id,m){ const g=relier(id,String(m.p),m.o); await g.pc.setRemoteDescription({type:'offer',sdp:m.sdp}); await g.pc.setLocalDescription(await g.pc.createAnswer()); await cheminsPrets(g.pc); if(VX.gens[id]===g) envoyer({ty:'vs',q:'reponse',a:id,o:m.o,sdp:g.pc.localDescription.sdp}); }
/* Qui parle : on mesure le volume, rien n'est enregistré */
function oreille(f,g){ try{ const a=VX.ctx.createAnalyser(); a.fftSize=256; const s=VX.ctx.createMediaStreamSource(f); s.connect(a); if(g) g.src=s; return a; }catch{ return null; } }
const bruit=a=>{ if(!a) return false; const d=new Uint8Array(a.fftSize); a.getByteTimeDomainData(d); let s=0; for(const v of d) s+=(v-128)**2; return Math.sqrt(s/d.length)>4; };
async function entrerVoix(){ if(VX.on||VX.att) return; VX.att=true; try{ if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection) throw {name:'Absent'};
    VX.flux=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    VX.ctx=new AudioContext(); VX.ctx.resume().catch(()=>{}); VX.an=oreille(VX.flux); VX.on=true; VX.muet=false; VX.rate={}; VX.flux.getAudioTracks()[0].onended=quitterVoix; direVoix(); $('voix-dlg').close();
  }catch(e){ $('voix-info').textContent=e.name==='NotAllowedError'?'Le micro est refusé. Autorise-le avec le cadenas 🔒 à côté de l’adresse, puis réessaie.':e.name==='NotFoundError'?'Je ne trouve pas de micro sur cet appareil.':e.name==='NotReadableError'?'Le micro est déjà pris par une autre appli.':'Le vocal ne marche pas dans ce navigateur. Essaie Chrome, Edge ou Safari.'; if(!$('voix-dlg').open) $('voix-dlg').showModal(); }
  VX.att=false; dessinerVoix(); }
function quitterVoix(){ if(!VX.on) return; VX.on=false; direVoix(); Object.keys(VX.gens).forEach(fermerVoix); VX.flux.getTracks().forEach(t=>{ t.onended=null; t.stop(); }); VX.flux=null; VX.an=null; VX.ctx.close(); dessinerVoix(); }
function couperMicro(){ VX.muet=!VX.muet; VX.flux.getAudioTracks().forEach(t=>t.enabled=!VX.muet); direVoix(); dessinerVoix(); }
let vxVu='';
function dessinerVoix(){ if(robot||!S) return; const l=S.ordre.filter(i=>i!==moi&&VX.la[i]&&!S.j[i].bot), n=l.length+(VX.on?1:0);
  $('vocal').innerHTML=VX.on?'🎤 Vocal':'🎤 Vocal'+(n?` <span class="vx-n">${n}</span>`:''); $('voix').hidden=!VX.on; if(!VX.on){ vxVu=''; return; }
  const h=`<button id="vx-mic" class="${VX.muet?'vx-non':'vx-oui'}">${VX.muet?'🔇 Micro coupé':'🎤 Micro ouvert'}</button><div class="vx-l">${l.map(i=>{ const g=VX.gens[i], etat=g?.ok?(VX.la[i].mu?'🔇':'🔊'):(VX.rate[i]||0)>1?'⚠️ réseau bloqué':'⏳'; return `<span data-v="${i}">${etat} ${nom(i)}</span>`; }).join('')||'<small>Personne d’autre pour l’instant</small>'}</div><button id="vx-fin">Quitter</button>`;
  if(h!==vxVu){ vxVu=h; $('voix').innerHTML=h; $('vx-mic').onclick=couperMicro; $('vx-fin').onclick=quitterVoix; } }
if(!robot){ document.head.insertAdjacentHTML('beforeend','<style>#voix-dlg{margin:auto;width:min(440px,calc(100vw - 32px));padding:20px;border:0;border-radius:20px;background:#211d4f;color:#f7f4ff}#voix-dlg::backdrop{background:#0a0820cc}#voix-dlg h2{margin:0 0 10px;color:#fff}#voix-dlg p{margin:0 0 12px;color:#d9d4f7}#voix-dlg #voix-info{color:#ffb3bd}#voix-dlg #voix-non{color:#fff}#voix{display:flex;align-items:center;gap:8px;padding:6px 10px;margin:4px auto;max-width:900px;background:var(--c);border-radius:14px}#voix[hidden]{display:none}#voix button{padding:7px 10px;font-size:.85rem;flex:none}.vx-l{flex:1;min-width:0;display:flex;gap:6px;overflow-x:auto;font-size:.88rem;scrollbar-width:none}.vx-l span{flex:none;padding:4px 9px;border-radius:99px;background:#0003;border:2px solid transparent}.vx-l .parle,#vx-mic.parle{border-color:#3ddc97;box-shadow:0 0 0 2px #3ddc97}#vx-mic.vx-oui{background:#1f7a55;color:#fff}#vx-mic.vx-non{background:#8d2436;color:#fff}.vx-n{background:#3ddc97;color:#06281a;border-radius:99px;padding:1px 6px;font-size:.78rem}@media(max-width:600px){header button{padding-left:9px;padding-right:9px}}</style>');
  $('parler').insertAdjacentHTML('beforebegin','<button id="vocal">🎤 Vocal</button>'); $('net').insertAdjacentHTML('beforebegin','<div id="voix" role="group" aria-label="Chat vocal" hidden></div>');
  document.body.insertAdjacentHTML('beforeend','<dialog id="voix-dlg" aria-labelledby="voix-titre"><h2 id="voix-titre">🎤 Chat vocal</h2><p>Tout le salon pourra t’entendre, et rien n’est enregistré par l’appli. Coupe ton micro quand tu veux.</p><p>La voix passe en direct d’un appareil à l’autre, donc les autres peuvent retrouver ton adresse Internet (IP). Vas-y seulement avec des gens que tu connais.</p><p id="voix-info" role="status"></p><div class="choix"><button id="voix-non">Annuler</button><button class="pri" id="voix-oui">Activer mon micro</button></div></dialog>');
  $('voix-non').onclick=()=>$('voix-dlg').close(); $('voix-oui').onclick=()=>{ try{ localStorage.setItem('nb-voix','1'); }catch{} $('voix-info').textContent=''; entrerVoix(); };
  $('vocal').onclick=()=>{ if(VX.on) return couperMicro(); let vu=0; try{ vu=localStorage.getItem('nb-voix'); }catch{} if(vu) entrerVoix(); else { $('voix-info').textContent=''; $('voix-dlg').showModal(); } };
  setInterval(()=>{ if(!S) return; const t=Date.now(); for(const i in VX.la) if(t-VX.la[i].t>12000&&!VX.gens[i]?.ok||!S.j[i]){ delete VX.la[i]; fermerVoix(i); } if(VX.on) direVoix(); dessinerVoix(); },3000);
  setInterval(()=>{ if(!VX.on) return; $('vx-mic')?.classList.toggle('parle',!VX.muet&&bruit(VX.an)); for(const e of $('voix').querySelectorAll('[data-v]')) e.classList.toggle('parle',bruit(VX.gens[e.dataset.v]?.an)); },160);
  addEventListener('pagehide',()=>{ if(VX.on) quitterVoix(); }); }
