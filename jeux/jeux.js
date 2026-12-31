'use strict';
const $=i=>document.getElementById(i), enc=new TextEncoder(), dec=new TextDecoder();
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const hasard=n=>Math.floor(Math.random()*n), melange=t=>{ t=[...t]; for(let i=t.length;i>1;){ const j=hasard(i--); [t[i],t[j]]=[t[j],t[i]]; } return t; };
const tirer=(n,k)=>melange(Array(n).keys()).slice(0,k);
/* Tirage qui ne radote pas : k numéros parmi les n de la liste « nom », d'abord ceux jamais vus sur cet appareil, puis les plus anciens.
   utiles = combien seront vraiment montrés (quand on tire toute la liste pour n'en prendre que le début). */
function tirerNeuf(nom,n,k,utiles=k){ let g={}; try{ g=JSON.parse(localStorage.getItem('nb-vus'))||{}; }catch{} const vus=(Array.isArray(g[nom])?g[nom]:[]).filter(i=>Number.isInteger(i)&&i<n), l=[...melange([...Array(n).keys()].filter(i=>!vus.includes(i))),...vus].slice(0,k), pris=l.slice(0,utiles);
  g[nom]=[...vus.filter(i=>!pris.includes(i)),...pris]; try{ localStorage.setItem('nb-vus',JSON.stringify(g)); }catch{} return l; }
const norme=t=>String(t).toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/^(le|la|les|l|un|une|des) /,'');
const mem={ g:k=>{ try{ return sessionStorage.getItem(k+window.name); }catch{ return null; } }, s:(k,v)=>{ try{ sessionStorage.setItem(k+window.name,v); }catch{} } };
const moi=mem.g('nbId')||[...crypto.getRandomValues(new Uint8Array(6))].map(x=>x.toString(16).padStart(2,'0')).join(''); mem.s('nbId',moi);

const robot=window.name==='robot'&&parent!==window; // cette page est celle du robot (jeux8.js)
/* ---------- Connexion : messages chiffrés avec le code du salon ---------- */
let S=null, code='', pseudo='', cle, sujet, ws, fin=0, vuHote=0, fileActions=[], num=Date.now(), createur=false, entre=0;
async function preparer(){
  const b=new Uint8Array(await crypto.subtle.digest('SHA-512',enc.encode('nuit-blanche-1:'+code)));
  cle=await crypto.subtle.importKey('raw',b.slice(0,32),'AES-GCM',false,['encrypt','decrypt']);
  sujet='nb'+[...b.slice(32,46)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
const champ=t=>{ const b=enc.encode(t); return [b.length>>8,b.length&255,...b]; };
function paquet(type,corps){ let n=corps.length; const e=[type]; do{ const o=n%128; n=Math.floor(n/128); e.push(n?o|128:o); }while(n); const u=new Uint8Array(e.length+corps.length); u.set(e); u.set(corps,e.length); ws.send(u); }
let fileEnvoi=Promise.resolve();
function envoyer(o,garde=false){ fileEnvoi=fileEnvoi.then(async()=>{
  if(ws?.readyState!==1) return;
  const iv=crypto.getRandomValues(new Uint8Array(12)), c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},cle,enc.encode(JSON.stringify({...o,de:moi}))));
  if(ws.readyState===1) paquet(garde?0x31:0x30,[...champ(sujet),...iv,...c]); }).catch(()=>{}); }
function brancher(){
  let tampon=new Uint8Array(0), file=Promise.resolve(); const w=ws=new WebSocket('wss://broker.hivemq.com:8884/mqtt','mqtt'); w.binaryType='arraybuffer';
  w.onopen=()=>paquet(0x10,[...champ('MQTT'),4,2,0,60,...champ('n'+crypto.getRandomValues(new Uint32Array(2)).join(''))]);
  w.onmessage=e=>{
    const n=new Uint8Array(e.data), t=new Uint8Array(tampon.length+n.length); t.set(tampon); t.set(n,tampon.length); tampon=t;
    for(;;){ let i=1,l=0,k=1,o; do{ if(i>=tampon.length) return; o=tampon[i++]; l+=(o&127)*k; k*=128; }while(o&128);
      if(tampon.length<i+l) return; const type=tampon[0]>>4, corps=tampon.slice(i,i+l); tampon=tampon.slice(i+l);
      if(type===2) paquet(0x82,[0,1,...champ(sujet),0]);
      if(type===9){ $('net').textContent=''; envoyer({ty:'coucou',n:pseudo,bot:robot?1:0}); if(estHote()) diffuser(); }
      if(type===3) file=file.then(()=>lire(corps.slice(2+corps[0]*256+corps[1]))).catch(()=>{}); }
  };
  w.onclose=()=>{ if(w!==ws) return; $('net').textContent='Connexion coupée, je réessaie…'; setTimeout(()=>{ if(w===ws) brancher(); },2000); };
}
setInterval(()=>{ if(ws?.readyState===1) paquet(0xC0,[]); },25000);
document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&code){ if(!estHote()) vuHote=Date.now(); if(ws?.readyState>1) brancher(); else envoyer({ty:'coucou',n:pseudo,bot:robot?1:0}); } });

/* ---------- Un joueur est l'arbitre (l'hôte) ; s'il part, le suivant le remplace ---------- */
const estHote=()=>S?.hote===moi, actifs=()=>S.ordre.filter(i=>!S.j[i].abs), vus={};
const tous=r=>actifs().every(i=>r[i]!==undefined);
function diffuser(){ if(!estHote()) return; S.v++; S.reste=S.fin?Math.max(0,S.fin-Date.now()):0; fin=S.fin; envoyer({ty:'s',s:S}); rendre(); }
function phase(p,ms){ S.p=p; S.pas++; S.duree=ms||0; S.fin=ms?Date.now()+ms:0; }
/* Même pseudo qu'un joueur déconnecté : le nouveau reprend sa place et ses points, l'ancien disparaît.
   Les pages donnent signe de vie toutes les 3 s : au-delà de 7 s de silence, l'ancien est considéré parti. */
function remplacerAncien(id){ const x=S.j[id]; if(!x||x.bot) return false; const v=S.ordre.find(i=>i!==id&&i!==moi&&i!==S.hote&&!S.j[i].bot&&norme(S.j[i].n)===norme(x.n)&&(S.j[i].abs||Date.now()-(vus[i]||0)>7000)&&Date.now()-(vus[id]||0)<7000); if(!v) return false;
  const enJeu=S.p!=='salon', engage=enJeu&&JSON.stringify([S.e,S.g]).includes(id); if(engage||enJeu&&S.p!=='bilan'&&(['imposteur','tetris','survie'].includes(S.jeu)||PILOTE[S.jeu])) return false; // trop tard pour cette partie : ce sera fait au retour au menu
  const ack=S.ack[id]; S.j[v].pts+=x.pts; S.j[v].n=x.n; S.j[v].abs=false; delete S.j[id]; delete S.ack[id]; delete S.ack[v]; S.ordre=S.ordre.filter(i=>i!==id); S=JSON.parse(JSON.stringify(S).replaceAll(JSON.stringify(v),JSON.stringify(id))); if(ack!==undefined) S.ack[id]=ack; delete vus[v]; return true; }
