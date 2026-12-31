'use strict';
/* Deux jeux en 3D, tout en cubes (three.js chargé à la demande depuis jeux/pavillon/lib/, aucun modèle externe) :
   - Tombe pas ! (tombepas) : trois étages de cases ; une case touchée tremble puis tombe. On chute à l'étage du dessous,
     puis dans la gelée. Le dernier debout gagne la manche.
   - Sumo Cubes (sumocube) : ring de cubes qui rétrécit ; on charge (💨) pour éjecter les autres. Dernier sur le ring gagne.
   Chacun calcule son propre cube et envoie sa position ('t'). L'hôte calcule en plus les robots-cubes qui complètent la partie
   (au moins 5 ou 6 cubes) et, pour Tombe pas, l'état des cases : il les envoie dans le champ h de son message.
   Une poussée vue d'un seul côté est signalée à l'autre par 'th' (même principe que les autos-tamponneuses).
   W = le monde chez moi (W.j = tous les cubes) ; G = la scène 3D (absente chez le robot, qui ne dessine rien). */
(()=>{
const BASE=new URL('pavillon/',(document.currentScript&&document.currentScript.src)||location.href).href;
const H=Math.hypot, C=Math.cos, SI=Math.sin, PI=Math.PI, alea=(a,b)=>a+Math.random()*(b-a), borne=(v,a,b)=>Math.max(a,Math.min(b,v)), r2=v=>Math.round(v*100)/100;
const angVers=(a,b,k)=>{ let d=((b-a+PI)%(2*PI)+2*PI)%(2*PI)-PI; return a+d*Math.min(1,k); };
const AUTO=/[?&]cbauto/.test(location.search), VITE=/[?&]cbvite/.test(location.search); // pour les essais seulement
const CONF={
 tombepas:{ico:'🧱',nom:'Tombe pas !',txt:'Les cases s’écroulent sous tes pieds : le dernier debout gagne',but:2,max:3,duree:100000,mini:6,lim:-18.5,
  bouton:'⬆️<br>Saut',pc:'Flèches ou ZQSD pour bouger, <b>Espace</b> pour sauter. Ne reste jamais planté : ta case va tomber !',
  aide:'Bouge sans arrêt : chaque case touchée tombe !',sort:'est tombé dans la gelée !'},
 sumocube:{ico:'🤼',nom:'Sumo Cubes',txt:'Charge et éjecte les autres du ring qui rétrécit',but:3,max:5,duree:70000,mini:5,lim:-7,
  bouton:'💨<br>Charge',pc:'Flèches ou ZQSD pour bouger, <b>Espace</b> pour charger 💨 et éjecter les autres !',
  aide:'Charge 💨 dans les autres pour les éjecter !',sort:'s’est fait éjecter !'}};
const BOTS=['Cubik','Pavé','Bloblock','Dédé','Kubo','Tofu','Carréman','Minibloc','Glaçon'];
const PAS=1/120, VT=4.4;
const graine=s=>{ s=Math.floor(Math.abs(s))%2147483646+1; return ()=>(s=s*48271%2147483647)/2147483647; };

/* ---------- Tombe pas : la carte ---------- */
const N=19, MI=9, NF=3, FY=[0,-6,-12], TREMBLE=.9, FOND=-19.3;
const FORMES={rond:(x,z,s)=>H(x,z)<=8.6*s, carre:(x,z,s)=>Math.max(Math.abs(x),Math.abs(z))<=7.2*s, losange:(x,z,s)=>Math.abs(x)+Math.abs(z)<=10*s,
 donut:(x,z,s)=>H(x,z)<=8.8*s&&H(x,z)>=2.4, fleur:(x,z,s)=>H(x,z)<=5.6*s||H(Math.abs(x)-5.6*s,Math.abs(z)-5.6*s)<=3*s, croix:(x,z,s)=>(Math.abs(x)<=2.5||Math.abs(z)<=2.5||H(x,z)<=4.5)&&H(x,z)<=9.2*s};
function carte(e){ const g=graine(e.gr*7+e.i*131+3), haut=['rond','carre','losange'][Math.floor(g()*3)], m1=['rond','carre','donut','losange'][Math.floor(g()*4)], m2=['rond','fleur','croix','carre','losange'][Math.floor(g()*5)], fo=[haut,m1,m2];
 const n=NF*N*N, ex=new Uint8Array(n), st=new Uint8Array(n).fill(2), ts=new Float32Array(n), tc=new Float32Array(n).fill(-99);
 for(let f=0;f<NF;f++) for(let z=0;z<N;z++) for(let x=0;x<N;x++) if(FORMES[fo[f]](x-MI,z-MI,f?1:.86)){ const i=f*N*N+z*N+x; ex[i]=1; st[i]=0; }
 return {fo,ex,st,ts,tc}; }
const ic=(f,x,z)=>{ const cx=Math.round(x)+MI, cz=Math.round(z)+MI; return cx<0||cz<0||cx>=N||cz>=N||f<0||f>=NF?-1:f*N*N+cz*N+cx; };
const etat=(f,x,z)=>{ const i=ic(f,x,z); return i<0?2:W.c.st[i]; };
const AL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function emballer(st){ let s=''; for(let i=0;i<st.length;i+=3) s+=AL[st[i]+3*(st[i+1]??2)+9*(st[i+2]??2)]; return s; }
function deballer(s){ const c=W.c; for(let k=0;k<s.length;k++){ let v=AL.indexOf(s[k]); if(v<0) continue; for(let j=0;j<3;j++,v=Math.floor(v/3)){ const i=k*3+j, h=v%3; if(i>=c.st.length||h<=c.st[i]) continue; if(c.st[i]===0) c.ts[i]=W.t; if(h===2) c.tc[i]=W.t; c.st[i]=h; } } }

/* ---------- Sumo : le ring rétrécit avec le temps (le même calcul chez tout le monde) ---------- */
const R0=8.2, DEB=6, VR=.14, RMIN=2.4, rS=t=>Math.max(RMIN,R0-Math.max(0,t-DEB)*VR), tChute=d=>DEB+(R0-d)/VR;
const surRing=(x,z,t)=>{ const d=H(Math.round(x),Math.round(z)); return d<=R0+.01&&d<=rS(t); };

/* ---------- Le monde ---------- */
let W=null;
const estBot=id=>typeof id==='string'&&id.startsWith('cb#');
const vivant=id=>!S.e.m?.[id]&&(estBot(id)||enVie(id));
const vivants=e=>e.t.filter(vivant);
const nomP=(e,id)=>S.j[id]?.n??e.n?.[id]??'?';
function nouveauMonde(e,k,cle,t){ W={cle,k,vt:0,pas:0,num:0,j:{},moi:null,dep:0,t:0,der:t,choc:{},env:0,ev:[],hn:0,hote:null,c:k==='tombepas'?carte(e):null};
 const nb=e.t.length; e.t.forEach((id,n)=>{ const a=n/nb*2*PI+.4, r=k==='sumocube'?3.8:4.4; let x=C(a)*r, z=SI(a)*r; if(k==='tombepas'){ x=Math.round(x); z=Math.round(z); }
  W.j[id]={id,n,x,y:0,z,vx:0,vy:0,vz:0,ry:Math.atan2(-x,-z),sol:1,et:0,mort:0,f:0,hs:1.2,da:0,gl:0,sq:0,quitte:-9,tm:0,mem:{a:0,r:[0,0,false],d:null,off:Math.random()*.4,skill:estBot(id)?alea(.45,.9):.8}}; });
 W.moi=e.q.includes(moi)?W.j[moi]:null; }
const possede=b=>b===W.moi||estHote()&&estBot(b.id);
const ev=(ty,b,v=1)=>{ if(!robot&&W.ev.length<80) W.ev.push({ty,id:b?.id,x:b?.x??0,y:b?.y??0,z:b?.z??0,v}); };
function pousser(b,kx,kz){ b.vx+=kx; b.vz+=kz; b.gl=W.t+.4; b.da=0; b.f&=~1; }

/* Tombe pas : un pas de physique pour un cube ; e = [dx, dz, saut] ; rend true si le saut est parti */
function pasTombe(b,dt,e){ const [dx,dz,bt]=e, k=Math.min(1,dt*(b.sol?16:6)), v=VT; b.vx+=(dx*v-b.vx)*k; b.vz+=(dz*v-b.vz)*k;
 if(dx||dz) b.ry=angVers(b.ry,Math.atan2(dx,dz),dt*14);
 let fait=false; if(bt&&(b.sol||W.t-b.quitte<.12)){ b.vy=7.8; b.sol=0; b.quitte=-9; b.f^=2; b.sq=-.8; fait=true; ev('saut',b); }
 const y0=b.y; b.x+=b.vx*dt; b.z+=b.vz*dt;
 if(b.sol){ if(etat(b.et,b.x,b.z)>=2){ b.sol=0; b.quitte=W.t; } else { b.y=FY[b.et]; b.vy=0; } }
 if(!b.sol){ b.vy=Math.max(-28,b.vy-25*dt); b.y+=b.vy*dt;
  for(let f=0;f<NF;f++){ const fy=FY[f]; if(y0>=fy-.001&&b.y<=fy&&etat(f,b.x,b.z)<2){ const imp=-b.vy; b.y=fy; b.vy=0; b.sol=1; b.et=f; b.sq=Math.min(1,imp/9); if(imp>3) ev('pose',b,Math.min(1,imp/14)); break; } } }
 return fait; }
/* Sumo : un pas de physique ; e = [dx, dz, charge] */
function pasSumo(b,dt,e){ const [dx,dz,bt]=e, dash=W.t<b.da, gl=W.t<b.gl; let fait=false;
 if(bt&&b.sol&&W.t>=b.hs){ let fx=dx, fz=dz; if(!fx&&!fz){ fx=SI(b.ry); fz=C(b.ry); } const n=H(fx,fz)||1; b.vx=fx/n*12.5; b.vz=fz/n*12.5; b.ry=Math.atan2(fx,fz); b.da=W.t+.24; b.hs=W.t+1.6; b.f=(b.f^4)|1; fait=true; ev('dash',b); }
 if(W.t>=b.da) b.f&=~1;
 if(!dash&&b.sol){ const a=gl?9:30; b.vx+=dx*a*dt; b.vz+=dz*a*dt; if(dx||dz) b.ry=angVers(b.ry,Math.atan2(dx,dz),dt*12); }
 const fr=Math.exp(-(dash?1.2:gl?2.4:5.2)*dt); if(b.sol){ b.vx*=fr; b.vz*=fr; }
 b.x+=b.vx*dt; b.z+=b.vz*dt;
 if(b.sol){ if(!surRing(b.x,b.z,W.t)){ b.sol=0; ev('glisse',b); } else { b.y=0; b.vy=0; } }
 if(!b.sol){ b.vy-=25*dt; b.y+=b.vy*dt; }
 return fait; }
const paire=(a,b)=>a<b?a+'|'+b:b+'|'+a;
/* Contacts entre cubes : chacun s'occupe des siens (l'hôte aussi des robots) ; l'autre est prévenu par 'th' */
function chocs(own){ const l=Object.values(W.j).filter(o=>!o.mort&&vivant(o.id));
 for(const a of own){ if(a.mort) continue; for(const b of l){ if(b===a||Math.abs(a.y-b.y)>.75) continue; const bo=own.includes(b); if(bo&&b.id<a.id) continue;
  const dx=a.x-b.x, dz=a.z-b.z, d=H(dx,dz), R=W.k==='sumocube'?.9:.82; if(d>=R) continue; const nx=d>1e-4?dx/d:1, nz=d>1e-4?dz/d:0, p=R-d;
  if(bo){ a.x+=nx*p/2; a.z+=nz*p/2; b.x-=nx*p/2; b.z-=nz*p/2; } else { a.x+=nx*p; a.z+=nz*p; }
  const cl=paire(a.id,b.id); if(W.t-(W.choc[cl]??-9)<.3) continue; W.choc[cl]=W.t;
  const va=a.vx*nx+a.vz*nz, vb=b.vx*nx+b.vz*nz, lui=Math.max(0,vb), mien=Math.max(0,-va);
  if(W.k==='tombepas'){ const ia=1.4+lui*.5, ib=1.4+mien*.5; a.vx+=nx*ia; a.vz+=nz*ia; if(bo){ b.vx-=nx*ib; b.vz-=nz*ib; } ev('bump',{id:a.id,x:(a.x+b.x)/2,y:a.y+.4,z:(a.z+b.z)/2},.4); continue; }
  const da=W.t<a.da||(!possede(a)&&a.f&1), db=bo?W.t<b.da:!!(b.f&1);
  const ia=1.6+lui*.45+(db?3.4:0)-(da?1:0), ib=1.6+mien*.45+(da?3.4:0)-(db?1:0);
  if(va<0){ a.vx-=nx*va; a.vz-=nz*va; } pousser(a,nx*Math.max(1,ia),nz*Math.max(1,ia));
  if(bo){ if(vb>0){ b.vx-=nx*vb; b.vz-=nz*vb; } pousser(b,-nx*Math.max(1,ib),-nz*Math.max(1,ib)); }
  else envoyer({ty:'th',p:W.pas,a:b.id,s:a.id,k:[r2(-nx*Math.max(1,ib)),r2(-nz*Math.max(1,ib))]});
  const fort=Math.max(ia,ib); ev(fort>4.5?'choc':'bump',{id:fort>4.5?(ia>ib?a.id:b.id):a.id,x:(a.x+b.x)/2,y:.5,z:(a.z+b.z)/2},Math.min(1,fort/10)); if((a===W.moi&&ia>4.5)||(b===W.moi&&ib>4.5)) ev('aie',W.moi,Math.min(1,fort/9)); } } }

/* ---------- Les robots-cubes (et le robot invité, et le mode essai) ---------- */
function richesse(f,x,z){ let n=0; const cx=Math.round(x), cz=Math.round(z); for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++) if(etat(f,cx+i,cz+j)===0) n++; return n; }
function iaTombe(b){ const m=b.mem; if(W.t<m.a) return m.r; m.a=W.t+alea(.1,.2)+(1-m.skill)*.15;
 if(!b.sol) return m.r=[m.d?.[0]||0,m.d?.[1]||0,false];
 const f=b.et, autres=Object.values(W.j).filter(o=>o!==b&&!o.mort&&Math.abs(o.y-b.y)<.6); let best=-1e9, bd=[0,0];
 for(let k=0;k<17;k++){ const a=k*PI/8+m.off, dx=k<16?C(a):0, dz=k<16?SI(a):0; let n=k<16?0:-2.5;
  if(k<16&&m.d) n+=.6*(dx*m.d[0]+dz*m.d[1]);
  for(const s of [.15,.35,.6,.9]){ const st=etat(f,b.x+dx*VT*s,b.z+dz*VT*s); n+=st===0?1:st===1?-.5:-3/(s+.2); if(st===2) break; }
  n+=richesse(f,b.x+dx*3,b.z+dz*3)*.12;
  for(const o of autres){ const d=H(o.x-(b.x+dx*2),o.z-(b.z+dz*2)); if(d<1.6) n-=(1.6-d)*.7; }
  n+=Math.random()*.6*(1-m.skill);
  if(n>best){ best=n; bd=[dx,dz]; } }
 let saut=false;
 if(bd[0]||bd[1]){ if(etat(f,b.x+bd[0]*.9,b.z+bd[1]*.9)===2) for(const s of [2,2.4,2.8]) if(etat(f,b.x+bd[0]*s,b.z+bd[1]*s)===0){ saut=true; break; } }
 if(best<-1.5&&!saut) for(let k=0;k<16;k++){ const a=k*PI/8, dx=C(a), dz=SI(a); if(etat(f,b.x+dx*2.6,b.z+dz*2.6)===0&&etat(f,b.x+dx*2.2,b.z+dz*2.2)<2){ bd=[dx,dz]; saut=true; break; } }
 if(Math.random()<(1-m.skill)*.12){ const a=Math.random()*2*PI; bd=[C(a),SI(a)]; }
 if(Math.random()<.015) saut=true;
 m.d=bd; return m.r=[bd[0],bd[1],saut]; }
function iaSumo(b){ const m=b.mem; if(W.t<m.a) return m.r; m.a=W.t+alea(.09,.18)+(1-m.skill)*.14;
 const r=rS(W.t), d0=H(b.x,b.z)||1e-3; let cible=null, dc=1e9;
 for(const o of Object.values(W.j)) if(o!==b&&!o.mort&&vivant(o.id)&&o.y>-.5){ const d=H(o.x-b.x,o.z-b.z)-(m.cib===o.id?1:0); if(d<dc){ dc=d; cible=o; } }
 m.cib=cible?.id; let tx=0, tz=0, dash=false, dir=null;
 if(cible){ const od=H(cible.x,cible.z)||1, ux=cible.x/od, uz=cible.z/od; tx=cible.x-ux*1.3; tz=cible.z-uz*1.3;
  const ax=cible.x+cible.vx*.15-b.x, az=cible.z+cible.vz*.15-b.z, ad=H(ax,az)||1, align=(ax*ux+az*uz)/ad, bout=H(b.x+ax/ad*3.4,b.z+az/ad*3.4);
  if(ad<1.7){ tx=cible.x; tz=cible.z; }
  if(W.t>=b.hs&&ad<3.2&&(align>.15||od>r-1.8)&&(bout<r-.3||ad<1.5)&&Math.random()<.45+m.skill*.45){ dash=true; dir=[ax/ad,az/ad]; }
  if(cible.f&1||W.t<cible.da){ const vers=-(cible.vx*ax+cible.vz*az)/ad; if(vers>6&&ad<3.6&&Math.random()<m.skill){ tx=b.x-az/ad*2; tz=b.z+ax/ad*2; dash=false; } } }
 let dx=tx-b.x, dz=tz-b.z; const dn=H(dx,dz)||1; dx/=dn; dz/=dn;
 const marge=r-d0; if(marge<1.7){ const w=borne((1.7-marge)/1.2,0,1); dx=dx*(1-w)-b.x/d0*w; dz=dz*(1-w)-b.z/d0*w; if(marge<1.1) dash=false; }
 if(H(b.x+b.vx*.35,b.z+b.vz*.35)>r-.5&&W.t>=b.da){ dx=-b.x/d0; dz=-b.z/d0; dash=false; }
 if(Math.random()<(1-m.skill)*.12){ const a=Math.random()*2*PI; dx=C(a); dz=SI(a); }
 const n=H(dx,dz)||1; return m.r=dash?[dir[0],dir[1],true]:[dx/n,dz/n,false]; }
function entree(b){ if(b===W.moi&&!robot&&!AUTO){ const [dx,dy]=dirige(); return [dx,dy,veutTurbo>W.vt&&performance.now()-veutTurbo<(W.k==='tombepas'?400:600)]; } return W.k==='tombepas'?iaTombe(b):iaSumo(b); }

/* ---------- Messages ---------- */
const tab=b=>[r2(b.x),r2(b.y),r2(b.z),r2(b.vx),r2(b.vy),r2(b.vz),r2(b.ry),b.mort?1:0,b.f|0];
const nombres=(l,n)=>Array.isArray(l)&&l.length>=n&&l.every(Number.isFinite);
function envoi(t,force){ const m=W.moi, hote=estHote(); if(!m&&!hote) return; const im=!m||m.mort; if(!force&&t-W.env<(hote?75:im?400:70)) return; W.env=t;
 const g={ty:'t',g:W.k,p:W.pas,n:++W.num}; if(m) g.e=tab(m); if(hote){ g.h={b:S.e.b.map(id=>tab(W.j[id]))}; if(W.c) g.h.k=emballer(W.c.st); } envoyer(g); }
function poserDistant(o,l,t){ const b=v=>borne(v,-60,60), [x,y,z,vx,vy,vz,ry,mort,f]=l.map(b); if(o.cx===undefined){ o.x=x; o.y=y; o.z=z; }
 if(o.vy<-3&&Math.abs(vy)<.5) o.sq=Math.min(1,-o.vy/9);
 if(((f^o.f)&2)&&o.cx!==undefined){ o.sq=-.8; ev('saut',o,.5); } if(((f^o.f)&4)&&o.cx!==undefined) ev('dash',o,.6);
 Object.assign(o,{cx:x,cy:y,cz:z,vx,vy,vz,cry:ry,rt:t,f:f|0}); if(mort&&!o.mort){ o.mort=1; o.tm=W.t; } }
function recevoir(m){ if(!W||m.p!==W.pas||m.g!==W.k||!W.pas) return; const t=performance.now();
 if(m.h&&m.de===S.hote&&!estHote()&&m.n>W.hn){ W.hn=m.n; if(Array.isArray(m.h.b)) S.e.b.forEach((id,k)=>{ if(W.j[id]&&nombres(m.h.b[k],9)) poserDistant(W.j[id],m.h.b[k],t); }); if(W.c&&typeof m.h.k==='string'&&m.h.k.length<700) deballer(m.h.k); }
 const o=W.j[m.de]; if(!o||o===W.moi||!nombres(m.e,9)||m.n<=(o.nm||0)) return; o.nm=m.n; poserDistant(o,m.e,t); }
function recevoirTh(m){ if(!W||m.p!==W.pas||!nombres(m.k,2)) return; const b=W.j[m.a]; if(!b||b.mort||!possede(b)) return; const s=typeof m.s==='string'?m.s:m.de, cl=paire(s,m.a); if(W.t-(W.choc[cl]??-9)<.3) return; W.choc[cl]=W.t;
 pousser(b,borne(m.k[0],-20,20),borne(m.k[1],-20,20)); const fort=H(m.k[0],m.k[1]); if(fort>4.5){ ev('choc',b,.7); if(b===W.moi) ev('aie',b,.8); } else ev('bump',b,.4); }
{ const av=recevoirTR; recevoirTR=m=>CONF[S?.jeu]?recevoir(m):av(m); }
{ const av=toucheTR; toucheTR=m=>CONF[S?.jeu]?recevoirTh(m):av(m); }

/* ---------- La boucle ---------- */
function avance(t,max){ const e=S.e, k=S.jeu, cle=k+'.'+e.gr+'.'+e.i; if(!W||W.cle!==cle) nouveauMonde(e,k,cle,t);
 const dt=Math.min(max,Math.max(0,(t-W.der)/1000)); W.der=t;
 if(S.p==='course'&&W.pas!==S.pas){ W.pas=S.pas; W.dep=t-Math.max(0,S.duree-(fin-Date.now())); veutTurbo=0; }
 const joue=W.pas&&(S.p==='course'||S.p==='res'); if(!joue) return dt;
 const hote=estHote();
 if(W.hote!==hote){ W.hote=hote; if(hote) for(const id of e.b){ const b=W.j[id]; if(!b||b.mort) continue; if(b.cx!==undefined){ b.x=b.cx; b.y=b.cy; b.z=b.cz; } b.sol=k==='sumocube'?(b.y>-.05&&surRing(b.x,b.z,W.t)?1:0):0; if(!b.sol) b.quitte=-9; } }
 const own=[]; if(W.moi&&!W.moi.mort) own.push(W.moi); if(hote) for(const id of e.b){ const b=W.j[id]; if(b&&!b.mort) own.push(b); }
 const ent=new Map(own.map(b=>[b,entree(b)])), cible=(t-W.dep)/1000; let r=cible-W.t; if(r>max){ W.t=cible-max; r=max; }
 for(;r>1e-6;r-=PAS){ const h=Math.min(PAS,r); W.t+=h;
  for(const b of own){ if(b.mort) continue; const i=ent.get(b); if((k==='tombepas'?pasTombe:pasSumo)(b,h,i)){ i[2]=false; if(b===W.moi&&!robot&&!AUTO) W.vt=veutTurbo; b.mem.r=[b.mem.r[0],b.mem.r[1],false]; } }
  chocs(own); }
 for(const id in W.j){ const o=W.j[id]; if(own.includes(o)||o.cx===undefined) continue; const av=Math.min(.2,(t-o.rt)/1000+.04), q=Math.min(1,dt*14), x=o.cx+o.vx*av, y=o.cy+o.vy*av, z=o.cz+o.vz*av;
  if(H(x-o.x,z-o.z,y-o.y)>4){ o.x=x; o.y=y; o.z=z; } else { o.x+=(x-o.x)*q; o.y+=(y-o.y)*q; o.z+=(z-o.z)*q; } o.ry=angVers(o.ry,o.cry,q); }
 const lim=CONF[k].lim;
 for(const b of own) if(!b.mort&&b.y<lim){ b.mort=1; b.tm=W.t; if(b===W.moi){ ev('ouf',b); envoi(t,1); agir({ko:1}); } }
 if(W.c){ const c=W.c; if(hote){ for(const b of Object.values(W.j)){ if(b.mort||!vivant(b.id)) continue; for(let f=0;f<NF;f++) if(Math.abs(b.y-FY[f])<.2){ const i=ic(f,b.x,b.z); if(i>=0&&c.st[i]===0){ c.st[i]=1; c.ts[i]=W.t; } } }
   for(let i=0;i<c.st.length;i++) if(c.st[i]===1&&W.t-c.ts[i]>TREMBLE){ c.st[i]=2; c.tc[i]=W.t; } }
  else if(W.moi?.sol&&!W.moi.mort){ const i=ic(W.moi.et,W.moi.x,W.moi.z); if(i>=0&&c.st[i]===0){ c.st[i]=1; c.ts[i]=W.t; } } }
 if(hote&&S.p==='course'){ let ch=false; for(const id of e.b) if(W.j[id].mort&&!e.m[id]){ sortir(e,id); ch=true; }
  if(!e.clos&&vivants(e).length<2){ sortir(e,null); ch=true; } if(ch) diffuser(); }
 envoi(t); return dt; }
function boucle(){ const k=S?.jeu, toile=$('route'); if(!CONF[k]||!enAuto()||!toile){ loc.cb=0; jeterG(); return; } requestAnimationFrame(boucle);
 const t=performance.now(), dt=avance(t,.12); if(!robot&&!VITE) dessiner(t,Math.min(.05,dt)); else W.ev.length=0; }
/* Page cachée : l'hôte continue de faire vivre les robots et les cases */
setInterval(()=>{ if(CONF[S?.jeu]&&enAuto()&&(!W||performance.now()-W.der>400)) avance(performance.now(),.5); },200);

/* ---------- Le son, fabriqué sur place (aucun fichier) ---------- */
const SON={x:null,g:null,b:null,
 init(){ if(robot) return; if(this.x){ if(this.x.state==='suspended') this.x.resume().catch(()=>{}); return; } try{ const x=this.x=new (window.AudioContext||window.webkitAudioContext)(); this.g=x.createGain(); this.g.gain.value=.55; this.g.connect(x.destination); const n=x.sampleRate, b=this.b=x.createBuffer(1,n,n), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; }catch{ this.x=null; } },
 ok(){ return this.x&&this.x.state==='running'; },
 osc(f0,f1,d,type,v,ret=0){ if(!this.ok()||v<.005) return; const x=this.x, t=x.currentTime+ret, o=x.createOscillator(), g=x.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+.008); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g); g.connect(this.g); o.start(t); o.stop(t+d+.05); },
 bruit(d,f,v,type='lowpass',ret=0){ if(!this.ok()||v<.005) return; const x=this.x, t=x.currentTime+ret, s=x.createBufferSource(), fl=x.createBiquadFilter(), g=x.createGain(); s.buffer=this.b; fl.type=type; fl.frequency.value=f; g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+.005); g.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(fl); fl.connect(g); g.connect(this.g); s.start(t,Math.random()*.5); s.stop(t+d+.05); },
 saut(v=1){ this.osc(300,760,.16,'square',.05*v); }, pose(v){ this.osc(150,55,.13,'sine',.3*v); this.bruit(.07,800,.12*v); },
 crac(v){ this.bruit(.08,2400,.06*v,'bandpass'); this.osc(180,90,.06,'square',.02*v); }, chute(v){ this.bruit(.25,500,.1*v); this.osc(220,70,.3,'triangle',.08*v); },
 dash(v=1){ this.bruit(.25,1500,.2*v,'bandpass'); this.osc(180,520,.16,'sawtooth',.035*v); }, choc(v){ this.osc(280,90,.18,'square',.1*v); this.bruit(.09,700,.3*v); },
 bip(h){ this.osc(h?880:520,h?880:520,h?.3:.13,'square',.06); }, ouf(){ this.osc(620,110,.7,'sawtooth',.06); this.osc(640,115,.7,'triangle',.06); },
 bravo(){ [523,659,784,1046].forEach((f,i)=>this.osc(f,f*1.01,.2,'square',.05,i*.1)); }, plouf(){ this.bruit(.5,600,.25); this.osc(300,60,.4,'sine',.2); } };
