'use strict';
/* Deux petits jeux 3D tout en cubes : « Cube Run » (course sur une piste flottante) et « Tour infernale » (pile de blocs).
   Chacun simule son propre cube (pas fixe de 1/60 s) et envoie où il en est dans un message 't'.
   Les robots internes (b0, b1…) complètent jusqu'à 4 joueurs : ils sont simulés à l'identique chez tout le monde
   à partir de la même graine, donc rien à envoyer ; l'arbitre note seulement les chutes et fait le classement. */
(()=>{
const K1='cuberun', K2='tourcube', DT=1/60, MAXJ=4;
const ICI=(document.currentScript&&document.currentScript.src)||location.href, BASE=new URL('pavillon/',ICI).href;
const enJeu=()=>(S?.jeu===K1||S?.jeu===K2)&&(S.p==='pret'||S.p==='course'||S.p==='res');
const borne=(v,a,b)=>Math.max(a,Math.min(b,v)), estBot=i=>typeof i==='string'&&i.length<4;
const NOMS_BOTS=['Cubi','Pixou','Brikette','Dédé','Carré','Glaçon','Tetrix','Bloblo'];
function graine(s){ let x=(Math.abs(Math.floor(s))%2147483646)+1; return ()=>(x=x*48271%2147483647)/2147483647; }
const coureurs=e=>[...e.q,...Array.from({length:e.nb||0},(_,k)=>'b'+k)];
const nomDe=(e,i)=>estBot(i)?NOMS_BOTS[(e.gr+ +i.slice(1))%NOMS_BOTS.length]:(S.j[i]?.n||'?');
const couleurDe=(e,i)=>AUTOS[coureurs(e).indexOf(i)%AUTOS.length]||'#fff';
const vivant=(e,i)=>!e.m[i]&&(estBot(i)||enVie(i));

/* ---------- Petits sons (WebAudio, générés) ---------- */
const SON={x:null,g:null,b:null,on:true,
 init(){ if(robot) return; if(this.x){ if(this.x.state==='suspended') this.x.resume().catch(()=>{}); return; } try{ const x=this.x=new (window.AudioContext||window.webkitAudioContext)(); this.g=x.createGain(); this.g.gain.value=.55; this.g.connect(x.destination); const n=x.sampleRate*.6|0, b=this.b=x.createBuffer(1,n,x.sampleRate), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; }catch{ this.x=null; } },
 ok(){ return this.x&&this.on&&this.x.state==='running'; },
 bip(f0,f1,d,type='square',v=.15,q=0){ if(!this.ok()) return; const x=this.x, t=x.currentTime+q, o=x.createOscillator(), g=x.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+.006); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g); g.connect(this.g); o.start(t); o.stop(t+d+.03); },
 bruit(d,f,v=.25,q=0){ if(!this.ok()) return; const x=this.x, t=x.currentTime+q, s=x.createBufferSource(), fl=x.createBiquadFilter(), g=x.createGain(); s.buffer=this.b; fl.type='lowpass'; fl.frequency.setValueAtTime(f,t); fl.frequency.exponentialRampToValueAtTime(80,t+d); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(fl); fl.connect(g); g.connect(this.g); s.start(t); s.stop(t+d+.03); },
 note(n,d=.16,v=.12,q=0,type='triangle'){ const f=440*Math.pow(2,n/12); this.bip(f,f*.995,d,type,v,q); }};
try{ SON.on=localStorage.getItem('nb-cubes-son')!=='0'; }catch{}

/* ======================================================================
   CUBE RUN : la simulation (sans aucun lien avec la page)
   La piste : 5 voies (0 à 4), une ligne par mètre. s = sol (1) ou trou (0) ; o = 1 caisse (on saute), 2 mur ; m = cube qui glisse.
   ====================================================================== */
const NL=5, V0=7, ACC=.085, VMAX=17, GRAV=34, VSAUT=10.6, LAT=10.5, DUREE1=180000;
const vit=t=>Math.min(VMAX,V0+ACC*t);
function piste(gr){ const R=graine(gr*3+11), L=[]; let c=2, derC=0;
 const ligne=()=>{ const q={s:[1,1,1,1,1],o:[0,0,0,0,0],m:null}; L.push(q); return q; };
 const autre=n=>{ const d=borne(c+n,0,4); return d===c?borne(c-n,0,4):d; };
 const saut=k=>Math.ceil(Math.min(VMAX,Math.sqrt(V0*V0+2*ACC*k))*.64)+1, blanc=n=>{ for(let i=0;i<n;i++) ligne(); };
 function motif(){ const k=L.length, d=Math.min(1,k/1500), J=saut(k); if(k<14){ while(L.length<14) ligne(); return; }
  blanc(Math.max(J,2+Math.round((1-d)*3+R()*2))); const x=R();
  if(x<.15){ const n=1+(R()<.3+d*.5?1:0)+(d>.5&&R()<.3?1:0); for(let i=0;i<n;i++) ligne().s.fill(0); }
  else if(x<.33){ const n=1+(d>.3&&R()<.6?1:0)+(d>.65&&R()<.5?1:0); for(let w=0;w<n;w++){ if(w){ ligne(); ligne(); if(d<.8) ligne(); } if(R()<.65) c=autre(R()<.5?-1:1); const q=ligne(); q.o.fill(2); q.o[c]=0; if(R()<.45-d*.3){ const g=borne(c+(R()<.5?-2:2),0,4); q.o[g]=0; } if(d>.45&&R()<.4){ const q2=ligne(); q2.o=[...q.o]; } } }
  else if(x<.48){ const n=1+Math.floor(R()*(1+d*2.5)); for(let w=0;w<n;w++){ if(w) blanc(J+1); const q=ligne(), plein=R()<.25+d*.35; for(let l=0;l<NL;l++) if(plein||R()<.55) q.o[l]=1; if(!plein&&R()<.5) q.o[c]=0; } }
  else if(x<.64){ const n=5+Math.floor(R()*(4+d*5)), p=.3+.32*d; for(let i=0;i<n;i++){ const q=ligne(); if(i%3===2&&R()<.6){ const c2=autre(R()<.5?-1:1); for(let l=0;l<NL;l++) q.s[l]=l===c||l===c2||R()>p?1:0; c=c2; } else for(let l=0;l<NL;l++) if(l!==c&&R()<p) q.s[l]=0; } }
  else if(x<.8){ const n=6+Math.floor(R()*(4+d*6)); for(let i=0;i<n;i++){ const q=ligne(); q.s.fill(0); q.s[c]=1; if(d<.35){ for(const l of [c-1,c+1]) if(l>=0&&l<NL&&R()<.5-d) q.s[l]=1; }
    if(i%4===3&&i<n-1){ const c2=autre(R()<.5?-1:1); q.s[c2]=1; const q2=ligne(); q2.s.fill(0); q2.s[c]=q2.s[c2]=1; c=c2; i++; } else if(d>.4&&i%4===1&&i>1&&R()<.4&&L.length-(derC||0)>J+1){ q.o[c]=1; derC=L.length; } } }
  else { const n=1+Math.floor(R()*(1.5+d*2)); for(let w=0;w<n;w++){ if(w) blanc(J+1); ligne().m={a:2.15,w:1.7+1.9*d+R()*.6,p:R()*6.283,b:d>.55&&R()<.5?1:0}; } } }
 return {ligne(r){ while(L.length<=r) motif(); return L[r]; }};
}
/* Où est le cube qui glisse sur la ligne q au temps t (voies 0 à 4) ; b = un deuxième cube, en face */
const glisse=(q,t,b=0)=>2+q.m.a*Math.sin(q.m.w*t+q.m.p+b*Math.PI);
function appui(P,m){ const r=Math.round(m.z); if(r<0) return true; const q=P.ligne(r), l=Math.round(m.x); if(l>=0&&l<NL&&q.s[l]) return true; const v=m.x>l?l+1:l-1; return Math.abs(m.x-l)>.28&&v>=0&&v<NL&&!!q.s[v]; }
/* Un pas de 1/60 s. mort : 1 = tombé dans le vide, 2 = boum dans un obstacle */
function pasCR(P,m){ if(m.mort) return; m.t+=DT; m.z+=vit(m.t)*DT; const dx=m.c-m.x; if(dx) m.x+=Math.sign(dx)*Math.min(Math.abs(dx),LAT*DT);
 if(m.saut>0){ m.saut-=DT; if(m.sol){ m.vy=VSAUT; m.sol=0; m.saut=0; m.ns++; } }
 if(!m.sol){ m.vy-=GRAV*DT; m.y+=m.vy*DT; if(m.y<=0&&m.vy<=0&&m.y>-.16&&appui(P,m)){ m.y=0; m.vy=0; m.sol=1; m.na++; } }
 else if(!appui(P,m)){ m.sol=0; m.vy=-2.5; }
 if(m.y<-.6){ m.mort=1; return; }
 const r0=Math.round(m.z); for(let r=Math.max(0,r0-1);r<=r0+1;r++){ if(Math.abs(m.z-r)>.62) continue; const q=P.ligne(r);
  for(let l=0;l<NL;l++){ const o=q.o[l]; if(o&&Math.abs(m.x-l)<.62&&(o===2&&m.y<1.75||o===1&&m.y<.72)){ m.mort=2; return; } }
  if(q.m&&m.y<.78&&(Math.abs(m.x-glisse(q,m.t))<.66||q.m.b&&Math.abs(m.x-glisse(q,m.t,1))<.66)){ m.mort=2; return; } } }
