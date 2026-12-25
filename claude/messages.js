'use strict';
// Le code n'est ni écrit ici, ni enregistré : il sert à fabriquer la clé qui chiffre les messages.
const $=i=>document.getElementById(i), enc=new TextEncoder(), dec=new TextDecoder();
let cle, sujet, ws, minuteur, vie; const vus=new Set(), attente=new Map(), notes=new Map();

async function ouvrir(code){
  const k=await crypto.subtle.importKey('raw',enc.encode(code.trim().replace(/\.+$/,'')),'PBKDF2',false,['deriveBits']);
  const b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-512',salt:enc.encode('vaelkor-messages-v1'),iterations:1e6},k,512));
  cle=await crypto.subtle.importKey('raw',b.slice(0,32),'AES-GCM',false,['encrypt','decrypt']);
  sujet='v'+[...b.slice(32,48)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
// Petit client de messagerie (MQTT) : il ne transporte que des messages déjà chiffrés.
const champ=t=>{ const b=enc.encode(t); return [b.length>>8,b.length&255,...b]; };
function paquet(type,corps){ let n=corps.length; const e=[type]; do{ let o=n%128; n=Math.floor(n/128); e.push(n?o|128:o); }while(n); ws.send(new Uint8Array([...e,...corps])); }
async function envoyer(o){
  const iv=crypto.getRandomValues(new Uint8Array(12)), c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},cle,enc.encode(JSON.stringify({id:crypto.randomUUID(),...o,de:'tel',t:Date.now()}))));
  if(ws?.readyState===1) paquet(0x30,[...champ(sujet+'/t'),...iv,...c]);
}
function brancher(){
  let tampon=new Uint8Array(0), file=Promise.resolve(); const w=ws=new WebSocket('wss://broker.hivemq.com:8884/mqtt','mqtt'); w.binaryType='arraybuffer';
  w.onopen=()=>{ paquet(0x10,[...champ('MQTT'),4,2,0,60,...champ('t'+crypto.randomUUID().replaceAll('-','').slice(0,20))]); paquet(0x82,[0,1,...champ(sujet+'/p'),0]); };
  w.onmessage=e=>{
    const n=new Uint8Array(e.data), t=new Uint8Array(tampon.length+n.length); t.set(tampon); t.set(n,tampon.length); tampon=t;
    for(;;){ let i=1,l=0,k=1,o; do{ if(i>=tampon.length) return; o=tampon[i++]; l+=(o&127)*k; k*=128; }while(o&128);
      if(tampon.length<i+l) return; const type=tampon[0]>>4, corps=tampon.slice(i,i+l); tampon=tampon.slice(i+l);
      if(type===9) appeler(); if(type===3) file=file.then(()=>lire(corps.slice(2+corps[0]*256+corps[1]))); }
  };
  w.onclose=()=>{ if(w!==ws) return; clearTimeout(minuteur); $('etat').textContent='⚠️ Connexion coupée, je réessaie…'; setTimeout(()=>{ if(w===ws) brancher(); },4000); };
  clearInterval(vie); vie=setInterval(()=>{ if(ws.readyState===1) paquet(0xC0,[]); },25000);
}
function afficher(o,note){
  const d=document.createElement('div'), s=document.createElement('small');
  d.className='m'+(o.de==='tel'?' moi':''); d.textContent=o.x;
  const h=new Date(o.t).toLocaleTimeString('fr',{hour:'2-digit',minute:'2-digit'}); s.textContent=h+(note?' · '+note:'');
  d.append(s); $('fil').append(d); $('fil').scrollTop=1e9; return n=>s.textContent=h+' · '+n;
}
async function lire(d){
  let o; try{ o=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},cle,d.slice(12)))); }catch{ return; }
  if(o.de!=='pc') return;
  clearTimeout(minuteur); $('etat').textContent='🟢 PC allumé';
  if(o.type==='recu'){ attente.delete(o.ref); notes.get(o.ref)?.('reçu par le PC'); }
  for(const m of o.type==='pong'?o.hist||[]:o.type==='msg'?[o]:[]) if(!vus.has(m.id)){ vus.add(m.id); afficher(m); }
}
function appeler(){
  clearTimeout(minuteur);
  minuteur=setTimeout(()=>$('etat').textContent='⚪ Pas de réponse (PC éteint, occupé, ou code faux)',12000);
  envoyer({type:'ping'});
}
$('porte').onsubmit=async e=>{
  e.preventDefault(); $('entrer').disabled=true; $('info').textContent='Ouverture…';
  try{ await ouvrir($('code').value); }catch{ $('info').textContent='Ce navigateur ne permet pas le chiffrement. Essaie avec Chrome ou Safari à jour.'; $('entrer').disabled=false; return; }
  $('code').value=''; $('porte').hidden=true; $('salon').hidden=false;
  brancher(); setInterval(()=>{ for(const o of attente.values()) envoyer(o); },6000);
  $('texte').focus();
};
$('ecrire').onsubmit=e=>{
  e.preventDefault(); const x=$('texte').value.trim(); if(!x) return; $('texte').value='';
  const o={type:'msg',x,id:crypto.randomUUID()}; vus.add(o.id); attente.set(o.id,o);
  notes.set(o.id,afficher({...o,de:'tel',t:Date.now()},'en attente du PC')); envoyer(o);
};
$('texte').onkeydown=e=>{ if(e.key==='Enter'&&!e.shiftKey&&matchMedia('(pointer:fine)').matches){ e.preventDefault(); $('ecrire').requestSubmit(); } };
$('sortir').onclick=()=>location.reload();
document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&ws?.readyState===1) appeler(); });
