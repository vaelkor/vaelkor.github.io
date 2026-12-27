'use strict';
/* Duel de blocs. Chacun calcule sa grille et diffuse un message 't' (grille + totaux) ; l'arbitre ne gère que les éliminations.
   Lignes envoyées : chaque message porte le TOTAL envoyé à chacun depuis le début de la manche, et le total déjà reçu de chacun.
   Un message perdu est donc rattrapé par le suivant, et un message répété ne compte pas deux fois. */
(()=>{
const JEU='tetris', DUREE=360000, SUBITE=180, LG=10, HT=22, CACHE=2;
const COULEURS=['','#ff6b81','#6cc5ff','#3ddc97','#ffd166','#a98bff','#ff9d4d','#f0eaff','#6b668f'];
/* Les 7 pièces : [taille de la boîte, cases], puis leurs 4 rotations */
const FORMES=[null,[4,[[0,1],[1,1],[2,1],[3,1]]],[2,[[0,0],[1,0],[0,1],[1,1]]],[3,[[1,0],[0,1],[1,1],[2,1]]],[3,[[1,0],[2,0],[0,1],[1,1]]],[3,[[0,0],[1,0],[1,1],[2,1]]],[3,[[0,0],[0,1],[1,1],[2,1]]],[3,[[2,0],[0,1],[1,1],[2,1]]]]
 .map(f=>{ if(!f) return null; const r=[f[1]]; for(let k=0;k<3;k++) r.push(r[k].map(([x,y])=>[f[0]-1-y,x])); return r; });
const DECALE=[[0,0],[-1,0],[1,0],[0,1],[-1,1],[1,1],[0,-1],[-1,-1],[1,-1],[-2,0],[2,0],[0,-2]];
let T=null; // la manche en cours, vue de chez moi
const enJeu=()=>S?.jeu===JEU&&(S.p==='pret'||S.p==='course'||S.p==='res');
const ligneVide=()=>Array(LG).fill(0), entier=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;

/* ---------- Règles d'une grille ---------- */
function piece(n){ while(T.suite.length<=n){ const s=[1,2,3,4,5,6,7]; for(let i=7;i>1;){ T.al=(T.al*48271)%2147483647; const j=T.al%i--; [s[i],s[j]]=[s[j],s[i]]; } T.suite.push(...s); } return T.suite[n]; }
const libre=(g,t,ro,x,y)=>FORMES[t][ro].every(([a,b])=>x+a>=0&&x+a<LG&&y+b<HT&&y+b>=0&&!g[y+b][x+a]);
const auFond=(g,t,ro,x,y)=>{ while(libre(g,t,ro,x,y+1)) y++; return y; };
function neuf(n){ return {g:Array.from({length:HT},ligneVide),i:0,t:0,ro:0,x:0,y:0,res:0,ech:0,att:[],combo:-1,quatre:0,env:Array(n).fill(0),recu:Array(n).fill(0),l:0,sub:0,no:0,ch:0,sol:0,rem:0,bas:0,mort:0}; }
function entree(m,t){ m.t=t||piece(m.i++); m.ro=0; m.x=m.t===2?4:3; m.y=0; m.no++; m.ch=T.tenu.b?-150:0; m.sol=m.rem=0; if(!libre(m.g,m.t,0,m.x,0)) return perdre(m); if(libre(m.g,m.t,0,m.x,1)) m.y=1; m.bas=m.y; T.sale=Math.max(T.sale,1); }
function perdre(m){ if(m.mort) return; m.mort=1; m.tm=performance.now(); T.sale=2; sauver(m); T.ko=performance.now(); envoi(m); agir({ko:1}); }
function bouge(m){ T.sale=Math.max(T.sale,1); if(m.sol&&m.rem<12){ m.sol=0; m.rem++; } }
function bouger(m,d){ if(!libre(m.g,m.t,m.ro,m.x+d,m.y)) return false; m.x+=d; bouge(m); return true; }
function tourner(m,s=1){ const r=(m.ro+s+4)%4; for(const [a,b] of DECALE) if(libre(m.g,m.t,r,m.x+a*s,m.y+b)){ m.ro=r; m.x+=a*s; m.y+=b; bouge(m); return true; } return false; }
function descendre(m){ if(!libre(m.g,m.t,m.ro,m.x,m.y+1)) return false; m.y++; if(m.y>m.bas){ m.bas=m.y; m.rem=0; m.sol=0; } T.sale=Math.max(T.sale,1); return true; }
function lacher(m){ m.y=auFond(m.g,m.t,m.ro,m.x,m.y); poser(m); }
function garder(m){ if(m.ech) return; m.ech=1; const r=m.res; m.res=m.t; entree(m,r); }
function vivant(i){ return !S.e.m[i]&&enVie(i)&&!(T.j[i]?.mort); }
function cible(){ const q=S.e.q, k=q.indexOf(moi); if(k<0) return -1; for(let n=1;n<q.length;n++) if(vivant(q[(k+n)%q.length])) return (k+n)%q.length; return -1; }
function attaquer(m,n){ const c=cible(); if(c>=0) m.env[c]+=n; T.sale=2; }
function poser(m){
  for(const [a,b] of FORMES[m.t][m.ro]) m.g[m.y+b][m.x+a]=m.t;
  const pleines=m.g.flatMap((l,y)=>l.every(Boolean)?[y]:[]), n=pleines.length;
  if(n){ m.g=[...Array.from({length:n},ligneVide),...m.g.filter((l,y)=>!pleines.includes(y))]; m.l+=n; m.combo++;
    let a=[0,0,1,2,4][n]+Math.min(4,(m.combo+1)>>1)+(n===4&&m.quatre?1:0); m.quatre=n===4?1:0; const tot=a;
    while(a&&m.att.length){ const x=Math.min(a,m.att[0].n); a-=x; m.att[0].n-=x; if(!m.att[0].n) m.att.shift(); }
    T.eclair={l:pleines,t:performance.now()}; T.dit={x:['','','Double !','Triple !','Quadruple !'][n]||(m.combo?'Enchaînement x'+(m.combo+1):''),y:tot?(a?'+'+a+' chez l’autre':'Bien paré !'):'',t:performance.now()};
    if(a) attaquer(m,a);
  } else { m.combo=-1; let place=8; while(place&&m.att.length&&T.h-m.att[0].t>400){ const q=m.att[0], x=Math.min(place,q.n); place-=x; q.n-=x; if(!q.n) m.att.shift(); for(let k=0;k<x;k++){ if(m.g.shift().some(Boolean)) m.deb=1; const l=Array(LG).fill(8); l[q.c]=0; m.g.push(l); } } }
  T.sale=2; m.ech=0; if(m.deb) perdre(m); else { entree(m); sauver(m); }
}
/* Ma grille survit à un rechargement de la page */
function sauver(m){ mem.s('nbBlocs',JSON.stringify({c:T.cle+'/'+T.pas,m:{...m,bot:undefined}})); }
function reprendre(m){ try{ const s=JSON.parse(mem.g('nbBlocs')); if(s?.c!==T.cle+'/'+T.pas||s.m.g.length!==HT) return; Object.assign(m,s.m); for(const a of m.att) a.t=T.h; if(!m.mort) entree(m,m.t); return true; }catch{} }

/* ---------- Réseau ---------- */
function envoi(m){ T.sale=0; T.env=performance.now(); T.num=Math.max(T.num+1,Date.now());
  envoyer({ty:'t',p:T.pas,n:T.num,g:m.g.slice(CACHE).map(l=>l.join('')).join('').replace(/^(0{10})+/,''),c:m.mort?0:[m.t,m.ro,m.x,m.y],o:m.env,r:m.recu,l:m.l,x:m.mort}); }
const avantTR=recevoirTR;
recevoirTR=m=>{ if(S?.jeu!==JEU) return avantTR(m); const q=S.e.q, o=T?.j[m.de], bon=l=>Array.isArray(l)&&l.length===q.length&&l.every(v=>entier(v,0,2000));
  if(!o||m.de===moi||!T.pas||m.p!==T.pas||!Number.isFinite(m.n)||m.n<=o.n||typeof m.g!=='string'||m.g.length%10||!/^[0-8]{0,200}$/.test(m.g)||!bon(m.o)||!bon(m.r)||!entier(m.l,0,5000)) return;
  if(m.c&&!(Array.isArray(m.c)&&entier(m.c[0],1,7)&&entier(m.c[1],0,3)&&entier(m.c[2],-3,LG)&&entier(m.c[3],-1,HT))) return;
  Object.assign(o,{n:m.n,muet:0,s:m.g.padStart(200,'0'),c:m.c||null,l:m.l,r:m.r}); if(m.x) o.mort=1;
  const me=T.moi, k=q.indexOf(moi), d=q.indexOf(m.de); if(!me||me.mort) return;
  const n=Math.min(m.o[k],10+Math.floor(T.h/250))-me.recu[d]; // jamais plus que ce qu'on peut vraiment envoyer
  if(n>0){ me.recu[d]+=n; me.att.push({n,c:hasard(LG),t:T.h}); T.recu=performance.now(); T.sale=Math.max(T.sale,1); sauver(me); } };
/* Des lignes parties vers quelqu'un qui venait de perdre : elles vont au suivant */
function reporter(m){ S.e.q.forEach((i,k)=>{ if(i===moi||!m.env[k]||vivant(i)) return; const o=T.j[i]; o.parti??=T.h; if(!o.mort&&T.h-o.parti<1500) return; const n=m.env[k]-Math.min(m.env[k],o.r?.[S.e.q.indexOf(moi)]||0); if(n>0&&cible()>=0){ m.env[k]-=n; attaquer(m,n); sauver(m); } }); }

/* ---------- Le temps qui passe ---------- */
const chuteMs=h=>Math.max(55,700*Math.pow(.87,h/15000));
function preparer1(e){ T={cle:e.gr+'/'+e.i,pas:0,al:(e.gr+e.i*7919)%2147483646+1,suite:[],h:0,j:{},moi:null,tenu:{b:0,g:0,d:0,dir:0,r:0},sale:0,env:0,num:0,ko:0};
  for(let k=0;k<9;k++) T.al=(T.al*48271)%2147483647; for(const i of e.q) if(i!==moi) T.j[i]={n:0,s:'0'.repeat(200),c:null,l:0,mort:0,muet:0}; if(e.q.includes(moi)) T.moi=neuf(e.q.length); }
function etape(m,dt){ T.h+=dt; const k=T.tenu;
  const s=Math.max(0,Math.floor((T.h/1000-SUBITE)/8)); if(s>m.sub){ m.att.push({n:s-m.sub,c:hasard(LG),t:T.h}); m.sub=s; }
  if(robot) PILOTE[JEU](m); if(m.mort||S.p!=='course') return;
  if(k.dir){ k.r-=dt; while(k.r<=0){ k.r+=45; bouger(m,k.dir); } }
  const iv=k.b?Math.min(42,chuteMs(T.h)):chuteMs(T.h); m.ch+=dt; while(m.ch>=iv){ m.ch-=iv; if(!descendre(m)){ m.ch=0; break; } }
  if(!libre(m.g,m.t,m.ro,m.x,m.y+1)){ m.sol+=dt; if(m.sol>=500) poser(m); } }
let der=0;
function avance(t){
  const dt=Math.min(3000,Math.max(0,t-der)); der=t; if(!enJeu()) return; const e=S.e;
  if(T?.cle!==e.gr+'/'+e.i) preparer1(e); const m=T.moi;
  if(S.p==='course'&&T.pas!==S.pas){ T.pas=S.pas; T.h=Math.max(0,DUREE-(fin-Date.now())); if(T.h<1500) T.h=0; if(m&&!reprendre(m)) entree(m); if(!robot&&m){ if(document.activeElement?.tagName==='BUTTON') document.activeElement.blur(); scrollTo(0,0); } }
  else if(S.p==='course'&&T.pas){ if(!m) T.h+=dt; else if(m.mort) T.h+=dt; else if(e.m[moi]){ m.mort=1; m.tm=t; T.sale=2; } else { for(let r=dt;r>0&&!m.mort&&S.p==='course';r-=16) etape(m,Math.min(16,r)); if(!m.mort&&e.q.length>2) reporter(m); }
    if(m){ if(m.mort&&!e.m[moi]&&t-T.ko>3000&&S.p==='course'){ T.ko=t; agir({ko:1}); } const a=t-T.env; if(S.p==='course'&&(T.sale===2&&a>90||T.sale&&a>(e.q.length>4?450:250)||a>1000)) envoi(m); } }
}
let tourne=0;
function boucle(){ if(!enJeu()){ tourne=0; return; } requestAnimationFrame(boucle); avance(performance.now()); if(!robot) dessiner(performance.now()); }
/* Page en arrière-plan : plus d'images, mais les pièces continuent de tomber */
setInterval(()=>{ const t=performance.now(), j=enJeu(); document.documentElement.classList.toggle('tetris-on',j&&!robot); if(j&&t-der>200) avance(t);
  if(j&&!tourne&&!document.hidden){ tourne=1; requestAnimationFrame(boucle); } if(!j) T=null; },100);
/* L'arbitre sort ceux qui sont partis (compté en tours d'horloge : s'il se réveille d'une pause, il laisse le temps aux messages d'arriver) */
const parti={};
setInterval(()=>{ if(!estHote()||S.jeu!==JEU||S.p!=='course'){ for(const i in parti) delete parti[i]; return; } const e=S.e; let ch=0;
  for(const i of e.q){ if(e.m[i]||S.p!=='course') continue; parti[i]=enVie(i)?0:(parti[i]||0)+1; const o=T?.pas===S.pas&&i!==moi?T.j[i]:null; if(o) o.muet++; if(parti[i]>=10||o&&o.muet>40){ JEUX[JEU].sortir(e,i); ch=1; } } if(ch) diffuser(); },500);

/* ---------- Le jeu, côté arbitre ---------- */
JEUX[JEU]={ico:'🧱',nom:'Duel de blocs',txt:'Empile, fais des lignes, envoie-les chez l’autre',long:1,
 init(e){ e.q=[...actifs()]; e.w={}; e.i=0; e.gr=1+hasard(1e9); e.but=e.q.length>2?1:2; this.manche(e); },
 manche(e){ e.m={}; e.o=[]; e.g=null; phase('pret',3000); },
 sortir(e,p){ if(S.p!=='course'||e.m[p]) return; e.m[p]=1; e.o.push(p); const v=e.q.filter(i=>!e.m[i]); if(v.length<2) this.donner(e,v[0]||null); },
 donner(e,g){ e.g=g; if(g){ e.w[g]=(e.w[g]||0)+1; if(e.but===2) gagner(g,80); else { gagner(g,200); [...e.o].reverse().filter(i=>i!==g).forEach((i,k)=>gagner(i,place[Math.min(k+1,3)])); } } phase('res',3500); },
 action(e,p,a){ if(a.ko===1&&e.q.includes(p)) this.sortir(e,p); },
 fin(e){ if(S.p==='pret'){ phase('course',DUREE); S.duree=0; return; }
  if(S.p==='course'){ const h=i=>i===moi?haut(T.moi.g.slice(CACHE).flat()):haut([...(T?.j[i]?.s||'0')]), v=e.q.filter(i=>!e.m[i]).sort((a,b)=>h(a)-h(b)); return this.donner(e,v.length>1&&h(v[0])===h(v[1])?null:v[0]||null); }
  const h=Math.max(0,...Object.values(e.w)); if(h>=e.but||++e.i>=5||e.q.filter(enVie).length<2){ if(e.but===2) for(const i in e.w) if(e.w[i]===h&&h&&Object.values(e.w).filter(x=>x===h).length===1) gagner(i,60); return terminer(); } this.manche(e); },
 vue(e){ const tel=matchMedia('(pointer:coarse)').matches, b=(k,i,t,c='')=>`<button data-tetris="${k}" class="${c}"><i>${i}</i>${t}</button>`;
  return {v:'<canvas id="tetris-toile" role="img" aria-label="Ta grille au milieu, celle des autres à droite"></canvas>',
   k:!e.q.includes(moi)?'<p class="centre">Tu regardes, tu joueras à la prochaine partie !</p>':tel?`<div class="tetris-pad">${b('g','⬅️','Gauche')}${b('d','➡️','Droite')}${b('r','🔄','Tourne','pri tetris-deux')}${b('b','⬇️','Descends')}${b('c','📦','Réserve')}${b('x','⏬','Lâche !','tetris-deux tetris-lache')}</div>`:'<p class="centre"><b>← →</b> bouger · <b>↑</b> tourner · <b>↓</b> descendre · <b>Espace</b> lâcher · <b>C</b> réserve</p>'}; },
 etat:()=>T};
const haut=l=>{ const i=l.findIndex(v=>+v); return i<0?0:20-Math.floor(i/10); };

/* ---------- Commandes ---------- */
const CODES={ArrowLeft:'g',KeyA:'g',ArrowRight:'d',KeyD:'d',ArrowDown:'b',KeyS:'b',ArrowUp:'r',KeyW:'r',KeyX:'r',Space:'x',KeyC:'c'};
const peut=()=>S?.jeu===JEU&&S.p==='course'&&T?.pas===S.pas&&T.moi&&!T.moi.mort?T.moi:null;
function appuyer(k){ if(!T) return; const n=T.tenu, m=peut(); if(k==='g'||k==='d'){ n[k]=1; n.dir=k==='g'?-1:1; n.r=170; if(m) bouger(m,n.dir); } else if(k==='b'){ n.b=1; if(m) descendre(m); } else if(m) k==='r'?tourner(m):k==='x'?lacher(m):garder(m); }
function relever(k){ if(!T) return; const n=T.tenu; if(k==='b') n.b=0; else if(k==='g'||k==='d'){ n[k]=0; const d=n.g?-1:n.d?1:0; if(d!==n.dir){ n.dir=d; n.r=170; } } }
const toutLever=()=>{ for(const k of 'gdb') relever(k); };
const ecrit=()=>/INPUT|TEXTAREA/.test(document.activeElement?.tagName);
document.addEventListener('keydown',e=>{ const k=CODES[e.code]; if(!k||!enJeu()||e.ctrlKey||e.altKey||e.metaKey||ecrit()) return; e.preventDefault(); if(!e.repeat) appuyer(k); });
document.addEventListener('keyup',e=>{ const k=CODES[e.code]; if(!k||!enJeu()) return; relever(k); if(!ecrit()) e.preventDefault(); });
addEventListener('blur',toutLever); document.addEventListener('visibilitychange',()=>{ if(document.hidden) toutLever(); });
const doigts={}; let geste=null, A=null; // A = disposition du dessin
const sc=$('scene');
sc.addEventListener('pointerdown',e=>{ const b=e.target.closest?.('[data-tetris]'); if(b){ e.preventDefault(); if(document.activeElement?.tagName==='INPUT') document.activeElement.blur(); doigts[e.pointerId]=b.dataset.tetris; b.classList.add('tetris-bas'); try{ b.setPointerCapture(e.pointerId); }catch{} appuyer(b.dataset.tetris); return; }
  if(e.target.id==='tetris-toile'&&e.pointerType!=='mouse'&&!geste){ e.preventDefault(); if(document.activeElement?.tagName==='INPUT') document.activeElement.blur(); geste={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),no:T?.moi?.no}; try{ e.target.setPointerCapture(e.pointerId); }catch{} } });
sc.addEventListener('pointermove',e=>{ if(geste?.id!==e.pointerId) return; const m=peut(), p=Math.max(18,(A?.c||20)*.95); if(!m) return;
  while(Math.abs(e.clientX-geste.x)>=p){ const d=Math.sign(e.clientX-geste.x); geste.x+=d*p; geste.b=1; geste.y=e.clientY; bouger(m,d); }
  while(e.clientY-geste.y>=p){ geste.y+=p; geste.b=1; if(m.no===geste.no) descendre(m); } if(e.clientY<geste.y) geste.y=e.clientY; });
function lever(e){ if(doigts[e.pointerId]){ const k=doigts[e.pointerId]; delete doigts[e.pointerId]; if(!Object.values(doigts).includes(k)) relever(k); for(const b of document.querySelectorAll('.tetris-bas')) if(!Object.values(doigts).includes(b.dataset.tetris)) b.classList.remove('tetris-bas'); }
  if(geste?.id!==e.pointerId) return; const g=geste, m=peut(), d=performance.now()-g.t, dx=e.clientX-g.x0, dy=e.clientY-g.y0; geste=null; if(!m||e.type!=='pointerup') return;
  if(d<320&&dy>55&&dy>Math.abs(dx)*2){ if(m.no===g.no) lacher(m); } else if(!g.b&&d<350&&Math.hypot(dx,dy)<14){ const r=$('tetris-toile')?.getBoundingClientRect(); r&&A&&e.clientX-r.left<A.gx-4&&e.clientY-r.top<A.res?garder(m):tourner(m); } }
for(const t of ['pointerup','pointercancel']) document.addEventListener(t,lever);
sc.addEventListener('click',e=>{ const b=e.target.closest('[data-tetris]'); if(b&&e.detail===0){ appuyer(b.dataset.tetris); relever(b.dataset.tetris); } });
sc.addEventListener('contextmenu',e=>{ if(enJeu()) e.preventDefault(); });
for(const t of ['touchmove','gesturestart']) document.addEventListener(t,e=>{ if(enJeu()&&(t!=='touchmove'||e.touches.length>1||e.target.closest?.('#tetris-toile,.tetris-pad'))&&e.cancelable) e.preventDefault(); },{passive:false});

/* ---------- Dessin ---------- */
const couche={}; const pti=matchMedia('(max-height:480px) and (orientation:landscape)');
function carreau(v,c,z){ const k=v+'/'+c+'/'+z; if(couche[k]) return couche[k]; if(Object.keys(couche).length>80) for(const i in couche) delete couche[i]; const t=couche[k]=document.createElement('canvas'), n=Math.max(1,Math.round(c*z)); t.width=t.height=n; const x=t.getContext('2d'); x.scale(n/c,n/c);
  x.fillStyle=COULEURS[v]; x.beginPath(); x.roundRect(.7,.7,c-1.4,c-1.4,c*.27); x.fill(); x.fillStyle='#0000002b'; x.beginPath(); x.roundRect(.7,c*.62,c-1.4,c*.38-.7,[0,0,c*.27,c*.27]); x.fill(); x.fillStyle=v===8?'#ffffff22':'#ffffff8c'; x.beginPath(); x.arc(c*.34,c*.33,c*.11,0,7); x.fill(); return t; }
let mesure=0;
function dispo(z,t){ if(A&&A.z===z&&t-mesure<250) return; mesure=t; const L=Math.min(620,z.parentElement.clientWidth), k=$('z-k'), H=Math.max(200,Math.min(640,innerHeight-z.getBoundingClientRect().top-scrollY-(pti.matches?0:(k?.offsetHeight||0)+12)-($('reac').offsetHeight||8)-4));
  const c=Math.max(9,Math.floor(Math.min(H/20,(L-16)/16.8))), h=c*20, reste=L-10*c-16, gl=Math.min(reste*.4,c*4.6), dl=Math.min(reste-gl,c*7), gx=Math.round((L-10*c-16-gl-dl)/2+gl+8), dpr=Math.min(3,devicePixelRatio||1);
  if(A&&A.z===z&&A.L===L&&A.h===h&&A.dpr===dpr) return; A={z,L,h,c,gl,dl,gx,dx:gx+10*c+8,dpr,res:gl*.85+22}; z.width=Math.round(L*dpr); z.height=Math.round(h*dpr); z.style.width=L+'px'; z.style.height=h+'px'; }
function texte(x,s,X,Y,f,c,al='center',mx){ x.font=`750 ${f}px system-ui`; x.textAlign=al; x.fillStyle=c; x.fillText(s,X,Y,mx); }
function gros(x,s,X,Y,f,c,mx){ x.font=`800 ${f}px system-ui`; x.textAlign='center'; x.lineJoin='round'; x.lineWidth=f*.22; x.strokeStyle='#0c0a20'; x.strokeText(s,X,Y,mx); x.fillStyle=c; x.fillText(s,X,Y,mx); }
function petite(x,t,X,Y,c,z){ const f=FORMES[t][0], a=Math.min(...f.map(p=>p[0])), b=Math.max(...f.map(p=>p[0]))+1, d=Math.min(...f.map(p=>p[1])), e=Math.max(...f.map(p=>p[1]))+1; for(const [i,j] of f) x.drawImage(carreau(t,c,z),X+(i-(a+b)/2)*c,Y+(j-(d+e)/2)*c,c,c); }
const points=i=>S.e.but>1?'●'.repeat(Math.min(2,S.e.w[i]||0)).padEnd(2,'○'):'';
/* Une grille reçue (celle d'un autre) */
function grille(x,s,p,X,Y,c,z){ x.fillStyle='#100e2b'; x.beginPath(); x.roundRect(X-2,Y-2,c*10+4,c*20+4,4); x.fill();
  const u=(v,i,j)=>{ if(c>=12) x.drawImage(carreau(v,c,z),X+i*c,Y+j*c,c,c); else { x.fillStyle=COULEURS[v]; x.fillRect(X+i*c,Y+j*c,c-.6,c-.6); } };
  for(let k=0;k<200;k++) if(s[k]!=='0') u(+s[k],k%10,Math.floor(k/10)); if(p) for(const [a,b] of FORMES[p[0]][p[1]]){ const i=p[2]+a, j=p[3]+b-CACHE; if(i>=0&&i<10&&j>=0&&j<20) u(p[0],i,j); } }
function dessiner(t){ const z=$('tetris-toile'); if(!z||!T) return; dispo(z,t); const e=S.e, m=T.moi, {c,gx,gl,dx,dl,h,dpr}=A, x=z.getContext('2d'); x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,A.L,h);
  const autres=e.q.filter(i=>i!==moi), k=e.q.indexOf(moi), enCourse=S.p==='course'&&T.pas; let suivi=null; if(!m||m.mort&&enCourse&&t-(m.tm||0)>1800&&autres.length>1) suivi=autres.find(vivant)||(m?null:autres[0]);
  const mil=gx+5*c;
  if(suivi) grille(x,T.j[suivi].s,T.j[suivi].c,gx,0,c,dpr);
  else { x.fillStyle='#100e2b'; x.fillRect(gx,0,c*10,h); x.fillStyle='#ffffff0b'; for(let i=0;i<10;i+=2) x.fillRect(gx+i*c,0,c,h);
    if(m){ for(let j=CACHE;j<HT;j++) for(let i=0;i<LG;i++) if(m.g[j][i]) x.drawImage(carreau(m.g[j][i],c,dpr),gx+i*c,(j-CACHE)*c,c,c);
      if(m.t&&!m.mort&&enCourse){ const f=auFond(m.g,m.t,m.ro,m.x,m.y), F=FORMES[m.t][m.ro]; x.strokeStyle=COULEURS[m.t]; x.lineWidth=1.6; if(f>m.y) for(const [a,b] of F) if(f+b>=CACHE){ x.globalAlpha=.16; x.fillStyle=COULEURS[m.t]; x.beginPath(); x.roundRect(gx+(m.x+a)*c+1.5,(f+b-CACHE)*c+1.5,c-3,c-3,c*.24); x.fill(); x.globalAlpha=.85; x.stroke(); } x.globalAlpha=1;
        for(const [a,b] of F) if(m.y+b>=CACHE) x.drawImage(carreau(m.t,c,dpr),gx+(m.x+a)*c,(m.y+b-CACHE)*c,c,c); }
      if(T.eclair&&t-T.eclair.t<220&&!calme.matches){ x.globalAlpha=1-(t-T.eclair.t)/220; x.fillStyle='#fff'; for(const y of T.eclair.l) x.fillRect(gx,(y-CACHE)*c,c*10,c); x.globalAlpha=1; }
      const a=m.att.reduce((s,q)=>s+q.n,0); if(a&&!m.mort){ x.fillStyle='#ff6b81'; x.fillRect(gx-6,h-Math.min(20,a)*c,5,Math.min(20,a)*c); }
      if(m.mort){ x.fillStyle='#17153ab0'; x.fillRect(gx,0,c*10,h); } } }
  x.strokeStyle=t-(T.recu||-1e4)<350?'#ff6b81':'#4b4691'; x.lineWidth=2; x.strokeRect(gx-.5,1,c*10+1,h-2);
  // À gauche : réserve, suivantes, vitesse
  const fx=Math.max(10,Math.min(14,gl/5.4)), gm=gx-8-gl/2, hb=gl*.85, boite=(y,n)=>{ x.fillStyle='#242152'; x.beginPath(); x.roundRect(gm-gl/2,y,gl,n,8); x.fill(); };
  if(m){ texte(x,'Réserve',gm,fx,fx,'#b7b1dd','center',gl); boite(fx+5,hb); if(m.res){ x.globalAlpha=m.ech?.4:1; petite(x,m.res,gm,fx+5+hb/2,gl/5,dpr); x.globalAlpha=1; }
    const y2=fx*2+hb+16, n=h>330?3:1; texte(x,'Suivante'+(n>1?'s':''),gm,y2,fx,'#b7b1dd','center',gl); boite(y2+5,hb*(n>1?2.5:1)); if(S.p!=='pret') for(let q=0;q<n;q++) petite(x,piece(m.i+q),gm,y2+5+hb*(q?.5+q*.75:.5),q?gl/6.5:gl/5,dpr);
    let y=y2+5+hb*(n>1?2.5:1)+fx+12; for(const [a,b] of [['Vitesse',1+Math.floor(T.h/15000)],['Lignes',m.l],...(e.but>1?[['Toi',points(moi)]]:[])]){ if(y+fx*1.6>h) break; texte(x,a,gm,y,fx,'#b7b1dd','center',gl); texte(x,b,gm,y+fx*1.4,fx*1.35,'#ffd166','center',gl); y+=fx*3.1; } }
  // À droite : les autres
  const l=autres, col=l.length>1?2:1, rg=Math.ceil(l.length/col), en=fx+(e.but>1?fx+5:3), mc=Math.max(1.5,Math.min((dl-(col-1)*8-4)/col/10,(h/rg-en-9)/20)), lw=dl/col, ci=m&&!m.mort&&enCourse&&l.length>1?cible():-1;
  l.forEach((i,n)=>{ const o=T.j[i], X=dx+lw*(n%col)+lw/2, Y=Math.floor(n/col)*(mc*20+en+9), mort=o.mort||e.m[i]||!enVie(i); texte(x,(e.q[ci]===i?'🎯':'')+(S.j[i]?.n||'?'),X,Y+fx-1,fx,AUTOS[e.q.indexOf(i)],'center',lw-3); if(e.but>1) texte(x,points(i),X,Y+fx*2+2,fx*1.1,'#ffd166');
    grille(x,o.s,mort?null:o.c,X-mc*5,Y+en+2,mc,dpr); if(mort){ x.fillStyle='#17153ab8'; x.fillRect(X-mc*5,Y+en+2,mc*10,mc*20); texte(x,'💥',X,Y+en+mc*11,mc*5,'#fff'); } });
  // Par-dessus
  if(T.dit&&t-T.dit.t<1100&&!m?.mort&&enCourse){ x.globalAlpha=Math.min(1,(1100-(t-T.dit.t))/300); const y=h*.3-(calme.matches?0:(t-T.dit.t)/50); if(T.dit.x) gros(x,T.dit.x,mil,y,c*1.25,'#ffd166',c*9.4); if(T.dit.y) gros(x,T.dit.y,mil,y+c*1.5,c,'#3ddc97',c*9.4); x.globalAlpha=1; }
  if(S.p==='pret'){ const r=fin-Date.now(); gros(x,String(Math.max(1,Math.min(3,Math.ceil(r/1000)))),mil,h*.45,c*5,'#ffd166',c*9); if(m&&matchMedia('(pointer:coarse)').matches){ texte(x,'Boutons, ou sur la grille :',mil,h*.62,c*.68,'#f7f4ff','center',c*9.4); texte(x,'glisse, touche pour tourner,',mil,h*.67,c*.68,'#f7f4ff','center',c*9.4); texte(x,'coup vers le bas pour lâcher',mil,h*.72,c*.68,'#f7f4ff','center',c*9.4); } }
  else if(enCourse&&T.h<700) gros(x,'GO !',mil,h*.45,c*3,'#ffd166',c*9);
  else if(S.p==='res'){ gros(x,e.g===moi?'Gagné !':e.g?(S.j[e.g]?.n||'?'):'Égalité !',mil,h*.42,c*1.9,e.g?AUTOS[e.q.indexOf(e.g)]:'#fff',c*9.4); if(e.g&&e.g!==moi) gros(x,'gagne !',mil,h*.42+c*2,c*1.5,'#fff',c*9.4); }
  else if(suivi) gros(x,S.j[suivi]?.n||'?',mil,c*1.3,c,'#fff',c*9);
  else if(m?.mort) gros(x,'Ça déborde !',mil,h*.42,c*1.5,'#ff6b81',c*9.4);
  if(enCourse&&T.h>SUBITE*1000&&T.h<SUBITE*1000+3500) gros(x,'Le sol monte !',mil,h*.2,c*1.2,'#ff6b81',c*9.4);
}