function ajouter(id,n){ vus[id]=Date.now(); n=String(n||'Joueur').slice(0,5000); if(!S.j[id]){ const plein=S.ordre.length>=10; S.j[id]={n,pts:0}; S.ordre.push(id); if(!remplacerAncien(id)&&plein){ delete S.j[id]; S.ordre.pop(); return; } } S.j[id].n=n; S.j[id].abs=false; }
function gagner(id,x){ if(S.j[id]) S.g[id]=(S.g[id]||0)+Math.round(x); }
function lancer(k){ if(!JEUX[k]||actifs().length<2) return; S.jeu=k; S.g={}; S.e={}; JEUX[k].init(S.e); }
function terminer(){ for(const i in S.g) if(S.j[i]) S.j[i].pts+=S.g[i]; if(S.mara) S.mara--; phase('bilan',S.mara?8000:0); }
function auHasard(){ const l=Object.keys(JEUX).filter(k=>k!==S.jeu&&!JEUX[k].long&&!(S.faits||[]).includes(k)); return l[hasard(l.length)]; }
function suivantMarathon(){ const k=auHasard(); S.faits.push(k); if(actifs().length<2){ S.mara=0; S.jeu=null; phase('salon'); } else lancer(k); }
function traiter(id,a){
  if(a.k==='lancer'){ if((S.p==='salon'||S.p==='bilan')&&!S.mara) lancer(a.j); }
  else if(a.k==='marathon'){ if((S.p==='salon'||S.p==='bilan')&&!S.mara&&actifs().length>1){ S.mara=5; S.faits=[]; for(const i of S.ordre) S.j[i].pts=0; suivantMarathon(); } }
  else if(a.k==='sansRobot'){ if(S.p==='salon'){ for(const i of S.ordre.filter(i=>S.j[i].bot)) delete S.j[i]; S.ordre=S.ordre.filter(i=>S.j[i]); } }
  else if(a.k==='code'){ const c=codePropre(a.c); if(S.p==='salon'&&c.length>=4&&c!==code) annoncer(c); }
  else if(a.k==='menu') { S.mara=0; S.jeu=null; phase('salon'); }
  else if(S.jeu&&S.p!=='bilan'&&(a.pas===S.pas||JEUX[S.jeu].libre)) JEUX[S.jeu].action(S.e,id,a);
}
function agir(a){ if(!S) return; a.pas=S.pas; if(estHote()){ traiter(moi,a); diffuser(); } else { const m={ty:'a',n:++num,a}; fileActions.push(m); envoyer(m); } }
function prendreLaMain(){ if(robot) return; S.hote=moi; S.v+=1000; S.fin=fin; for(const i of S.ordre) vus[i]=Date.now(); }
async function lire(d){
  const m=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},cle,d.slice(12)))); if(m.de===moi) return;
  if(m.ty==='s'){
    if(S&&m.s.v<=S.v&&!(m.s.v===S.v&&m.s.hote<S.hote)) return;
    const premier=!S; S=m.s; vuHote=Date.now(); fin=S.reste?Date.now()+S.reste:0; S.fin=fin; $('info').textContent='';
    fileActions=fileActions.filter(x=>x.n>(S.ack[moi]||0)); if(premier) entrerSalon(); if(!S.j[moi]) envoyer({ty:'coucou',n:pseudo,bot:robot?1:0}); rendre();
  } else if(m.ty==='coucou'){
    if(!S) return; vus[m.de]=Date.now();
    if(m.de===S.hote&&actifs().filter(i=>i!==m.de&&!S.j[i].bot)[0]===moi) prendreLaMain();
    if(estHote()){ ajouter(m.de,m.n); if(m.bot&&S.j[m.de]) S.j[m.de].bot=1; diffuser(); }
  } else if(m.ty==='va'){ if(Math.abs(Date.now()-m.t)<DUREE_VA&&m.t>derniereVa){ if(S) demenager(m.c,m.t); else if(codePropre(m.c)!==code){ derniereVa=m.t; code=codePropre(m.c); const v=ws; ws=null; await preparer(); v?.close(); entre=Date.now(); createur=false; brancher(); } } }
  else if(m.ty==='vo'||m.ty==='vs') recevoirVoix(m);
  else if(m.ty==='vu') vus[m.de]=Date.now();
  else if(m.ty==='a'){ vus[m.de]=Date.now(); if(estHote()&&S.j[m.de]&&m.n>(S.ack[m.de]||0)){ S.ack[m.de]=m.n; traiter(m.de,m.a); diffuser(); } }
  else if(m.ty==='r'&&S?.j[m.de]) [m.r,...(Array.isArray(m.l)?m.l.slice(0,30):[])].forEach((r,i)=>setTimeout(()=>voler(r,S?.j[m.de]?.n||'?'),i*25));
  else if(m.ty==='c'&&S?.j[m.de]&&typeof m.x==='string') message(S.j[m.de].n,m.x.slice(0,5000),false,m);
  else if(m.ty==='v') recevoirAuto(m);
  else if(m.ty==='t') recevoirTR(m);
  else if(m.ty==='th') toucheTR(m);
  else if(m.ty==='vh') recevoirChoc(m);
  else if(m.ty==='d') recevoirDessin(m);
  else if(m.ty==='dm'&&S?.e?.des===moi) toutRenvoyer();
  else if(m.ty==='cd') recevoirCroquis(m);
  else if(m.ty==='cdm'&&S&&(m.a===moi||estHote()&&(!S.j[m.a]||S.j[m.a].abs))) envoyerCroquis(m.k,m.a,+m.deb||0);
  else window.nbAutre?.(m); // messages des fichiers en plus (photo de profil…)
}
setInterval(()=>{ if(!estHote()) return;
  if(S.fin&&Date.now()>=S.fin&&S.jeu){ S.fin=0; if(S.p==='bilan') suivantMarathon(); else JEUX[S.jeu].fin(S.e); diffuser(); } },100);
setInterval(()=>{ if(!code) return; const t=Date.now();
  if(estHote()){ let ch=false; for(const i of [...S.ordre]) if(i!==moi){ const abs=t-(vus[i]||0)>15000; if(abs!==!!S.j[i].abs){ S.j[i].abs=abs; ch=true; } if(t-(vus[i]||0)>600000&&S.p==='salon'){ S.ordre=S.ordre.filter(x=>x!==i); delete S.j[i]; } } for(const i of [...S.ordre]) if(S.j[i]&&!S.j[i].abs) remplacerAncien(i); diffuser(); }
  else { envoyer({ty:'vu'});
    if(S&&t-vuHote>12000){ const suite=actifs().filter(i=>i!==S.hote&&!S.j[i].bot); const rang=suite.indexOf(moi); if(rang>=0&&t-vuHote>12000+rang*5000){ S.j[S.hote].abs=true; prendreLaMain(); diffuser(); } }
    if(!S&&t-entre>5000){ if(createur) nouveau(); else { envoyer({ty:'coucou',n:pseudo,bot:robot?1:0}); $('info').textContent='Je cherche le salon '+code+'… Vérifie le code, et que ton pote a bien la page ouverte.'; } } } },3000);
setInterval(()=>{ for(const m of fileActions) envoyer(m); },1500);
function nouveau(){ S={v:1,hote:moi,ordre:[],j:{},ack:{},duels:{},p:'salon',pas:0,jeu:null,e:{},g:{}}; ajouter(moi,pseudo); entrerSalon(); diffuser(); }