const DEPARTS=[2,1,3,0,4], neufCR=(k=0)=>({z:0,x:DEPARTS[k%5],c:DEPARTS[k%5],y:0,vy:0,sol:1,t:0,saut:0,mort:0,ns:0,na:0});
/* Le pilote : essaie chaque voie, avec ou sans saut (maintenant ou un peu plus tard), et garde ce qui survit le plus longtemps */
const SAUTS=[-1,0,.1,.2,.32];
function planCR(P,m,hz){ let mieux=null, ms=-1e9; const q={};
 for(let c=0;c<NL;c++) for(const j of SAUTS){ Object.assign(q,m); q.c=c; q.mort=0; let t=0; if(j===0) q.saut=.14;
  for(;t<hz;t+=DT){ if(j>0&&Math.abs(t-j)<DT/2) q.saut=.14; pasCR(P,q); if(q.mort) break; }
  const s=t*10-Math.abs(c-m.c)*.35-(j>=0?.5:0)-Math.abs(c-2)*.06; if(s>ms){ ms=s; mieux=[c,j]; } }
 return mieux; }
/* b = {m, s (adresse 0 à 1), pro (prochaine décision), dis (distrait jusqu'à)}, hasard = fonction 0..1 */
function piloteCR(P,b,hasard){ const m=b.m; if(m.mort||m.t<b.pro) return; b.pro=m.t+.06+.15*(1-b.s);
 if(m.t<b.dis) return; const v=vit(m.t)/V0; if(hasard()<(1-b.s)*.011*v*v*v){ b.dis=m.t+.25+.35*hasard(); if(hasard()<.5) m.c=borne(m.c+(hasard()<.5?-1:1),0,4); return; }
 const p=planCR(P,m,.75+.5*b.s); if(!p) return; m.c=p[0]; if(p[1]===0) m.saut=.14; }

/* ======================================================================
   TOUR INFERNALE : la simulation
   Un bloc = [x, z, largeur (x), profondeur (z)]. Le bloc qui glisse part d'un côté et fait des allers-retours autour du dernier posé.
   ====================================================================== */
const TB=3, HB=.62, AMP=4.4, DUREE2=240000, TOL=.11;
const vitT=h=>Math.min(10.5,3.4+.14*h);
const neufT=k=>({b:[[0,0,TB,TB]],ax:0,u:0,pos:-AMP,combo:0,pf:0,mort:0,t:0,att:0,ev:[]});
function pasT(o){ if(o.mort) return; o.t+=DT; o.att-=DT; if(o.att>0) return; o.u+=vitT(o.b.length-1)*DT/AMP; const f=o.u%4; o.pos=AMP*(f<2?f-1:3-f)*(o.b.length%2?1:-1); }
/* Pose le bloc : renvoie l'évènement (pour l'image et les sons) */
function poserT(o){ if(o.mort||o.att>0) return null; const top=o.b[o.b.length-1], ax=o.ax, sz=top[2+ax], c=top[ax], d=o.pos;
 const glis=ax?[top[0],c+d,top[2],top[3]]:[c+d,top[1],top[2],top[3]];
 if(Math.abs(d)>=sz-.02){ o.mort=1; o.combo=0; const ev={k:'rate',bloc:glis,dir:Math.sign(d)||1,ax,h:o.b.length}; o.ev.push(ev); return ev; }
 let nb, ev;
 if(Math.abs(d)<TOL){ o.combo++; o.pf++; const ns=o.combo>=3?Math.min(TB,sz+.16):sz; nb=[...top]; nb[2+ax]=ns; ev={k:'parfait',combo:o.combo,grandit:ns>sz,b:nb}; }
 else { o.combo=0; const ns=sz-Math.abs(d), nc=c+d/2, cc=c+Math.sign(d)*sz/2+d/2; nb=[...top]; nb[ax]=nc; nb[2+ax]=ns; const ch=[...top]; ch[ax]=cc; ch[2+ax]=Math.abs(d); ev={k:'coupe',bout:ch,dir:Math.sign(d),ax}; }
 o.b.push(nb); o.ax=1-ax; o.u=0; o.pos=-AMP*(o.b.length%2?1:-1); o.att=.12; ev.h=o.b.length-1; o.ev.push(ev); if(o.ev.length>20) o.ev.shift(); return ev; }
/* Le pilote : vise le centre avec une petite erreur qui grandit avec la hauteur, et lâche quand le bloc passe au bon endroit */
function piloteT(o,b,hasard){ if(o.mort||o.att>0) return; const h=o.b.length-1;
 if(b.n!==h){ b.n=h; const g=(hasard()+hasard()+hasard()-1.5)*1.41; b.vise=g*(.035+.011*h)*(1.7-b.s)+(hasard()<.012*(1.4-b.s)*(1+h/12)?(hasard()<.5?-1:1)*(.6+hasard()):0); b.av=null; b.tm=o.t+.25+.4*hasard(); }
 if(o.t<b.tm){ b.av=o.pos; return; } const p=o.pos-b.vise; if(b.av!==null&&(b.av-b.vise)*p<=0) poserT(o); b.av=o.pos; }

/* ======================================================================
   État vu de chez moi : C (Cube Run) ou W (Tour). j = les autres vrais joueurs (ce qu'ils envoient), bots = simulés ici
   ====================================================================== */
let C=null, W=null, nm=Date.now(), envDer=0, koDer=0;
const cleDe=e=>S.jeu+'/'+e.gr+'/'+coureurs(e).join();
function preparer(e){ const cle=cleDe(e), G=S.jeu===K1?C:W; if(G?.cle===cle) return G;
 const g={cle,pas:0,h:0,j:{},bots:[],moi:null,vu:{},pilote:{s:.86,pro:0,dis:0}};
 if(S.jeu===K1){ g.P=piste(e.gr); g.neuf=neufCR; } else g.neuf=neufT;
 for(const i of e.q) if(i!==moi) g.j[i]={n:0,rt:0,mort:0,z:0,x:2,y:0,h:0,b:[],s:null,pf:0};
 if(e.q.includes(moi)) g.moi=g.neuf(e.q.indexOf(moi));
 for(let k=0;k<(e.nb||0);k++){ const R=graine(e.gr*31+k*977+5); g.bots.push({id:'b'+k,m:g.neuf(e.q.length+k),R,s:.58+.36*R(),pro:0,dis:0}); }
 if(S.jeu===K1) C=g; else W=g; return g; }
/* Avance la simulation jusqu'à l'heure de la course (même horloge pour tous grâce à « fin ») */
function avancer(){ if(!enJeu()) return; const e=S.e, G=preparer(e), auto=robot||!!JEUX[S.jeu].auto;
 if(S.p!=='course') return; const duree=S.jeu===K1?DUREE1:DUREE2;
 if(G.pas!==S.pas){ G.pas=S.pas; const h=Math.max(0,duree-(fin-Date.now()))/1000; if(h>2.5&&G.moi&&!G.moi.mort&&!auto){ // arrivé (ou rechargé) en pleine course
   let d=0; try{ const s=JSON.parse(mem.g('nbCubes')||'null'); if(s?.c===G.cle) d=s.d; }catch{} G.moi.mort=3; G.moi.fige=d; agir({ko:1,d,pf:0}); }
  if(!robot){ if(document.activeElement?.tagName==='BUTTON') document.activeElement.blur(); scrollTo(0,0); } }
 const cible=Math.max(0,duree-(fin-Date.now()))/1000; let n=0;
 while(G.h+DT<=cible&&n++<1500){ G.h+=DT; const m=G.moi;
  if(S.jeu===K1){ if(m&&!m.mort){ if(auto) piloteCR(G.P,Object.assign(G.pilote,{m}),Math.random); pasCR(G.P,m); if(m.mort) mourir(G,m); }
   for(const b of G.bots) if(!b.m.mort){ piloteCR(G.P,b,b.R); pasCR(G.P,b.m); } }
  else { if(m&&!m.mort){ if(auto) piloteT(m,G.pilote,Math.random); pasT(m); if(m.mort) mourir(G,m); }
   for(const b of G.bots) if(!b.m.mort){ piloteT(b.m,b,b.R); pasT(b.m); } } }
 if(n>=1500) G.h=cible;
 const m=G.moi, t=performance.now(); if(m){ if(m.mort&&!e.m[moi]&&t-koDer>3000){ koDer=t; agir({ko:1,d:score(m),pf:m.pf||0}); }
  if(t-envDer>(m.mort?1000:S.jeu===K1?110:160)) envoi(G); if(!m.mort&&t-(G.svg||0)>1000){ G.svg=t; mem.s('nbCubes',JSON.stringify({c:G.cle,d:score(m)})); } } }