for(const ty of ['pointerdown','keydown']) addEventListener(ty,()=>{ if(CONF[S?.jeu]) SON.init(); },true);

/* ---------- La 3D ---------- */
let T=null, G=null, chargeT=null, panne3D=false;
function charger(){ if(!chargeT){ chargeT=import(BASE+'lib/three.module.min.js').then(m=>{ T=m; return m; }); chargeT.catch(err=>{ console.error('[cubes] three.js',err); chargeT=null; panne3D=true; }); } return chargeT; }
const THEMES={tombepas:{ciel:['#58c4ff','#ffd6f5'],brume:'#f0d4ff',sols:['#ff6fae','#ffc93c','#36d6c3'],vide:'#ff4fa0'},
 sumocube:{ciel:['#ff9a6b','#6a4ad8'],brume:'#d9a2d8',bandes:['#fff0b8','#ffb0c8','#9ff0a8','#8fd3ff','#cbb5ff','#ffcf7a'],vide:'#3b2a8f'}};
const NP=320;
function degrade(h,b){ const c=document.createElement('canvas'); c.width=4; c.height=256; const x=c.getContext('2d'), g=x.createLinearGradient(0,0,0,256); g.addColorStop(0,h); g.addColorStop(1,b); x.fillStyle=g; x.fillRect(0,0,4,256); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; return t; }
function texteTex(s,coul){ const c=document.createElement('canvas'); c.width=320; c.height=72; const x=c.getContext('2d'); s=[...String(s)].length>15?[...String(s)].slice(0,14).join('')+'…':String(s); x.font='800 38px system-ui,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round'; x.lineWidth=9; x.strokeStyle='#22163f'; x.strokeText(s,160,38); x.fillStyle=coul; x.fillText(s,160,38); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; return t; }
function creerG(toile,k){ const ren=new T.WebGLRenderer({canvas:toile,antialias:(devicePixelRatio||1)<2.5,powerPreference:'high-performance'});
 ren.setPixelRatio(Math.min(devicePixelRatio||1,1.5)); ren.shadowMap.enabled=true; ren.shadowMap.type=T.PCFShadowMap; ren.outputColorSpace=T.SRGBColorSpace;
 const th=THEMES[k], sc=new T.Scene(); sc.background=degrade(...th.ciel); sc.fog=new T.Fog(th.brume,26,64);
 const cam=new T.PerspectiveCamera(42,1,.1,220);
 sc.add(new T.HemisphereLight(0xfff4ff,0x8a70c0,.95)); const sol=new T.DirectionalLight(0xfff8f0,1.9); sol.position.set(7,16,6); sol.castShadow=true; sol.shadow.mapSize.set(1024,1024);
 const sh=sol.shadow.camera; sh.left=sh.bottom=-13; sh.right=sh.top=13; sh.near=1; sh.far=60; sol.shadow.bias=-.0006; sol.shadow.normalBias=.03; sc.add(sol,sol.target);
 const GEO={cube:new T.BoxGeometry(.8,.8,.8),un:new T.BoxGeometry(1,1,1),oeil:new T.BoxGeometry(.2,.22,.04),pup:new T.BoxGeometry(.1,.12,.03),joue:new T.BoxGeometry(.12,.06,.02),bouche:new T.BoxGeometry(.16,.05,.02),
  antenne:new T.BoxGeometry(.05,.28,.05),boule:new T.BoxGeometry(.13,.13,.13),fleche:new T.ConeGeometry(.2,.34,4),anneau:new T.RingGeometry(.56,.7,28)};
 GEO.fleche.rotateX(PI);
 const MAT={blanc:new T.MeshStandardMaterial({color:0xffffff,roughness:.3}),noir:new T.MeshStandardMaterial({color:0x1b1430,roughness:.3}),rose:new T.MeshStandardMaterial({color:0xff8fb0,roughness:.6}),
  jaune:new T.MeshStandardMaterial({color:0xffd23f,emissive:0xffb000,emissiveIntensity:.6}),nuage:new T.MeshStandardMaterial({color:0xffffff,roughness:.9,transparent:true,opacity:.92}),
  part:new T.MeshStandardMaterial({color:0xffffff,roughness:.6})};
 const pm=new T.InstancedMesh(GEO.un,MAT.part,NP); pm.frustumCulled=false; const zero=new T.Matrix4().makeScale(0,0,0), blanc=new T.Color(1,1,1); for(let i=0;i<NP;i++){ pm.setMatrixAt(i,zero); pm.setColorAt(i,blanc); } sc.add(pm);
 const ciel=new T.Group(); sc.add(ciel); for(let i=0;i<13;i++){ const g=new T.Group(), n=3+i%3; for(let j=0;j<n;j++){ const m=new T.Mesh(GEO.un,MAT.nuage); m.scale.set(alea(1.6,3),alea(.8,1.5),alea(1.4,2.4)); m.position.set(j*1.5-n*.75,alea(-.3,.3),alea(-.5,.5)); g.add(m); } const a=i/13*2*PI+alea(-.2,.2), d=alea(17,28); g.position.set(C(a)*d,alea(-16,5),SI(a)*d); g.rotation.y=-a; ciel.add(g); }
 const vide=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshStandardMaterial({color:th.vide,emissive:th.vide,emissiveIntensity:.35,roughness:.4})); vide.rotation.x=-PI/2; vide.position.y=k==='tombepas'?FOND:-24; vide.receiveShadow=false; sc.add(vide);
 const g={toile,ren,sc,cam,sol,k,th,GEO,MAT,ciel,cle:null,corps:{},cases:null,decor:[],w:0,h:0,sec:0,foc:new T.Vector3(0,0,0),p:{m:pm,l:Array.from({length:NP},()=>({t:0})),k:0,zero},
  m4:new T.Matrix4(),q:new T.Quaternion(),eu:new T.Euler(),v:new T.Vector3(),s:new T.Vector3(),c:new T.Color(),rouge:new T.Color('#ff2850'),hud:null,vusO:0,toasts:[],gros:'',der:''};
 return g; }