/* ---------- Les jeux ---------- */
const nom=i=>esc(S.j[i]?.n||'?'), place=[100,60,40,20];
const JEUX={
 dessin:{ico:'🎨',nom:'Dessine et devine',txt:'Un dessine, les autres trouvent le mot',
  init(e){ const a=actifs(); e.q=melange(a); if(a.length<4) e.q=[...e.q,...e.q]; e.i=0; e.sac=tirerNeuf('MOTS',MOTS.length,e.q.length*3); this.tour(e); },
  tour(e){ while(e.i<e.q.length&&(!S.j[e.q[e.i]]||S.j[e.q[e.i]].abs)) e.i++; if(e.i>=e.q.length) return terminer(); e.des=e.q[e.i]; e.mots=e.sac.slice(e.i*3,e.i*3+3); e.mot=null; e.r={}; e.f=[]; phase('choix',15000); },
  action(e,p,a){
   if(S.p==='choix'&&p===e.des&&e.mots.includes(a.m)){ e.mot=a.m; phase('dessin',80000); }
   else if(S.p==='dessin'&&p!==e.des&&!e.r[p]&&a.x){ const x=norme(a.x).slice(0,5000); if(x===norme(MOTS[e.mot])){ const t=Math.max(0,S.fin-Date.now())/80000; e.r[p]=Math.round(50+50*t); gagner(p,e.r[p]); gagner(e.des,40); if(actifs().every(i=>i===e.des||e.r[i])) phase('res',5000); } else if(x) e.f=[...e.f,[p,String(a.x).slice(0,30)]].slice(-6); } },
  fin(e){ if(S.p==='choix'){ e.mot=e.mots[0]; phase('dessin',80000); } else if(S.p==='dessin') phase('res',5000); else { e.i++; this.tour(e); } },
  vue(e){ const d=e.des===moi, m=e.mot!==null?MOTS[e.mot]:'';
   if(S.p==='choix') return {a:d?`<h2 class="centre">Choisis ton mot à dessiner</h2><div class="liste">${e.mots.map(i=>`<button data-a='{"m":${+i}}'>${MOTS[i]}</button>`).join('')}</div>`:`<h2 class="centre">${nom(e.des)} choisit un mot…</h2>`};
   if(S.p==='res') return {a:`<div class="carte centre"><p>Le mot était</p><h2>${m}</h2><p>${Object.keys(e.r).length?'Trouvé par '+Object.keys(e.r).map(nom).join(', '):'Personne n\'a trouvé !'}</p></div>`,c:'<canvas id="toile" width="1000" height="750"></canvas>'};
   const indice=[...m].map((c,i)=>c===' '||c==='-'?c:(i===0&&fin-Date.now()<35000)?c:'_').join('');
   return {a:d?`<div class="centre">Dessine : <span class="mot" style="letter-spacing:0">${m}</span></div>`:`<div class="centre"><p>${nom(e.des)} dessine</p><div class="mot">${indice}</div></div>`,
    c:'<canvas id="toile" width="1000" height="750"></canvas>',
    o:d?outils():e.r[moi]?`<h2 class="centre">✅ Trouvé ! +${+e.r[moi]}</h2>`:saisie('Ta réponse…'),
    f:`<p>${e.f.map(([p,x])=>`<b>${nom(p)}</b> : ${esc(x)}`).join('<br>')}</p>`}; }},
 reflexe:{ico:'⚡',nom:'Réflexe',txt:'Tape dès que ça devient vert',libre:true,
  init(e){ e.i=0; this.tour(e); }, tour(e){ e.r={}; phase('attente',1800+hasard(4000)); },
  action(e,p,a){ if(a.m!==e.i||e.r[p]!==undefined||S.p==='res') return; e.r[p]=a.ms>=90&&a.ms<3000&&S.p==='vert'?Math.round(a.ms):-1; if(S.p==='vert'&&tous(e.r)) this.res(e); },
  res(e){ Object.entries(e.r).filter(x=>x[1]>0).sort((a,b)=>a[1]-b[1]).forEach(([p],i)=>gagner(p,place[Math.min(i,3)])); phase('res',3800); },
  fin(e){ if(S.p==='attente') phase('vert',3000); else if(S.p==='vert') this.res(e); else if(++e.i<5) this.tour(e); else terminer(); },
  vue(e){ if(S.p==='res') return {a:`<div class="carte"><h2>Manche ${e.i+1} sur 5</h2>${S.ordre.filter(i=>e.r[i]!==undefined).sort((a,b)=>(e.r[a]<0?9e9:e.r[a])-(e.r[b]<0?9e9:e.r[b])).map(i=>rang(nom(i),e.r[i]<0?'trop tôt 😅':+e.r[i]+' ms')).join('')||'<p>Personne n\'a tapé !</p>'}</div>`};
   const fait=e.r[moi]!==undefined||loc.m===e.i&&loc.tap; if(S.p==='vert'&&loc.vert!==S.pas){ loc.vert=S.pas; loc.t0=0; requestAnimationFrame(()=>loc.t0=performance.now()); }
   return {a:`<button id="pad" class="${fait?'fini':S.p==='vert'?'go':''}">${fait?(loc.trop?'Trop tôt ! 😅':'Tapé ! 👌'):S.p==='vert'?'TAPE !':'Attends le vert…'}</button><p class="centre">Manche ${e.i+1} sur 5</p>`}; }},
 quiz:{ico:'🧠',nom:'Quiz éclair',txt:'10 questions, le plus rapide gagne plus',
  init(e){ e.q=tirerNeuf('QUIZ',QUIZ.length,10); e.i=0; this.tour(e); }, tour(e){ e.r={}; e.o=melange([1,2,3,4]); phase('q',15000); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!e.o.includes(a.c)) return; e.r[p]=a.c; if(a.c===1) gagner(p,60+40*Math.max(0,S.fin-Date.now())/15000); if(tous(e.r)) phase('rep',4000); },
  fin(e){ if(S.p==='q') phase('rep',4000); else if(++e.i<10) this.tour(e); else terminer(); },
  vue(e){ const q=QUIZ[e.q[e.i]], r=S.p==='rep', mien=e.r[moi]??loc[S.pas];
   return {t:`<p>Question ${e.i+1} sur 10</p><h2>${esc(q[0])}</h2>`,c:`<div class="choix">${e.o.map(c=>`<button data-a='{"c":${+c}}' ${r||mien!==undefined?'disabled style="opacity:1"':''} class="${r?(c===1?'bon':mien===c?'faux':''):mien===c?'sel':''}">${esc(q[c])}${r?'<br><small>'+S.ordre.filter(i=>e.r[i]===c).map(nom).join(', ')+'</small>':''}</button>`).join('')}</div>`,d:r?'':`<p class="centre">${Object.keys(e.r).length} réponse(s) sur ${actifs().length}</p>`}; }},
 p4:{ico:'🔴',nom:'Puissance 4',txt:'Duel : aligne 4 pions',
  init(e){ e.d=melange(actifs()).sort((a,b)=>(S.duels[a]||0)-(S.duels[b]||0)).slice(0,2); for(const i of e.d) S.duels[i]=(S.duels[i]||0)+1; e.c=Array(42).fill(0); e.t=0; e.der=-1; phase('tour',30000); },
  poser(e,col){ let l=5; while(l>=0&&e.c[l*7+col]) l--; if(l<0) return; const v=e.t+1; e.c[l*7+col]=v; e.der=l*7+col;
   const c=(a,b)=>a>=0&&a<6&&b>=0&&b<7&&e.c[a*7+b]===v; const gagne=[[0,1],[1,0],[1,1],[1,-1]].some(([y,x])=>{ let n=1; for(const s of [1,-1]) for(let k=1;c(l+y*k*s,col+x*k*s);k++) n++; return n>=4; });
   if(gagne){ e.g=e.t; gagner(e.d[e.t],150); gagner(e.d[1-e.t],30); phase('res',4500); } else if(e.c.every(Boolean)){ e.g=-1; e.d.forEach(i=>gagner(i,70)); phase('res',4500); } else { e.t=1-e.t; phase('tour',30000); } },
  action(e,p,a){ if(S.p==='tour'&&p===e.d[e.t]&&a.c>=0&&a.c<7&&Number.isInteger(a.c)) this.poser(e,a.c); },
  fin(e){ if(S.p==='res') terminer(); else this.poser(e,melange([0,1,2,3,4,5,6]).find(c=>!e.c[c])); },
  vue(e){ return {a:`<h2 class="centre">${S.p==='res'?(e.g<0?'Match nul !':`🏆 ${nom(e.d[e.g])} gagne !`):`${e.t?'🔴':'🟡'} ${e.d[e.t]===moi?'À toi de jouer !':'Au tour de '+nom(e.d[e.t])}`}</h2><p class="centre">🟡 ${nom(e.d[0])} contre 🔴 ${nom(e.d[1])}</p>`,b:`<div class="p4">${e.c.map((v,i)=>`<button data-a='{"c":${i%7}}' aria-label="Colonne ${i%7+1}" class="p${+v} ${i===e.der?'der':''}"></button>`).join('')}</div>`}; }},
 paires:{ico:'🃏',nom:'Paires',txt:'Retrouve les images identiques',
  init(e){ e.c=melange([...tirerNeuf('IMAGES',IMAGES.length,10)].flatMap(x=>[x,x])); e.pris=[]; e.o=[]; e.q=melange(actifs()); e.t=0; phase('tour',20000); },
  suivant(e){ e.o=[]; for(let k=0;k<e.q.length;k++){ e.t=(e.t+1)%e.q.length; if(S.j[e.q[e.t]]&&!S.j[e.q[e.t]].abs) break; } phase('tour',20000); },
  action(e,p,a){ if(S.p!=='tour'||p!==e.q[e.t]||!(a.c>=0&&a.c<20)||e.pris.includes(a.c)||e.o.includes(a.c)) return; e.o.push(a.c);
   if(e.o.length===1) return phase('tour',20000); if(e.c[e.o[0]]===e.c[e.o[1]]){ e.pris.push(...e.o); e.o=[]; gagner(p,30); if(e.pris.length===20) phase('res',2500); else phase('tour',20000); } else phase('montre',1500); },
  fin(e){ if(S.p==='res') terminer(); else this.suivant(e); },
  vue(e){ return {a:`<h2 class="centre">${S.p==='res'?'Toutes trouvées !':e.q[e.t]===moi?'À toi !':'Au tour de '+nom(e.q[e.t])}</h2><p class="centre">${e.q.map(i=>nom(i)+' : '+(S.g[i]||0)/30).join(' · ')}</p>`,b:`<div class="mem">${e.c.map((x,i)=>{ const v=e.pris.includes(i)||e.o.includes(i); return `<button data-a='{"c":${i}}' aria-label="Carte ${i+1}" class="${e.pris.includes(i)?'pris':v?'ouv':''}">${v?IMAGES[x]:''}</button>`; }).join('')}</div>`}; }},
 pfc:{ico:'✂️',nom:'Pierre feuille ciseaux',txt:'5 manches, tout le monde ensemble',
  init(e){ e.i=0; this.tour(e); }, tour(e){ e.r={}; phase('choix',10000); },
  action(e,p,a){ if(S.p==='choix'&&e.r[p]===undefined&&[0,1,2].includes(a.c)){ e.r[p]=a.c; if(tous(e.r)) this.res(e); } },
  res(e){ for(const i of actifs()) e.r[i]??=hasard(3); e.v={}; for(const a in e.r) for(const b in e.r) if((e.r[a]-e.r[b]+3)%3===1){ e.v[a]=(e.v[a]||0)+1; gagner(a,40); } phase('res',3500); },
  fin(e){ if(S.p==='choix') this.res(e); else if(++e.i<5) this.tour(e); else terminer(); },
  vue(e){ const s=['✊','✋','✌️'], mien=e.r[moi]??loc[S.pas]; return S.p==='res'?{a:`<div class="carte"><h2>Manche ${e.i+1} sur 5</h2>${S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(`<span style="font-size:2rem">${s[e.r[i]]}</span> ${nom(i)}`,e.v[i]?'🏆 +'+e.v[i]*40:'')).join('')}</div>`}:
   {a:`<h2 class="centre">Manche ${e.i+1} sur 5 : choisis !</h2><div class="choix" style="grid-template-columns:repeat(3,1fr)">${s.map((x,i)=>`<button data-a='{"c":${i}}' class="gros ${mien===i?'sel':''}" aria-label="${['Pierre','Feuille','Ciseaux'][i]}">${x}</button>`).join('')}</div><p class="centre">${Object.keys(e.r).length} sur ${actifs().length} ont choisi</p>`}; }},
 calcul:{ico:'🧮',nom:'Calcul turbo',txt:'40 secondes, un max de réponses',
  init(e){ e.g=1+hasard(1e9); e.s={}; phase('go',40000); }, action(e,p,a){ if(S.p==='go'&&a.s>(e.s[p]||0)&&a.s<200) e.s[p]=Math.round(a.s); },
  fin(e){ if(S.p==='go') return phase('res',1500); for(const p in e.s) gagner(p,e.s[p]*10); terminer(); },
  vue(e){ if(S.p==='res') return {a:'<h2 class="centre">Stop ! ✋</h2>'}; if(loc.cg!==e.g){ loc.cg=e.g; loc.n=0; loc.s=0; loc.bloc=0; } const q=calcul(e.g+loc.n*7919), b=Date.now()<loc.bloc;
   return {a:`<div class="gros centre">${q.t}</div><div class="choix">${q.c.map(x=>`<button data-k="${x}" ${b?'disabled':''} style="font-size:1.6rem">${x}</button>`).join('')}</div><p class="centre">${b?'Raté ! Petite pause…':'Bonnes réponses : '+loc.s}</p>`,s:`<div class="carte">${S.ordre.map(i=>rang(nom(i),i===moi?loc.s:+(e.s[i]||0))).join('')}</div>`}; }},
 frappe:{ico:'⌨️',nom:'Course de frappe',txt:'Recopie la phrase le plus vite',
  init(e){ e.q=tirerNeuf('PHRASES',PHRASES.length,3); e.i=0; this.tour(e); }, tour(e){ e.r={}; e.a={}; phase('go',50000); },
  action(e,p,a){ if(S.p!=='go') return; if(a.ms>0&&!e.r[p]){ e.r[p]=Math.round(a.ms); e.a[p]=100; if(tous(e.r)) this.res(e); } else if(a.av>(e.a[p]||0)&&a.av<100) e.a[p]=Math.round(a.av); },
  res(e){ Object.entries(e.r).sort((a,b)=>a[1]-b[1]).forEach(([p],i)=>gagner(p,place[Math.min(i,3)])); phase('res',4000); },
  fin(e){ if(S.p==='go') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const ph=PHRASES[e.q[e.i]]; if(S.p==='res') return {a:`<div class="carte"><h2>Phrase ${e.i+1} sur 3</h2>${S.ordre.map(i=>rang(nom(i),e.r[i]?(e.r[i]/1000).toFixed(1).replace('.',',')+' s':'pas fini')).join('')}</div>`};
   if(loc.fp!==S.pas){ loc.fp=S.pas; loc.ft=performance.now(); loc.fx=''; loc.fa=0; } const n=juste(loc.fx,ph);
   return {a:`<p>Phrase ${e.i+1} sur 3 (accents et majuscules pas obligatoires)</p><div class="phrase carte"><b>${esc(ph.slice(0,n))}</b>${n<loc.fx.length?`<u>${esc(ph.slice(n,n+1))}</u>`+esc(ph.slice(n+1)):esc(ph.slice(n))}</div>`,b:e.r[moi]||loc.ok===S.pas?'<h2 class="centre">✅ Fini !</h2>':'<input id="frappe" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Écris ici…" aria-label="Recopie la phrase">',c:S.ordre.map(i=>`<p>${nom(i)}</p><div class="barre"><i style="width:${+(e.a[i]||0)}%;background:var(--v)"></i></div>`).join('')}; }},
 prefere:{ico:'🤔',nom:'Tu préfères ?',txt:'8 choix : pensez-vous pareil ?',
  init(e){ e.q=tirerNeuf('PREF',PREF.length,8); e.i=0; e.m=0; this.tour(e); }, tour(e){ e.r={}; phase('q',25000); },
  action(e,p,a){ if(S.p==='q'&&e.r[p]===undefined){ const x=a.c===0||a.c===1?a.c:propre(a.x,60); if(!x&&x!==0) return; e.r[p]=x; if(tous(e.r)) this.res(e); } },
  res(e){ for(const p in e.r) if(Object.keys(e.r).some(q=>q!==p&&e.r[q]===e.r[p])) gagner(p,20); const v=Object.values(e.r); if(v.length>1&&v.every(x=>x===v[0])) e.m++; phase('res',5000); },
  fin(e){ if(S.p==='q') this.res(e); else if(++e.i<8) this.tour(e); else terminer(); },
  vue(e){ const q=PREF[e.q[e.i]], r=S.p==='res', mien=e.r[moi]??loc[S.pas]; return {t:`<p>${e.i+1} sur 8 · tous d'accord : ${+e.m} fois</p><h2>Tu préfères…</h2>`,c:`<div class="choix">${q.map((x,i)=>`<button data-a='{"c":${i}}' style="min-height:130px" class="${mien===i?'sel':''}">${esc(x)}${r?'<br><br>'+(S.ordre.filter(p=>e.r[p]===i).map(nom).join(', ')||'personne'):''}</button>`).join('')}</div>`,d:r?S.ordre.filter(p=>typeof e.r[p]==='string').map(p=>rang(nom(p),'✍️ '+esc(e.r[p]))).join(''):`<p class="centre">${Object.keys(e.r).length} sur ${actifs().length} ont choisi</p>`,...(r||mien!==undefined?{}:{o:autre('Ni l’un ni l’autre ? Écris…')})}; }},
 emojis:{ico:'🍿',nom:'Devine en emojis',txt:'Films, dessins animés et jeux vidéo',
  init(e){ e.q=tirerNeuf('EMO',EMO.length,8); e.i=0; this.tour(e); }, tour(e){ e.r={}; e.f=[]; phase('q',30000); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]||!a.x) return; if(EMO[e.q[e.i]].slice(1).some(m=>norme(m)===norme(a.x))){ e.r[p]=Math.round(50+50*Math.max(0,S.fin-Date.now())/30000); gagner(p,e.r[p]); if(tous(e.r)) phase('res',3500); } else e.f=[...e.f,[p,String(a.x).slice(0,30)]].slice(-5); },
  fin(e){ if(S.p==='q') phase('res',3500); else if(++e.i<8) this.tour(e); else terminer(); },
  vue(e){ const q=EMO[e.q[e.i]]; return {a:`<p class="centre">${e.i+1} sur 8</p><div class="gros centre">${q[0]}</div>`,b:S.p==='res'?`<h2 class="centre">${esc(q[1][0].toUpperCase()+q[1].slice(1))}</h2><p class="centre">${Object.keys(e.r).map(i=>nom(i)+' +'+e.r[i]).join(' · ')||'Personne n\'a trouvé !'}</p>`:e.r[moi]?`<h2 class="centre">✅ Trouvé ! +${+e.r[moi]}</h2>`:saisie('C\'est quoi ?'),f:S.p==='res'?'':`<p>${e.f.map(([p,x])=>`<b>${nom(p)}</b> : ${esc(x)}`).join('<br>')}</p>`}; }}
};
function calcul(g){ const r=()=>(g=(g*48271)%2147483647)/2147483647; r();r(); const k=Math.floor(r()*3); let a,b,v,t; if(k===0){ a=5+Math.floor(r()*45); b=5+Math.floor(r()*45); v=a+b; t=a+' + '+b; } else if(k===1){ a=20+Math.floor(r()*60); b=3+Math.floor(r()*16); v=a-b; t=a+' − '+b; } else { a=2+Math.floor(r()*9); b=2+Math.floor(r()*9); v=a*b; t=a+' × '+b; }
  const c=new Set([v]); while(c.size<4){ const x=v+Math.floor(r()*21)-10; if(x>=0) c.add(x); } return {t,v,c:[...c].sort((x,y)=>x-y)}; }