const score=m=>m.mort===3?m.fige:S.jeu===K1?Math.floor(m.z):m.b.length-1;
function mourir(G,m){ koDer=performance.now(); envoi(G); agir({ko:1,d:score(m),pf:m.pf||0}); mem.s('nbCubes',JSON.stringify({c:G.cle,d:score(m)})); }
const r2=v=>Math.round(v*100)/100;
function envoi(G){ const m=G.moi; if(!m) return; envDer=performance.now(); const o={ty:'t',p:G.pas,n:++nm,k:S.jeu};
 if(S.jeu===K1) o.c=[r2(m.z),r2(m.x),r2(m.y),m.mort|0,m.mort===3?m.fige:0];
 else { const n=m.b.length, i0=Math.max(1,n-10); o.h=n-1; o.i0=i0; o.l=m.b.slice(i0).flat().map(r2); o.s=[m.ax,r2(m.pos)]; o.x=m.mort|0; o.pf=m.pf; if(m.mort===3) o.h=m.fige; }
 envoyer(o); }
function recevoir(m){ const G=S.jeu===K1?C:W; if(!G||m.k!==S.jeu||m.p!==G.pas||m.de===moi) return; const o=G.j[m.de], ok=Number.isFinite; if(!o||!ok(m.n)||m.n<=o.n) return; o.n=m.n; o.rt=performance.now();
 if(S.jeu===K1){ if(!Array.isArray(m.c)||m.c.length<4||!m.c.every(ok)) return; const [z,x,y,mort]=m.c; o.z=borne(z,0,1e5); o.x=borne(x,0,4); o.y=borne(y,-60,10); if(mort&&!o.mort){ o.mort=mort; o.tm=performance.now(); } o.zr=o.z; }
 else { if(!ok(m.h)||!ok(m.i0)||!Array.isArray(m.l)||m.l.length>44||!m.l.every(ok)) return; o.h=borne(m.h|0,0,2000); for(let k=0;k*4<m.l.length;k++){ const i=(m.i0|0)+k; if(i>0&&i<2000) o.b[i]=m.l.slice(k*4,k*4+4); }
  if(Array.isArray(m.s)&&m.s.length===2&&m.s.every(ok)) o.s=[m.s[0]?1:0,borne(m.s[1],-6,6)]; if(m.x&&!o.mort){ o.mort=1; o.tm=performance.now(); } o.pf=m.pf|0; } }
{ const av=recevoirTR; recevoirTR=m=>(S?.jeu===K1||S?.jeu===K2)?recevoir(m):av(m); }

/* ---------- L'arbitre : chutes des robots internes, fin de course ---------- */
setInterval(()=>{ if(!enJeu()||!estHote()||S.p!=='course') return; const e=S.e, G=S.jeu===K1?C:W; if(!G||G.pas!==S.pas) return; let ch=0;
 for(const b of G.bots) if(b.m.mort&&!e.m[b.id]){ e.m[b.id]=1; e.d[b.id]=S.jeu===K1?Math.floor(b.m.z):b.m.b.length-1; e.pf[b.id]=b.m.pf||0; ch=1; }
 if(!e.clos&&!coureurs(e).some(i=>vivant(e,i))){ e.clos=1; S.fin=Math.min(S.fin,Date.now()+1800); ch=1; }
 if(ch) diffuser(); },300);
function classer(e){ const G=S.jeu===K1?C:W;
 for(const i of coureurs(e)) if(e.d[i]===undefined){ if(i===moi&&G?.moi) e.d[i]=score(G.moi); else if(estBot(i)){ const b=G?.bots.find(q=>q.id===i); e.d[i]=b?(S.jeu===K1?Math.floor(b.m.z):b.m.b.length-1):0; if(b) e.pf[i]=b.m.pf||0; } else { const o=G?.j[i]; e.d[i]=o?(S.jeu===K1?Math.floor(o.z):o.h):0; e.pf[i]=o?.pf||0; } }
 e.cl=coureurs(e).sort((a,b)=>e.d[b]-e.d[a]); e.cl.forEach((i,k)=>{ if(!S.j[i]) return; const d=e.d[i]; gagner(i,(k>0&&d===e.d[e.cl[k-1]]?place[Math.min(3,e.cl.findIndex(x=>e.d[x]===d))]:place[Math.min(k,3)])+(S.jeu===K1?Math.min(60,Math.floor(d/15)):Math.min(80,d*2+(e.pf[i]||0)))); }); }
function inscrire(k,o){ TEMPS_REEL.add(k); PILOTE[k]=()=>{}; JEUX[k]={...o,
 init(e){ e.q=[...actifs()]; e.nb=Math.max(0,MAXJ-e.q.length); e.gr=1+hasard(1e9); e.m={}; e.d={}; e.pf={}; e.cl=null; e.clos=0; phase('pret',3600); },
 action(e,p,a){ if(S.p!=='course'||!a.ko||!e.q.includes(p)||e.m[p]) return; e.m[p]=1; e.d[p]=borne(Math.floor(+a.d||0),0,1e5); e.pf[p]=borne(Math.floor(+a.pf||0),0,5000); },
 fin(e){ if(S.p==='pret'){ phase('course',k===K1?DUREE1:DUREE2); S.duree=0; } else if(S.p==='course'){ classer(e); phase('res',7000); } else terminer(); },
 vue(e){ charger(); const tel=matchMedia('(pointer:coarse)').matches;
  return {v:`<div id="cu-zone" class="cu-zone" data-jeu="${k}"><div class="cu-hud" id="cu-hud"></div><button id="cu-son" class="cu-son" aria-label="Couper ou remettre le son">🔊</button></div>`,
   k:!e.q.includes(moi)?'<p class="centre">Tu regardes, tu joueras à la prochaine partie !</p>':`<p class="centre cu-aide">${tel?o.tel:o.pc}</p>`}; }}; }
inscrire(K1,{ico:'🟦',nom:'Cube Run',txt:'Ton cube fonce sur une piste dans le ciel : esquive, saute, tiens le plus loin !',
 tel:'Touche à <b>gauche</b> ou à <b>droite</b> pour changer de voie · <b>glisse vers le haut</b> pour sauter',pc:'<b>← →</b> ou <b>Q D</b> : changer de voie · <b>↑</b>, <b>Z</b> ou <b>Espace</b> : sauter'});
inscrire(K2,{ico:'🏗️',nom:'Tour infernale',txt:'Pose les blocs pile au-dessus : ce qui dépasse tombe. La plus haute tour gagne !',
 tel:'<b>Touche l’écran</b> pour poser le bloc · pile poil au-dessus = <b>parfait</b> !',pc:'<b>Espace</b>, <b>Entrée</b> ou <b>clic</b> pour poser · pile poil au-dessus = <b>parfait</b> !'});

/* ---------- Commandes ---------- */
function gauche(d){ const m=C?.moi; if(!m||m.mort||S.p!=='course'||C.pas!==S.pas) return; const c=borne(m.c+d,0,4); if(c!==m.c){ m.c=c; SON.bip(d<0?520:600,d<0?430:500,.05,'triangle',.07); } }
function sauter(){ const m=C?.moi; if(!m||m.mort||S.p!=='course'||C.pas!==S.pas) return; m.saut=.15; }
function poser(){ const m=W?.moi; if(!m||m.mort||S.p!=='course'||W.pas!==S.pas) return; avancer(); poserT(m); envoi(W); }
const ecrit=()=>/INPUT|TEXTAREA/.test(document.activeElement?.tagName);
document.addEventListener('keydown',e=>{ if(!enJeu()||e.ctrlKey||e.altKey||e.metaKey||ecrit()||!$('cu-zone')) return; const c=e.code; let fait=1; SON.init();
 if(S.jeu===K1){ if(c==='ArrowLeft'||c==='KeyA') gauche(-1); else if(c==='ArrowRight'||c==='KeyD') gauche(1); else if(c==='ArrowUp'||c==='KeyW'||c==='Space') sauter(); else if(c==='ArrowDown'||c==='KeyS'){} else fait=0; }
 else if(c==='Space'||c==='Enter'||c==='ArrowDown'||c==='ArrowUp'){ if(!e.repeat) poser(); } else fait=0;
 if(fait) e.preventDefault(); },true);
