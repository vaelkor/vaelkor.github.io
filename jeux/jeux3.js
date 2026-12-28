'use strict';
/* Autos-tamponneuses : rouge contre bleu (et les autres couleurs si on est plus de deux), 30 niveaux.
   Chacun calcule sa propre voiture et envoie sa position ; un choc vu d'un seul côté est signalé à l'autre.
   L'arbitre ne reçoit que les KO et décide du gagnant. Le terrain fait 800 sur 800.
   Forme = [x,y,rayon] pour un rond, [x,y,largeur,hauteur] pour un rectangle. */
const AUTOS=['#ff3b4e','#2f8bff','#35d07f','#ffd02e','#b06bff','#ff8a2b','#ff7ac8','#29d3e0','#f4f4ff','#a9744a'], PASTILLE=['🔴','🔵','🟢','🟡','🟣','🟠','🩷','🩵','⚪','🟤'];
const ROND=[[400,400,375]], CARRE=[[40,40,720,720]];
const PISTES=[
 {n:'Le ring',f:'#4d4a86',sol:ROND},
 {n:'Le donut',f:'#a8577e',sol:ROND,trou:[[400,400,115]]},
 {n:'Les piliers',f:'#4b6b8f',sol:CARRE,mur:[[250,250,42],[550,250,42],[250,550,42],[550,550,42]]},
 {n:'La banquise',f:'#9ed8f2',sol:ROND,glace:1},
 {n:'Le flipper',f:'#5a3f95',sol:CARRE,bump:[[400,400,52],[220,220,36],[580,220,36],[220,580,36],[580,580,36]]},
 {n:'Les deux ponts',f:'#5c8a5a',sol:[[30,60,270,680],[500,60,270,680],[290,170,220,120],[290,510,220,120]]},
 {n:'La lave',f:'#5b4a4a',sol:CARRE,lave:[[400,400,95],[170,400,55],[630,400,55]]},
 {n:'L\'autoroute',f:'#4a4f5e',sol:[[30,90,740,620]],tapis:[[60,130,680,120,1],[60,550,680,120,-1]],mur:[[400,400,45]]},
 {n:'Les scies',f:'#6d6157',sol:ROND,scie:[[400,400,175,1.3,0,36],[400,400,175,1.3,Math.PI,36]]},
 {n:'La croix',f:'#8a6a3f',sol:[[270,25,260,750],[25,270,750,260]]},
 {n:'L\'hélice',f:'#3f7d86',sol:ROND,barre:[[400,400,235,1.15]]},
 {n:'Le gruyère',f:'#c79a35',sol:CARRE,trou:[[400,400,58],[210,250,48],[590,250,48],[210,560,48],[590,560,48],[400,160,38],[400,650,38]]},
 {n:'Les quatre îles',f:'#4f9a6c',sol:[[190,190,150],[610,190,150],[190,610,150],[610,610,150],[190,140,420,100],[190,560,420,100],[140,190,100,420],[560,190,100,420]]},
 {n:'Le mini-ring',f:'#a34646',sol:[[400,400,235]]},
 {n:'Patinoire à scies',f:'#a9dff5',sol:CARRE,glace:1,scie:[[400,400,210,1.1,0,34],[400,400,210,1.1,2.094,34],[400,400,210,1.1,4.189,34]]},
 {n:'Le chaos',f:'#5b3a6e',sol:ROND,trou:[[400,130,42],[400,670,42]],bump:[[180,400,34],[620,400,34]],lave:[[400,400,62]],barre:[[400,400,165,-1.4]],scie:[[400,400,270,.8,.8,28]]},
 {n:'Le cœur',f:'#b8456b',sol:[[255,270,190],[545,270,190],[175,300,450,230],[265,500,270,130],[340,600,120,120]]},
 {n:'Le sablier',f:'#a8793a',sol:[[60,40,680,230],[60,530,680,230],[280,240,240,320]]},
 {n:'Le serpent',f:'#4c8f5f',sol:[[60,60,680,170],[60,60,170,430],[60,320,680,170],[570,320,170,430],[60,580,680,170]]},
 {n:'Les tapis fous',f:'#54546b',sol:CARRE,tapis:[[60,70,680,130,1],[60,335,680,130,-1],[60,600,680,130,1]]},
 {n:'Le volcan',f:'#6b3f35',sol:ROND,lave:[[400,400,120]],bump:[[400,190,30],[400,610,30],[190,400,30],[610,400,30]]},
 {n:'Le moulin double',f:'#5f7f4a',sol:CARRE,barre:[[240,240,140,1.3],[560,560,140,-1.3]]},
 {n:'Le labyrinthe',f:'#59648a',sol:CARRE,mur:[[400,180,34],[400,270,34],[400,530,34],[400,620,34],[180,400,34],[270,400,34],[530,400,34],[620,400,34]]},
 {n:'La banquise trouée',f:'#8fcbe8',sol:ROND,glace:1,trou:[[400,400,70],[250,250,40],[550,550,40],[550,250,40],[250,550,40]]},
 {n:'Le couloir',f:'#7a5a86',sol:[[30,260,740,280]],scie:[[400,400,90,1.6,0,28]]},
 {n:'Le casino',f:'#1f7a55',sol:ROND,bump:[[400,400,46],[400,220,30],[400,580,30],[220,400,30],[580,400,30],[275,275,26],[525,525,26]]},
 {n:'Les trois bulles',f:'#3d73a8',sol:[[400,215,185],[215,540,185],[585,540,185],[320,380,160,150]]},
 {n:'La fonderie',f:'#5d5148',sol:CARRE,lave:[[200,200,60],[600,200,60],[200,600,60],[600,600,60]],barre:[[400,400,130,1.6]]},
 {n:'Le grand huit',f:'#96527f',sol:[[400,225,190],[400,575,190]],trou:[[400,225,55],[400,575,55]]},
 {n:'L\'apocalypse',f:'#40304f',sol:CARRE,glace:1,trou:[[150,150,42],[650,650,42]],lave:[[650,150,46],[150,650,46]],barre:[[400,400,150,1.8]],scie:[[400,400,250,-.9,0,30],[400,400,250,-.9,3.14,30]]}
];
const dansForme=(s,x,y)=>s.length===3?Math.hypot(x-s[0],y-s[1])<s[2]:x>s[0]&&x<s[0]+s[2]&&y>s[1]&&y<s[1]+s[3];
const dansUne=(l,x,y)=>!!l&&l.some(s=>dansForme(s,x,y)), auSol=(p,x,y)=>dansUne(p.sol,x,y)&&!dansUne(p.trou,x,y);
/* Tout ce qui se cogne, à l'instant t (secondes depuis le départ) : [x, y, rayon, genre] */
function obstacles(p,t){ const l=[]; for(const m of p.mur||[]) l.push([...m,'mur']); for(const m of p.bump||[]) l.push([...m,'bump']);
  for(const [x,y,R,v,d,r] of p.scie||[]) l.push([x+Math.cos(t*v+d)*R,y+Math.sin(t*v+d)*R,r,'scie']);
  for(const [x,y,L,v] of p.barre||[]) for(let k=-L;k<=L;k+=L/9) l.push([x+Math.cos(t*v)*k,y+Math.sin(t*v)*k,15,'barre']); return l; }