const lettre=c=>c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’`]/g,"'");
function juste(x,ph){ let n=0; while(n<x.length&&n<ph.length&&lettre(x[n])===lettre(ph[n])) n++; return n; }
const outils=()=>`<div class="outils">${COUL.map((c,i)=>`<button data-c="${i}" class="${i===pinceau.c?'on':''}" style="background:${c}" aria-label="Couleur ${i+1}">${i===COUL.length-1?'🧽':''}</button>`).join('')}${TAILLES.map((t,i)=>`<button data-t="${i}" class="${i===pinceau.t?'on':''}" aria-label="Taille ${i+1}" style="font-size:${10+i*8}px">●</button>`).join('')}<button data-u="1" aria-label="Annuler">↩️</button><button data-u="0" aria-label="Tout effacer">🗑️</button></div>`;
const rang=(a,b)=>`<div class="rang"><span>${a}</span><b>${b}</b></div>`;
const saisie=(t,max=30,mode='text')=>`<form class="ligne" data-f="1"><input id="rep" inputmode="${mode}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="${t}" aria-label="${t}"><button class="pri">OK</button></form>`;

/* ---------- Affichage : seules les parties qui changent sont refaites ---------- */
let loc={}, ancien={};
const NEUFS='cuberun tourcube tombepas sumocube couleurfatale labybouge cachecube minimonde pavillon couvrefeu a1fusee a2drapeaux a3synonymes a4corde a5feux a6kim a7jumeaux a8majorite a9des b0dico b1panier b2hex b3pouilleux b4yam b5long b6defile b7devinette b8scellee b9aigu c0cris trous texto thermo compat mytho des rencard flag capcap drague bombe survie tetris bac imposteur rupture swipe telepa courrier surnom regard excuse pub legende clash suite acro mouton cachette coffre secret mines allumettes reversi carres cinq awale cochon dilemme vraifaux capitales ortho proverbes couleurs foule intrus logique grand anagramme chiffres pileface ordre mitraille taupe'.split(' ');
/* Le menu, par rayons (les piquants d'abord, demandé). Un jeu oublié ici se range tout seul dans « Et aussi ». */
const RAYONS=[['🌶️','Piquants','trous rupture swipe telepa courrier surnom regard rencard compat texto thermo mytho des flag capcap drague quide jamais gage connais grill defi perso mensonge prefere'],['🏚️','Gros jeux','couvrefeu pavillon'],['🧊','Jeux en cubes 3D','cuberun tourcube tombepas sumocube couleurfatale labybouge cachecube minimonde'],['🔬', 'Sciences et nature', 'a1fusee a1bestiole a1planetes a1poids a1indices a1chaine a1corps a1frise a1element a1encadre a1cri a1savant a1regne a1adn a1zone a1mise a1memoire a1unique a1orbite a1corde'],['🗺️', 'Géo et histoire', 'a2drapeaux a2peuple a2carte a2depts a2anachro a2avantapres a2frise a2chrono a2date a2lettres a2monuments a2pari a2enchere a2expedition a2memoire a2boussole a2voisins a2atlas a2bluff a2continent'],['📚', 'Mots et langues', 'a3synonymes a3contraires a3homophones a3fauxamis a3accords a3idioms a3dictee a3motsrares a3pendu a3devine a3expressions a3duelconj a3jolimot a3traduc a3enchere a3memoire a3alpha a3genre a3paires a3phrase'],['🧮', 'Maths et logique', 'a4corde a4cible a4sudoku a4fraction a4parite a4fugitif a4trous a4pari a4somme a4bzz a4heure a4soldes a4balance a4intrus a4chasse a4pyramide a4tiers a4chaine a4menteur a4range'],['⚡', 'Réflexes', 'a5feux a5jongle a5equilibre a5fond a5metronome a5tri a5attrape a5bip a5cameleon a5fleches a5esquive a5lache a5tir a5dernier a5enchere a5chaine a5clac a5chaises a5corde a5chapeaux'],['🧠', 'Mémoire', 'a6kim a6place a6scene a6defile a6ascenseur a6phrase a6caisse a6ordre a6chemin a6miroir a6eclair a6quiadit a6prix a6invites a6pari a6change a6sac a6relais a6pinceau a6dejavu'],['👀', 'Observation', 'a7jumeaux a7difference a7formes a7ombre a7miroir a7dominante a7absente a7fils a7kim a7ouetait a7horloge a7zoom a7rotation a7symetrie a7dejavu a7nuances a7espion a7temoin a7pari a7collectif'],['🎉', 'Soirée', 'a8majorite a8podium a8cadeau a8auteur a8sondage a8pouvoir a8tournoi a8complot a8binome a8unisson a8tier a8quisuis a8mime a8pari a8scenario a8smoothie a8compliment a8malaise a8proces a8temoin'],['🕵️', 'Bluff et déduction', 'a9des a9traitre a9encheres a9fauxindice a9gardien a9coupable a9enquete a9poker a9alibi a9poings a9milieu a9temoin a9portrait a9unique a9saboteur a9code a9contrebande a9balance a9bourse a9auteur'],['✍️', 'Créativité', 'b0dico b0cadavre b0quatre b0rimes b0titre b0emoconte b0critique b0lipo b0enchere b0futur b0auteur b0motamot b0ring b0pancarte b0bapteme b0poeme b0surenchere b0valise b0motcache b0conf'],['🎯', 'Adresse', 'b1panier b1equilibre b1slalom b1tir b1pile b1bille b1fruits b1crepe b1peche b1rythme b1arc b1tondeuse b1verre b1grotte b1roue b1trace b1bulles b1gardien b1palet b1briques'],['♟️', 'Plateau', 'b2hex b2dames b2quatre b2vie b2terr b2course b2sauts b2loup b2aimant b2ile b2domino b2tenaille b2moulin b2glisse b2quinze b2chomp b2maree b2ultime b2piles b2guerriers'],['🃏', 'Cartes', 'b3pouilleux b3familles b3flash b3enchere b3suite b3precipice b3portes b3sanscoeur b3contrat b3doublon b3tri b3total b3patience b3coupe b3razzia b3front b3brulant b3compte b3mystere b3carre'],['🎲', 'Dés et hasard', 'b4yam b4421 b4course b4poker b4marche b4quitte b4roulette b4combi b4somme b4criee b4reserve b4elimine b4coop b4loto b4unique b4compteur b4pipe b4double b4grille b4cinqmille'],['🔤', 'Lettres', 'b5long b5cher b5enchere b5pendu b5fantome b5escalier b5interdit b5meles b5defin b5relais b5vraimot b5carre b5avant b5sons b5envers b5flash b5syll b5contr b5invente b5pioche'],['⌨️', 'Frappe', 'b6defile b6envers b6relais b6lettres b6sansfaute b6rallonge b6emomots b6aveugle b6code b6chaine b6clavfou b6degaine b6voyelles b6enchere b6flash b6casse b6tri b6mains b6texto b6dernier'],['🧩', 'Énigmes', 'b7devinette b7expr b7charade b7quisuis b7balance b7signes b7cadenas b7fleches b7menteurs b7equipe b7suite b7tordu b7piece b7suspect b7pyramide b7ages b7codes b7mise b7syllo b7bluff'],['💰', 'Stratégie', 'b8scellee b8hollande b8valise b8criee b8touspaient b8gateau b8bourse b8cagnotte b8tribut b8budget b8filon b8prix b8bulle b8butin b8negoce b8blotto b8lac b8lotissement b8ultimatum b8plage'],['🎵', 'Musique et sons', 'b9aigu b9bips b9long b9accord b9instru b9fantome b9rythme b9monte b9faussenote b9oreille b9beat b9piste b9accordeur b9bouchee b9pari b9orchestre b9combien b9gamme b9chaine b9chaises'],['🧸', 'Famille', 'c0cris c0daccord c0repas c0metiers c0saisons c0train c0escargots c0sac c0valise c0tri c0jardin c0coloriage c0taille c0tour c0balade c0soleil c0peche c0ballon c0roi c0loto'],['🎮','En direct','survie voitures combat dino course tetris pong hockey sumo toupies serpents epee'],['🧠','Mots et cerveau','bombe bac quiz vraifaux capitales ortho proverbes logique grand emojis mot anagramme combien coffre secret calcul frappe'],['🎨','Dessin, bluff et délires','dessin concours imposteur excuse pub legende clash suite acro mouton cachette dilemme'],['🃏','Cartes','huit menteur bataille mise vingtun plusmoins'],['♟️','Plateau et adresse','p4 morpion echecs reversi cinq carres awale naval mines allumettes cochon pileface paires billard golf penalty'],['⚡','Réflexes','reflexe cibles taupe mitraille ordre couleurs intrus foule chrono simon chiffres pfc']].map(([i,n,l])=>[i,n,l.split(' ')]);
const carteJeu=(k,seul)=>{ const j=JEUX[k]; return `<button data-j="${k}" ${seul?'disabled':''}><i>${j.ico}</i><span>${j.nom}${NEUFS.includes(k)?' <em>nouveau</em>':''}<small>${j.txt}</small></span></button>`; };
function vueMenu(){ const seul=actifs().length<2, reste=Object.keys(JEUX).filter(k=>!RAYONS.some(r=>r[2].includes(k))), rayons=[...RAYONS,['✨','Et aussi',reste]].map(([i,n,l])=>[i,n,l.filter(k=>JEUX[k])]).filter(r=>r[2].length);
 return {a:seul?`<div class="carte centre invite"><div><h2>Invite quelqu'un pour commencer</h2><p>Envoie le lien, ou donne ce code :</p></div><div class="gros">${esc(code)}</div><button class="pri" data-bo="1">🤖 Jouer contre le robot</button></div>`:'<h2>On joue à quoi ?</h2>'+(pageRobot?'<button class="large" data-bo="0">🤖 Renvoyer le robot</button>':actifs().length===2&&!robotLa()?'<button class="large" data-bo="1">🤖 Ajouter le robot pour être 3</button>':''),
  b:`${seul?'':'<div class="liste vite"><button data-h="1" class="pri"><i>🎲</i><span>Au hasard</span></button><button data-z="1"><i>🏆</i><span>Marathon<small>5 jeux surprise à la suite, points remis à zéro</small></span></button></div>'}<nav class="rayons" aria-label="Catégories">${rayons.map(([i,n],x)=>`<button data-ray="${x}">${i} ${n}</button>`).join('')}</nav>${rayons.map(([i,n,l],x)=>`<h3 id="ray${x}">${i} ${n} <small>${l.length}</small></h3><div class="liste">${l.map(k=>carteJeu(k,seul)).join('')}</div>`).join('')}`}; }