let geste=null;
document.addEventListener('pointerdown',e=>{ const z=e.target.closest?.('#cu-zone'); if(!z||!enJeu()) return; SON.init(); if(e.target.closest('#cu-son')) return; e.preventDefault();
 if(S.jeu===K2){ poser(); return; } geste={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),fait:0}; try{ z.setPointerCapture(e.pointerId); }catch{} });
document.addEventListener('pointermove',e=>{ if(geste?.id!==e.pointerId) return; const dx=e.clientX-geste.x, dy=e.clientY-geste.y;
 if(!geste.fait&&-dy>26&&-dy>Math.abs(dx)){ geste.fait=1; sauter(); } else if(!geste.fait&&Math.abs(dx)>34&&Math.abs(dx)>-dy){ geste.fait=1; gauche(Math.sign(dx)); } });
document.addEventListener('pointerup',e=>{ if(geste?.id!==e.pointerId) return; const g=geste; geste=null; if(g.fait) return; const z=$('cu-zone'); if(!z) return; const r=z.getBoundingClientRect(); gauche(g.x<r.left+r.width/2?-1:1); });
document.addEventListener('pointercancel',e=>{ if(geste?.id===e.pointerId) geste=null; });
document.addEventListener('click',e=>{ if(e.target.closest?.(`[data-j="${K1}"],[data-j="${K2}"]`)) SON.init(); if(e.target.closest?.('#cu-son')){ SON.on=!SON.on; try{ localStorage.setItem('nb-cubes-son',SON.on?'1':'0'); }catch{} e.target.closest('#cu-son').textContent=SON.on?'🔊':'🔇'; if(SON.on){ SON.init(); SON.note(12); } } });
document.addEventListener('touchmove',e=>{ if(enJeu()&&e.target.closest?.('#cu-zone')&&e.cancelable) e.preventDefault(); },{passive:false});
document.addEventListener('contextmenu',e=>{ if(enJeu()&&e.target.closest?.('#cu-zone')) e.preventDefault(); });

/* ======================================================================
   L'image (three.js, chargé seulement quand on joue)
   ====================================================================== */
let THREE=null, charge=null, REN=null, R1=null, R2=null;
function charger(){ if(THREE||charge||robot) return; charge=import(BASE+'lib/three.module.min.js').then(T=>{ THREE=T; }).catch(err=>{ console.error('[cubes] three.js',err); charge=null; }); }
const tactile=matchMedia('(pointer:coarse)'), calme2=matchMedia('(prefers-reduced-motion:reduce)');
function moteur(){ if(REN) return REN; const T=THREE; REN=new T.WebGLRenderer({antialias:!tactile.matches,powerPreference:'high-performance'}); REN.setPixelRatio(Math.min(devicePixelRatio||1,tactile.matches?1.5:1.75)); REN.domElement.className='cu-toile'; return REN; }
const cnv=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; };
function texteTex(T,txt,coul){ const c=cnv(256,64), x=c.getContext('2d'); x.font='800 34px system-ui,sans-serif'; const l=Math.min(240,x.measureText(txt).width+30); x.fillStyle='#0c0a20b0'; x.beginPath(); x.roundRect((256-l)/2,6,l,52,26); x.fill(); x.fillStyle=coul; x.textAlign='center'; x.textBaseline='middle'; x.fillText(txt,128,33,226); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; return t; }
function etiquette(T,txt,coul){ const s=new T.Sprite(new T.SpriteMaterial({map:texteTex(T,txt,coul),transparent:true,depthWrite:false})); s.scale.set(1.9,.475,1); return s; }
function ombreTex(T){ const c=cnv(64,64), x=c.getContext('2d'), g=x.createRadialGradient(32,32,2,32,32,31); g.addColorStop(0,'#000000a0'); g.addColorStop(1,'#00000000'); x.fillStyle=g; x.fillRect(0,0,64,64); return new T.CanvasTexture(c); }
/* Le ciel en dégradé : un petit canevas qu'on repeint quand la couleur change */
function ciel(T,sc){ const c=cnv(2,256), t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; sc.background=t; let k='';
 return (a,b)=>{ const n=a+b; if(n===k) return; k=n; const x=c.getContext('2d'), g=x.createLinearGradient(0,0,0,256); g.addColorStop(0,a); g.addColorStop(1,b); x.fillStyle=g; x.fillRect(0,0,2,256); t.needsUpdate=true; }; }
/* Particules : des petits cubes, une seule InstancedMesh */
function particules(T,sc,n){ const im=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),n); im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.frustumCulled=false; const col=new T.Color(), o=new T.Object3D(); for(let i=0;i<n;i++) im.setColorAt(i,col); im.count=0; sc.add(im); const L=[];
 return {L, mettre(x,y,z,vx,vy,vz,s,c,vie,gr=20,et=0){ if(calme2.matches&&L.length>n/3) return; if(L.length>=n) L.shift(); L.push({x,y,z,vx,vy,vz,s,c,vie,v0:vie,gr,et,r:Math.random()*6,vr:(Math.random()-.5)*14}); },
  maj(dt){ let k=0; for(let i=L.length-1;i>=0;i--) if((L[i].vie-=dt)<=0) L.splice(i,1);
   for(const p of L){ p.vy-=p.gr*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; p.r+=p.vr*dt; const s=p.s*Math.min(1,p.vie/p.v0*2); o.position.set(p.x,p.y,p.z); o.rotation.set(p.r,p.r*.7,p.et?0:p.r*.3); o.scale.set(s,s,s*(1+p.et)); o.updateMatrix(); im.setMatrixAt(k,o.matrix); im.setColorAt(k,teinteC(p.c)); k++; }
   im.count=k; im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true; }}; }
const CC={}, teinteC=h=>CC[h]||(CC[h]=new THREE.Color(h)), lerp=(a,b,k)=>a+(b-a)*k, amortir=(dt,v)=>1-Math.exp(-dt*v);
/* Taille de la zone : tout l'écran qui reste sous la barre du haut */
let mesure=0;
function cadrer(zone,R,t){ if(t-mesure<300&&R.w) return; mesure=t; const k=$('z-k'), reac=$('reac'), top=zone.getBoundingClientRect().top+scrollY, h=Math.round(borne(innerHeight-top-(k?.offsetHeight||0)-12-(reac?.offsetHeight||8)-4,260,900)), w=zone.clientWidth;
 if(zone.style.height!==h+'px') zone.style.height=h+'px'; if(w!==R.w||h!==R.h){ R.w=w; R.h=h; REN.setSize(w,h,false); R.taille?.(w,h); } }

/* ---------- Cube Run : la scène ---------- */
const BIOMES=[['#3fb4ff','#c4ecff','#ffffff','#ffd9ef','#7ad0ff'],['#ff8a65','#ffe1b5','#8f74ff','#b4a2ff','#ffc07a'],['#8f6cff','#f0d8ff','#48dca0','#8ef3c8','#c7b0ff'],['#21c08b','#d3ffe9','#ff8fb8','#ffc2d8','#8ff0c4'],['#ff63b8','#ffe0f1','#5ec8ff','#aee6ff','#ffadd8'],['#141238','#3d2f80','#46d9f0','#2f8fe0','#ff5fa8']];
function sceneCR(){ const T=THREE, sc=new T.Scene(), cam=new T.PerspectiveCamera(62,1,.1,140), R={sc,cam,w:0,h:0,shake:0,suivi:null,vus:{},ombres:[],z:0,x:2,biome:-1};
 R.ciel=ciel(T,sc); sc.fog=new T.Fog(0xbfeaff,20,58); sc.add(new T.HemisphereLight(0xffffff,0x7a6ad8,1.7)); const so=new T.DirectionalLight(0xffffff,2.1); so.position.set(-3,10,-4); sc.add(so,so.target);
 const boite=new T.BoxGeometry(1,1,1); R.sol=new T.InstancedMesh(boite,new T.MeshLambertMaterial(),900); R.sol.instanceMatrix.setUsage(T.DynamicDrawUsage); R.sol.frustumCulled=false; const c0=new T.Color(); for(let i=0;i<900;i++) R.sol.setColorAt(i,c0); sc.add(R.sol);
 R.deco=new T.InstancedMesh(boite,new T.MeshLambertMaterial({transparent:true,opacity:.92}),40); R.deco.frustumCulled=false; R.decos=Array.from({length:40},(_,i)=>({x:(i%2?1:-1)*(9+Math.random()*16),y:-9+Math.random()*13,z:Math.random()*90-10,s:1+Math.random()*3.4,r:Math.random()*6,v:(Math.random()-.5)*.6,c:Math.floor(Math.random()*3)})); for(let i=0;i<40;i++) R.deco.setColorAt(i,c0); sc.add(R.deco);
 R.part=particules(T,sc,220); R.otex=ombreTex(T); R.taille=(w,h)=>{ cam.aspect=w/h; cam.updateProjectionMatrix(); }; R.T=T; R.col=new T.Color(); R.col2=new T.Color(); R.o=new T.Object3D(); return R; }