/* Départ : autour du centre, à l'endroit sûr le plus proche */
function departAuto(p,i,n){ const g=Math.PI+i/n*2*Math.PI, vx=400+Math.cos(g)*265, vy=400+Math.sin(g)*265, ob=obstacles(p,0); let m=null, md=1e9;
  for(let x=50;x<=750;x+=20) for(let y=50;y<=750;y+=20){ const d=Math.hypot(x-vx,y-vy); if(d>=md) continue; let ok=ob.every(o=>Math.hypot(x-o[0],y-o[1])>o[2]+55);
    for(let k=0;k<8&&ok;k++){ const a=x+Math.cos(k*.785)*48, b=y+Math.sin(k*.785)*48; ok=auSol(p,a,b)&&!dansUne(p.lave,a,b); } if(ok){ md=d; m=[x,y]; } }
  const [x,y]=m||[vx,vy]; return {x,y,a:Math.atan2(400-y,400-x),vx:0,vy:0,l:100,mort:0,tb:0,hs:0}; }

const RA=27; let V=null;
const COURSE=45000, zoneA=t=>t<20?999:Math.max(110,560-(t-20)*20);
{ const reste={...JEUX}; for(const k in JEUX) delete JEUX[k];
Object.assign(JEUX,{voitures:{ico:'🚗',nom:'Autos-tamponneuses',txt:'Rouge contre bleu : fonce et éjecte l\'autre ! 30 niveaux',
  init(e){ e.q=[...actifs()]; e.w={}; e.i=0; e.n=0; phase('piste',20000); },
  manche(e){ e.m={}; e.clos=0; e.g=null; phase('pret',2600); },
  action(e,p,a){
   if(S.p==='piste'&&Number.isInteger(a.c)&&a.c>=0&&a.c<PISTES.length){ e.n=a.c; this.manche(e); }
   else if(S.p==='course'&&a.ko&&e.q.includes(p)&&!e.m[p]){ e.m[p]=1; const v=e.q.filter(i=>!e.m[i]&&S.j[i]&&!S.j[i].abs); if(v.length<2&&!e.clos){ e.clos=1; S.fin=Math.min(S.fin,Date.now()+(v.length?800:50)); } } },
  fin(e){
   if(S.p==='piste'){ e.n=hasard(PISTES.length); this.manche(e); }
   else if(S.p==='pret') phase('course',COURSE);
   else if(S.p==='course'){ let v=e.q.filter(i=>!e.m[i]&&S.j[i]&&!S.j[i].abs); if(v.length>1){ const l=i=>i===moi?V?.moi?.l||0:V?.a[i]?.l??0, h=Math.max(...v.map(l)); v=v.filter(i=>l(i)===h); }
     e.g=v.length===1?v[0]:null; if(e.g){ e.w[e.g]=(e.w[e.g]||0)+1; gagner(e.g,40); } phase('res',3400); }
   else { const h=Math.max(0,...Object.values(e.w)); if(h>=4||++e.i>=10||e.q.filter(i=>S.j[i]&&!S.j[i].abs).length<2){ for(const i in e.w) if(e.w[i]===h) gagner(i,60); return terminer(); } e.n=(e.n+1)%PISTES.length; this.manche(e); } },
  vue(e){
   const sc=e.q.map((i,k)=>`${PASTILLE[k]} ${nom(i)} <b>${+e.w[i]||0}</b>`).join(' · ');
   if(S.p==='piste') return {a:'<h2>Choisis le premier niveau</h2><p>Après, on passe au suivant. Le premier à 4 victoires gagne !</p>',b:`<div class="pistes">${PISTES.map((p,i)=>`<button data-a='{"c":${i}}'><img src="${imagePiste(i)}" alt="" width="160" height="160">${i+1}. ${p.n}</button>`).join('')}</div>`};
   if(!loc.auto){ loc.auto=1; requestAnimationFrame(boucleAuto); }
   return {a:`<div class="centre"><b>Niveau ${e.n+1} : ${PISTES[e.n].n}</b><p>${sc}</p></div>`,v:'<canvas id="route" width="800" height="800" role="img" aria-label="Le terrain"></canvas>',
    k:!e.q.includes(moi)?'<p class="centre">Tu joueras au prochain match !</p>':matchMedia('(pointer:coarse)').matches?'<div class="volant"><div id="manette">🕹️ Glisse ton pouce ici</div><button id="turbo" class="pri">🔥<br>Turbo</button></div>':'<p class="centre">Flèches ou ZQSD pour conduire, <b>Espace</b> pour le turbo 🔥</p>'}; }}},reste); }