const liberer=(r,garder)=>r.traverse(o=>{ if(!garder?.has(o.geometry)) o.geometry?.dispose?.(); const m=o.material; for(const x of Array.isArray(m)?m:m?[m]:[]) if(!garder?.has(x)){ x.map?.dispose?.(); x.dispose?.(); } });
function jeterG(){ if(!G) return; const g=G; G=null; try{ liberer(g.sc); g.sc.background?.dispose?.(); g.ren.dispose(); g.ren.forceContextLoss?.(); }catch{} }
/* L'arène de la manche : cases de Tombe pas, ou ring de Sumo, et les cubes des joueurs */
function construire(){ const g=G, e=S.e, communs=new Set([...Object.values(g.GEO),...Object.values(g.MAT)]); for(const o of g.decor){ g.sc.remove(o); liberer(o,communs); } for(const id in g.corps){ g.sc.remove(g.corps[id].g); liberer(g.corps[id].g,communs); } g.decor=[]; g.corps={}; g.vusO=e.o?.length||0; g.toasts=[];
 const mats=()=>{ const c=new T.MeshStandardMaterial({color:0xcfc3e0,roughness:.7}); return [c,c,new T.MeshStandardMaterial({color:0xffffff,roughness:.55}),new T.MeshStandardMaterial({color:0x6a5a80,roughness:.8}),c,c]; };
 const lot=(geo,l,f)=>{ const mt=mats(), m=new T.InstancedMesh(geo,mt,l.length); m.castShadow=true; m.receiveShadow=true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); g.sc.add(m); g.decor.push(m); return {m,mt,f,op:1,idx:[],base:[],pos:[],vu:new Uint8Array(l.length),spin:l.map(()=>alea(-3,3))}; };
 g.cases=[];
 if(W.k==='tombepas'){ const c=W.c, geo=new T.BoxGeometry(.95,.62,.95); geo.translate(0,-.31,0);
  for(let f=0;f<NF;f++){ const l=[]; for(let i=f*N*N;i<(f+1)*N*N;i++) if(c.ex[i]) l.push(i); const M=lot(geo,l,f); g.cases.push(M);
   l.forEach((i,k)=>{ const z=Math.floor(i/N)%N-MI, x=i%N-MI, col=new T.Color(g.th.sols[f]); if((x+z)&1) col.offsetHSL(0,0,.07); else col.offsetHSL(.01,0,-.02); M.idx.push(i); M.base.push(col); M.pos.push([x,FY[f],z]); g.m4.makeTranslation(x,FY[f],z); M.m.setMatrixAt(k,g.m4); M.m.setColorAt(k,col); }); } }
 else { const l=[]; for(let z=-9;z<=9;z++) for(let x=-9;x<=9;x++) if(H(x,z)<=R0+.01) l.push([x,z,H(x,z)]); const geo=new T.BoxGeometry(.96,1,.96); geo.translate(0,-.5,0); const M=lot(geo,l,0); g.cases.push(M);
  l.forEach(([x,z,d],k)=>{ const col=new T.Color(d<.5?'#ff4d6d':g.th.bandes[Math.floor(d/1.45)%g.th.bandes.length]); if((x+z)&1) col.offsetHSL(0,0,-.05); M.idx.push([x,z,d]); M.base.push(col); g.m4.makeTranslation(x,0,z); M.m.setMatrixAt(k,g.m4); M.m.setColorAt(k,col); });
  /* le socle en pierre sous le centre */ const pl=[]; for(let y=1;y<=6;y++){ const rr=2.2-y*.33; for(let z=-3;z<=3;z++) for(let x=-3;x<=3;x++) if(H(x,z)<=rr+.01) pl.push([x,-y-.5,z,y]); }
  const ps=new T.InstancedMesh(g.GEO.un,new T.MeshStandardMaterial({color:0xffffff,roughness:.9}),pl.length); pl.forEach(([x,y,z,n],k)=>{ g.m4.makeTranslation(x,y,z); ps.setMatrixAt(k,g.m4); ps.setColorAt(k,g.c.set(n%2?'#8d7fb0':'#7a6c9c')); }); ps.receiveShadow=true; g.sc.add(ps); g.decor.push(ps); }
 e.t.forEach((id,n)=>{ const o=cube(id,n,e); g.corps[id]=o; g.sc.add(o.g); }); }