/* Un coureur : un cube avec des yeux, son ombre et son nom */
function coureur3D(R,id,coul,nomT,fantome){ const T=R.T, g=new T.Group(), mat=new T.MeshLambertMaterial({color:coul,transparent:fantome,opacity:fantome?.5:1,depthWrite:!fantome}), corps=new T.Mesh(new T.BoxGeometry(.72,.72,.72),mat); corps.position.y=.36; g.add(corps);
 const oeil=new T.MeshBasicMaterial({color:0x1b1626,transparent:fantome,opacity:fantome?.6:1}), blanc=new T.MeshBasicMaterial({color:0xffffff,transparent:fantome,opacity:fantome?.6:1});
 for(const s of [-1,1]){ const b=new T.Mesh(new T.BoxGeometry(.17,.2,.02),blanc); b.position.set(s*.16,.08,-.365); corps.add(b); const p=new T.Mesh(new T.BoxGeometry(.09,.11,.02),oeil); p.position.set(s*.16,.06,-.375); corps.add(p); }
 const om=new T.Mesh(new T.PlaneGeometry(1.1,1.1),new T.MeshBasicMaterial({map:R.otex,transparent:true,depthWrite:false})); om.rotation.x=-Math.PI/2; R.sc.add(om);
 const et=etiquette(T,nomT,coul); et.scale.set(1.5,.375,1); et.position.y=1.15; g.add(et); R.sc.add(g); return {g,corps,mat,om,et,id,sq:0,rot:0,ns:0,na:0,mort:0,vy:0,yv:0,fant:fantome}; }
function etatCR(G,e,i){ if(i===moi&&G.moi) return G.moi; const b=G.bots.find(q=>q.id===i); if(b) return b.m; const o=G.j[i]; if(!o) return null;
 if(!o.mort&&o.rt){ const age=Math.min(.6,(performance.now()-o.rt)/1000); o.zv=(o.zr??o.z)+vit(G.h)*age; } return {z:o.zv??o.z,x:o.x,y:o.y,mort:o.mort,sol:o.y<=.01,ns:0,na:0}; }
const xMonde=l=>(l-2)*1.05;
function dessinerCR(t,dt){ const e=S.e, G=C, zone=$('cu-zone'); if(!zone||!G) return; R1??=sceneCR(); const R=R1, T=R.T; if(REN.domElement.parentNode!==zone) zone.prepend(REN.domElement); cadrer(zone,R,t);
 const ids=coureurs(e), P=G.P; R.part.maj(dt);
 // Qui suit-on ? moi, sinon le premier encore en course
 let suivi=G.moi&&(!G.moi.mort||t-(G.tmort||t)<2200)?moi:null; if(!suivi){ let best=-1; for(const i of ids){ const s=etatCR(G,e,i); if(s&&!s.mort&&s.z>best){ best=s.z; suivi=i; } } if(!suivi) suivi=G.moi?moi:ids[0]; }
 const sv=etatCR(G,e,suivi)||{z:0,x:2,y:0}; R.suivi=suivi;
 // Coureurs
 ids.forEach((i,k)=>{ const s=etatCR(G,e,i); if(!s) return; let v=R.vus[i]; if(!v) v=R.vus[i]=coureur3D(R,i,AUTOS[k%AUTOS.length],nomDe(e,i),i!==moi);
  if(s.ns>v.ns){ v.ns=s.ns; v.sq=-.35; if(i===moi) SON.bip(330,700,.13,'square',.08); } if(s.na>v.na){ v.na=s.na; v.sq=.38; if(i===moi){ SON.bip(150,60,.09,'sine',.25); for(let q=0;q<6;q++) R.part.mettre(xMonde(s.x)+(Math.random()-.5)*.6,.05,s.z-.3,(Math.random()-.5)*2,1+Math.random()*1.5,-Math.random()*2,.09,'#ffffff',.4,8); } }
  if(s.mort&&!v.mort){ v.mort=s.mort; v.tm=t; v.yv=s.y; v.vy=s.mort===1?-2:0; const pres=Math.abs(s.z-sv.z)<30;
   if(s.mort===2&&pres){ for(let q=0;q<26;q++) R.part.mettre(xMonde(s.x),s.y+.36,s.z,(Math.random()-.5)*7,2+Math.random()*7,(Math.random()-.4)*6,.12+Math.random()*.14,AUTOS[k%AUTOS.length],1.1+Math.random()*.6,18); }
   if(i===moi){ R.shake=s.mort===2?.55:.25; G.tmort=t; SON.bruit(.5,s.mort===2?2400:700,.35); SON.bip(s.mort===2?260:420,50,.55,'sawtooth',.1); } else if(pres) SON.bip(300,120,.18,'triangle',.06); }
  const g=v.g; v.sq*=Math.exp(-dt*9); const vol=!s.sol&&!s.mort; if(vol) v.rot+=dt*10.1; else { const p=Math.PI*2, c=Math.round(v.rot/p)*p; v.rot=c+(v.rot-c)*Math.exp(-dt*18); }
  let y=s.y; if(v.mort===1){ v.vy-=dt*22; v.yv+=v.vy*dt; y=v.yv; } g.visible=!(v.mort===2)&&!(v.mort===1&&t-v.tm>1600)&&!(s.mort===3);
  g.position.set(xMonde(s.x),y,s.z); v.corps.rotation.x=v.rot; v.corps.rotation.z=i===moi&&G.moi?-(G.moi.c-G.moi.x)*.25:0; const q=1+v.sq; v.corps.scale.set(1/Math.sqrt(q),q,1/Math.sqrt(q));
  const proche=i!==suivi&&Math.abs(s.z-sv.z)<2.6&&Math.abs(s.x-sv.x)<1.4; v.mat.opacity=!v.fant?1:i===suivi?.92:s.z<sv.z-.7?.2:proche?.28:.45; v.et.visible=!(i===suivi&&i===moi); v.et.material.opacity=proche?.22:s.z<sv.z-.7?.4:1;
  const surSol=!s.mort&&y>-.2&&appui(P,s); v.om.visible=g.visible&&surSol; if(surSol){ const k2=1/(1+y*.6); v.om.position.set(xMonde(s.x),.012,s.z); v.om.scale.set(k2,k2,k2); v.om.material.opacity=k2; }
  if(i===moi&&!s.mort&&S.p==='course'&&Math.random()<dt*24) R.part.mettre(xMonde(s.x)+(Math.random()-.5)*.4,y+.15+Math.random()*.4,s.z-.4,0,.3,-.5,.12,AUTOS[k%AUTOS.length],.45,0); });
 // Vitesse, couleurs du coin
 const v=vit(S.p==='course'?G.h:0), Z=sv.z, nb=BIOMES.length, bz=Z/160, bi=Math.floor(bz)%nb, bf=borne((bz%1-.88)/.12,0,1), B=BIOMES[bi], B2=BIOMES[(bi+1)%nb];
 const mel=(a,b)=>'#'+R.col.set(a).lerp(R.col2.set(b),bf).getHexString(); const cH=mel(B[0],B2[0]), cB=mel(B[1],B2[1]); R.ciel(cH,cB); R.sc.fog.color.set(cB);
 // La piste visible : sol, caisses, murs, cubes qui glissent ; ça arrive par en dessous au loin, et ça tombe derrière
 const im=R.sol, M=im.instanceMatrix.array, r0=Math.max(0,Math.floor(Z)-9), r1=Math.floor(Z)+54; let n=0;
 const met=(x,y,z,sx,sy,sz,c,rot=0)=>{ if(n>=900) return; const o=n*16; if(rot){ const co=Math.cos(rot), si=Math.sin(rot); M.set([co*sx,0,-si*sx,0, 0,sy,0,0, si*sz,0,co*sz,0, x,y,z,1],o); } else M.set([sx,0,0,0, 0,sy,0,0, 0,0,sz,0, x,y,z,1],o); im.setColorAt(n,teinteC(c)); n++; };
 const tB=G.h;
 for(let r=r0;r<=r1;r++){ const q=P.ligne(r), loin=r-(Z+36), der=Z-r-1.8; let dy=0, k=1; if(loin>0){ dy=-loin*loin*.1; k=Math.max(0,1-loin/18); } if(der>0) dy-=der*der*.45; if(k<=0) continue;
  const zb=Math.floor(r/160)%nb, ZB=BIOMES[zb];
  for(let l=0;l<NL;l++){ const x=xMonde(l); if(q.s[l]){ met(x,-.24+dy,r,.94*k,.48*k,.94*k,(l+r)%2?ZB[2]:ZB[3]); }
   const o=q.o[l]; if(o===2) met(x,.9+dy,r,.9*k,1.8*k,.86*k,(l+r)%2?'#ff5d73':'#ff3e5e'); else if(o===1) met(x,.37+dy,r,.78*k,.74*k,.78*k,'#ffb020'); }
  if(q.m){ for(let b=0;b<=(q.m.b||0);b++) met(xMonde(glisse(q,tB,b)),.42+dy+Math.abs(Math.sin(tB*q.m.w*2))*.06,r,.82*k,.82*k,.82*k,b?'#ff7a3d':'#9b5de5',tB*3*(b?-1:1)); } }
 im.count=n; im.instanceMatrix.needsUpdate=true; im.instanceColor.needsUpdate=true;
 // Grands cubes qui flottent sur les côtés
 const D=R.deco, o3=R.o; R.decos.forEach((d,i)=>{ if(d.z<Z-14){ d.z+=100+Math.random()*10; d.x=(i%2?1:-1)*(9+Math.random()*16); d.y=-9+Math.random()*13; } if(d.z>Z+95) d.z-=100; d.r+=d.v*dt; o3.position.set(d.x,d.y+Math.sin(t/1400+i)*.5,d.z); o3.rotation.set(d.r*.6,d.r,0); o3.scale.setScalar(d.s); o3.updateMatrix(); D.setMatrixAt(i,o3.matrix); D.setColorAt(i,teinteC(B[2+d.c])); }); D.instanceMatrix.needsUpdate=true; D.instanceColor.needsUpdate=true;
 // Lignes de vitesse
 if(S.p==='course'&&v>10.5&&!calme2.matches&&Math.random()<dt*(v-9)*2.2){ const s=Math.random()<.5?-1:1; R.part.mettre(s*(3+Math.random()*3),.3+Math.random()*3,Z+18+Math.random()*10,0,0,0,.05,'#ffffff',.9,0,22); }
 // Caméra : derrière, un peu au-dessus, elle penche avec la vitesse
 const cam=R.cam, X=xMonde(sv.x), Y=Math.max(-1,sv.y||0), a=amortir(dt,7); R.x=lerp(R.x,X,a); R.z=Z; R.shake=Math.max(0,R.shake-dt*1.4);
 const sh=calme2.matches?0:R.shake, por=R.w<R.h; cam.position.set(R.x*.55+(Math.random()-.5)*sh,3.0+Y*.3+(por?.6:0)+(Math.random()-.5)*sh,Z-(por?5.6:5.2)); cam.lookAt(R.x*.75,.3+Y*.2,Z+6.5); const fov=(por?74:60)+(v-V0)*.75; if(Math.abs(cam.fov-fov)>.05){ cam.fov=lerp(cam.fov,fov,a); cam.updateProjectionMatrix(); }
 REN.render(R.sc,cam); hudCR(G,e,ids,suivi,v); }