/* ---------- Commandes ---------- */
const touches={}, stick={id:null,x:0,y:0,dx:0,dy:0}; let veutTurbo=0;
const TOUCHES={ArrowUp:'h',KeyW:'h',ArrowDown:'b',KeyS:'b',ArrowLeft:'g',KeyA:'g',ArrowRight:'d',KeyD:'d',Space:'t'};
const TEMPS_REEL=new Set(['voitures']), enAuto=()=>TEMPS_REEL.has(S?.jeu)&&(S.p==='pret'||S.p==='course'||S.p==='res');
document.addEventListener('keydown',e=>{ const k=TOUCHES[e.code]; if(!k||!enAuto()||e.ctrlKey||e.altKey||e.metaKey||/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; e.preventDefault(); if(k==='t'&&!e.repeat) veutTurbo=performance.now(); touches[k]=1; });
document.addEventListener('keyup',e=>{ const k=TOUCHES[e.code]; if(!k) return; touches[k]=0; if(enAuto()&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) e.preventDefault(); });
addEventListener('blur',()=>{ for(const k in touches) touches[k]=0; stick.id=null; stick.dx=stick.dy=0; });
$('scene').addEventListener('pointerdown',e=>{ if(!enAuto()) return; if(e.target.closest('#turbo')){ e.preventDefault(); veutTurbo=performance.now(); return; } if(e.target.id!=='manette'&&e.target.id!=='route') return;
  e.preventDefault(); if(document.activeElement?.tagName==='INPUT') document.activeElement.blur(); Object.assign(stick,{id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0}); try{ e.target.setPointerCapture(e.pointerId); }catch{} });
$('scene').addEventListener('pointermove',e=>{ if(e.pointerId!==stick.id) return; stick.dx=e.clientX-stick.x; stick.dy=e.clientY-stick.y; const d=Math.hypot(stick.dx,stick.dy); if(d>60){ stick.x+=stick.dx*(1-60/d); stick.y+=stick.dy*(1-60/d); } });
for(const t of ['pointerup','pointercancel']) document.addEventListener(t,e=>{ if(e.pointerId===stick.id){ stick.id=null; stick.dx=stick.dy=0; } });

/* ---------- Conduite et chocs ---------- */
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* Ce que subit la voiture v quand o lui rentre dedans : [poussée x, poussée y, dégâts] */
function effetChoc(v,o){ const d=Math.hypot(v.x-o.x,v.y-o.y)||1, nx=(v.x-o.x)/d, ny=(v.y-o.y)/d, lui=Math.max(0,o.vx*nx+o.vy*ny), mien=Math.max(0,-(v.vx*nx+v.vy*ny)), face=-(Math.cos(v.a)*nx+Math.sin(v.a)*ny)>.6;
  const g=Math.min(48,Math.max(0,(lui-mien*.35)*.075*(face?.55:1))), k=lui*.7+mien*.8+90; return [nx*k,ny*k,g<2?0:g]; }
function subir(m,[kx,ky,g],maintenant){ if(m.mort||![kx,ky,g].every(Number.isFinite)) return; const k=Math.min(1,1500/(Math.hypot(kx,ky)||1)); m.vx+=kx*k; m.vy+=ky*k; m.l-=Math.max(0,Math.min(48,g)); m.gl=maintenant+450; if(g>1) V.sec=Math.min(14,g*.5); }
function etincelles(x,y,n,c){ for(let i=0;i<n&&V.et.length<160;i++){ const a=Math.random()*6.3, v=80+Math.random()*320; V.et.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:.35+Math.random()*.35,c}); } }
function mourir(m,chute){ m.mort=chute?1:2; m.tm=performance.now(); m.l=Math.min(m.l,0); if(!chute) etincelles(m.x,m.y,45,'#ffb02e'); envoiAuto(); agir({ko:1}); }
function envoiAuto(){ const m=V.moi, r=v=>Math.round(v*10)/10; V.env=performance.now(); envoyer({ty:'v',p:V.pas,n:++V.num,e:[r(m.x),r(m.y),Math.round(m.a*100)/100,r(m.vx),r(m.vy),Math.round(m.l),m.mort,m.tb>performance.now()?1:0]}); }
function recevoirAuto(m){ if(S?.jeu!=='voitures'||!V||m.p!==V.pas||!Array.isArray(m.e)||!m.e.every(Number.isFinite)) return; const o=V.a[m.de]; if(!o||m.n<=(o.n||0)) return;
  const [x,y,a,vx,vy,l,mort,tb]=m.e; o.n=m.n; o.r=performance.now(); o.c={x,y,a}; o.vx=vx; o.vy=vy; o.l=l; o.tb=tb; if(mort&&!o.mort){ o.mort=mort; o.tm=performance.now(); o.x=x; o.y=y; if(mort===2) etincelles(x,y,45,'#ffb02e'); } }