function cube(id,n,e){ const g=G, coul=AUTOS[n%AUTOS.length], gr=new T.Group(), mat=new T.MeshStandardMaterial({color:coul,roughness:.42,emissive:coul,emissiveIntensity:0});
 const corps=new T.Mesh(g.GEO.cube,mat); corps.castShadow=true; corps.receiveShadow=true; corps.position.y=.4; gr.add(corps);
 const yeux=new T.Group(); yeux.position.set(0,.1,.4); corps.add(yeux);
 for(const s of [-1,1]){ const o=new T.Mesh(g.GEO.oeil,g.MAT.blanc); o.position.set(s*.17,0,.01); const p=new T.Mesh(g.GEO.pup,g.MAT.noir); p.position.set(s*.16,-.02,.035); const j=new T.Mesh(g.GEO.joue,g.MAT.rose); j.position.set(s*.27,-.17,.01); yeux.add(o,p,j); }
 const bo=new T.Mesh(g.GEO.bouche,g.MAT.noir); bo.position.set(0,-.2,.01); yeux.add(bo);
 if(estBot(id)){ const a=new T.Mesh(g.GEO.antenne,g.MAT.noir); a.position.set(0,.53,0); const b=new T.Mesh(g.GEO.boule,g.MAT.jaune); b.position.set(0,.7,0); corps.add(a,b); }
 const lab=new T.Sprite(new T.SpriteMaterial({map:texteTex(id===moi?'Toi':nomP(e,id),id===moi?'#ffe066':'#ffffff'),depthTest:id!==moi,transparent:true})); lab.scale.set(2,.45,1); lab.position.y=1.45; lab.renderOrder=id===moi?11:10; gr.add(lab);
 let fl=null, an=null; if(id===moi){ fl=new T.Mesh(g.GEO.fleche,new T.MeshBasicMaterial({color:0xffd23f,depthTest:false,transparent:true})); fl.renderOrder=11; fl.position.y=2; gr.add(fl); if(W.k==='sumocube'){ an=new T.Mesh(g.GEO.anneau,new T.MeshBasicMaterial({color:0x7dffb0,transparent:true,opacity:.85,depthWrite:false})); an.rotation.x=-PI/2; an.position.y=.03; gr.add(an); } }
 return {g:gr,corps,mat,yeux,lab,fl,an,coul,ph:Math.random()*6,cl:alea(2,5),flash:-1e9,vis:true,vy:0}; }