/* ---------- Tour infernale : la scène ---------- */
function sceneT(){ const T=THREE, sc=new T.Scene(), cam=new T.OrthographicCamera(-5,5,5,-5,.1,300), R={sc,cam,w:0,h:0,tours:{},bouts:[],y:2,zoom:9,anneaux:[],T,col:new T.Color(),o:new T.Object3D()};
 R.ciel=ciel(T,sc); sc.add(new T.HemisphereLight(0xffffff,0x5a4a9a,1.5)); const so=new T.DirectionalLight(0xffffff,2.3); so.position.set(5,12,3); sc.add(so,so.target);
 R.boite=new T.BoxGeometry(1,1,1); R.part=particules(T,sc,200); R.taille=()=>{};
 R.deco=new T.InstancedMesh(R.boite,new T.MeshLambertMaterial({transparent:true,opacity:.55,depthWrite:false}),36); R.deco.frustumCulled=false; R.decos=Array.from({length:36},(_,i)=>({a:Math.random()*30-15,p:-8-Math.random()*14,y:Math.random()*40-12,s:.4+Math.random()*1.6,r:Math.random()*6,v:(Math.random()-.5)*.8})); const c0=new T.Color(); for(let i=0;i<36;i++) R.deco.setColorAt(i,c0); sc.add(R.deco); return R; }
const DROITE=[Math.SQRT1_2,-Math.SQRT1_2]; // l'axe gauche-droite de l'écran, dans le monde
function teinte(base,i){ return (base+i*.021)%1; }
function tour3D(R,id,k,base,nomT,coul){ const T=R.T, im=new T.InstancedMesh(R.boite,new T.MeshLambertMaterial(),700); im.count=0; im.frustumCulled=false; R.sc.add(im);
 const socle=new T.Mesh(R.boite,new T.MeshLambertMaterial({color:new T.Color().setHSL(base,.42,.4)})); socle.scale.set(TB+.4,30,TB+.4); socle.position.y=-15.27; R.sc.add(socle); const bord=new T.Mesh(R.boite,new T.MeshLambertMaterial({color:new T.Color().setHSL(base,.5,.86)})); bord.scale.set(TB+.9,.25,TB+.9); bord.position.y=-.135; socle.userData.bord=bord; R.sc.add(bord);
 const gl=new T.Mesh(R.boite,new T.MeshLambertMaterial({color:0xffffff})); R.sc.add(gl); const et=etiquette(T,nomT,coul); et.scale.set(2.6,.65,1); R.sc.add(et);
 return {im,socle,gl,et,n:-1,id,k,base,cx:0,cz:0,flash:0,ph:-1}; }