function recevoirChoc(m){ if(S?.jeu!=='voitures'||S.p!=='course'||!V?.moi||m.p!==V.pas||m.a!==moi||!V.a[m.de]||!Array.isArray(m.k)) return; const t=performance.now(); if(t-(V.choc[m.de]||0)<450) return; V.choc[m.de]=t; subir(V.moi,m.k.map(Number),t); etincelles(V.moi.x,V.moi.y,14,'#fff3b0'); }
function preparerAuto(e){ const p=PISTES[e.n]; V={i:e.i,n:e.n,pas:0,num:0,a:{},moi:null,choc:{},et:[],sec:0,env:0,dep:0,ch:0}; e.q.forEach((id,k)=>{ const c=departAuto(p,k,e.q.length); c.coul=AUTOS[k]; if(id===moi) V.moi=c; else V.a[id]=c; }); V.fond=fondPiste(e.n,800); }
function conduire(p,dt,t,maintenant){
  const m=V.moi; if(!m||m.mort) return; let gaz=0, tour=0; const sv=Math.hypot(stick.dx,stick.dy);
  if(stick.id!==null&&sv>9){ const d=angle(Math.atan2(stick.dy,stick.dx)-m.a); tour=Math.max(-1,Math.min(1,d*5)); gaz=Math.min(1,sv/34)*(Math.abs(d)>2?.45:1); }
  else { gaz=(touches.h?1:0)-(touches.b?.65:0); tour=(touches.d?1:0)-(touches.g?1:0); if(gaz<0) tour=-tour; }
  const ca=Math.cos(m.a), sa=Math.sin(m.a), vit=Math.hypot(m.vx,m.vy), gele=dansUne(p.glace===1?p.sol:p.glace,m.x,m.y), sonne=m.gl>maintenant;
  m.a=angle(m.a+tour*4.2*(.3+.7*Math.min(1,vit/150))*dt);
  if(maintenant-veutTurbo<200&&maintenant>m.hs&&!sonne){ veutTurbo=0; m.hs=maintenant+2600; m.tb=maintenant+420; m.vx+=ca*470; m.vy+=sa*470; etincelles(m.x-ca*RA,m.y-sa*RA,12,'#ff8a2b'); }
  let av=m.vx*ca+m.vy*sa, co=-m.vx*sa+m.vy*ca; av+=gaz*700*(sonne?.35:gele?.75:1)*dt; av*=Math.exp(-(gele?.95:1.5)*dt); co*=Math.exp(-(sonne?1.4:gele?.8:6)*dt); m.vx=av*ca-co*sa; m.vy=av*sa+co*ca;
  for(const s of p.tapis||[]) if(dansForme(s,m.x,m.y)) m.vx+=s[4]*620*dt;
  const v2=Math.hypot(m.vx,m.vy); if(v2>1000){ m.vx*=1000/v2; m.vy*=1000/v2; }
  m.x+=m.vx*dt; m.y+=m.vy*dt;
  for(const [ox,oy,r,g] of obstacles(p,t)){ const d=Math.hypot(m.x-ox,m.y-oy)||1; if(d>=r+RA) continue; const nx=(m.x-ox)/d, ny=(m.y-oy)/d, vn=-(m.vx*nx+m.vy*ny); m.x=ox+nx*(r+RA); m.y=oy+ny*(r+RA);
    if(vn>0){ m.vx+=nx*vn*1.5; m.vy+=ny*vn*1.5; } if(g==='mur'){ if(vn>380) subir(m,[0,0,(vn-380)*.04],maintenant); if(vn>200) etincelles(m.x-nx*RA,m.y-ny*RA,6,'#fff3b0'); }
    else if(maintenant-V.ch>350){ V.ch=maintenant; const f={bump:[520,0],scie:[430,22],barre:[430,7]}[g]; subir(m,[nx*f[0],ny*f[0],f[1]],maintenant); etincelles(m.x-nx*RA,m.y-ny*RA,14,g==='bump'?'#ffd166':'#ff6b81'); } }
  for(const id in V.a){ const o=V.a[id]; if(o.mort) continue; const d=Math.hypot(m.x-o.x,m.y-o.y)||1; if(d>=RA*2) continue;
    if(maintenant-(V.choc[id]||0)>450){ V.choc[id]=maintenant; const lui=effetChoc(o,m), mien=effetChoc(m,o); envoyer({ty:'vh',p:V.pas,a:id,k:lui.map(x=>Math.round(x*10)/10)}); subir(m,mien,maintenant); etincelles((m.x+o.x)/2,(m.y+o.y)/2,18,'#fff3b0'); envoiAuto(); }
    m.x=o.x+(m.x-o.x)/d*RA*2; m.y=o.y+(m.y-o.y)/d*RA*2; }
  if(dansUne(p.lave,m.x,m.y)) m.l-=34*dt; if(Math.hypot(m.x-400,m.y-400)>zoneA(t)) m.l-=20*dt;
  if(!auSol(p,m.x,m.y)) mourir(m,true); else if(m.l<=0) mourir(m,false);
}
let derAuto=0;
function boucleAuto(){
  const toile=$('route'); if(S?.jeu!=='voitures'||!enAuto()||!toile){ loc.auto=0; return; } requestAnimationFrame(boucleAuto);
  const maintenant=performance.now(), dt=Math.min(.05,(maintenant-derAuto)/1000), e=S.e; derAuto=maintenant;
  if(!V||V.i!==e.i||V.n!==e.n||V.match!==e.q.join()||S.p==='pret'&&V.pas){ preparerAuto(e); V.match=e.q.join(); }
  if(S.p==='course'&&V.pas!==S.pas){ V.pas=S.pas; V.dep=maintenant-Math.max(0,COURSE-(fin-Date.now())); veutTurbo=0; }
  const t=V.pas?(maintenant-V.dep)/1000:0, p=PISTES[V.n];
  if(S.p==='course'&&V.pas){ if(robot) piloter(V.moi,maintenant); for(let r=dt;r>0;r-=.0125) conduire(p,Math.min(.0125,r),t,maintenant); if(V.moi&&maintenant-V.env>(V.moi.mort?500:65)) envoiAuto(); }
  for(const id in V.a){ const o=V.a[id]; if(!o.c||o.mort) continue; const av=S.p==='course'?Math.min(.25,(maintenant-o.r)/1000+.05):0, k=Math.min(1,dt*16), tx=o.c.x+o.vx*av, ty=o.c.y+o.vy*av; if(Math.hypot(tx-o.x,ty-o.y)>220){ o.x=tx; o.y=ty; } o.x+=(tx-o.x)*k; o.y+=(ty-o.y)*k; o.a+=angle(o.c.a-o.a)*k; }
  if(!robot) dessinerAuto(toile.getContext('2d'),p,t,dt,maintenant);
}