function parts(x,y,z,n,coul,v=3,haut=3,taille=.14,vie=.7){ if(!G) return; if(calme.matches) n=Math.ceil(n/3); const P=G.p, l=Array.isArray(coul)?coul:[coul];
 for(let i=0;i<n;i++){ P.k=(P.k+1)%NP; const q=P.l[P.k], a=Math.random()*2*PI, s=v*(.35+Math.random()*.8); Object.assign(q,{x,y,z,vx:C(a)*s,vy:haut*(.4+Math.random()*.9),vz:SI(a)*s,t:vie*(.6+Math.random()*.6),s:taille*(.6+Math.random()*.8),r:Math.random()*6,w:alea(-8,8)}); q.tt=q.t; P.m.setColorAt(P.k,G.c.set(l[i%l.length])); }
 P.m.instanceColor.needsUpdate=true; }
function majParts(dt){ const P=G.p; let ch=false; for(let i=0;i<NP;i++){ const q=P.l[i]; if(q.t<=0){ if(q.t===0) continue; q.t=0; P.m.setMatrixAt(i,P.zero); ch=true; continue; }
  q.t-=dt; if(q.t<=0){ q.t=-1; continue; } q.vy-=13*dt; q.x+=q.vx*dt; q.y+=q.vy*dt; q.z+=q.vz*dt; q.r+=q.w*dt; const s=q.s*Math.min(1,q.t/q.tt*2.5);
  G.eu.set(q.r,q.r*.7,0); G.q.setFromEuler(G.eu); G.m4.compose(G.v.set(q.x,q.y,q.z),G.q,G.s.set(s,s,s)); P.m.setMatrixAt(i,G.m4); ch=true; }
 if(ch) P.m.instanceMatrix.needsUpdate=true; }