document.addEventListener('click',e=>{ const b=e.target.closest?.('[data-ray]'); if(b) $('ray'+b.dataset.ray)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}); });
function vueBilan(){ const t=S.ordre.filter(i=>S.g[i]).sort((a,b)=>S.g[b]-S.g[a]); return {a:`<div class="carte"><h2>${JEUX[S.jeu].ico} ${t.length?(S.g[t[0]]===S.g[t[1]]?'Égalité !':'🏆 '+nom(t[0])+' gagne !'):'Zéro partout !'}</h2>${S.ordre.map(i=>rang(nom(i),'+'+(+S.g[i]||0))).join('')}</div>`,b:S.mara?`<h2 class="centre">Encore ${+S.mara} jeu(x), ça repart tout de suite…</h2>`:`<div class="choix"><button data-j="${S.jeu}">🔁 Rejouer</button><button data-h="1" class="pri">🎲 Au hasard</button></div>`}; }
function rendre(){
  if(!S) return; if(loc.m!==S.e.i||loc.jeu!==S.jeu){ loc.m=S.e.i; loc.jeu=S.jeu; loc.tap=loc.trop=false; }
  const jh=S.ordre.map(i=>`<span class="jo ${S.j[i].abs?'abs':''} ${i===moi?'moi':''}">${nom(i)} <b>${+S.j[i].pts}</b></span>`).join(''); if($('joueurs').innerHTML0!==jh) $('joueurs').innerHTML=$('joueurs').innerHTML0=jh; $('regl').hidden=S.p!=='salon'; $('ch-code').textContent='✏️ Code : '+code;
  $('menu').hidden=S.p==='salon'; document.body.classList.toggle('large-menu',S.p==='salon');
  const v=S.p==='salon'?vueMenu():S.p==='bilan'?vueBilan():JEUX[S.jeu].vue(S.e);
  if(S.duree>4500&&S.jeu&&S.p!=='attente') v.z=`<div class="barre"><i id="temps"></i></div>`;
  const sc=$('scene'); for(const k in ancien) if(!(k in v)){ $('z-'+k)?.remove(); delete ancien[k]; }
  let avant=null; for(const k in v){ let d=$('z-'+k); if(!d){ d=document.createElement('section'); d.id='z-'+k; } if(avant?avant.nextSibling!==d:sc.firstChild!==d) avant?avant.after(d):sc.prepend(d);
    if(ancien[k]!==v[k]){ d.innerHTML=ancien[k]=v[k]; if(k==='c'&&v[k].startsWith('<canvas')) preparerToile(); const c=d.querySelector('input:not(.autre)'); if(c&&!robot&&matchMedia('(pointer:fine)').matches) c.focus(); } avant=d; }
  peindre();
  if($('temps')) $('temps').style.width=Math.max(0,Math.min(100,(fin-Date.now())/S.duree*100))+'%';
}
setInterval(()=>{ if(S&&!$('salon').hidden) rendre(); },250);
function voler(r,n){ if(!REACS.includes(r)) return; const d=document.createElement('div'); d.className='vol'; d.style.left=10+hasard(70)+'%'; d.innerHTML=r+`<small>${esc(n)}</small>`; document.body.append(d); setTimeout(()=>d.remove(),2400); const l=document.getElementsByClassName('vol'); if(l.length>90) l[0].remove(); }
// Émojis sans limite : le premier part tout de suite, les suivants sont groupés toutes les 120 ms pour ne pas noyer la connexion
let rafale=null; function partirEmo(r){ voler(r,'toi'); if(rafale){ if(rafale.length<30) rafale.push(r); return; } envoyer({ty:'r',r}); rafale=[]; setTimeout(function vider(){ const l=rafale; if(!l.length||!S){ rafale=null; return; } rafale=[]; envoyer({ty:'r',r:l[0],l:l.slice(1)}); setTimeout(vider,120); },120); }