/* ---------- Image ---------- */
function forme(x,s,d=0){ x.beginPath(); if(s.length===3) x.arc(s[0],s[1]+d,s[2],0,7); else x.roundRect(s[0],s[1]+d,s[2],s[3],18); x.fill(); }
const fonds={}, images={};
function fondPiste(n,taille){ if(fonds[n]) return fonds[n]; const p=PISTES[n], c=document.createElement('canvas'); c.width=c.height=800; const x=c.getContext('2d');
  x.fillStyle='#0c0a20'; x.fillRect(0,0,800,800); x.fillStyle='#ffffff30'; for(const [i,v] of suiteAlea(n+7,120,800).entries()) if(i%2) x.fillRect(v,(v*7+i*53)%800,2,2);
  x.fillStyle=p.f; x.filter='brightness(.45)'; for(const s of p.sol) forme(x,s,16); x.filter='none'; for(const s of p.sol) forme(x,s);
  x.save(); x.globalCompositeOperation='source-atop'; x.beginPath(); for(const s of p.sol){ if(s.length===3){ x.moveTo(s[0]+s[2],s[1]); x.arc(s[0],s[1],s[2],0,7); } else x.rect(s[0],s[1],s[2],s[3]); } x.clip(); x.strokeStyle='#ffffff14'; x.lineWidth=2; for(let k=0;k<=800;k+=50){ x.beginPath(); x.moveTo(k,0); x.lineTo(k,800); x.moveTo(0,k); x.lineTo(800,k); x.stroke(); }
  if(p.glace){ x.strokeStyle='#ffffff70'; x.lineWidth=3; const r=suiteAlea(n+3,60,800); for(let k=0;k<30;k++){ x.beginPath(); x.moveTo(r[k*2],r[k*2+1]); x.lineTo(r[k*2]+46,r[k*2+1]-22); x.stroke(); } } x.restore();
  for(const s of p.tapis||[]){ x.fillStyle='#00000038'; x.fillRect(...s.slice(0,4)); x.fillStyle='#ffd16699'; for(let k=s[0]+40;k<s[0]+s[2]-30;k+=80){ const y=s[1]+s[3]/2; x.beginPath(); x.moveTo(k,y-26); x.lineTo(k+30*s[4],y); x.lineTo(k,y+26); x.fill(); } }
  for(const s of p.lave||[]){ x.fillStyle='#3a1210'; forme(x,[s[0],s[1],s[2]+7]); const g=x.createRadialGradient(s[0],s[1],4,s[0],s[1],s[2]); g.addColorStop(0,'#ffe066'); g.addColorStop(.6,'#ff7a1a'); g.addColorStop(1,'#d42a12'); x.fillStyle=g; forme(x,s); }
  for(const s of p.trou||[]){ x.fillStyle='#ffffff40'; forme(x,[s[0],s[1],s[2]+4]); x.fillStyle='#0c0a20'; forme(x,s); }
  return fonds[n]=c; }