function majCases(dt){ const g=G; for(const M of g.cases||[]) majLot(M,dt); }
function majLot(M,dt){ const g=G, m=M.m; let ch=false, cc=false;
 const poser=(k,x,y,z,rx,rz,s)=>{ g.eu.set(rx,0,rz); g.q.setFromEuler(g.eu); g.m4.compose(g.v.set(x,y,z),g.q,g.s.set(s,s,s)); m.setMatrixAt(k,g.m4); ch=true; };
 if(W.k==='tombepas'){ const c=W.c, haut=FY[M.f]>g.foc.y+1.5, op=haut?.13:1; /* un étage au-dessus de la caméra : presque transparent, pour bien voir */
  if(Math.abs(M.op-op)>.005){ M.op+=(op-M.op)*Math.min(1,dt*6); if(Math.abs(M.op-op)<.01) M.op=op; for(const x of M.mt){ x.transparent=M.op<1; x.opacity=M.op; x.depthWrite=M.op>=1; } m.castShadow=M.op>.5; }
  for(let k=0;k<M.idx.length;k++){ const i=M.idx[k], s=c.st[i], vu=M.vu[k]; if(s===0&&vu===0||vu===3) continue; const [x,y,z]=M.pos[k];
   if(s===1){ const p=borne((W.t-c.ts[i])/TREMBLE,0,1), a=.025+.06*p; poser(k,x+(Math.random()-.5)*a,y-.05*p,z+(Math.random()-.5)*a,(Math.random()-.5)*a*.6,(Math.random()-.5)*a*.6,1); m.setColorAt(k,g.c.lerpColors(M.base[k],g.rouge,.25+p*.7)); cc=true;
    if(vu===0){ M.vu[k]=1; if(!haut) parts(x,y+.05,z,3,'#ffffff',1.2,1.5,.09,.4); son('crac',{x,y,z},.6); } }
   else { const f=W.t-c.tc[i]; if(vu<2){ M.vu[k]=2; if(!haut) parts(x,y-.2,z,5,[M.base[k].getStyle(),'#ff2850'],1.6,1.2,.16,.8); } if(f>1.7||c.tc[i]<-50){ M.vu[k]=3; m.setMatrixAt(k,g.p.zero); ch=true; continue; }
    poser(k,x,y-.5*26*f*f,z,f*M.spin[k],f*M.spin[k]*.6,Math.max(.2,1-f*.35)); m.setColorAt(k,g.rouge); cc=true; } } }
 else { const r=rS(W.t); for(let k=0;k<M.idx.length;k++){ const [x,z,d]=M.idx[k], vu=M.vu[k]; if(vu===3) continue; const s=d<=r-.9?0:d<=r?1:2; if(s===0&&vu===0) continue;
   if(s===1){ const p=borne(1-(r-d)/.9,0,1), a=.02+.05*p, cl=.5+.5*SI(W.t*18); poser(k,x+(Math.random()-.5)*a,-.04*p,z+(Math.random()-.5)*a,0,0,1); m.setColorAt(k,g.c.lerpColors(M.base[k],g.rouge,p*.55*cl+.1)); cc=true; if(vu===0) M.vu[k]=1; }
   else { const f=W.t-tChute(d); if(vu<2){ M.vu[k]=2; parts(x,-.1,z,4,[M.base[k].getStyle(),'#ffffff'],1.4,1.4,.16,.7); son('crac',{x,y:0,z},.4); } if(f>1.8){ M.vu[k]=3; m.setMatrixAt(k,g.p.zero); ch=true; continue; }
    poser(k,x,-.5*24*f*f,z,f*M.spin[k],f*M.spin[k]*.5,Math.max(.25,1-f*.3)); m.setColorAt(k,g.rouge); cc=true; } } }
 if(ch) m.instanceMatrix.needsUpdate=true; if(cc&&m.instanceColor) m.instanceColor.needsUpdate=true; }