/* ---------- Dessin ---------- */
const COUL=['#111111','#e63946','#f4a261','#ffd60a','#2a9d5c','#2b7fff','#9b5de5','#8d5a35','#ffffff'], TAILLES=[6,14,34];
let pinceau={c:0,t:1}, D={pas:-1,gen:0,p:[]}, envoye=0, trace=false, demande=0;
// Un point = [x, y, couleur, taille, début de trait]
const pasDessin=()=>S.p==='res'?S.pas-1:S.pas;
function garder(){ if(D.pas!==pasDessin()){ D={pas:pasDessin(),gen:0,p:[]}; envoye=0; trace=false; } }
function tracer(x,de,l=D.p){ for(let i=de;i<l.length;i++){ const [a,b,c,t,n]=l[i], q=n?[a,b]:l[i-1]||[a,b]; x.strokeStyle=COUL[c]||'#111'; x.lineWidth=TAILLES[t]||14; x.lineCap='round'; x.beginPath(); x.moveTo(q[0],q[1]); x.lineTo(a+.01,b); x.stroke(); } }
function toutTracer(){ const t=$('toile'); if(!t) return; const x=t.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,1000,750); tracer(x,0); }
function point(e,n){ const t=$('toile'), r=t.getBoundingClientRect(), b=v=>Math.round(v); D.p.push([b((e.clientX-r.left)/r.width*1000),b((e.clientY-r.top)/r.height*750),pinceau.c,pinceau.t,n?1:0]); tracer(t.getContext('2d'),D.p.length-1); }
function preparerToile(){ garder(); toutTracer(); const t=$('toile'), ok=()=>S.p==='dessin'&&S.e.des===moi&&D.p.length<9000||S.p==='croque'&&!S.e.ok[moi]&&D.p.length<5000;
  t.onpointerdown=e=>{ if(!ok()) return; e.preventDefault(); garder(); try{ t.setPointerCapture(e.pointerId); }catch{} trace=e.pointerId; point(e,true); };
  t.onpointermove=e=>{ if(trace!==e.pointerId||!ok()) return; const l=e.getCoalescedEvents?.().filter((_,i,a)=>i===a.length-1||i%3===0)||[]; for(const c of l.length?l:[e]) point(c); };
  t.onpointerup=t.onpointercancel=()=>trace=false; }