function imagePiste(n){ if(images[n]) return images[n]; const c=document.createElement('canvas'); c.width=c.height=160; const x=c.getContext('2d'); x.scale(.2,.2); x.drawImage(fondPiste(n),0,0); dessinerObstacles(x,PISTES[n],.4); return images[n]=c.toDataURL('image/jpeg',.8); }
function dessinerObstacles(x,p,t){ for(const [a,b,r,g] of obstacles(p,t)){
  if(g==='scie'){ x.save(); x.translate(a,b); x.rotate(t*9); x.fillStyle='#d8dbe6'; x.beginPath(); for(let k=0;k<24;k++){ const q=k%2?r:r+9; x.lineTo(Math.cos(k*.2618)*q,Math.sin(k*.2618)*q); } x.fill(); x.fillStyle='#8c3148'; forme(x,[0,0,r*.4]); x.restore(); }
  else if(g==='barre'){ x.fillStyle='#ff6b81'; forme(x,[a,b,r]); }
  else { x.fillStyle='#0005'; forme(x,[a,b+8,r]); x.fillStyle=g==='bump'?'#ffd166':'#cfd3e6'; forme(x,[a,b,r]); x.fillStyle=g==='bump'?'#ff6b81':'#8d92b3'; forme(x,[a,b,r*.6]); } } }