/* ---------- Le robot : hauteur, trous, bosses et lignes ; une erreur de temps en temps ---------- */
function noter(g,t,ro,x,y){ const n=g.map(l=>[...l]); for(const [a,b] of FORMES[t][ro]) n[y+b][x+a]=t; const r=n.filter(l=>!l.every(Boolean)), li=HT-r.length; while(r.length<HT) r.unshift(ligneVide()); let s=0, trous=0, bos=0, av=-1, mx=0;
  for(let i=0;i<LG;i++){ let j=0; while(j<HT&&!r[j][i]) j++; const h=HT-j; for(;j<HT;j++) if(!r[j][i]) trous++; s+=h; mx=Math.max(mx,h); if(av>=0) bos+=Math.abs(av-h); av=h; } return -.51*s-.75*trous-.2*bos+[0,.6,1.7,2.8,5][li]-(mx>15?(mx-15)*2:0); }
function coups(m,t){ const r=[]; for(let ro=0;ro<(t===2?1:4);ro++) for(let x=-2;x<LG;x++) if(libre(m.g,t,ro,x,1)||libre(m.g,t,ro,x,0)) r.push({ro,x,s:noter(m.g,t,ro,x,auFond(m.g,t,ro,x,libre(m.g,t,ro,x,1)?1:0))}); return r.sort((a,b)=>b.s-a.s); }
PILOTE[JEU]=m=>{ const t=T.h, b=m.bot||(m.bot={}); if(b.no!==m.no){ const l=coups(m,m.t); b.no=m.no; b.e=0; b.a=t+420+hasard(430); b.c=l[chance(.16)?Math.min(l.length-1,1+hasard(4)):0]; if(b.c&&!m.ech){ const q=coups(m,m.res||piece(m.i))[0]; b.r=q&&q.s>b.c.s+1.5; } else b.r=false; }
  if(t<b.a) return; b.a=t+110+hasard(90); if(b.r) return garder(m); if(!b.c) return lacher(m);
  if(m.ro!==b.c.ro&&b.e<5){ b.e++; tourner(m,(b.c.ro-m.ro+4)%4===3?-1:1); return; } if(m.x!==b.c.x&&b.e<20){ b.e++; if(bouger(m,Math.sign(b.c.x-m.x))) return; } lacher(m); };

const st=document.createElement('style'); st.textContent=`
#tetris-toile{background:none;border-radius:0;aspect-ratio:auto;margin:auto;max-width:100%;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.tetris-on,.tetris-on body{overflow:hidden;overscroll-behavior:none}.tetris-on #joueurs{display:none}.tetris-on #scene{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.tetris-pad{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;touch-action:none}.tetris-pad button{min-width:0;height:58px;padding:4px 2px;font-size:.78rem;line-height:1.15;touch-action:none;-webkit-touch-callout:none}.tetris-pad i{display:block;font-style:normal;font-size:1.35rem;pointer-events:none}.tetris-deux{grid-column:span 2}.tetris-lache{background:#1c6a55}.tetris-bas{filter:brightness(1.35)}
@media(max-height:480px) and (orientation:landscape){.tetris-on #reac{display:none}.tetris-on #scene{grid-template-columns:minmax(0,3fr) minmax(0,2fr);align-items:end}.tetris-on .tetris-pad button{height:72px}}`;
document.head.append(st);
})();
