'use strict';
/* Survie : tous ensemble contre 8 vagues de zombies, vu de dessus (terrain 800 sur 800).
   L'hôte simule le monde M (zombies, gelée, dégâts, relevages) et l'envoie environ 9 fois par seconde dans son message 't' (champ h).
   Chaque joueur simule son propre personnage et envoie sa position ; les confettis tirés sont redessinés chez chacun.
   Z = ce que je vois ; Z.M = le monde complet, seulement chez l'hôte. Si l'hôte part, le suivant reconstruit M à partir de Z. */
(()=>{
const R=20, MAXZ=40, NV=8, C=Math.cos, SI=Math.sin, H=Math.hypot, alea=(a,b)=>a+Math.random()*(b-a);
/* r rayon, pv vie, v vitesse, d dégâts */
const TYPES=[{n:'Mollo',r:21,pv:30,v:56,d:10},{n:'Zoom',r:18,pv:18,v:118,d:8},{n:'Patapouf',r:33,pv:115,v:42,d:18},{n:'Glouglou',r:21,pv:36,v:60,d:9},{n:'Gros Bobo',r:56,pv:1000,v:58,d:20},{n:'Le Roi Bobo',r:66,pv:2250,v:64,d:24}];
/* Pour deux joueurs : nombre de Mollo, Zoom, Patapouf, Glouglou, puis les deux boss */
const VAGUES=[[10,0,0,0,0,0],[13,5,0,0,0,0],[13,7,2,2,0,0],[9,5,0,1,1,0],[16,12,3,4,0,0],[16,16,5,5,0,0],[18,20,6,7,0,0],[14,14,4,5,0,1]];
const BONUS=[['🎊','Tir double','Un confetti de plus à chaque tir',2],['⚡','Tir rapide','Tu tires 25 % plus vite',3],['💪','Gros confettis','Ils font 35 % de dégâts en plus',3],['👟','Baskets neuves','Tu cours 12 % plus vite',3],['🛡️','Bouclier','Bloque 2 coups à chaque vague',3],['❤️','Grosse forme','Vie remplie, et 25 de plus',3],['🎯','Longue-vue','Tu vises 20 % plus loin',3],['💥','Super coup','Coup spécial plus large, plus souvent',3],['🩹','Pansement magique','Tu te soignes tout seul, petit à petit',3],['🚑','Secouriste','Tu relèves deux fois plus vite',1],['🍯','Confettis collants','Ils ralentissent les zombies',2]];
const fiche=b=>({n:1+b[0],c:.42/(1+.25*b[1]),d:10*(1+.35*b[2]),v:185*(1+.12*b[3]),bou:2*b[4],max:100+25*b[5],p:250*(1+.2*b[6]),ro:150*(1+.2*b[7]),re:9/(1+.25*b[7]),rep:b[8]*1.1,se:1+b[9],col:b[10]});
const DECORS=[
 {n:'Le parc',ob:[[205,215,44,'arbre'],[605,195,38,'arbre'],[600,590,54,'fontaine'],[195,585,34,'rocher'],[400,125,26,'rocher']]},
 {n:'Le supermarché',ob:[[205,240,44,'boites'],[595,240,44,'fruits'],[205,560,44,'fruits'],[595,560,44,'boites'],[400,655,30,'chariot']]},
 {n:'La fête foraine',ob:[[400,170,58,'manege'],[165,470,38,'popcorn'],[640,500,40,'ballons'],[400,665,30,'tonneau'],[690,215,28,'tonneau']]}];
const decor=e=>DECORS[e.d[e.i<4?0:1]]||DECORS[0];

/* ---------- Le monde (hôte), sans aucun lien avec la page : sert aussi aux mesures d'équilibre ---------- */
/* Réglage de la difficulté : ce que chaque vague ajoute en vie, vitesse et dégâts ; ap = temps entre deux arrivées */
const DIF={pv:.2,v:.05,d:.05,ap:1,apv:.09,min:.3,nb:.05,c:.08};
const echelle=n=>n<5?.2+.4*n:1+.2*n, rien=()=>{};
function monde(w,ob,ids,infos,quand=rien){ const n=ids.length, M={w,ob,n,t:0,ap:.3,z:[],g:[],v:[],id:1,j:{},quand,r:VAGUES[w].map((c,k)=>k>3?c:Math.round(c*echelle(n)*(1+DIF.nb*w)))};
 ids.forEach(i=>{ const q=infos(i), s=fiche(q.b); M.j[i]={i,x:400,y:400,s,pv:Math.min(s.max,q.pv),bou:s.bou,bas:0,pr:0,inv:0,len:0,ct:0,hs:0,sp:0,tu:q.st[0],rel:q.st[1],chu:q.st[2],abs:0}; }); return M; }
const pvMax=(M,ty)=>TYPES[ty].pv*(ty>3?echelle(M.n):(1+DIF.pv*M.w)*(1+.05*Math.max(0,M.n-2)));
function naitre(M,ty,x,y,js){ if(x===undefined) for(let k=0,m=-1;k<4;k++){ const c=hasard(4), p=alea(60,740), a=c<2?p:c===2?-35:835, b=c>1?p:c?835:-35, d=Math.min(...js.map(j=>H(j.x-a,j.y-b))); if(d>m){ m=d; x=a; y=b; } }
 const pm=pvMax(M,ty), z={id:M.id++%4096,ty,x,y,vx:0,vy:0,kx:0,ky:0,pv:pm,pm,et:0,tt:alea(1.5,3),c:0,len:0,k:0,s:Math.random()<.5?-1:1}; M.z.push(z); return z; }
function viser(j,zs,p,n){ const l=[]; for(const z of zs){ if(z.pv<=0||z.x<-8||z.y<-8||z.x>808||z.y>808) continue; const d=H(z.x-j.x,z.y-j.y)-TYPES[z.ty].r; if(d<p) l.push([d,z]); } if(!l.length) return l; l.sort((a,b)=>a[0]-b[0]); return Array.from({length:n},(_,k)=>l[k%l.length][1]); }
function blesser(M,z,d,j){ if(z.pv<=0) return; z.pv-=d; z.fl=1; if(j?.s.col) z.len=M.t+1.2; if(z.pv<=0){ if(j) j.tu++; M.quand('pouf',z); } }
function toucher(M,j,d,gel){ if(M.t<j.inv||j.bas) return; j.inv=M.t+.75; if(j.bou>0){ j.bou--; return; } j.pv-=d*(1+DIF.d*M.w); if(gel) j.len=M.t+1.4; if(j.pv<=0){ j.pv=0; j.bas=1; j.pr=0; j.chu++; } }
function special(M,j){ if(j.bas||M.t<j.hs-.8) return; j.hs=M.t+j.s.re; for(const z of M.z){ const dx=z.x-j.x, dy=z.y-j.y, d=H(dx,dy)||1; if(d>j.s.ro+TYPES[z.ty].r) continue; const f=z.ty>3?90:560; z.kx+=dx/d*f; z.ky+=dy/d*f; if(z.et!==2) z.et=0; blesser(M,z,40,j); } M.g=M.g.filter(g=>H(g.x-j.x,g.y-j.y)>j.s.ro+15); }
function gelee(M,z,a,v=185){ if(M.g.length<26) M.g.push({id:M.id++%4096,x:z.x+C(a)*TYPES[z.ty].r*.7,y:z.y+SI(a)*TYPES[z.ty].r*.7,vx:C(a)*v,vy:SI(a)*v}); }
/* Repousse un corps hors des obstacles */
function sortir(o,r,ob,f=1){ for(const b of ob){ const dx=o.x-b[0], dy=o.y-b[1], d=H(dx,dy)||1, q=r+b[2]-d; if(q>0){ o.x+=dx/d*q*f; o.y+=dy/d*q*f; } } }
function avancer(M,dt){ M.t+=dt; const js=Object.values(M.j).filter(j=>!j.abs); let deb=js.filter(j=>!j.bas); if(!deb.length){ M.fini=-1; return; }
 const reste=M.r.reduce((a,b)=>a+b,0); M.ap-=dt;
 if(reste&&M.ap<=0&&M.z.length<MAXZ){ let k=M.r[5]?5:M.r[4]?4:-1; if(k<0){ let q=hasard(reste); k=0; while(q>=M.r[k]) q-=M.r[k++]; } M.r[k]--; naitre(M,k,undefined,0,deb); M.ap=Math.max(DIF.min,DIF.ap-DIF.apv*M.w)/echelle(M.n)*(M.z.length<4?.4:1); }
 for(const j of deb){ const s=j.s; if(s.rep) j.pv=Math.min(s.max,j.pv+s.rep*dt); if((j.ct-=dt)<=0){ const l=viser(j,M.z,s.p,s.n); if(l.length) j.ct=s.c; for(const z of l) M.v.push({t:M.t+H(z.x-j.x,z.y-j.y)/700,z,j}); } }
 if(M.v.length) M.v=M.v.filter(v=>{ if(v.t>M.t) return true; blesser(M,v.z,v.j.s.d,v.j); return false; });
 const rage=1+Math.max(0,M.t-50)*.012, lz=M.z;
 for(let a=0;a<lz.length;a++){ const z=lz[a]; if(z.pv<=0) continue; const T=TYPES[z.ty], boss=z.ty>3; let j=null, d=1e9; for(const q of deb){ const e=H(q.x-z.x,q.y-z.y); if(e<d){ d=e; j=q; } } d=d||1; const ux=(j.x-z.x)/d, uy=(j.y-z.y)/d; let dx=ux, dy=uy, v=T.v*rage*(1+DIF.v*M.w)*(z.len>M.t?.65:1); z.tt-=dt;
  if(!z.dd&&!boss){ const c=H(400-z.x,400-z.y)||1; dx=(400-z.x)/c; dy=(400-z.y)/c; } // d'abord entrer sur le terrain
  else if(z.ty===3){ if(z.et){ v=0; if(z.tt<=0){ gelee(M,z,Math.atan2(uy,ux)+alea(-.1,.1)); z.et=0; z.tt=alea(2.4,3.6); } } else if(d<330&&z.tt<=0){ z.et=3; z.tt=.55; } else if(d<210){ dx=-ux; dy=-uy; v*=.8; } else if(d<290){ dx=-uy*z.s; dy=ux*z.s; v*=.6; } }
  else if(boss){ if(z.et===1){ v=0; if(z.tt<=0){ z.et=2; z.tt=.8; z.ax=ux; z.ay=uy; } } else if(z.et===2){ dx=z.ax; dy=z.ay; v=370; if(z.tt<=0){ z.et=0; z.tt=2.2; } }
   else if(z.et===3){ v=0; if(z.tt<=0){ const n=z.ty===5?14:7, g=Math.atan2(uy,ux); for(let q=0;q<n;q++) gelee(M,z,g+q/n*6.283,165); z.et=0; z.tt=2.4; } }
   else if(z.tt<=0){ const k=z.k++%(z.ty===5?3:2); if(k===2){ for(let q=0;q<3&&lz.length<MAXZ;q++) naitre(M,1,z.x+alea(-50,50),z.y+alea(-50,50)); z.tt=2; } else { z.et=k?3:1; z.tt=k?.7:.85; } } }
  if(!boss) for(const b of M.ob){ const ox=b[0]-z.x, oy=b[1]-z.y, q=H(ox,oy)||1; if(q<b[2]+T.r+26&&(ox*dx+oy*dy)/q>.35){ const s=ox*dy-oy*dx>0?1:-1; dx=-oy/q*s*.95-ox/q*.1; dy=ox/q*s*.95-oy/q*.1; } }
  z.vx=dx*v+z.kx; z.vy=dy*v+z.ky; const f=Math.exp(-6*dt); z.kx*=f; z.ky*=f; z.x+=z.vx*dt; z.y+=z.vy*dt;
  for(let b=a+1;b<lz.length;b++){ const o=lz[b], ex=o.x-z.x, ey=o.y-z.y, m=(T.r+TYPES[o.ty].r)*.86; if(Math.abs(ex)>m||Math.abs(ey)>m) continue; const e=H(ex,ey)||1; if(e<m){ const p=(m-e)*Math.min(1,dt*9), k=boss?0:o.ty>3?1:.5; z.x-=ex/e*p*k; z.y-=ey/e*p*k; o.x+=ex/e*p*(1-k); o.y+=ey/e*p*(1-k); } }
  sortir(z,T.r*.85,M.ob,boss?Math.min(1,dt*(z.et===2?0:5)):1); if(boss&&M.t>4||z.dd||z.x>T.r&&z.x<800-T.r&&z.y>T.r&&z.y<800-T.r){ z.dd=1; z.x=Math.max(T.r,Math.min(800-T.r,z.x)); z.y=Math.max(T.r,Math.min(800-T.r,z.y)); }
  if(d<T.r+R-3){ if((z.c+=dt)>(z.et===2?.03:DIF.c)){ toucher(M,j,T.d); z.c=-.45; } } else if(z.c>0) z.c=0; else z.c=Math.min(0,z.c+dt); }
 M.z=lz.filter(z=>z.pv>0);
 if(M.g.length) M.g=M.g.filter(g=>{ g.x+=g.vx*dt; g.y+=g.vy*dt; if(g.x<-20||g.y<-20||g.x>820||g.y>820||M.ob.some(b=>H(g.x-b[0],g.y-b[1])<b[2]-4)) return false; for(const j of deb) if(H(g.x-j.x,g.y-j.y)<R+8){ toucher(M,j,TYPES[3].d,1); return false; } return true; });
 deb=js.filter(j=>!j.bas);
 for(const j of js) if(j.bas){ let a=null; for(const q of deb) if(H(q.x-j.x,q.y-j.y)<78&&(!a||q.s.se>a.s.se)) a=q; j.pr=Math.max(0,j.pr+(a?a.s.se/2:-.4)*dt); if(j.pr>=1){ j.bas=0; j.pr=0; j.pv=j.s.max*.5; j.inv=M.t+2; a.rel++; } }
 if(!deb.length) M.fini=-1; else if(!M.z.length&&!M.r.some(Boolean)) M.fini=1; else if(M.t>170) M.fini=M.w<NV-1?1:-1; }
/* Déplacement d'un joueur (chez lui) */
function bouger(m,dx,dy,dt,ob,v){ const k=Math.min(1,dt*13); m.vx+=(dx*v-m.vx)*k; m.vy+=(dy*v-m.vy)*k; m.x+=m.vx*dt; m.y+=m.vy*dt; sortir(m,R,ob); m.x=Math.max(R,Math.min(800-R,m.x)); m.y=Math.max(R+8,Math.min(800-R,m.y)); }

/* ---------- Pilote automatique : V = {z, g, j, ob}, renvoie [x, y, coup spécial] ---------- */
function conduite(m,V,v,ro){ let but=null, db=1e9; for(const o of V.j) if(o!==m&&o.bas&&!o.abs){ const d=H(o.x-m.x,o.y-m.y); if(d<db){ db=d; but=o; } }
 let pres=null, dp=1e9, foule=0, colle=0; for(const z of V.z){ const d=H(z.x-m.x,z.y-m.y)-TYPES[z.ty].r; if(d<dp){ dp=d; pres=z; } if(d<ro-10) foule+=z.ty>3?2:1; if(d<45) colle++; }
 let mieux=-1e9, r=[0,0]; for(let k=0;k<17;k++){ const a=k*Math.PI/8, dx=k<16?C(a):0, dy=k<16?SI(a):0; let n=k<16?0:.15; if(m.pa&&k<16) n+=.25*(dx*m.pa[0]+dy*m.pa[1]);
  for(const s of [.18,.45,.8]){ const x=m.x+dx*v*s, y=m.y+dy*v*s; for(const z of V.z){ const T=TYPES[z.ty], ex=x-z.x-z.vx*s*.8, ey=y-z.y-z.vy*s*.8, d=H(ex,ey)-T.r-R; if(d<95) n-=d<6?5:26/(d+4)*(z.ty>3?1.8:1); }
   for(const g of V.g){ const d=H(x-g.x-g.vx*s,y-g.y-g.vy*s); if(d<46) n-=2.2; } for(const b of V.ob) if(H(x-b[0],y-b[1])<b[2]+R+4) n-=1.6;
   const bord=Math.min(x,y,800-x,800-y); if(bord<110) n-=(110-bord)/75; }
  const x=m.x+dx*v*.5, y=m.y+dy*v*.5; for(const o of V.j) if(o!==m&&!o.bas&&!but){ const d=H(o.x-x,o.y-y); if(d<90) n-=(90-d)/110; } if(but) n+=(db-H(x-but.x,y-but.y))/38+(H(x-but.x,y-but.y)<62?2.2:0); else if(pres){ const d=H(x-pres.x,y-pres.y)-TYPES[pres.ty].r; n-=Math.abs(d-165)/90; }
  if(n>mieux){ mieux=n; r=[dx,dy]; } }
 m.pa=r; return [...r,foule>=5||colle>1||colle&&m.pv<45||but&&db<80&&dp<90]; }
/* Mesure d'équilibre en accéléré : une partie entière jouée par n pilotes ; reac = temps de réaction, err = part de gestes au hasard */
function simuler(n,reac=.18,err=.12){ const ids=[...Array(n).keys()], f=ids.map(()=>({b:Array(11).fill(0),pv:100,st:[0,0,0]})), r={v:0,t:[],zmax:0,rel:0,pv:[]}, d=tirer(3,2);
 for(let w=0;w<NV;w++){ const ob=DECORS[d[w<4?0:1]].ob, M=monde(w,ob,ids,i=>f[i]), js=Object.values(M.j); js.forEach((j,k)=>{ j.x=400+C(k/n*6.283)*60; j.y=400+SI(k/n*6.283)*60; j.vx=j.vy=0; j.dir=[0,0]; j.q=0; });
  while(!M.fini){ for(const j of js){ if(j.bas) continue; if((j.q-=1/30)<=0){ j.q=reac*alea(.7,1.4); const c=conduite(j,{z:M.z,g:M.g,j:js,ob},j.s.v,j.s.ro); j.dir=Math.random()<err?[C(M.t*9+j.i),SI(M.t*9+j.i)]:c; if(c[2]&&M.t>=j.hs) special(M,j); } bouger(j,j.dir[0],j.dir[1],1/30,ob,j.s.v*(j.len>M.t?.55:1)); } avancer(M,1/30); r.zmax=Math.max(r.zmax,M.z.length); }
  r.t.push(Math.round(M.t)); r.pv.push(Math.round(js.reduce((a,j)=>a+j.pv/j.s.max,0)/n*100)); js.forEach((j,k)=>f[k].st=[j.tu,j.rel,j.chu]); if(M.fini<0) break; r.v++; for(const j of js){ const q=f[j.i]; suite(q,j); const o=offre(q.b); prendre(q,choixR(o)); } }
 r.rel=f.reduce((a,q)=>a+q.st[1],0); return r; }
/* Entre deux vagues */
const suite=(q,j)=>{ q.pv=Math.round(j.bas?j.s.max*.5:Math.min(j.s.max,j.pv+20)); }, offre=b=>melange(BONUS.keys()).filter(k=>b[k]<BONUS[k][3]).slice(0,3), prendre=(q,k)=>{ q.b[k]++; if(k===5) q.pv=fiche(q.b).max; };
const GOUTS=[0,2,1,5,4,8,3,7,6,10,9], choixR=o=>Math.random()<.25?o[hasard(o.length)]:GOUTS.find(k=>o.includes(k))??o[0];

/* ---------- Messages : un zombie tient en 8 caractères ---------- */
const AL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', c1=v=>AL[Math.max(0,Math.min(63,Math.round(v)))], c2=v=>{ v=Math.max(0,Math.min(4095,Math.round(v))); return AL[v>>6]+AL[v&63]; }, l1=(s,i)=>AL.indexOf(s[i]), l2=(s,i)=>l1(s,i)*64+l1(s,i+1);
const tasser=z=>c2(z.id)+c1(z.ty+8*z.et)+c2((z.x+100)*4)+c2((z.y+100)*4)+c1(Math.ceil(z.pv/z.pm*63));
const rangee=(M,j)=>[Math.ceil(j.pv),(j.bas?1:0)+(M.t<j.inv?2:0)+(M.t<j.len?4:0),Math.round(j.pr*100),j.sp,j.tu,j.rel,j.chu,j.bou];
const etatHote=M=>({t:Math.round(M.t*1000),r:M.r,z:M.z.map(tasser).join(''),g:M.g.flatMap(g=>[g.id,g.x,g.y,g.vx,g.vy].map(Math.round)),j:S.e.q.map(i=>rangee(M,M.j[i]))});
let Z=null, num=Date.now();
const nombres=(l,n)=>Array.isArray(l)&&l.length>=n&&l.every(Number.isFinite), nbz=()=>Z.z.length+(Z.r?.reduce((a,b)=>a+b,0)||0);
/* Ce que l'hôte dit d'un joueur */
function poser(o,l){ const [pv,f,pr,sp,tu,rel,chu,bou]=l; if(pv<o.pv||bou<o.bou){ o.tch=performance.now(); if(o===Z.moi) Z.sec=9; confettis(o.x,o.y-14,8,bou<o.bou?['#6cc5ff']:['#fff3b0']); } if((f&1)&&!o.bas) confettis(o.x,o.y,18,['#ffffff','#b7b1dd']); if(!(f&1)&&o.bas) confettis(o.x,o.y-10,26,['#3ddc97','#ffd166']); Object.assign(o,{pv,bas:f&1,inv:f&2,len:f&4,pr:pr/100,tu,rel,chu,bou}); o.sp=Math.max(o.sp,sp); }
function recevoirHote(h,t){ if(!h||!nombres(h.r,6)||typeof h.z!=='string'||h.z.length>MAXZ*8+80||!Array.isArray(h.g)||!Array.isArray(h.j)||!(h.t>=0)) return;
 const av=new Map(Z.z.map(z=>[z.id,z])), dt=Math.max(.05,(h.t-(Z.ht||0))/1000), l=[]; Z.r=h.r.slice(0,6); Z.ht=h.t; Z.rt=t;
 for(let i=0;i+8<=h.z.length;i+=8){ const id=l2(h.z,i), q=l1(h.z,i+2), ty=q&7, et=q>>3, x=l2(h.z,i+3)/4-100, y=l2(h.z,i+5)/4-100, vie=l1(h.z,i+7)/63; if(!TYPES[ty]||id<0) continue; let z=av.get(id); av.delete(id);
  if(z&&z.ty===ty){ const f=.7; z.vx+=((x-z.cx)/dt-z.vx)*f; z.vy+=((y-z.cy)/dt-z.vy)*f; if(vie<z.vie) z.fl=1; if(H(z.x-x,z.y-y)>160){ z.x=x; z.y=y; } } else z={id,ty,x,y,vx:0,vy:0}; Object.assign(z,{cx:x,cy:y,et,vie,pv:1}); l.push(z); }
 for(const z of av.values()) pouf(z); Z.z=l; const vg=new Map(Z.g.map(g=>[g.id,g])); Z.g=[]; if(nombres(h.g,0)) for(let i=0;i+5<=h.g.length&&i<150;i+=5){ const [id,x,y,vx,vy]=h.g.slice(i,i+5), g=vg.get(id); Z.g.push(g?Object.assign(g,{vx:vx+(x-g.x)*3,vy:vy+(y-g.y)*3}):{id,x,y,vx,vy}); }
 S.e.q.forEach((i,k)=>{ if(Z.j[i]&&nombres(h.j[k],8)) poser(Z.j[i],h.j[k]); }); }
function recevoir(m){ if(!Z||m.p!==Z.pas||!nombres(m.e,4)) return; const t=performance.now();
 if(m.h&&m.de===S.hote&&!estHote()&&!(m.n<=Z.hn&&Z.hd===m.de)){ Z.hn=m.n; Z.hd=m.de; recevoirHote(m.h,t); }
 const o=Z.j[m.de]; if(!o||m.de===moi||m.n<=(o.n||0)) return; const b=v=>Math.max(0,Math.min(800,v)), vit=v=>Math.max(-400,Math.min(400,v)); Object.assign(o,{n:m.n,rt:t,cx:b(m.e[0]),cy:b(m.e[1]),vx:vit(m.e[2]),vy:vit(m.e[3])}); if(o.neuf){ o.neuf=0; o.x=o.cx; o.y=o.cy; }
 if(Number.isInteger(m.sp)&&m.sp>o.sp&&m.sp<1000){ o.sp=m.sp; onde(o); } }
{ const av=recevoirTR; recevoirTR=m=>S?.jeu==='survie'?recevoir(m):av(m); }
function envoi(t){ const m=Z.moi, h=Z.M; if(!m&&!h) return; const im=m?Math.abs(m.vx)+Math.abs(m.vy)<6:1; if(t-Z.env<(h||!im?110:350)) return; Z.env=t; const g={ty:'t',p:Z.pas,n:++num,e:m?[m.x,m.y,m.vx,m.vy].map(Math.round):[0,0,0,0],sp:m?m.sp:0}; if(h) g.h=etatHote(h); envoyer(g); }

/* ---------- Boucle ---------- */
function preparer(e){ const cle=e.gr+'.'+e.i+'.'+e.q.length; if(Z?.cle===cle) return; Z={cle,pas:0,j:{},z:[],g:[],et:[],tirs:[],on:[],env:0,der:performance.now(),sec:0,ob:decor(e).ob,moi:null,M:null,hn:0};
 e.q.forEach((i,k)=>{ const s=fiche(e.b[i]), a=k/e.q.length*6.283+Math.PI; Z.j[i]={i,k,s,x:400+C(a)*(e.q.length>5?95:60),y:400+SI(a)*(e.q.length>5?95:60),vx:0,vy:0,pv:Math.min(s.max,e.pv[i]),bou:s.bou,bas:0,pr:0,sp:0,ct:.3,hs:0,neuf:1,coul:AUTOS[k],vis:0,tu:e.st[i][0],rel:e.st[i][1],chu:e.st[i][2]}; }); Z.moi=Z.j[moi]||null; }
/* Je suis l'hôte : début de vague, ou reprise au vol après le départ de l'hôte précédent */
function prendreMonde(e){ const M=Z.M=monde(e.i,Z.ob,e.q,i=>({b:e.b[i],pv:e.pv[i],st:e.st[i]}),(k,z)=>k==='pouf'&&pouf(z)); M.n=Math.max(1,e.n||e.q.length);
 if(Z.ht!==undefined){ M.t=Z.ht/1000; M.r=[...Z.r]; M.id=2000+hasard(1000); M.z=Z.z.map(z=>{ const pm=pvMax(M,z.ty); return {...z,pm,pv:Math.max(1,z.vie*pm),kx:0,ky:0,tt:1.5,et:0,c:0,len:0,k:0,s:1,dd:z.x>0&&z.y>0&&z.x<800&&z.y<800}; }); M.g=Z.g.map(g=>({...g})); }
 else M.r=VAGUES[e.i].map((c,k)=>k>3?c:Math.round(c*echelle(M.n)*(1+DIF.nb*e.i)));
 for(const i of e.q){ const j=M.j[i], o=Z.j[i]; Object.assign(j,{pv:o.pv,bou:o.bou,bas:o.bas,pr:o.pr,sp:o.sp,tu:o.tu,rel:o.rel,chu:o.chu}); } Z.z=M.z; Z.g=M.g; }
function avance(t,max){ const e=S.e; preparer(e); let dt=Math.min(max,(t-Z.der)/1000); Z.der=t; if(S.p!=='course') return dt; if(Z.pas!==S.pas){ Z.pas=S.pas; veutTurbo=0; Z.M=null; } const tot=dt;
 const m=Z.moi; if(robot&&m) piloter(m,t); if(m&&!m.bas){ const [dx,dy]=dirige(); if(t>m.hs&&t-veutTurbo<200){ veutTurbo=0; m.sp++; m.hs=t+m.s.re*1000; onde(m); Z.env=0; } for(let r=dt;r>0;r-=.025) bouger(m,dx,dy,Math.min(.025,r),Z.ob,m.s.v*(m.len?.55:1)); } else if(m) m.vx=m.vy=0;
 for(const i in Z.j){ const o=Z.j[i]; if(o===m||o.cx===undefined) continue; const a=o.bas?0:Math.min(.25,(t-o.rt)/1000+.05), k=Math.min(1,dt*12); o.x+=(o.cx+o.vx*a-o.x)*k; o.y+=(o.cy+o.vy*a-o.y)*k; }
 if(estHote()){ if(!Z.M) prendreMonde(e); const M=Z.M; for(const i in M.j){ const j=M.j[i], o=Z.j[i]; j.x=o.x; j.y=o.y; j.abs=!enVie(i); if(o.sp>j.sp){ j.sp=o.sp; special(M,j); } }
  for(;dt>0&&!M.fini;dt-=.034) avancer(M,Math.min(.034,dt)); Z.z=M.z; Z.g=M.g; Z.r=M.r; Z.ht=M.t*1000; for(const z of M.z) z.vie=z.pv/z.pm; for(const i in M.j) poser(Z.j[i],rangee(M,M.j[i]));
  if(M.fini){ envoi(1e15); JEUX.survie.finVague(e,M); diffuser(); return tot; } }
 else { Z.M=null; const age=Math.min(.22,(t-(Z.rt||t))/1000), k=Math.min(1,dt*11), fige=t-(Z.rt||t)>700; for(const z of Z.z){ z.x+=(z.cx+z.vx*age-z.x)*k; z.y+=(z.cy+z.vy*age-z.y)*k; } if(!fige) for(const g of Z.g){ g.x+=g.vx*dt; g.y+=g.vy*dt; } }
 if(!robot) for(const i in Z.j){ const o=Z.j[i]; if(o.bas||!enVie(i)) continue; if((o.ct-=tot)<=0){ const l=viser(o,Z.z,o.s.p,o.s.n); if(l.length){ o.ct=o.s.c; o.vis=Math.atan2(l[0].y-o.y,l[0].x-o.x); o.rec=1; for(const [q,z] of l.entries()) if(Z.tirs.length<70) Z.tirs.push({x:o.x+C(o.vis+q*.5)*26,y:o.y-8+SI(o.vis+q*.5)*26,z,c:PAPIERS[hasard(6)],g:o.s.d>13,t:1}); } } }
 envoi(t); return tot; }
function boucle(){ const toile=$('route'); if(S?.jeu!=='survie'||!enAuto()||!toile){ loc.sv=0; return; } requestAnimationFrame(boucle); const t=performance.now(), dt=avance(t,.12); if(!robot&&enAuto()) image(toile.getContext('2d'),t,Math.min(.05,dt)); }
/* Page cachée : l'hôte continue quand même à faire vivre les zombies */
setInterval(()=>{ if(S?.jeu==='survie'&&S.p==='course'&&(!Z||performance.now()-Z.der>400)) avance(performance.now(),1.2); },200);

/* ---------- Image ---------- */
const PAPIERS=['#ff6b81','#ffd166','#3ddc97','#6cc5ff','#b06bff','#ffffff'], PEAU=['#8fcf6b','#b6d95a','#6fbf8a','#c79be0','#9ccf62','#7cc27a'];
function confettis(x,y,n,c=PAPIERS){ if(!Z||robot) return; if(calme.matches) n=Math.ceil(n/3); for(let i=0;i<n&&Z.et.length<150;i++){ const a=alea(0,6.3), v=alea(50,270); Z.et.push({x,y,vx:C(a)*v,vy:SI(a)*v-60,t:alea(.35,.75),c:c[i%c.length],e:i%3===0,r:a}); } }
function pouf(z){ if(!Z||robot) return; confettis(z.x,z.y-8,z.ty>3?70:z.ty===2?20:11); if(z.ty>3) Z.sec=16; }
function onde(o){ if(!Z||robot) return; Z.on.push({x:o.x,y:o.y,r:o.s.ro,t:.45,c:o.coul}); confettis(o.x,o.y,20); if(o===Z.moi) Z.sec=6; }
function etoile(x,a,b,r,g=0){ x.beginPath(); for(let k=0;k<10;k++){ const q=k%2?r*.45:r; x.lineTo(a+C(g+k*.6283-1.57)*q,b+SI(g+k*.6283-1.57)*q); } x.fill(); }
const rond=(x,a,b,r,c)=>{ x.fillStyle=c; x.beginPath(); x.arc(a,b,r,0,7); x.fill(); }, ovale=(x,a,b,r,q,c)=>{ x.fillStyle=c; x.beginPath(); x.ellipse(a,b,r,q,0,0,7); x.fill(); }, bloc=(x,a,b,l,h,r,c)=>{ x.fillStyle=c; x.beginPath(); x.roundRect(a,b,l,h,r); x.fill(); };
/* Un zombie tourné vers la droite, dessiné une fois pour toutes ; p = pas de marche (0 à 3) */
const sprites={};
function sprite(ty,p){ const cl=ty*4+p; if(sprites[cl]) return sprites[cl]; const T=TYPES[ty], u=T.r/20, t=Math.ceil(T.r*4), c=document.createElement('canvas'); c.width=c.height=t; const x=c.getContext('2d'); x.translate(t/2,t/2); x.scale(u,u); x.lineCap=x.lineJoin='round'; const m=[0,5,0,-5][p], b=p%2?-1.5:0, peau=PEAU[ty], corps=['#5b7fc4','#ff8a2b','#e8e4da','#7a4fd0','#f3f0ff','#a3243f'][ty], gros=ty===2||ty>3;
 const trait=(w,co,...l)=>{ x.strokeStyle=co; x.lineWidth=w; x.beginPath(); l.forEach(q=>x.lineTo(...q)); x.stroke(); };
 if(ty===5){ x.fillStyle='#7c2f8f'; x.beginPath(); x.moveTo(-9,-4); x.lineTo(-24,19+m*.4); x.lineTo(4,18); x.fill(); }
 trait(7,ty===1?'#f7f4ff':'#4a4770',[-6,10],[-6+m,18]); trait(7,ty===1?'#f7f4ff':'#4a4770',[6,10],[6-m,18]); trait(5,ty===1?'#ff3b4e':'#2a2750',[-7+m,20],[-2+m,20]); trait(5,ty===1?'#ff3b4e':'#2a2750',[5-m,20],[10-m,20]);
 x.translate(0,b); if(gros){ ovale(x,0,5,17,13,peau); x.save(); x.beginPath(); x.ellipse(0,5,17,13,0,0,7); x.clip(); x.fillStyle=corps; x.fillRect(-20,-10,40,16); x.restore(); rond(x,3,11,1.6,'#0005'); } else bloc(x,-10,-4,20,17,7,corps);
 if(ty===0){ x.fillStyle='#fff8'; for(const q of [-7,-1,5]) x.fillRect(q,-3,2.5,15); } if(ty===3) emo(x,'🍓',-1,5,9); if(ty===2) emo(x,'🍔',0,0,10);
 trait(6,peau,[4,-1],[15,-1+m*.4],[21,-4+m*.5]); trait(6,peau,[7,4],[17,6-m*.4],[23,3-m*.5]);
 const hx=2, hy=gros?-14:-15; ovale(x,hx,hy,14,12.5,peau); rond(x,hx-13,hy+1,3,peau); x.strokeStyle='#0002'; x.lineWidth=1.5; x.beginPath(); x.moveTo(hx-9,hy+6); x.lineTo(hx-5,hy+4); x.moveTo(hx-8,hy+3); x.lineTo(hx-5,hy+7); x.stroke();
 rond(x,hx-1,hy-2,5.4,'#fff'); rond(x,hx+9,hy-3,4,'#fff'); rond(x,hx+1,hy-3+(p>1?1:0),2.1,'#1b1626'); rond(x,hx+8,hy-1,1.7,'#1b1626'); trait(2,'#3a2b4a',[hx-1,hy+6],[hx+4,hy+8],[hx+10,hy+5]); x.fillStyle='#fff'; x.fillRect(hx+3,hy+6.5,3,3.4); if(ty<3) ovale(x,hx+8.5,hy+9,2.4,3.6,'#ff7a93');
 if(ty===0){ x.fillStyle='#3b5fb0'; x.beginPath(); x.moveTo(hx-13,hy-6); x.quadraticCurveTo(hx-6,hy-22,hx-20,hy-16+m*.4); x.quadraticCurveTo(hx,hy-26,hx+12,hy-8); x.fill(); rond(x,hx-20,hy-15+m*.4,3.2,'#fff'); }
 else if(ty===1){ bloc(x,hx-14,hy-10,27,5,2,'#ff3b4e'); trait(3,'#ff3b4e',[hx-14,hy-7],[hx-22,hy-10+m*.6]); }
 else if(ty===2){ bloc(x,hx-10,hy-15,20,6,3,'#ffd166'); trait(2,'#6b5a2a',[hx,hy-15],[hx,hy-19]); ovale(x,hx,hy-19,p%2?9:4,1.8,'#ff6b81'); }
 else if(ty===3){ x.globalAlpha=.9; x.fillStyle='#ff5fa8'; x.beginPath(); x.moveTo(hx-13,hy-5); x.quadraticCurveTo(hx-9,hy-21+b,hx,hy-20); x.quadraticCurveTo(hx+10,hy-21-b,hx+13,hy-5); x.quadraticCurveTo(hx+9,hy-1,hx+5,hy-7); x.quadraticCurveTo(hx,hy-3,hx-5,hy-7); x.quadraticCurveTo(hx-9,hy-1,hx-13,hy-5); x.fill(); x.globalAlpha=1; ovale(x,hx-4,hy-14,2,3,'#fff9'); }
 else if(ty===4){ for(const [a,q,g] of [[hx-7,hy-9,.6],[-9,5,-.5],[10,0,.4]]){ x.save(); x.translate(a,q); x.rotate(g); bloc(x,-5,-1.8,10,3.6,1.8,'#f2b98a'); x.fillStyle='#fff6'; x.fillRect(-1.6,-1.6,3.2,3.2); x.restore(); } trait(1.6,'#6fae48',[hx+1,hy-12],[hx+3,hy-18],[hx+7,hy-17]); }
 else { x.fillStyle='#ffd02e'; x.beginPath(); [[-11,-7],[-13,-20],[-6,-14],[0,-23],[6,-14],[13,-20],[11,-7]].forEach(q=>x.lineTo(hx+q[0],hy+q[1])); x.fill(); rond(x,hx,hy-10,2,'#ff3b4e'); rond(x,hx-7,hy-10,1.6,'#2f8bff'); rond(x,hx+7,hy-10,1.6,'#3ddc97'); }
 /* contour sombre, pour bien se détacher du sol */
 const o=document.createElement('canvas'); o.width=o.height=t; const y=o.getContext('2d'); for(let k=0;k<8;k++) y.drawImage(c,C(k*.785)*1.8,SI(k*.785)*1.8); y.globalCompositeOperation='source-in'; y.fillStyle='#1b1626'; y.fillRect(0,0,t,t); y.globalCompositeOperation='source-over'; y.drawImage(c,0,0); y.globalCompositeOperation='destination-over'; ovale(y,t/2,t/2+21*u,(gros?19:15)*u,5*u,'#0004');
 return sprites[cl]=o; }
function dessinZ(x,z,t){ const T=TYPES[z.ty], boss=z.ty>3, lent=boss?170:z.ty===1?70:150, p=z.et===1||z.et===3?0:Math.floor(t/lent+z.id*1.7)%4; if(Math.abs(z.vx)>8) z.sens=z.vx<0?-1:1; const c=sprite(z.ty,p); x.save(); x.translate(z.x+(z.et===1?SI(t/18)*4:0),z.y-4);
 const f=z.fl||0; if(f) z.fl=Math.max(0,f-.09); x.scale((z.sens||1)*(1+f*.14),(1-f*.1)*(z.et===3?1+SI(t/40)*.05:1)); x.drawImage(c,-c.width/2,-c.height/2); x.restore();
 if(z.et===1){ x.strokeStyle='#ff6b81'; x.lineWidth=5; x.globalAlpha=.5+.5*SI(t/50); x.beginPath(); x.arc(z.x,z.y,T.r+10,0,7); x.stroke(); x.globalAlpha=1; emo(x,'❗',z.x,z.y-T.r-34,38); } else if(z.et===3) rond(x,z.x+(z.sens||1)*T.r*.9,z.y-T.r*1.1,boss?15:8,'#ff5fa8');
 if(z.ty===2&&z.vie<1){ x.fillStyle='#0008'; x.fillRect(z.x-24,z.y-56,48,6); x.fillStyle='#ff8a2b'; x.fillRect(z.x-23,z.y-55,46*z.vie,4); } }
/* Un joueur, de face, avec son canon à confettis */
function dessinJ(x,o,t){ if(!enVie(o.i)) return; const marche=!o.bas&&Math.abs(o.vx)+Math.abs(o.vy)>25?SI(t/70)*5:0, cote=C(o.vis)<0?-1:1; x.save(); x.translate(o.x,o.y-3); x.scale(1.25,1.25); ovale(x,0,19,17,5,'#0005'); if(o===Z.moi){ x.strokeStyle='#fff'; x.lineWidth=2.5; x.setLineDash([7,6]); x.beginPath(); x.ellipse(0,18,25,10,0,0,7); x.stroke(); x.setLineDash([]); }
 if(o.bas){ x.translate(0,8); x.rotate(-1.45); } if(o.inv&&!o.bas&&Math.floor(t/80)%2) x.globalAlpha=.5; x.lineCap='round'; x.strokeStyle='#26203f'; x.lineWidth=8; x.beginPath(); x.moveTo(-6,8); x.lineTo(-6+marche,17); x.moveTo(6,8); x.lineTo(6-marche,17); x.stroke();
 bloc(x,-12,-6,24,19,8,o.coul); bloc(x,-12,2,24,4,0,'#fff8'); rond(x,0,-15,13,'#f2c199'); x.fillStyle=o.coul; x.beginPath(); x.arc(0,-17,13.5,Math.PI,0); x.fill(); bloc(x,cote>0?0:-19,-19,19,4.5,2,o.coul); rond(x,cote*2,-12,2,'#1b1626'); rond(x,cote*8,-12,2,'#1b1626'); x.strokeStyle='#8a4a3a'; x.lineWidth=2; x.beginPath(); x.arc(cote*5,o.bas?-5:-8.5,3,o.bas?Math.PI:0,o.bas?0:Math.PI); x.stroke();
 if(!o.bas){ x.translate(0,1); x.rotate(o.vis); const rec=o.rec=Math.max(0,(o.rec||0)-.12); x.translate(-rec*6,0); x.fillStyle='#ffd166'; x.beginPath(); x.moveTo(6,-3); x.lineTo(28,-9); x.lineTo(28,9); x.lineTo(6,3); x.fill(); x.fillStyle='#ff6b81'; x.fillRect(16,-6,4,12); ovale(x,28,0,3,9,'#7a4fd0'); rond(x,8,0,5,'#f2c199'); } x.restore();
 if(o.bou>0&&!o.bas){ x.strokeStyle='#6cc5ff'; x.lineWidth=2+o.bou*.7; x.globalAlpha=.75; x.beginPath(); x.arc(o.x,o.y-5,38,0,7); x.stroke(); x.globalAlpha=1; } if(o.len) rond(x,o.x-9,o.y+15,8,'#ff5fa899');
 if(o.bas){ x.fillStyle='#ffd166'; if(!calme.matches) for(let k=0;k<3;k++) etoile(x,o.x-16+C(t/300+k*2.1)*17,o.y-12+SI(t/300+k*2.1)*7,6); x.lineWidth=7; x.strokeStyle='#0006'; x.beginPath(); x.arc(o.x,o.y,42,0,7); x.stroke(); x.strokeStyle='#3ddc97'; x.beginPath(); x.arc(o.x,o.y,42,-1.57,-1.57+o.pr*6.283); x.stroke(); if(!o.pr){ x.globalAlpha=.3+.3*SI(t/160); x.strokeStyle='#ff6b81'; x.lineWidth=3; x.beginPath(); x.arc(o.x,o.y,78,0,7); x.stroke(); x.globalAlpha=1; } }
 o.l=o.pv/o.s.max*100; etiquette(x,o,o.i,o.bas?58:54,!o.bas); }
const fondsS={};
function fond(k){ if(fondsS[k]) return fondsS[k]; const c=document.createElement('canvas'); c.width=c.height=800; const x=c.getContext('2d'), r=suiteAlea(k*31+9,260,800), D=DECORS[k];
 if(k===0){ x.fillStyle='#79b85c'; x.fillRect(0,0,800,800); for(let i=0;i<40;i++) ovale(x,r[i*2],r[i*2+1],46,24,i%2?'#83c465':'#70ad54'); x.strokeStyle='#e4cf9d'; x.lineWidth=74; x.lineCap='round'; x.beginPath(); x.moveTo(-20,430); x.quadraticCurveTo(300,330,420,430); x.quadraticCurveTo(560,520,820,360); x.stroke(); for(let i=40;i<95;i++){ const a=r[i*2], b=r[i*2+1]; if(i%3){ x.strokeStyle='#5d9a45'; x.lineWidth=3; x.beginPath(); x.moveTo(a-5,b-9); x.lineTo(a,b); x.lineTo(a+5,b-9); x.stroke(); } else { for(let q=0;q<5;q++) rond(x,a+C(q*1.257)*5,b+SI(q*1.257)*5,3.4,['#fff','#ff9cc8','#ffe08a'][i%9/3|0]); rond(x,a,b,3,'#ffb02e'); } } }
 else if(k===1){ for(let a=0;a<8;a++) for(let b=0;b<8;b++){ x.fillStyle=(a+b)%2?'#dfe6ee':'#cdd6e2'; x.fillRect(a*100,b*100,100,100); } x.fillStyle='#ffffff55'; for(let a=0;a<8;a++) x.fillRect(a*100+12,0,14,800); for(let i=0;i<12;i++) emo(x,['🧾','🍌','🥫','🍬'][i%4],r[i*2],r[i*2+1],22); x.fillStyle='#ff6b81'; x.fillRect(0,0,800,12); x.fillRect(0,788,800,12); x.fillStyle='#ffd166'; for(let a=0;a<20;a++){ x.fillRect(a*40,0,20,12); x.fillRect(a*40,788,20,12); } }
 else { x.fillStyle='#3a3562'; x.fillRect(0,0,800,800); for(let i=0;i<34;i++) ovale(x,r[i*2],r[i*2+1],60,30,i%2?'#403b6c':'#352f5a'); for(let i=0;i<14;i++){ const g=x.createRadialGradient(r[i+90],r[i+120],2,r[i+90],r[i+120],72); g.addColorStop(0,PAPIERS[i%5]+'44'); g.addColorStop(1,PAPIERS[i%5]+'00'); x.fillStyle=g; x.fillRect(0,0,800,800); } for(let i=0;i<70;i++){ x.fillStyle=PAPIERS[i%6]+'aa'; x.fillRect(r[i+140],r[i+60],6,4); } for(let a=0;a<27;a++) for(const [p,q] of [[a*31,9+SI(a)*4],[a*31,791]]) rond(x,p,q,5,PAPIERS[a%5]); }
 for(const [a,b,q,g] of D.ob){ ovale(x,a+5,b+q*.35,q*1.08,q*.85,'#0003');
  if(g==='arbre'){ rond(x,a,b,q*.4,'#7a5230'); for(let i=0;i<7;i++) rond(x,a+C(i*.9)*q*.5,b-6+SI(i*.9)*q*.5,q*.55,i%2?'#3c8a3f':'#469a49'); rond(x,a-q*.15,b-q*.3,q*.42,'#5bb35c'); for(let i=0;i<5;i++) rond(x,a+C(i*1.3+.4)*q*.62,b-6+SI(i*1.3+.4)*q*.6,4.5,'#ff5a5a'); }
  else if(g==='rocher'){ ovale(x,a,b,q,q*.92,'#8d92a8'); ovale(x,a-q*.2,b-q*.25,q*.62,q*.5,'#a9aec2'); ovale(x,a+q*.3,b+q*.45,q*.4,q*.2,'#6f9c57'); }
  else if(g==='fontaine'){ rond(x,a,b,q,'#c9cede'); rond(x,a,b,q*.8,'#58b4e8'); rond(x,a,b,q*.52,'#7fcbf2'); rond(x,a,b,q*.3,'#c9cede'); emo(x,'🐟',a-q*.02,b-q*.05,q*.5); }
  else if(g==='boites'){ rond(x,a,b,q,'#b9c2d2'); for(const [n,d,co] of [[9,.74,'#e5533d'],[5,.36,'#ffb02e'],[1,0,'#3aa06a']]) for(let i=0;i<n;i++){ const g2=i/n*6.283, p=a+C(g2)*q*d, s=b+SI(g2)*q*d; rond(x,p,s,q*.21,co); rond(x,p,s-2,q*.15,'#e9edf5'); } }
  else if(g==='fruits'){ rond(x,a,b,q,'#a9744a'); rond(x,a,b,q*.86,'#7a5230'); for(let i=0;i<9;i++) emo(x,'🍉🍊🍎'.match(/./gu)[i%3],a+C(i*.785)*q*(i>7?0:.52),b+SI(i*.785)*q*(i>7?0:.52),q*.56); }
  else if(g==='chariot') emo(x,'🛒',a,b,q*2.1); else if(g==='tonneau'){ rond(x,a,b,q,'#8a5a34'); rond(x,a,b,q*.8,'#b07a48'); emo(x,'🦆',a,b,q); }
  else if(g==='manege'){ for(let i=0;i<12;i++){ x.fillStyle=i%2?'#ff6b81':'#fff7f0'; x.beginPath(); x.moveTo(a,b); x.arc(a,b,q,i*.5236,(i+1)*.5236); x.fill(); } for(let i=0;i<12;i++) rond(x,a+C(i*.5236)*q*.93,b+SI(i*.5236)*q*.93,4,'#ffd166'); rond(x,a,b,q*.24,'#ffd166'); emo(x,'🎠',a,b-2,q*.62); }
  else { rond(x,a,b,q,g==='popcorn'?'#e63946':'#2f8bff'); rond(x,a,b,q*.78,'#fff7f0'); emo(x,g==='popcorn'?'🍿':'🎈',a,b,q*1.05); } }
 return fondsS[k]=c; }
function ecrit(x,s,a,b,t,c,al='left'){ x.font=`800 ${t}px system-ui`; x.textAlign=al; x.lineJoin='round'; x.lineWidth=7; x.strokeStyle='#0c0a20'; x.strokeText(s,a,b); x.fillStyle=c; x.fillText(s,a,b); }
function image(x,t,dt){ const e=S.e; x.save(); Z.sec=Math.max(0,Z.sec-dt*40); if(Z.sec&&!calme.matches) x.translate((Math.random()-.5)*Z.sec,(Math.random()-.5)*Z.sec); x.drawImage(fond(e.d[e.i<4?0:1]),0,0);
 const m=Z.moi; if(m&&!m.bas){ x.strokeStyle='#ffffff2e'; x.lineWidth=3; x.beginPath(); x.arc(m.x,m.y,m.s.p,0,7); x.stroke(); }
 for(const q of Z.on=Z.on.filter(q=>(q.t-=dt)>0)){ x.globalAlpha=q.t*2; x.strokeStyle=q.c; x.lineWidth=26*q.t+6; x.beginPath(); x.arc(q.x,q.y,q.r*(1-q.t*1.6),0,7); x.stroke(); x.globalAlpha=1; }
 const l=[...Z.z,...Object.values(Z.j)].sort((a,b)=>a.y+(a.s&&a.i?16:0)-b.y-(b.s&&b.i?16:0)); for(const o of l) o.s&&o.i?dessinJ(x,o,t):dessinZ(x,o,t);
 for(const g of Z.g){ rond(x,g.x,g.y+9,9,'#0003'); ovale(x,g.x,g.y,12+SI(t/60+g.id)*2,12-SI(t/60+g.id)*2,'#ff5fa8'); ovale(x,g.x-3,g.y-4,3,2.4,'#fffb'); }
 Z.tirs=Z.tirs.filter(q=>{ const dx=q.z.x-q.x, dy=q.z.y-8-q.y, d=H(dx,dy)||1, v=680*dt; if(d<v+6||(q.t-=dt)<0){ confettis(q.x,q.y,2,[q.c]); return false; } q.x+=dx/d*v; q.y+=dy/d*v; x.fillStyle=q.c; etoile(x,q.x,q.y,q.g?11:8,t/60); return true; });
 for(const q of Z.et=Z.et.filter(q=>(q.t-=dt)>0)){ q.vy+=380*dt; q.x+=q.vx*dt; q.y+=q.vy*dt; x.globalAlpha=Math.min(1,q.t*3); x.fillStyle=q.c; if(q.e) etoile(x,q.x,q.y,8,q.r+t/200); else x.fillRect(q.x-4,q.y-2,8,5); } x.globalAlpha=1; x.restore();
 ecrit(x,`Vague ${e.i+1}/${NV}`,18,40,30,'#fff'); if(S.p==='course') ecrit(x,'🧟 '+nbz(),782,40,30,'#fff','right');
 const b=Z.z.find(z=>z.ty>3); if(b){ x.fillStyle='#000a'; bloc(x,196,16,408,24,12,'#0c0a20cc'); if(b.vie>.02) bloc(x,200,20,400*b.vie,16,8,'#ff6b81'); ecrit(x,TYPES[b.ty].n,400,62,22,'#ffd166','center'); }
 if(m&&S.p==='course'){ if(m.bas) ecrit(x,m.pr?'On te relève…':'Tu es à terre ! Un pote peut te relever',400,770,28,'#ffd166','center'); else if(Object.values(Z.j).some(o=>o.bas&&o!==m&&enVie(o.i))) ecrit(x,'Reste 2 s près de ton pote pour le relever !',400,770,27,'#3ddc97','center'); else { const c=Math.max(0,Math.min(1,1-(m.hs-t)/m.s.re/1000)); bloc(x,18,768,206,16,8,'#0c0a20cc'); if(c>.05) bloc(x,21,771,200*c,10,5,c>=1?'#ffd166':'#8d7a4a'); if(c>=1) ecrit(x,'💥 prêt',234,784,20,'#ffd166'); } const bt=$('turbo'); if(bt) bt.style.opacity=t<m.hs||m.bas?.45:1; }
 if(S.p==='pret'){ grosTexte(x,e.i===3||e.i===7?'Voilà le boss !':'Vague '+(e.i+1),'#ffd166',96); ecrit(x,decor(e).n,400,500,38,'#fff','center'); } else if(S.p==='res') grosTexte(x,e.v?'Vous avez gagné !':`Vague ${e.i+1} atteinte !`,'#ffd166',80); }

/* ---------- Le jeu ---------- */
TEMPS_REEL.add('survie');
const inscrire=(e,i)=>{ if(e.q.includes(i)) return; e.q.push(i); e.b[i]=Array(11).fill(0); e.pv[i]=100; e.st[i]=[0,0,0]; };
const phrase=e=>e.v?'🏆 L’équipe a repoussé les 8 vagues !':`L’équipe a tenu jusqu’à la vague ${e.i+1} !`;
JEUX.survie={ico:'🧟',nom:'Survie',txt:'Ensemble contre les zombies',long:1,equipe:1,simuler,DIF,
 init(e){ Object.assign(e,{q:[],b:{},pv:{},st:{},i:0,v:0,gr:1+hasard(1e6),d:tirer(3,2)}); this.vague(e); },
 /* Ceux qui sont arrivés en cours de route entrent à la vague suivante */
 vague(e){ for(const i of actifs()) inscrire(e,i); e.n=e.q.filter(enVie).length; e.o={}; e.c={}; phase('pret',e.i?2400:3200); },
 finVague(e,M){ for(const i of e.q){ const j=M.j[i], q={}; e.st[i]=[j.tu,j.rel,j.chu]; suite(q,j); e.pv[i]=q.pv; }
  if(M.fini>0&&e.i<NV-1){ for(const i of e.q){ const o=offre(e.b[i]); if(o.length) e.o[i]=o; } return phase('bonus',15000); }
  e.v=M.fini>0?1:0; for(const i of e.q) if(S.j[i]) gagner(i,(e.v?260:10+25*e.i)+Math.min(40,10*e.st[i][1])); phase('res',4000); },
 choisir(e,p,k){ const q={b:e.b[p],pv:e.pv[p]}; prendre(q,e.o[p][k]); e.pv[p]=q.pv; e.c[p]=k; },
 action(e,p,a){ if(S.p!=='bonus'||!e.o[p]||e.c[p]!==undefined||!Number.isInteger(a.b)||e.o[p][a.b]===undefined) return; this.choisir(e,p,a.b); if(e.q.every(i=>!enVie(i)||!e.o[i]||e.c[i]!==undefined)) phase('bonus',900); },
 fin(e){ if(S.p==='pret') phase('course',0); else if(S.p==='bonus'){ for(const i of e.q) if(e.o[i]&&e.c[i]===undefined) this.choisir(e,i,hasard(e.o[i].length)); e.i++; this.vague(e); } else if(S.p==='res') terminer(); },
 vue(e){ if(S.p==='bonus'){ const o=e.o[moi], c=e.c[moi], att=e.q.filter(i=>enVie(i)&&e.o[i]&&e.c[i]===undefined);
   return {a:`<h2 class="centre">Vague ${e.i+1} repoussée ! 🎉</h2><p class="centre">${o?(c===undefined?'Choisis ton bonus':att.length?'On attend '+att.map(nom).join(', ')+'…':'C’est reparti !'):'Tu entres à la prochaine vague !'}</p>`,
    b:o?`<div class="survie-bonus">${o.map((k,n)=>{ const [ic,no,tx,mx]=BONUS[k], nv=e.b[moi][k]+(c===n?0:1); return `<button data-a='{"b":${n}}' ${c!==undefined?'disabled':''} class="${c===n?'sel':''}"><i>${ic}</i><span><b>${no}${mx>1?` <small>niveau ${nv}</small>`:''}</b><small>${tx}</small></span></button>`; }).join('')}</div>`:'',
    d:`<div class="carte">${e.q.map((i,k)=>rang(`${PASTILLE[k]} ${nom(i)}`,`🧟 ${+e.st[i][0]} · 🚑 ${+e.st[i][1]} · ❤️ ${+e.pv[i]}`)).join('')}</div>`}; }
  if(!loc.sv){ loc.sv=1; requestAnimationFrame(boucle); } const tel=matchMedia('(pointer:coarse)').matches;
  return {a:`<p class="centre">${e.q.length>4?'Tous ensemble, relevez-vous !':e.q.map((i,k)=>`${PASTILLE[k]} ${nom(i)}`).join(' · ')}</p>`,v:'<canvas id="route" width="800" height="800" role="img" aria-label="Le terrain, vu de dessus"></canvas>',
   k:!e.q.includes(moi)?'<p class="centre">Tu entres à la prochaine vague !</p>':tel?'<div class="volant"><div id="manette" class="centre">🕹️ Glisse ton pouce ici<br>Ça tire tout seul</div><button id="turbo" class="pri">💥<br>Coup spécial</button></div>':'<p class="centre">Flèches ou ZQSD pour bouger, <b>Espace</b> pour le coup spécial 💥. Ça tire tout seul !</p>'}; }};
/* Un petit coup bref sur la manette ou le terrain = coup spécial : tout se joue à un pouce */
let app=null; $('scene').addEventListener('pointerdown',e=>{ if(S?.jeu==='survie'&&(e.target.id==='manette'||e.target.id==='route')) app={i:e.pointerId,t:performance.now(),x:e.clientX,y:e.clientY}; });
document.addEventListener('pointerup',e=>{ if(app?.i===e.pointerId&&performance.now()-app.t<190&&H(e.clientX-app.x,e.clientY-app.y)<9&&S?.jeu==='survie') veutTurbo=performance.now(); if(app?.i===e.pointerId) app=null; });

/* Bilan d'équipe à la place de « X gagne » */
{ const av=vueBilan; vueBilan=()=>{ const v=av(), e=S.e; if(S.jeu!=='survie'||!e.st) return v; const q=e.q.filter(i=>S.j[i]), prix=(k,t)=>{ const h=Math.max(0,...q.map(i=>+e.st[i][k])); return h?rang(t,q.filter(i=>+e.st[i][k]===h).slice(0,3).map(nom).join(', ')+' ('+h+')'):''; };
 return {...v,a:`<div class="carte"><h2>🧟 ${phrase(e)}</h2>${S.ordre.map(i=>rang(nom(i),'+'+(+S.g[i]||0))).join('')}</div>`,survie:`<div class="carte">${prix(0,'🧟 Terreur des zombies')}${prix(1,'🚑 Ambulance de l’équipe')}${prix(2,'😴 Champion de la sieste')}</div>`}; }; }

CERVEAU.survie=e=>{ if(S.p==='bonus'&&e.o[moi]&&e.c[moi]===undefined) return {b:e.o[moi].indexOf(choixR(e.o[moi]))}; };
PILOTE.survie=(m,t)=>{ if(!Z||t<(P.a||0)) return; P.a=t+alea(110,210); if(m.bas) return versR(0,0); const c=conduite(m,{z:Z.z,g:Z.g,j:Object.values(Z.j).filter(o=>enVie(o.i)),ob:Z.ob},m.s.v,m.s.ro); versR(c[0],c[1]); if(c[2]&&t>m.hs) veutTurbo=t; };

const st=document.createElement('style'); st.textContent='.survie-bonus{display:grid;gap:10px}.survie-bonus button{display:grid;grid-template-columns:52px 1fr;gap:10px;align-items:center;text-align:left;min-height:78px;background:var(--c)}.survie-bonus button:disabled:not(.sel){opacity:.4}.survie-bonus button.sel{opacity:1}.survie-bonus i{font-style:normal;font-size:2.2rem;text-align:center}.survie-bonus small{display:block;color:var(--g);font-weight:400}.survie-bonus b small{display:inline;color:var(--j)}'; document.head.append(st);
/* Pour les essais seulement */
JEUX.survie.vu=()=>Z;
})();