function dessinerVoiture(x,o,n,maintenant){ let k=1; if(o.mort){ if(o.mort===2) return; k=1-(maintenant-o.tm)/600; if(k<=0) return; }
  x.save(); x.translate(o.x,o.y); x.save(); x.rotate(o.a+(o.mort?(1-k)*6:0)); x.scale(k,k); x.fillStyle='#0005'; x.beginPath(); x.roundRect(-30,-15,62,38,10); x.fill();
  x.fillStyle='#15132b'; for(const [a,b] of [[-22,-23],[10,-23],[-22,15],[10,15]]) x.fillRect(a,b,15,8);
  x.fillStyle=o.coul; x.beginPath(); x.roundRect(-32,-19,64,38,11); x.fill(); x.fillStyle='#d9dcea'; x.beginPath(); x.roundRect(27,-17,8,34,4); x.fill();
  x.fillStyle='#101a33'; x.beginPath(); x.roundRect(-13,-14,26,28,7); x.fill(); x.fillStyle='#ffffff55'; x.fillRect(5,-11,5,22); x.fillStyle='#fff6c2'; x.fillRect(21,-15,6,7); x.fillRect(21,8,6,7);
  if(o.tb&&(o.tb===1||o.tb>maintenant)){ x.fillStyle='#ffb02e'; x.beginPath(); x.moveTo(-32,-11); x.lineTo(-58-Math.random()*20,0); x.lineTo(-32,11); x.fill(); } x.restore();
  if(!o.mort){ x.fillStyle='#000a'; x.fillRect(-31,-51,62,9); x.fillStyle=o.l>50?'#3ddc97':o.l>25?'#ffd166':'#ff6b81'; x.fillRect(-30,-50,60*Math.max(0,o.l)/100,7); x.font='700 19px system-ui'; x.textAlign='center'; x.lineWidth=4; x.strokeStyle='#000a'; x.strokeText(n,0,-58); x.fillStyle='#fff'; x.fillText(n,0,-58); } x.restore(); }