function placeTour(R,v,slot){ v.cx=DROITE[0]*slot*5.4; v.cz=DROITE[1]*slot*5.4; v.socle.position.x=v.cx; v.socle.position.z=v.cz; v.socle.userData.bord.position.x=v.cx; v.socle.userData.bord.position.z=v.cz; }
function bloc3D(v,b,i,M,o){ M[o]=b[2]; M[o+1]=0; M[o+2]=0; M[o+3]=0; M[o+4]=0; M[o+5]=HB; M[o+6]=0; M[o+7]=0; M[o+8]=0; M[o+9]=0; M[o+10]=b[3]; M[o+11]=0; M[o+12]=v.cx+b[0]; M[o+13]=i*HB+HB/2; M[o+14]=v.cz+b[1]; M[o+15]=1; }
function etatT(G,i){ if(i===moi&&G.moi) return G.moi; const b=G.bots.find(q=>q.id===i); if(b) return b.m; return null; }
function dessinerT(t,dt){ const e=S.e, G=W, zone=$('cu-zone'); if(!zone||!G) return; R2??=sceneT(); const R=R2, T=R.T; if(REN.domElement.parentNode!==zone) zone.prepend(REN.domElement); cadrer(zone,R,t);
 const ids=coureurs(e), mine=ids.includes(moi)?moi:ids[0], autres=ids.filter(i=>i!==mine); R.part.maj(dt);
 const slots={[mine]:0}; autres.forEach((i,k)=>slots[i]=(k%2?-1:1)*Math.ceil((k+1)/2));
 let hMoi=0;
 ids.forEach((i,k)=>{ let v=R.tours[i]; const coul=AUTOS[k%AUTOS.length]; if(!v){ v=R.tours[i]=tour3D(R,i,k,(k*.27+.55)%1,nomDe(e,i),coul); placeTour(R,v,slots[i]); }
  const s=etatT(G,i), o=G.j[i], blocs=s?s.b:o?o.b:[], h=s?s.b.length-1:o?o.h:0, mort=s?s.mort:o?.mort;
  if(s) for(const ev of s.ev.splice(0)) evenement(R,v,ev,i===mine,t);
  // Les blocs posés (on ne réécrit que si ça a changé)
  if(!blocs[0]) blocs[0]=[0,0,TB,TB]; const n=Math.min(690,blocs.length), ver=s?n:n+'/'+(o?.n||0); if(ver!==v.ver||v.flash>0){ v.ver=ver; const M=v.im.instanceMatrix.array; let c=0;
   for(let j=0;j<n;j++){ const b=blocs[j]; if(!b) continue; bloc3D(v,b,j,M,c*16); R.col.setHSL(teinte(v.base,j),.68,.6); if(j===n-1&&v.flash>0) R.col.lerp(new T.Color(1,1,1),v.flash); v.im.setColorAt(c,R.col); c++; }
   v.im.count=c; v.im.instanceMatrix.needsUpdate=true; if(v.im.instanceColor) v.im.instanceColor.needsUpdate=true; v.n=n; }
  v.flash=Math.max(0,v.flash-dt*4);
  // Le bloc qui glisse
  const top=blocs[n-1]||[0,0,TB,TB]; let ax=null,pos=0; if(s&&!s.mort&&S.p==='course'){ ax=s.ax; pos=s.pos; } else if(o&&!o.mort&&o.s&&S.p==='course'&&o.h===n-1){ ax=o.s[0]; pos=o.s[1]; }
  v.gl.visible=ax!==null&&(s?s.att<=0:true); if(v.gl.visible){ v.gl.scale.set(top[2],HB,top[3]); v.gl.position.set(v.cx+top[0]+(ax?0:pos),n*HB+HB/2,v.cz+top[1]+(ax?pos:0)); v.gl.material.color.setHSL(teinte(v.base,n),.72,.62); }
  v.et.position.set(v.cx,(Math.max(0,h)+1)*HB+(v.gl.visible?1.9:1.2),v.cz); v.et.visible=i!==mine||!G.moi;
  if(i===mine) hMoi=h; });
 // Bouts qui tombent
 for(const b of R.bouts){ b.vy-=dt*24; b.m.position.x+=b.vx*dt; b.m.position.z+=b.vz*dt; b.m.position.y+=b.vy*dt; b.m.rotation.x+=b.rx*dt; b.m.rotation.z+=b.rz*dt; b.vie-=dt; if(b.vie<.6){ b.m.material.opacity=Math.max(0,b.vie/.6); b.m.material.transparent=true; } if(b.vie<=0){ R.sc.remove(b.m); b.m.material.dispose(); } } R.bouts=R.bouts.filter(b=>b.vie>0);
 for(const a of R.anneaux){ a.t+=dt; const k=1+a.t*2.2; a.m.scale.set(a.w*k,.04,a.d*k); a.m.material.opacity=Math.max(0,.8-a.t*1.6); if(a.t>.5){ R.sc.remove(a.m); a.m.material.dispose(); } } R.anneaux=R.anneaux.filter(a=>a.t<=.5);
 // Petits cubes qui flottent derrière les tours (ils défilent quand on monte)
 { const D=R.deco, o3=R.o, cy=R.y; R.decos.forEach((d,i)=>{ if(d.y<cy-16) d.y+=40; if(d.y>cy+24) d.y-=40; d.r+=d.v*dt; o3.position.set(DROITE[0]*d.a+d.p*.7,d.y+Math.sin(t/1700+i)*.3,DROITE[1]*d.a+d.p*.7); o3.rotation.set(d.r*.5,d.r,0); o3.scale.setScalar(d.s); o3.updateMatrix(); D.setMatrixAt(i,o3.matrix); D.setColorAt(i,R.col.setHSL(teinte(.6,hMoi*.6+i*3),.5,.85)); }); D.instanceMatrix.needsUpdate=true; D.instanceColor.needsUpdate=true; }
 // Couleurs du ciel qui changent en montant
 const hc=teinte(.6,hMoi*.6); R.ciel('#'+R.col.setHSL(hc,.55,.32).getHexString(),'#'+R.col.setHSL((hc+.08)%1,.6,.72).getHexString());
 // Caméra isométrique : elle monte avec ma tour ; quand c'est fini, elle recule pour montrer la tour entière
 const sm=etatT(G,mine), finie=!sm||sm.mort||S.p==='res', cam=R.cam, aspect=R.w/R.h||1, haut=(hMoi+1)*HB;
 const zoom=finie&&hMoi>6?Math.max(8,haut*.62+3):(aspect<.8?7.6:6.4), yc=finie&&hMoi>6?haut*.5:haut+.9; R.zoom=lerp(R.zoom,zoom,amortir(dt,finie?2.5:6)); R.y=lerp(R.y,yc,amortir(dt,finie?2.5:6));
 const hz=R.zoom, wz=hz*aspect; cam.left=-wz; cam.right=wz; cam.top=hz; cam.bottom=-hz; cam.updateProjectionMatrix(); const vt=R.tours[mine], cx=vt?.cx||0, cz=vt?.cz||0; cam.position.set(cx+30,R.y+30*1.05,cz+30); cam.lookAt(cx,R.y,cz);
 REN.render(R.sc,cam); hudT(G,e,ids,mine,hMoi); }
function evenement(R,v,ev,moiQui,t){ const T=R.T, y=ev.h*HB+HB/2;
 if(ev.k==='coupe'||ev.k==='rate'){ const b=ev.k==='rate'?ev.bloc:ev.bout, m=new T.Mesh(R.boite,new T.MeshLambertMaterial({color:new T.Color().setHSL(teinte(v.base,ev.h),.68,.6)})); m.scale.set(b[2],HB,b[3]); m.position.set(v.cx+b[0],ev.k==='rate'?y:y,v.cz+b[1]); R.sc.add(m);
  R.bouts.push({m,vx:ev.ax?0:ev.dir*1.6,vz:ev.ax?ev.dir*1.6:0,vy:1,rx:ev.ax?ev.dir*2.5:0,rz:ev.ax?0:-ev.dir*2.5,vie:2.2}); if(R.bouts.length>18){ const x=R.bouts.shift(); R.sc.remove(x.m); }
  if(moiQui){ if(ev.k==='rate'){ SON.bip(330,55,.7,'sawtooth',.12); SON.bruit(.4,900,.2); } else { SON.bip(200+ev.h*3,120,.12,'triangle',.18); SON.bruit(.12,2200,.12); } } }
 if(ev.k==='parfait'||ev.k==='coupe') v.flash=ev.k==='parfait'?.9:.45;
 if(ev.k==='parfait'){ const m=new T.Mesh(R.boite,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,depthWrite:false})); m.position.set(v.cx+ev.b[0],ev.h*HB+.02,v.cz+ev.b[1]); R.sc.add(m); R.anneaux.push({m,t:0,w:ev.b[2],d:ev.b[3]});
  if(!calme2.matches) for(let q=0;q<(moiQui?16:6);q++){ const a=Math.random()*6.283; R.part.mettre(v.cx+Math.cos(a)*1.8,(ev.h+1)*HB,v.cz+Math.sin(a)*1.8,Math.cos(a)*2.5,2+Math.random()*3,Math.sin(a)*2.5,.13,q%2?'#ffffff':'#ffd166',.8,9); }
  if(moiQui){ const g=[0,2,4,5,7,9,11,12,14,16,17,19]; SON.note(g[Math.min(g.length-1,ev.combo-1)]+3,.22,.13); SON.note(g[Math.min(g.length-1,ev.combo-1)]+15,.18,.06,.05,'sine'); pop(ev.combo>1?`Parfait ! ×${ev.combo}`:'Parfait !',ev.grandit?'#3ddc97':'#ffd166'); } } }

/* ---------- Le texte par-dessus (HTML) ---------- */
const hudPrec={};
function maj(id,html,parent){ let d=$(id); if(d&&hudPrec[id]===html) return; hudPrec[id]=html; if(!d){ d=document.createElement('div'); d.id=id; parent.append(d); } d.innerHTML=html; }
function pop(txt,coul){ const h=$('cu-hud'); if(!h) return; const d=document.createElement('div'); d.className='cu-pop'; d.style.color=coul; d.textContent=txt; h.append(d); setTimeout(()=>d.remove(),900); }
function compte(h){ if(S.p==='pret'){ const r=Math.max(1,Math.ceil((fin-Date.now())/1000)); if(hudPrec.cpt!==r){ hudPrec.cpt=r; if(r<=3) SON.bip(520,520,.11,'square',.08); } return `<div class="cu-gros" data-n="${r}">${r<=3?r:'Prêt ?'}</div>`; }
 if(hudPrec.cpt!=='go'&&S.p==='course'){ hudPrec.cpt='go'; SON.bip(1040,1040,.18,'square',.09); } return ''; }