const proche=p=>{ const m=W.moi&&!W.moi.mort?W.moi:null; if(!m) return .5; return borne(1.3-H(p.x-m.x,p.z-m.z,(p.y-m.y)*.5)/9,.15,1); };
function son(ty,p,v=1){ const k=proche(p)*v; if(ty==='crac'&&Math.random()<.5) return; SON[ty]?.(k); }
function majCorps(t,dt){ const g=G, e=S.e;
 for(const id of e.t){ const b=W.j[id], o=g.corps[id]; if(!b||!o) continue; const vis=!b.mort&&!e.m?.[id]&&(estBot(id)||enVie(id));
  if(o.vis&&!vis){ if(b.y<CONF[W.k].lim+2.5||W.k==='tombepas'&&b.y<FOND+3){ parts(b.x,W.k==='tombepas'?FOND+.2:-23.5,b.z,26,[g.th.vide,'#ffffff',o.coul],4,7,.22,1.1); son('plouf',b,.6); } else parts(b.x,b.y+.4,b.z,30,[o.coul,'#ffffff','#ffd23f'],4,5,.18,1); }
  o.vis=vis; o.g.visible=vis; if(!vis) continue;
  o.g.position.set(b.x,b.y,b.z); o.g.rotation.y=b.ry;
  const sp=H(b.vx,b.vz), sol=W.k==='sumocube'?b.y>-.05:FY.some(f=>Math.abs(b.y-f)<.05), marche=sol?Math.min(1,sp/4):0; o.ph+=dt*sp*3.2;
  b.sq*=Math.exp(-9*dt); const sy=b.sq>0?1-.38*b.sq:1+.3*-b.sq, sxz=1/Math.sqrt(sy), dash=b.f&1;
  o.corps.scale.set(sxz,sy,dash?sxz*1.3:sxz); o.corps.position.y=.4*sy+Math.abs(SI(o.ph))*.1*marche; o.corps.rotation.z=SI(o.ph)*.13*marche; o.corps.rotation.x=dash?.35:sol?0:-.15;
  if((o.cl-=dt)<0){ o.cl=alea(2,5); o.cligne=.12; } if(o.cligne>0){ o.cligne-=dt; o.yeux.scale.y=.15; } else o.yeux.scale.y=1;
  o.mat.emissiveIntensity=Math.max(0,1-(t-o.flash)/180)*.5;
  if(dash&&Math.random()<.7) parts(b.x,b.y+.3,b.z,1,[o.coul,'#ffffff'],.4,.6,.2,.4);
  if(o.fl){ o.fl.position.y=2+SI(t/220)*.12; o.fl.rotation.y=t/400; }
  if(o.an){ const pret=W.t>=b.hs; o.an.material.color.set(pret?'#7dffb0':'#8a8aa0'); o.an.material.opacity=pret?.85:.35; const s=pret?1+SI(t/150)*.06:.6+.4*borne(1-(b.hs-W.t)/1.6,0,1); o.an.scale.set(s,s,s); o.an.visible=sol; } } }
function evenements(){ for(const q of W.ev){ const o=G.corps[q.id], coul=o?.coul||'#ffffff';
  if(q.ty==='saut'){ parts(q.x,q.y+.05,q.z,6,'#ffffff',1.5,1,.12,.4); son('saut',q,q.v); }
  else if(q.ty==='pose'){ parts(q.x,q.y+.05,q.z,10,['#ffffff',coul],2.4,1.4,.13,.5); son('pose',q,q.v); }
  else if(q.ty==='dash'){ parts(q.x,q.y+.2,q.z,10,['#ffffff',coul],2.5,1.2,.15,.5); son('dash',q,q.v); }
  else if(q.ty==='choc'||q.ty==='bump'){ parts(q.x,q.y,q.z,q.ty==='choc'?16:6,['#fff3b0','#ffffff','#ffd23f'],q.ty==='choc'?5:2,3,.15,.55); son('choc',q,q.v); if(o&&q.ty==='choc') o.flash=performance.now(); }
  else if(q.ty==='aie'){ G.sec=Math.max(G.sec,.25+q.v*.35); try{ navigator.vibrate?.(35); }catch{} if(o) o.flash=performance.now(); }
  else if(q.ty==='glisse') son('chute',q,.8);
  else if(q.ty==='ouf'){ SON.ouf(); G.sec=.3; try{ navigator.vibrate?.([30,40,60]); }catch{} } }
 W.ev.length=0; }
function camera(t,dt){ const g=G, c=g.cam, m=W.moi; let fx=0, fy=0, fz=0, hx=0, hy=12.5, hz=9.6;
 if(W.k==='tombepas'){ const vus=Object.values(W.j).filter(b=>!b.mort&&vivant(b.id)&&b.y>-17);
  if(m&&(!m.mort||W.t-m.tm<1.4)){ fx=m.x*.9; fz=m.z*.9; fy=Math.max(m.y,-15.5); }
  else if(vus.length){ for(const b of vus){ fx+=b.x; fz+=b.z; fy+=b.y; } fx/=vus.length; fz/=vus.length; fy/=vus.length; hy=15; hz=12; } }
 else { const r=rS(W.t), d=6+r*1.2; hy=d*1.02; hz=d*.7; fz=.5; }
 const k=1-Math.exp(-dt*4.5); g.foc.x+=(fx-g.foc.x)*k; g.foc.y+=(fy-g.foc.y)*k; g.foc.z+=(fz-g.foc.z)*k; if(!g.prete){ g.prete=1; g.foc.set(fx,fy,fz); }
 g.sec=Math.max(0,g.sec-dt*1.6); const s=calme.matches?0:g.sec*g.sec*.9;
 c.position.set(g.foc.x+hx+(Math.random()-.5)*s,g.foc.y+hy+(Math.random()-.5)*s,g.foc.z+hz); c.lookAt(g.foc.x,g.foc.y-.4,g.foc.z);
 g.sol.position.set(g.foc.x+7,g.foc.y+16,g.foc.z+6); g.sol.target.position.copy(g.foc); g.ciel.rotation.y+=dt*.015; }
/* L'affichage par-dessus la 3D (textes, compte à rebours, recharge) */
function hud(t){ const h=$('cb-hud'); if(!h) return; if(!h.firstChild) h.innerHTML='<div class="cb-hg"></div><div class="cb-hd"></div><div class="cb-gros"></div><div class="cb-sous"></div><div class="cb-toasts"></div><div class="cb-dash" hidden><i></i><b>💨</b></div>';
 const [hg,hd,gros,sous,toasts,dash]=h.children, e=S.e, c=CONF[S.jeu], ecr=(el,s)=>{ if(el.textContent!==s) el.textContent=s; };
 const v=vivants(e).length; ecr(hg,S.p==='pret'?'':'🧍 '+v+' en lice'); ecr(hd,'Manche '+(e.i+1)+' · premier à '+c.but+' 🏆');
 let g='', col='#ffd166', so='';
 if(S.p==='pret'){ g=String(Math.max(1,Math.ceil((fin-Date.now())/(S.duree/3)))); so=e.q.includes(moi)?c.aide:'Tu regardes cette partie 👀'; }
 else if(S.p==='course'&&W.t<.9) g='GO !';
 else if(S.p==='res'){ if(e.g){ g=(e.g===moi?'Tu gagnes la manche !':nomP(e,e.g).replace(/^🤖 /,'')+' gagne !'); col=AUTOS[e.t.indexOf(e.g)%AUTOS.length]; } else { g='Égalité !'; col='#ffffff'; } }
 else if(W.moi?.mort||e.m?.[moi]) so=W.k==='tombepas'?'😵 Tombé ! Regarde la fin…':'😵 Éjecté ! Regarde la fin…';
 if(g!==G.gros){ if(g&&S.p==='pret') SON.bip(0); if(g==='GO !') SON.bip(1); if(S.p==='res'&&g) (e.g===moi?SON.bravo():SON.bip(0)); G.gros=g; gros.textContent=g; gros.style.color=col; gros.classList.remove('cb-pop'); void gros.offsetWidth; gros.classList.add('cb-pop'); }
 ecr(sous,so);
 const o=e.o||[]; if(o.length>G.vusO){ for(const id of o.slice(G.vusO)) if(id&&S.p==='course') G.toasts.push({s:(id===moi?'Toi, tu ':nomP(e,id)+' ')+(id===moi?(W.k==='tombepas'?'es tombé !':'t’es fait éjecter !'):c.sort),t:t+2600}); G.vusO=o.length; }
 G.toasts=G.toasts.filter(q=>q.t>t).slice(-3); const ts=G.toasts.map(q=>q.s).join('\n'); if(toasts.dataset.s!==ts){ toasts.dataset.s=ts; toasts.innerHTML=G.toasts.map(q=>`<p>💥 ${esc(q.s)}</p>`).join(''); }
 const m=W.moi, montre=W.k==='sumocube'&&m&&!m.mort&&S.p==='course'; dash.hidden=!montre; if(montre){ const p=borne(1-(m.hs-W.t)/1.6,0,1); dash.firstChild.style.width=(p*100).toFixed(0)+'%'; dash.classList.toggle('pret',p>=1); } }