const calme=matchMedia('(prefers-reduced-motion:reduce)');
function dessinerAuto(x,p,t,dt,maintenant){ x.save(); V.sec=Math.max(0,V.sec-dt*40); if(V.sec&&!calme.matches) x.translate((Math.random()-.5)*V.sec,(Math.random()-.5)*V.sec); x.drawImage(V.fond,0,0); dessinerObstacles(x,p,t);
  const z=zoneA(t); if(z<560){ x.fillStyle='#ff2b4a40'; x.beginPath(); x.rect(-20,-20,840,840); x.arc(400,400,z,0,7,true); x.fill('evenodd'); x.strokeStyle='#ff6b81'; x.lineWidth=5; x.beginPath(); x.arc(400,400,z,0,7); x.stroke(); }
  for(const i of S.e.q){ const o=i===moi?V.moi:V.a[i]; if(o) dessinerVoiture(x,o,S.j[i]?.n||'?',maintenant); }
  V.et=V.et.filter(q=>(q.t-=dt)>0); for(const q of V.et){ q.x+=q.vx*dt; q.y+=q.vy*dt; x.globalAlpha=Math.min(1,q.t*3); x.fillStyle=q.c; x.fillRect(q.x-3,q.y-3,7,7); } x.globalAlpha=1; x.restore();
  const m=V.moi; if(m&&!m.mort&&S.p==='course'){ const c=Math.min(1,1-(m.hs-maintenant)/2600); x.fillStyle='#000a'; x.fillRect(20,774,204,14); x.fillStyle=c>=1?'#ff8a2b':'#8d6a4a'; x.fillRect(22,776,200*c,10); const b=$('turbo'); if(b) b.style.opacity=c>=1?1:.5; }
  const gros=(s,y,c='#fff',f=92)=>{ x.font=`800 ${f}px system-ui`; x.textAlign='center'; x.lineJoin='round'; x.lineWidth=14; x.strokeStyle='#0c0a20'; x.strokeText(s,400,y,760); x.fillStyle=c; x.fillText(s,400,y,760); };
  if(S.p==='pret') gros(String(Math.max(1,Math.ceil((fin-Date.now())/867))),430,'#ffd166',170); else if(S.p==='course'&&t<.8) gros('FONCE !',430,'#ffd166');
  else if(S.p==='res'){ const k=S.e.q.indexOf(S.e.g); gros(k<0?'Égalité !':(S.j[S.e.g]?.n||'?')+' gagne !',420,k<0?'#fff':AUTOS[k],80); } }