function resultats(e,unite){ if(S.p!=='res'||!e.cl) return ''; const g=e.cl[0];
 return `<div class="cu-res"><h2>${e.cl.length>1&&e.d[e.cl[0]]===e.d[e.cl[1]]?'Égalité !':g===moi?'🏆 Tu gagnes !':'🏆 '+esc(nomDe(e,g))+' gagne !'}</h2>${e.cl.map((i,k)=>`<div class="rang"><span>${['🥇','🥈','🥉'][k]||(k+1)+'.'} <i style="color:${couleurDe(e,i)}">■</i> ${esc(nomDe(e,i))}${estBot(i)?' 🤖':''}</span><b>${+e.d[i]} ${unite}</b></div>`).join('')}</div>`; }
function classement(e,ids,val,unite){ return `<div class="cu-classe">${[...ids].sort((a,b)=>val(b)-val(a)).slice(0,6).map(i=>`<div class="${i===moi?'cu-moi':''} ${!vivant(e,i)&&S.p==='course'?'cu-ko':''}"><i style="background:${couleurDe(e,i)}"></i>${esc(nomDe(e,i)).slice(0,10)} <b>${val(i)}</b></div>`).join('')}</div>`; }
function hudCR(G,e,ids,suivi,v){ const h=$('cu-hud'); if(!h) return; const m=G.moi, dist=i=>{ const s=etatCR(G,e,i); return Math.floor(e.d[i]??(s?.mort===3?0:s?.z)??0); };
 const moiMort=m&&m.mort&&S.p==='course';
 maj('cu-a',`<div class="cu-dist">${dist(suivi)}<small> m</small></div><div class="cu-vit">${S.p==='course'?'⚡ ×'+(v/V0).toFixed(1).replace('.',','):''}${suivi!==moi?' · 👀 '+esc(nomDe(e,suivi)):''}</div>`,h);
 maj('cu-b',classement(e,ids,dist,'m'),h);
 maj('cu-c',compte()||(moiMort&&performance.now()-(G.tmort||0)<2200?`<div class="cu-gros cu-boum">${m.mort===1?'Dans le vide !':'Boum !'}</div>`:'')+resultats(e,'m'),h); }
function hudT(G,e,ids,mine,h0){ const h=$('cu-hud'); if(!h) return; const m=G.moi, haut=i=>{ const s=etatT(G,i); return e.d[i]??(s?(s.mort===3?s.fige:s.b.length-1):G.j[i]?.h||0); };
 maj('cu-a',`<div class="cu-etage">${h0}<small>${h0>1?'étages':'étage'}</small></div>`,h);
 maj('cu-b',classement(e,ids,haut,''),h);
 maj('cu-c',compte()||(S.p==='course'&&m&&!m.mort&&m.b.length<3?'<div class="cu-astuce">Touche pour poser ! 👆</div>':'')+(S.p==='course'&&m?.mort?`<div class="cu-gros cu-boum">Raté !</div>`:'')+resultats(e,'étages'),h); }

/* Entre deux parties : on rend la mémoire de la carte graphique */
function liberer(R){ R.sc.traverse(o=>{ o.geometry?.dispose(); const m=o.material; if(m) for(const x of Array.isArray(m)?m:[m]){ x.map?.dispose(); x.dispose(); } if(o.isInstancedMesh) o.dispose(); }); R.sc.background?.dispose?.(); }
/* ---------- La boucle ---------- */
let tourne=0, derI=0, derA=0;
function boucle(){ if(!enJeu()){ tourne=0; return; } requestAnimationFrame(boucle); const t=performance.now(), dt=Math.min(.05,(t-derI)/1000); derI=t; avancer(); derA=t;
 const bs=$('cu-son'); if(bs&&bs.textContent!==(SON.on?'🔊':'🔇')) bs.textContent=SON.on?'🔊':'🔇';
 if(!robot&&THREE&&$('cu-zone')){ try{ moteur(); if(S.jeu===K1) dessinerCR(t,dt); else dessinerT(t,dt); }catch(err){ console.error('[cubes]',err); } }
 else if(!robot&&$('cu-hud')&&!THREE) maj('cu-c','<div class="cu-gros cu-charge">Chargement de la 3D…</div>',$('cu-hud')); }
setInterval(()=>{ const j=enJeu(), t=performance.now(); document.documentElement.classList.toggle('cubes-on',j&&!robot);
 if(j&&t-derA>200){ derA=t; avancer(); } if(j&&!tourne&&(!document.hidden||robot)){ tourne=1; derI=t; requestAnimationFrame(boucle); }
 if(!j){ if(C||W){ C=W=null; for(const k in hudPrec) delete hudPrec[k]; for(const R of [R1,R2]) if(R) liberer(R); R1=R2=null; } } },100);
if(robot) setInterval(()=>{ if(enJeu()) avancer(); },60);

const st=document.createElement('style'); st.textContent=`
.cu-zone{position:relative;width:100%;height:62vh;border-radius:18px;overflow:hidden;background:#1d1a46;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;cursor:pointer}
.cu-zone canvas.cu-toile{position:absolute;inset:0;width:100%;height:100%;aspect-ratio:auto;border-radius:0;background:none;display:block}
.cu-hud{position:absolute;inset:0;pointer-events:none;color:#fff;font-weight:800;text-shadow:0 2px 0 #0007,0 0 14px #0005}
.cu-dist{position:absolute;left:14px;top:6px;font-size:2.3rem;line-height:1.1}.cu-dist small{font-size:1rem}.cu-vit{position:absolute;left:15px;top:50px;font-size:.85rem;color:#fff8e0}
.cu-etage{position:absolute;left:0;right:0;top:10px;text-align:center;font-size:3.4rem;line-height:1}.cu-etage small{display:block;font-size:.85rem;letter-spacing:.08em;opacity:.85}
.cu-classe{position:absolute;right:8px;top:8px;display:grid;gap:3px;font-size:.78rem;font-weight:700;background:#0c0a2066;border-radius:12px;padding:6px 9px;text-shadow:none;max-width:46%}
.cu-classe div{display:flex;align-items:center;gap:5px;white-space:nowrap;overflow:hidden}.cu-classe i{flex:none;width:10px;height:10px;border-radius:3px}.cu-classe b{margin-left:auto;padding-left:6px;color:#ffd166}.cu-classe .cu-moi{color:#9fe6ff}.cu-classe .cu-ko{opacity:.45;text-decoration:line-through}
.cu-gros{position:absolute;inset:0;display:grid;place-items:center;font-size:5rem;color:#ffd166;-webkit-text-stroke:2px #0c0a20;animation:cu-zoom .5s ease-out}.cu-boum{font-size:2.6rem;color:#ff6b81}.cu-charge{font-size:1.4rem;color:#fff;animation:none}
.cu-astuce{position:absolute;left:0;right:0;bottom:22%;text-align:center;font-size:1.3rem;animation:cu-bat 1s ease-in-out infinite alternate}
.cu-pop{position:absolute;left:0;right:0;top:30%;text-align:center;font-size:2rem;-webkit-text-stroke:1.5px #0c0a20;animation:cu-pop .9s ease-out forwards}
.cu-res{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92%,380px);background:#1f1c48ee;border-radius:20px;padding:14px 18px;text-shadow:none;pointer-events:auto;animation:cu-zoom .4s ease-out}.cu-res h2{text-align:center;margin-bottom:6px}.cu-res .rang{font-weight:650}.cu-res i{font-style:normal}
.cu-son{position:absolute;right:8px;bottom:8px;padding:6px 10px;font-size:1.05rem;background:#0c0a2077;border-radius:12px}
.cu-aide{font-size:.9rem}
.cubes-on,.cubes-on body{overscroll-behavior:none}.cubes-on #joueurs{display:none}
@keyframes cu-zoom{from{transform:scale(1.6);opacity:0}}.cu-res{animation-name:cu-res}@keyframes cu-res{from{transform:translate(-50%,-50%) scale(.7);opacity:0}}
@keyframes cu-pop{0%{transform:scale(.4);opacity:0}20%{transform:scale(1.2);opacity:1}100%{transform:translateY(-40px);opacity:0}}@keyframes cu-bat{to{transform:translateY(-8px)}}
@media(prefers-reduced-motion:reduce){.cu-gros,.cu-pop,.cu-astuce,.cu-res{animation:none}}`;
document.head.append(st);
/* Pour les essais seulement (JEUX.cuberun.auto=1 : mon cube joue tout seul, comme le robot) */
JEUX[K1].vu=()=>({C,R:R1,REN,piste,pasCR,piloteCR,neufCR,vit}); JEUX[K2].vu=()=>({W,R:R2,REN,neufT,pasT,piloteT,poserT});
})();