function morceau(){ do{ const s=D.p.slice(envoye,envoye+250); envoyer({ty:'d',pas:D.pas,gen:D.gen,deb:envoye,s}); envoye+=s.length; }while(envoye<D.p.length); }
function toutRenvoyer(){ if(S.p!=='dessin') return; envoye=0; morceau(); }
let top0=0; setInterval(()=>{ if(S?.p!=='dessin'||S.e.des!==moi) return; garder(); if(envoye<D.p.length||Date.now()-top0>2000){ top0=Date.now(); morceau(); } },90);
function recevoirDessin(m){ if(S?.jeu!=='dessin'||!Array.isArray(m.s)||m.pas<D.pas) return; if(m.pas!==D.pas||m.gen>D.gen){ D={pas:m.pas,gen:m.gen,p:[]}; toutTracer(); } if(m.gen<D.gen) return;
  if(m.deb>D.p.length){ if(Date.now()-demande>1000){ demande=Date.now(); envoyer({ty:'dm'}); } return; }
  const n=D.p.length, s=m.s.slice(n-m.deb).map(p=>p.map(Number)); D.p.push(...s); const t=$('toile'); if(t&&s.length) tracer(t.getContext('2d'),n); }

/* ---------- Discussion ---------- */
let nonlus=0, minApercu;
function chat(o){ $('chat').hidden=!o; if(o){ nonlus=0; $('nonlus').hidden=$('apercu').hidden=true; $('fil').scrollTop=1e9; $('texte').focus(); } else $('texte').blur(); }
function message(n,x,mien,o){ $('vide')?.remove(); const d=document.createElement('div'); d.className='bul'+(mien?' moi':''); if(!mien){ const s=document.createElement('small'); s.textContent=n; d.append(s); } d.append(x); if(o&&window.nbMedia) nbMedia(d,o); $('fil').append(d); while($('fil').children.length>150) $('fil').firstChild.remove(); $('fil').scrollTop=1e9;
  if(!mien&&$('chat').hidden){ $('nonlus').textContent=++nonlus; $('nonlus').hidden=false; $('apercu').textContent='💬 '+n+' : '+(x||(o?.img?'🖼️ image':o?.st?o.st:'')); $('apercu').hidden=false; clearTimeout(minApercu); minApercu=setTimeout(()=>$('apercu').hidden=true,5000); } }
$('fermer').onclick=()=>chat(false); $('parler').onclick=()=>chat($('chat').hidden); $('apercu').onclick=()=>chat(true); document.addEventListener('keydown',e=>{ if(e.key==='Escape') chat(false); });
$('ecrire').onsubmit=e=>{ e.preventDefault(); const x=$('texte').value.trim(); if(!x) return; if(ws?.readyState!==1){ $('texte').placeholder='Pas de connexion, réessaie…'; return; } $('texte').value=''; message('',x,true); envoyer({ty:'c',x}); $('texte').focus(); };