function dessiner(t,dt){ const toile=$('route'), h=$('cb-hud'); if(panne3D){ if(h&&!h.dataset.p){ h.dataset.p=1; h.innerHTML='<div class="cb-gros" style="font-size:22px">La 3D ne marche pas sur cet appareil 😢</div>'; } W.ev.length=0; return; }
 if(!T){ charger(); if(h&&!h.firstChild) h.innerHTML='<div class="cb-gros" style="font-size:24px">Chargement des cubes… 🧊</div>'; W.ev.length=0; return; }
 if(h?.firstChild&&!h.querySelector('.cb-hg')) h.innerHTML='';
 if(!G||G.toile!==toile||G.k!==S.jeu){ jeterG(); try{ G=creerG(toile,S.jeu); }catch(err){ console.error('[cubes]',err); panne3D=true; return; } }
 const w=toile.clientWidth, hh=toile.clientHeight; if(!w||!hh){ W.ev.length=0; return; } if(w!==G.w||hh!==G.h){ G.w=w; G.h=hh; G.ren.setSize(w,hh,false); G.cam.aspect=w/hh; G.cam.updateProjectionMatrix(); }
 if(G.cle!==W.cle){ G.cle=W.cle; construire(); }
 majCases(dt); majCorps(t,dt); evenements(); majParts(dt); camera(t,dt); hud(t); G.ren.render(G.sc,G.cam); }

/* ---------- Les deux jeux ---------- */
function sortir(e,id){ if(id&&!e.m[id]){ e.m[id]=1; e.o.push(id); } const v=vivants(e);
 if(v.length<2&&!e.clos){ e.clos=1; e.der=v[0]||null; S.fin=Math.min(S.fin||Infinity,Date.now()+(v.length?900:60)); }
 else if(v.length>1&&!v.some(i=>e.q.includes(i))&&!e.vite){ e.vite=1; S.fin=Math.min(S.fin||Infinity,Date.now()+8000); } }
function cubes(k){ const c=CONF[k]; TEMPS_REEL.add(k); PILOTE[k]=()=>{};
 return {ico:c.ico,nom:c.nom,txt:c.txt,
 init(e){ const q=actifs().slice(0,10), nb=Math.max(0,c.mini-q.length), noms=melange(BOTS); Object.assign(e,{q,b:[],n:{},w:{},i:0,gr:1+hasard(1e6),h:[]});
  for(let i=0;i<nb;i++){ const id='cb#'+i; e.b.push(id); e.n[id]='🤖 '+noms[i%noms.length]; } e.t=[...q,...e.b]; this.manche(e); },
 manche(e){ e.m={}; e.o=[]; e.clos=0; e.vite=0; e.g=null; e.der=null; phase('pret',e.i?2700:3600); },
 donner(e,g){ e.g=g; e.h.push(g||''); if(g){ e.w[g]=(e.w[g]||0)+1; gagner(g,40); } const sec=[...e.o].reverse().find(i=>i!==g); if(g&&sec) gagner(sec,15); phase('res',3400); },
 action(e,p,a){ if(S.p!=='course'||!a.ko||!e.q.includes(p)||e.m[p]) return; sortir(e,p); },
 fin(e){ if(S.p==='pret') return phase('course',c.duree);
  if(S.p==='course'){ let v=vivants(e); if(v.length>1&&W&&W.cle===k+'.'+e.gr+'.'+e.i){ const sc=id=>{ const b=W.j[id]; return !b?-1e9:k==='tombepas'?b.y-H(b.x,b.z)*.01:-H(b.x,b.z); }; v=[v.sort((a,b)=>sc(b)-sc(a))[0]]; } return this.donner(e,v.length===1?v[0]:v.length?null:e.der||null); }
  e.i++; const h=Math.max(0,...Object.values(e.w)); if(h>=c.but||e.i>=c.max||!e.q.some(enVie)){ for(const i in e.w) if(e.w[i]===h&&h) gagner(i,60); return terminer(); } this.manche(e); },
 vue(e){ if(!loc.cb){ loc.cb=1; requestAnimationFrame(boucle); } if(!robot&&!VITE) charger(); const tel=matchMedia('(pointer:coarse)').matches;
  return {a:`<p class="centre cb-noms">${e.t.map((i,n)=>`${PASTILLE[n%PASTILLE.length]} ${esc(nomP(e,i))} <b>${+e.w[i]||0}</b>`).join(' · ')}</p>`,
   v:`<div class="cb-cadre"><canvas id="route" width="800" height="800" role="img" aria-label="${esc(c.nom)} : l’arène en 3D"></canvas><div class="cb-hud" id="cb-hud" aria-live="polite"></div></div>`,
   k:!e.q.includes(moi)?'<p class="centre">Tu regardes, tu joueras à la prochaine partie !</p>':tel?`<div class="volant"><div id="manette">🕹️ Glisse ton pouce ici</div><button id="turbo" class="pri">${c.bouton}</button></div>`:`<p class="centre">${c.pc}</p>`}; }}; }
JEUX.tombepas=cubes('tombepas'); JEUX.sumocube=cubes('sumocube');

/* Bilan : qui a gagné chaque manche (robots-cubes compris) */
{ const av=vueBilan; vueBilan=()=>{ const v=av(), e=S.e; if(!CONF[S.jeu]||!Array.isArray(e.h)) return v; const w=e.t.filter(i=>e.w[i]).sort((a,b)=>e.w[b]-e.w[a]);
 return {...v,cubes:`<div class="carte"><h3>${CONF[S.jeu].ico} Les manches</h3>${e.h.map((g,i)=>rang('Manche '+(i+1),g?esc(nomP(e,g)):'Égalité')).join('')}${w.length?rang('👑 Roi des cubes',esc(nomP(e,w[0]))+' ('+(+e.w[w[0]])+')'):''}</div>`}; }; }

const st=document.createElement('style'); st.textContent=`.cb-cadre{position:relative;width:min(100%,62dvh);margin:auto}@media(pointer:fine){.cb-cadre{width:min(100%,57dvh)}}
.cb-cadre #route{width:100%;background:linear-gradient(#58c4ff,#ffd6f5);-webkit-user-select:none;user-select:none}
.cb-hud{position:absolute;inset:0;pointer-events:none;color:#fff;font:800 15px/1.25 system-ui,sans-serif;text-shadow:0 2px 0 #2a1a4a,0 0 8px #2a1a4a88;overflow:hidden;border-radius:16px}
.cb-hg{position:absolute;left:12px;top:10px}.cb-hd{position:absolute;right:12px;top:10px;text-align:right}
.cb-gros{position:absolute;left:4%;right:4%;top:34%;text-align:center;font-size:clamp(24px,7vw,54px);line-height:1.05;-webkit-text-stroke:2px #2a1a4a}
.cb-gros.cb-pop{animation:cb-pop .45s cubic-bezier(.2,1.6,.4,1)}@keyframes cb-pop{from{transform:scale(.3);opacity:0}to{transform:scale(1);opacity:1}}
.cb-sous{position:absolute;left:0;right:0;bottom:14%;text-align:center;font-size:clamp(15px,3.6vw,22px);padding:0 10px}
.cb-toasts{position:absolute;left:0;right:0;top:44px;text-align:center}.cb-toasts p{margin:3px auto;display:table;background:#2a1a4acc;padding:3px 12px;border-radius:99px;font-size:14px;animation:cb-pop .3s}
.cb-dash{position:absolute;left:12px;bottom:12px;width:130px;height:14px;border-radius:8px;background:#2a1a4aaa;border:2px solid #fff8}.cb-dash i{display:block;height:100%;width:0;border-radius:6px;background:#9a9ab8}
.cb-dash.pret i{background:#7dffb0}.cb-dash b{position:absolute;left:136px;top:-7px;font-size:20px}.cb-noms{font-size:.95rem}
@media(prefers-reduced-motion:reduce){.cb-gros.cb-pop,.cb-toasts p{animation:none}}`; document.head.append(st);
/* Pour les essais seulement */
JEUX.tombepas.vu=JEUX.sumocube.vu=()=>({W,G});
})();