/* ---------- Boutons ---------- */
document.addEventListener('pointerdown',e=>{ if(e.target.id!=='pad'||loc.tap||S.e.r[moi]!==undefined) return; loc.tap=true; const vert=S.p==='vert'&&loc.t0; loc.trop=!vert; agir({m:S.e.i,ms:vert?performance.now()-loc.t0:-1}); rendre(); });
$('scene').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||b.disabled) return; const d=b.dataset;
  if(d.bo){ d.bo==='1'?robotVient():robotPart(); b.disabled=true; if(d.bo==='1') b.textContent='🤖 Il arrive…'; return; } if(d.x) return JEUX[S.jeu].local(d.x); if(d.z) return agir({k:'marathon'});
  if(d.j) agir({k:'lancer',j:d.j}); else if(d.h){ const l=Object.keys(JEUX).filter(k=>k!==S.jeu); agir({k:'lancer',j:l[hasard(l.length)]}); }
  else if(d.a){ const a=JSON.parse(d.a); if(['quiz','pfc','prefere'].includes(S.jeu)){ if(loc[S.pas]!==undefined) return; loc[S.pas]=a.c; } agir(a); rendre(); }
  else if(d.k){ const q=calcul(S.e.g+loc.n*7919); if(+d.k===q.v){ loc.s++; agir({s:loc.s}); } else loc.bloc=Date.now()+1000; loc.n++; rendre(); }
  else if(d.c){ pinceau.c=+d.c; rendre(); } else if(d.t){ pinceau.t=+d.t; rendre(); }
  else if(d.u){ garder(); if(d.u==='1'){ let i=D.p.length-1; while(i>0&&!D.p[i][4]) i--; D.p.length=Math.max(0,i); } else D.p=[]; D.gen++; toutTracer(); toutRenvoyer(); } });
$('scene').addEventListener('submit',e=>{ e.preventDefault(); if(e.target.dataset.f==='3') return agir({v:[...e.target.querySelectorAll('input')].map(i=>i.value.trim())}); const c=$('rep'), x=c.value.trim(); if(x) agir({x}); c.value=''; c.focus(); });
$('scene').addEventListener('input',e=>{ if(e.target.id!=='frappe') return; const ph=PHRASES[S.e.q[S.e.i]]; let x=e.target.value; if(x.length-loc.fx.length>15) x=e.target.value=loc.fx; loc.fx=x; const n=juste(x,ph), av=Math.floor(n/ph.length*5)*20;
  if(n===ph.length){ loc.ok=S.pas; agir({ms:performance.now()-loc.ft}); } else if(av>loc.fa){ loc.fa=av; agir({av}); } rendre(); });
let dix=REACS.slice(0,10), iDix=-1; // les 10 émojis de la barre, choisis par chacun et gardés sur son appareil
try{ const g=JSON.parse(localStorage.getItem('nb-dix')); if(Array.isArray(g)&&g.length===10&&new Set(g).size===10&&g.every(r=>REACS.includes(r))) dix=g; }catch{}
$('grille').innerHTML=REACS.map(r=>`<button>${r}</button>`).join('');
function barreEmo(){ $('dix').innerHTML=dix.map((r,i)=>`<button${i===iDix?' class="ici"':''}>${r}</button>`).join(''); $('regler').textContent=iDix<0?'✏️ Choisir mes 10':'✅ C’est bon'; $('aide').textContent=iDix<0?matchMedia('(pointer:fine)').matches?'Clique, ou touches 1 à 0 du clavier':'Touche un émoji pour l’envoyer':'Touche une case en bas, puis son nouvel émoji'; for(const b of $('grille').children) b.classList.toggle('pris',iDix>=0&&dix.includes(b.textContent)); }
$('plus').onclick=()=>{ const o=$('emojis').hidden; $('emojis').hidden=!o; $('plus').textContent=o?'✕':'➕'; $('plus').setAttribute('aria-expanded',o); iDix=-1; barreEmo(); };
$('regler').onclick=()=>{ iDix=iDix<0?0:-1; barreEmo(); };
$('dix').onclick=$('grille').onclick=e=>{ if(e.target.tagName!=='BUTTON') return; const r=e.target.textContent;
  if(iDix>=0){ if(e.currentTarget===$('dix')) iDix=dix.indexOf(r); else { const v=dix.indexOf(r); if(v>=0) dix[v]=dix[iDix]; dix[iDix]=r; iDix=(iDix+1)%10; try{ localStorage.setItem('nb-dix',JSON.stringify(dix)); }catch{} } barreEmo(); return; }
  partirEmo(r); };
// Raccourcis clavier : touches 1 à 9 puis 0 (rangée du haut, même sans Maj) = les 10 émojis de la barre ; un jeu qui utilise ces touches (dino : pièges) passe avant
document.addEventListener('keydown',e=>{ const m=/^Digit(\d)$/.exec(e.code); if(!m||!S||iDix>=0||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,dialog')||S.p!=='salon'&&S.p!=='bilan'&&CODES[S.jeu]?.[e.code]) return; e.preventDefault(); $('dix').children[(+m[1]+9)%10].click(); });
barreEmo();
$('menu').onclick=()=>{ if(S.p==='bilan'||confirm('Arrêter ce jeu pour tout le monde ?')) agir({k:'menu'}); };
$('inviter').onclick=async()=>{ const url=location.origin+location.pathname.replace(/[^/]*$/,'')+'rejoindre.html#'+code; try{ if(navigator.share&&matchMedia('(pointer:coarse)').matches) return await navigator.share({title:'Viens jouer !',text:'Viens jouer avec moi, code '+code,url}); await navigator.clipboard.writeText(url); $('net').textContent='Lien copié !'; setTimeout(()=>{ if($('net').textContent==='Lien copié !') $('net').textContent=''; },2500); }catch(e){ if(e.name!=='AbortError') prompt('Copie ce lien :',url); } };
function entrerSalon(){ $('accueil').hidden=true; $('salon').hidden=false; history.replaceState(null,'','#'+code); mem.s('nbCode',code); mem.s('nbCree',createur?1:0); }
async function entrer(c,cree){ pseudo=$('pseudo').value.trim().slice(0,5000); if(!pseudo){ $('info').textContent='Écris d\'abord ton pseudo.'; $('pseudo').focus(); return; }
  if(c.length<4){ $('info').textContent='Il manque le code du salon.'; $('code').focus(); return; }
  if(entre) return; entre=Date.now(); try{ localStorage.setItem('nbPseudo',pseudo); }catch{}
  code=c; createur=cree; $('info').textContent='Connexion…'; await preparer(); brancher(); }
$('creer').onclick=async()=>{ const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; await entrer([...crypto.getRandomValues(new Uint8Array(6))].map(x=>a[x%a.length]).join(''),true); if(entre&&!S&&createur) nouveau(); };
$('rejoindre').onsubmit=e=>{ e.preventDefault(); const c=$('code').value.toUpperCase().replace(/[^A-Z0-9]/g,''); if(entre&&!S){ entre=0; const w=ws; ws=null; w?.close(); } entrer(c,mem.g('nbCode')===c&&mem.g('nbCree')==='1'); };
try{ $('pseudo').value=localStorage.getItem('nbPseudo')||''; }catch{}
const lien=location.hash.slice(1).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,10);
if(lien&&!robot){ $('code').value=lien; $('rejoindre').parentElement.insertBefore($('rejoindre'),$('info')); $('rejoindre').querySelector('button').className='pri'; $('creer').className=''; $('info').textContent='Tu es invité ! Écris ton pseudo, puis Rejoindre.'; if(mem.g('nbCode')===lien&&$('pseudo').value) $('rejoindre').requestSubmit(); }
