'use strict';
/* Deux jeux en cubes, en 3D (three.js chargé à la demande depuis pavillon/lib/) :
   - Couleur fatale : une couleur est annoncée, fonce sur une case de cette couleur avant que les autres tombent. Dernier debout gagne.
   - Labyrinthe qui bouge : tout le monde part du même coin ; toutes les 10 s des murs montent et d'autres descendent. Premier sorti gagne.
   L'hôte simule tout le monde W (bots, chutes, murs, bonus) et l'envoie environ 9 fois par seconde dans son message 't' (champ h).
   Chaque joueur bouge son propre cube chez lui et envoie sa position (champ e).
   Les grilles de couleurs et le labyrinthe de départ sortent de la graine partagée S.e.seed : identiques chez tout le monde ;
   les murs qui bougent sont choisis par l'hôte (il garde toujours un chemin) et envoyés dans le paquet.
   Les places libres sont prises par des bots (ids « b:0 »…), pilotés par l'hôte, comme le robot du salon et les joueurs partis. */
(()=>{
const KC='couleurfatale', KL='labybouge', MES=new Set([KC,KL]);
const ICI=(document.currentScript&&document.currentScript.src)||location.href, BASE=new URL('pavillon/',ICI).href;
const AUTO=/[?&]cubesauto\b/.test(location.search); // pour les essais : mon cube est piloté comme un bot
const H=Math.hypot, PI=Math.PI, borne=(v,a,b)=>Math.max(a,Math.min(b,v)), alea=(a,b)=>a+Math.random()*(b-a);
const graine=s=>()=>{ s=(s+0x6D2B79F5)|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const brasser=(R,l)=>{ l=[...l]; for(let i=l.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); [l[i],l[j]]=[l[j],l[i]]; } return l; };
const estBot=id=>String(id).startsWith('b:')||!!S?.j[id]?.bot, pilote=id=>estBot(id)||!enVie(id)||(AUTO&&id===moi);
const tel=()=>matchMedia('(pointer:coarse)').matches;
const NOMS_BOTS=['Cubix','Bloc-Bloc','Pixelle','Carré Max','Dédé Dé','Brikou','Mini Cube','Tétra','Cubitus','Lego Las','Kubo','Pavé Bob'];
const COUL=[['ROUGE','#ff3049'],['BLEU','#2f7bff'],['VERT','#22d36f'],['JAUNE','#ffd21f'],['VIOLET','#a052ff'],['ORANGE','#ff8414'],['ROSE','#ff6cc6'],['CYAN','#1fd8ea']];
const coulJ=k=>AUTOS[k%AUTOS.length];
const AL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const coder=g=>{ let s=''; for(let i=0;i<g.length;i+=6){ let v=0; for(let b=0;b<6;b++) if(g[i+b]) v|=1<<b; s+=AL[v]; } return s; };
const lireG=(s,n)=>{ const g=new Uint8Array(n); for(let i=0;i<n;i++){ const v=AL.indexOf(s[i/6|0]); if(v>0&&(v>>(i%6))&1) g[i]=1; } return g; };
const entiers=(l,n)=>Array.isArray(l)&&l.length>=n&&l.every(Number.isFinite);
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const PRIX=[160,100,70,45,30,20];

/* ---------- Petits sons (WebAudio, créés au premier toucher) ---------- */
const SON={c:null,g:null,b:null,
 init(){ if(robot) return; if(this.c){ if(this.c.state==='suspended') this.c.resume().catch(()=>{}); return; } try{ const c=this.c=new (window.AudioContext||window.webkitAudioContext)(); this.g=c.createGain(); this.g.gain.value=.5; this.g.connect(c.destination); const n=c.sampleRate, b=this.b=c.createBuffer(1,n,n), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; }catch{ this.c=null; } },
 ok(){ return !!this.c&&this.c.state==='running'; },
 bip(f,d=.12,v=.1,type='sine',f2=f,q=0){ if(!this.ok()) return; const c=this.c, t=c.currentTime+q, o=c.createOscillator(), g=c.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); if(f2!==f) o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+.008); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g); g.connect(this.g); o.start(t); o.stop(t+d+.05); },
 bruit(d=.3,v=.2,f=800,f2=f,q=0){ if(!this.ok()) return; const c=this.c, t=c.currentTime+q, s=c.createBufferSource(), fl=c.createBiquadFilter(), g=c.createGain(); s.buffer=this.b; s.loop=true; fl.type='lowpass'; fl.frequency.setValueAtTime(f,t); if(f2!==f) fl.frequency.exponentialRampToValueAtTime(Math.max(30,f2),t+d); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+.01); g.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(fl); fl.connect(g); g.connect(this.g); s.start(t,Math.random()*.5); s.stop(t+d+.05); },
 tic(){ this.bip(880,.06,.06,'square'); }, annonce(){ this.bip(523,.12,.1,'triangle'); this.bip(784,.2,.1,'triangle',784,.1); },
 chute(){ this.bruit(.9,.16,1800,120); this.bip(300,.8,.06,'sine',60); }, rate(){ [392,330,262,196].forEach((f,i)=>this.bip(f,.22,.07,'square',f*.97,i*.17)); },
 sauve(){ this.bip(988,.1,.07); this.bip(1319,.16,.06,'sine',1319,.07); }, gagne(){ [523,659,784,1047,784,1047].forEach((f,i)=>this.bip(f,.2,.09,'triangle',f,i*.11)); },
 grondement(){ this.bruit(.9,.22,240,90); this.bip(70,.7,.1,'sine',40); }, alerte(){ this.bip(660,.09,.06,'square'); this.bip(660,.09,.06,'square',660,.16); },
 bonus(){ [660,880,1175].forEach((f,i)=>this.bip(f,.12,.08,'triangle',f,i*.06)); }, pop(){ this.bip(500,.08,.06,'sine',900); } };
document.addEventListener('pointerdown',()=>{ if(MES.has(S?.jeu)) SON.init(); },true);
document.addEventListener('keydown',()=>{ if(MES.has(S?.jeu)) SON.init(); },true);

/* =====================================================================================
   COULEUR FATALE (monde de l'hôte, sans lien avec la page)
   ===================================================================================== */
const C={R:.25,V:4.6,DM:1.3,DC:2.3,MAXR:30};
const tailleC=n=>n>7?12:10;
const caseC=(N,x,z)=>borne(Math.floor(z+N/2),0,N-1)*N+borne(Math.floor(x+N/2),0,N-1);
const CACHE_C=new Map();
/* La manche r : couleurs en jeu, piège, couleurs sûres, temps pour courir, grille (et 2e grille si « ça se mélange ») */
function manche(seed,r,N){ const cle=seed+'.'+r+'.'+N; let m=CACHE_C.get(cle); if(m) return m; const R=graine(seed*31+r*7919+N*101+7);
 const nc=Math.min(8,4+Math.floor(r/2)), cols=brasser(R,[0,1,2,3,4,5,6,7]).slice(0,nc), a=cols[0], b=cols[1];
 let tr='n'; if(r>=3){ const p=Math.min(.8,.28+r*.045); if(R()<p){ const l=['m','m','s','d',...(r>=5?['x','x']:[])]; tr=l[Math.floor(R()*l.length)]; } }
 const sur=tr==='s'?cols.filter(c=>c!==a):tr==='d'?[a,b]:[a];
 const ta=Math.max(1.3,4.3-.2*r)+(tr==='m'||tr==='s'?.55:0)+(tr==='x'?1.1:0);
 const remplir=()=>{ const g=new Int8Array(N*N); for(let i=0;i<N*N;i++) g[i]=cols[Math.floor(R()*nc)];
  const cap=tr==='s'?1e9:Math.round(Math.max(2,16-r)*(tr==='d'?1.6:1)), autres=cols.filter(c=>!sur.includes(c)); const l=brasser(R,[...g.keys()].filter(i=>sur.includes(g[i])));
  while(l.length>cap){ const i=l.pop(); g[i]=autres[Math.floor(R()*autres.length)]; } const lib=brasser(R,[...g.keys()]); let k=0; while(g.filter(c=>sur.includes(c)).length<2) g[lib[k++]]=a; return g; };
 m={r,nc,cols,a,b,tr,sur,ta,g1:remplir(),g2:null}; if(tr==='x') m.g2=remplir(); if(CACHE_C.size>90) CACHE_C.clear(); CACHE_C.set(cle,m); return m; }
const grilleDe=(m,st,reste)=>m.g2&&(st==='c'||st==='a'&&reste<m.ta*.5)?m.g2:m.g1;
function departC(N,n,k){ const a=k/n*2*PI-PI/2, rr=Math.min(N/2-1.3,2.7); return [Math.cos(a)*rr,Math.sin(a)*rr]; }
function creerC(e){ const n=e.ids.length, N=tailleC(n), W={k:KC,t:0,N,r:0,st:'m',fs:1.6,d0:1.6,j:{},rej:0,fini:0};
 e.ids.forEach((id,k)=>{ const [x,z]=departC(N,n,k); W.j[id]={id,k,x,z,vx:0,vz:0,et:0,pl:0,sk:alea(.38,.97),ox:alea(-.17,.17),oz:alea(-.17,.17),plan:null,gv:-1,tr:0,wp:null}; }); return W; }
function croyance(m,j){ if(Math.random()<m.r*.011*(1.25-j.sk)) return [m.cols[1+Math.floor(Math.random()*(m.nc-1))]]; if(m.tr==='m'&&Math.random()<(1-j.sk)*.6) return [m.b]; if(m.tr==='s'&&Math.random()<(1-j.sk)*.5) return [m.a]; return m.sur; }
function choisirC(W,e,g,j){ const N=W.N; let mieux=-1, cout=1e9; for(let i=0;i<N*N;i++){ if(!j.crois.includes(g[i])) continue; const x=i%N-N/2+.5, z=Math.floor(i/N)-N/2+.5; let c=H(x-j.x,z-j.z)+Math.random()*(1-j.sk)*1.4;
  for(const id of e.ids){ const o=W.j[id]; if(o===j||o.et) continue; if(o.plan===i) c+=1.1; else if(H(o.x-x,o.z-z)<.55) c+=.7; } if(c<cout){ cout=c; mieux=i; } } return mieux<0?null:mieux; }
function marcher(j,tx,tz,v,dt){ let dx=0, dz=0; if(tx!==null){ const ex=tx-j.x, ez=tz-j.z, d=H(ex,ez); if(d>.05){ const f=Math.min(1,d*3); dx=ex/d*f; dz=ez/d*f; } } const k=Math.min(1,dt*12); j.vx+=(dx*v-j.vx)*k; j.vz+=(dz*v-j.vz)*k; j.x+=j.vx*dt; j.z+=j.vz*dt; }
function botC(W,e,m,j,dt){ let tx=null, tz=null; const N=W.N;
 if(W.st==='a'){ const reste=W.fs-W.t, g=grilleDe(m,'a',reste), gv=W.r*4+(g===m.g2?2:1);
  if(j.gv!==gv){ const deux=j.gv===W.r*4+1; j.gv=gv; j.plan=null; j.tr=W.t+(.22+(1-j.sk)*.9)*alea(.75,1.3)*(deux?.8:1)*(1+W.r*.025); if(!deux) j.crois=croyance(m,j); }
  if(j.plan===null&&W.t>=j.tr) j.plan=choisirC(W,e,g,j);
  if(j.plan!==null){ tx=j.plan%N-N/2+.5+j.ox; tz=Math.floor(j.plan/N)-N/2+.5+j.oz; } }
 else if(W.st==='m'){ if(!j.wp||H(j.x-j.wp[0],j.z-j.wp[1])<.3) j.wp=[alea(-1,1)*N*.22,alea(-1,1)*N*.22]; tx=j.wp[0]; tz=j.wp[1]; }
 marcher(j,tx,tz,C.V*(.84+.16*j.sk)*(W.st==='m'?.45:1),W.st==='c'?0:dt); }
const bordC=(N,o)=>{ const b=N/2-C.R; o.x=borne(o.x,-b,b); o.z=borne(o.z,-b,b); };
function separerC(o,autres){ for(const q of autres){ if(q===o) continue; const dx=o.x-q.x, dz=o.z-q.z, d=H(dx,dz); if(d<C.R*2&&d>1e-4){ const p=(C.R*2-d)*.5; o.x+=dx/d*p; o.z+=dz/d*p; } } }
function avancerC(W,e,dt){ W.t+=dt; const m=manche(e.seed,W.r,W.N), vivants=e.ids.filter(id=>W.j[id].et===0), debout=vivants.map(id=>W.j[id]);
 for(const id of vivants){ const j=W.j[id]; if(!pilote(id)) continue; botC(W,e,m,j,dt); separerC(j,debout); bordC(W.N,j); }
 if(W.t<W.fs) return;
 if(W.st==='m'){ W.st='a'; W.d0=m.ta; W.fs=W.t+m.ta; return; }
 if(W.st==='a'){ const g=grilleDe(m,'c',0), tombe=vivants.filter(id=>!m.sur.includes(g[caseC(W.N,W.j[id].x,W.j[id].z)]));
  W.rej=0; if(tombe.length&&tombe.length===vivants.length){ W.rej=1; for(const id of tombe) W.j[id].et=2; }
  else { const pl=vivants.length-tombe.length+1; for(const id of tombe){ W.j[id].et=1; W.j[id].pl=pl; } }
  W.st='c'; W.d0=C.DC; W.fs=W.t+C.DC; return; }
 for(const id of e.ids){ const j=W.j[id]; if(j.et===2){ j.et=0; j.vx=j.vz=0; } }
 const v=e.ids.filter(id=>W.j[id].et===0); if(v.length<=1||W.r+1>=C.MAXR){ for(const id of v) W.j[id].pl=1; W.fini=1; return; }
 W.r++; W.st='m'; W.d0=C.DM; W.fs=W.t+C.DM; }
const paquetC=(W,e)=>({t:Math.round(W.t*10),r:W.r,st:W.st,tr:Math.round(Math.max(0,W.fs-W.t)*100),d0:Math.round(W.d0*100),rej:W.rej,f:W.fini,j:e.ids.map(id=>{ const j=W.j[id]; return [Math.round(j.x*100),Math.round(j.z*100),j.et,j.pl]; })});
function lireC(h,e){ if(!h||!Number.isInteger(h.r)||!['m','a','c'].includes(h.st)||!Array.isArray(h.j)||h.j.length!==e.ids.length||!h.j.every(q=>entiers(q,4))) return null;
 return {k:KC,N:tailleC(e.ids.length),t:h.t/10,r:Math.max(0,Math.min(C.MAXR,h.r)),st:h.st,tr:h.tr/100,d0:Math.max(.1,h.d0/100),rej:h.rej?1:0,f:h.f?1:0,j:h.j.map(q=>({x:q[0]/100,z:q[1]/100,et:q[2],pl:q[3]}))}; }
function reprendreC(e,h){ const W=creerC(e), d=lireC(h,e); if(!d) return W; Object.assign(W,{t:d.t,r:d.r,st:d.st,fs:d.t+d.tr,d0:d.d0,rej:d.rej}); d.j.forEach((q,k)=>Object.assign(W.j[e.ids[k]],{x:q.x,z:q.z,et:q.et,pl:q.pl})); return W; }
function classementC(W,e){ return [...e.ids].sort((a,b)=>(W.j[a].pl||1)-(W.j[b].pl||1)).map(id=>[id,W.j[id].pl||1]); }

/* =====================================================================================
   LABYRINTHE QUI BOUGE (monde de l'hôte)
   Grille G×G de blocs : cases (impair, impair) toujours libres, piliers (pair, pair) toujours murs,
   les « segments » entre deux cases montent et descendent. Sortie : bloc (G-1, G-2), sur le bord droit.
   ===================================================================================== */
const L={R:.27,V:3.3,HM:.5,PER:10,AVERT:2.6,MAXT:210,APRES:25,NB:4};
const tailleL=n=>n>5?33:31;
const segments=G=>{ const l=[]; for(let k=1;k<G-1;k++) for(let i=1;i<G-1;i++) if((i+k)%2===1) l.push(k*G+i); return l; };
const sortieL=G=>(G-2)*G+G-1;
function labyrinthe(seed,G){ const R=graine(seed*13+G*7+3), g=new Uint8Array(G*G).fill(1), C2=(G-1)/2, vu=new Uint8Array(C2*C2), pile=[0]; vu[0]=1; g[G+1]=0;
 while(pile.length){ const c=pile[pile.length-1], cx=c%C2, cz=c/C2|0, v=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>{ const x=cx+a, z=cz+b; return x>=0&&z>=0&&x<C2&&z<C2&&!vu[z*C2+x]; });
  if(!v.length){ pile.pop(); continue; } const [a,b]=v[Math.floor(R()*v.length)], n=(cz+b)*C2+cx+a; vu[n]=1; g[(2*cz+1+b)*G+2*cx+1+a]=0; g[(2*(cz+b)+1)*G+2*(cx+a)+1]=0; pile.push(n); }
 for(const i of segments(G)) if(g[i]&&R()<.1) g[i]=0;
 g[sortieL(G)]=0; return g; }
const murL=(g,G,i,k)=>{ if(k===G-2&&i>=G-1) return false; if(i<0||k<0||i>=G||k>=G) return true; return !!g[k*G+i]; };
/* Toutes les cases libres se touchent ? */
function connexe(g,G){ let tot=0; for(let i=0;i<G*G;i++) if(!g[i]) tot++; const vu=new Uint8Array(G*G), q=[G+1]; vu[G+1]=1; let n=0;
 while(q.length){ const c=q.pop(); n++; const x=c%G, z=c/G|0; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X=x+a, Z=z+b; if(X<0||Z<0||X>=G||Z>=G) continue; const i=Z*G+X; if(!g[i]&&!vu[i]){ vu[i]=1; q.push(i); } } } return n===tot; }
/* Distances depuis « de » (en blocs) ; murs en plus = blocs qu'on évite */
function distances(g,G,de,plus){ const d=new Int16Array(G*G).fill(-1), q=new Int32Array(G*G); let a=0, b=0; if(de<0||de>=G*G||g[de]) return d; d[de]=0; q[b++]=de;
 while(a<b){ const c=q[a++], x=c%G, z=c/G|0; for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X=x+u, Z=z+v; if(X<0||Z<0||X>=G||Z>=G) continue; const i=Z*G+X; if(g[i]||d[i]>=0||plus&&plus.has(i)) continue; d[i]=d[c]+1; q[b++]=i; } } return d; }
function chemin(g,G,de,vers,plus){ let d=distances(g,G,vers,plus); if(d[de]<0&&plus) d=distances(g,G,vers,null); if(d[de]<0) return null; const l=[]; let c=de;
 while(c!==vers){ const x=c%G, z=c/G|0; let s=-1; for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X=x+u, Z=z+v; if(X<0||Z<0||X>=G||Z>=G) continue; const i=Z*G+X; if(d[i]>=0&&d[i]===d[c]-1){ s=i; break; } } if(s<0) break; l.push(s); c=s; } return l; }
const blocDe=(G,x,z)=>borne(Math.floor(z),0,G-1)*G+borne(Math.floor(x),0,G-1);
function resoudre(o,g,G,r){ const ic=Math.floor(o.x), kc=Math.floor(o.z);
 if(murL(g,G,ic,kc)){ let m=null, dm=1e9; for(let k=kc-2;k<=kc+2;k++) for(let i=ic-2;i<=ic+2;i++){ if(murL(g,G,i,k)) continue; const d=H(i+.5-o.x,k+.5-o.z); if(d<dm){ dm=d; m=[i+.5,k+.5]; } } if(m){ o.x=m[0]; o.z=m[1]; o.vx=o.vz=0; } return; }
 for(let it=0;it<2;it++) for(let k=Math.floor(o.z-r);k<=Math.floor(o.z+r);k++) for(let i=Math.floor(o.x-r);i<=Math.floor(o.x+r);i++){ if(!murL(g,G,i,k)) continue;
  const cx=borne(o.x,i,i+1), cz=borne(o.z,k,k+1), dx=o.x-cx, dz=o.z-cz, d=H(dx,dz); if(d>=r||d<1e-6) continue; o.x+=dx/d*(r-d); o.z+=dz/d*(r-d); }
 o.x=Math.min(o.x,G+.7); }
function departL(k){ return [1.5+((k%3)-1)*.2,1.5+((Math.floor(k/3)%3)-1)*.2]; }
function bonusL(W){ const G=W.G; for(let n=0;n<60;n++){ const i=1+2*Math.floor(Math.random()*(G-1)/2), k=1+2*Math.floor(Math.random()*(G-1)/2); if(i+k<8||i>=G-3&&k>=G-3) continue; const b=k*G+i; if(W.b.some(q=>q[0]===b)) continue; W.b.push([b,Math.random()<.5?0:1]); return; } }
function creerL(e){ const G=tailleL(e.ids.length), W={k:KL,t:0,G,g:labyrinthe(e.seed,G),ver:0,pu:[],pd:[],nx:L.PER,pend:0,b:[],j:{},arr:[],lim:0,fini:0};
 e.ids.forEach((id,k)=>{ const [x,z]=departL(k); W.j[id]={id,k,x,z,vx:0,vz:0,ar:0,fv:0,fx:0,sk:alea(.35,.95),ch:null,ci:0,pk:-1,att:0,pause:0,sx:x,sz:z,st:0}; });
 for(let i=0;i<L.NB;i++) bonusL(W); return W; }
/* Choisit les murs qui descendent (pd) puis ceux qui montent (pu), sans jamais couper le labyrinthe en morceaux */
function proposer(W,e){ const G=W.G, g=W.g, seg=segments(G), pres=e.ids.map(id=>W.j[id]).filter(j=>!j.ar), n=7+Math.floor(Math.random()*3);
 const pd=brasser(Math.random,seg.filter(i=>g[i])).slice(0,n), g2=g.slice(); for(const i of pd) g2[i]=0; const pu=[];
 const loin=i=>{ const x=i%G+.5, z=(i/G|0)+.5; return pres.every(j=>H(j.x-x,j.z-z)>1.6)&&H(x-1.5,z-1.5)>2&&H(x-(G-1.5),z-(G-1.5))>2&&!W.b.some(b=>Math.abs(b[0]-i)===1||Math.abs(b[0]-i)===G); };
 for(const i of brasser(Math.random,seg.filter(i=>!g2[i]&&!pd.includes(i)))){ if(pu.length>=n) break; if(!loin(i)) continue; g2[i]=1; if(connexe(g2,G)) pu.push(i); else g2[i]=0; }
 return [pu,pd]; }
function appliquerMurs(W,e){ const G=W.G, pres=e.ids.map(id=>W.j[id]).filter(j=>!j.ar); for(const i of W.pd) W.g[i]=0;
 for(const i of W.pu){ const x=i%G, z=i/G|0; if(pres.some(j=>j.x>x-L.R-.08&&j.x<x+1+L.R+.08&&j.z>z-L.R-.08&&j.z<z+1+L.R+.08)) continue; W.g[i]=1; }
 if(!connexe(W.g,G)) for(const i of W.pu) W.g[i]=0; W.b=W.b.filter(b=>!W.g[b[0]]); }
function botL(W,j,dt){ const G=W.G, g=W.g, ici=blocDe(G,j.x,j.z), cle=W.ver*2+W.pend; let tx=null, tz=null;
 if(W.t<j.pause){ marcher(j,null,null,0,dt); return; }
 if(j.pk!==cle&&!j.att) j.att=W.t+(.25+(1-j.sk)*1.3)*alea(.7,1.3);
 if(W.t-j.st>.7){ if(H(j.x-j.sx,j.z-j.sz)<.08) j.ch=null; j.sx=j.x; j.sz=j.z; j.st=W.t; }
 if(!j.ch||j.ci>=j.ch.length&&ici!==sortieL(G)||j.att&&W.t>=j.att){ j.pk=cle; j.att=0; const plus=j.sk>.55&&W.pu.length?new Set(W.pu):null, d=distances(g,G,ici,plus);
  let but=sortieL(G); const portee=3+j.sk*4; let db=1e9; for(const [b] of W.b) if(d[b]>=0&&d[b]<=portee&&d[b]<db){ db=d[b]; but=b; } j.ch=chemin(g,G,ici,but,plus)||[]; j.ci=0; }
 if(j.ci<j.ch.length){ const n=j.ch[j.ci]; if(g[n]){ j.ch=null; return; } tx=n%G+.5; tz=(n/G|0)+.5; if(H(tx-j.x,tz-j.z)<.2){ j.ci++; if(Math.random()<(1-j.sk)*.05) j.pause=W.t+alea(.2,.5); } }
 else if(ici===sortieL(G)||j.x>G-1){ tx=G+.6; tz=G-1.5; }
 if(tx!==null&&ici!==sortieL(G)&&j.ci<j.ch.length){ const ex=tx-j.x, ez=tz-j.z, d=H(ex,ez)||1; tx=j.x+ex/d*2; tz=j.z+ez/d*2; }
 marcher(j,tx,tz,L.V*(.52+.24*j.sk)*(j.fv>W.t?1.6:1),dt); resoudre(j,g,G,L.R); }
function avancerL(W,e,dt){ W.t+=dt; const G=W.G;
 for(const id of e.ids){ const j=W.j[id]; if(j.ar) continue; if(pilote(id)) botL(W,j,dt);
  for(let q=W.b.length-1;q>=0;q--){ const [b,ty]=W.b[q]; if(H(j.x-(b%G+.5),j.z-((b/G|0)+.5))<.55){ W.b.splice(q,1); if(ty) j.fx=W.t+7; else j.fv=W.t+6; } }
  if(j.x>G-1+.2&&Math.abs(j.z-(G-1.5))<.8){ W.arr.push(id); j.ar=W.arr.length; j.x=G+.35; j.z=G-1.5; if(!W.lim) W.lim=W.t+L.APRES; } }
 if(!W.pend&&W.t>=W.nx-L.AVERT){ [W.pu,W.pd]=proposer(W,e); W.pend=1; }
 if(W.pend&&W.t>=W.nx){ appliquerMurs(W,e); W.ver++; W.pend=0; W.pu=[]; W.pd=[]; W.nx+=Math.max(7,L.PER-W.ver*.25); while(W.b.length<L.NB) bonusL(W); }
 if(e.ids.every(id=>W.j[id].ar)||W.lim&&W.t>=W.lim||W.t>=L.MAXT) W.fini=1; }
const paquetL=(W,e)=>({t:Math.round(W.t*10),g:coder(W.g),ver:W.ver,pu:W.pu,pd:W.pd,nx:Math.round((W.nx-W.t)*10),b:W.b.flat(),lim:W.lim?Math.max(1,Math.round((W.lim-W.t)*10)):0,f:W.fini,
 j:e.ids.map(id=>{ const j=W.j[id]; return [Math.round(j.x*100),Math.round(j.z*100),(j.fv>W.t?1:0)|(j.fx>W.t?2:0),j.ar,Math.ceil(Math.max(0,j.fv-W.t)),Math.ceil(Math.max(0,j.fx-W.t))]; })});
let gCache={s:'',n:0,g:null};
function lireL(h,e){ const G=tailleL(e.ids.length); if(!h||typeof h.g!=='string'||h.g.length!==Math.ceil(G*G/6)||!entiers(h.pu,0)||!entiers(h.pd,0)||!entiers(h.b,0)||!Array.isArray(h.j)||h.j.length!==e.ids.length||!h.j.every(q=>entiers(q,6))) return null;
 if(gCache.s!==h.g||gCache.n!==G) gCache={s:h.g,n:G,g:lireG(h.g,G*G)}; const b=[]; for(let i=0;i+1<h.b.length&&i<40;i+=2) b.push([h.b[i],h.b[i+1]]);
 return {k:KL,G,t:h.t/10,g:gCache.g,gs:h.g,ver:h.ver|0,pu:h.pu.slice(0,40),pd:h.pd.slice(0,40),nx:h.nx/10,b,lim:h.lim/10,f:h.f?1:0,j:h.j.map(q=>({x:q[0]/100,z:q[1]/100,f:q[2],ar:q[3],tv:q[4],tx:q[5]}))}; }
function reprendreL(e,h){ const W=creerL(e), d=lireL(h,e); if(!d) return W; Object.assign(W,{t:d.t,g:d.g.slice(),ver:d.ver,pu:d.pu,pd:d.pd,pend:d.pu.length||d.pd.length?1:0,nx:d.t+d.nx,b:d.b,lim:d.lim?d.t+d.lim:0});
 d.j.forEach((q,k)=>{ const j=W.j[e.ids[k]]; Object.assign(j,{x:q.x,z:q.z,ar:q.ar,fv:q.f&1?d.t+q.tv:0,fx:q.f&2?d.t+q.tx:0}); }); W.arr=e.ids.filter(id=>W.j[id].ar).sort((a,b)=>W.j[a].ar-W.j[b].ar); return W; }
function classementL(W,e){ const G=W.G, d=distances(W.g,G,sortieL(G),null), reste=id=>{ const j=W.j[id]; if(j.ar) return -1000+j.ar; const v=d[blocDe(G,j.x,j.z)]; return v<0?999:v; };
 const l=[...e.ids].sort((a,b)=>reste(a)-reste(b)); return l.map((id,i)=>[id,i+1]); }

/* =====================================================================================
   Réseau, boucle, vue
   ===================================================================================== */
let W=null, V=null, enCours=false, derT=0, seq=Date.now();
const creer=e=>S.jeu===KC?creerC(e):creerL(e), avancer=(W,e,dt)=>W.k===KC?avancerC(W,e,dt):avancerL(W,e,dt), paquet=(W,e)=>W.k===KC?paquetC(W,e):paquetL(W,e);
const lire=(h,e)=>S.jeu===KC?lireC(h,e):lireL(h,e), reprendre=(e,h)=>S.jeu===KC?reprendreC(e,h):reprendreL(e,h);
function preparerV(e){ const cle=S.jeu+':'+e.seed; if(V?.cle===cle) return V; V={cle,k:S.jeu,h:null,hp:-1,d:null,recu:0,moi:null,env:0,hn:0,hd:null}; V.d=lire(paquet(creer(e),e),e); return V; }
function appliquer(h,t){ const d=lire(h,S.e); if(!d) return; V.h=h; V.hp=S.pas; V.recu=t; V.d=d; }
function recevoirC(m){ if(!S?.e?.ids||m.p!==S.pas) return; preparerV(S.e);
 if(m.h&&m.de===S.hote&&!estHote()){ if(m.n<=V.hn&&V.hd===m.de) return; V.hn=m.n; V.hd=m.de; appliquer(m.h,performance.now()); }
 if(estHote()&&W&&entiers(m.e,2)){ const j=W.j[m.de]; if(!j||pilote(m.de)) return; if(W.k===KC){ if(j.et===0&&W.st!=='c'){ const b=W.N/2; j.x=borne(m.e[0],-b,b); j.z=borne(m.e[1],-b,b); } } else if(!j.ar){ j.x=borne(m.e[0],0,W.G+1); j.z=borne(m.e[1],0,W.G); } } }
{ const av=recevoirTR; recevoirTR=m=>MES.has(S?.jeu)?recevoirC(m):av(m); }
function envoiPos(t){ if(!V?.d||S.p!=='course') return; const h=estHote()&&W, m=V.moi, k=S.e.ids.indexOf(moi), q=V.d.j[k];
 const bouge=m&&q&&!pilote(moi)&&(V.k===KC?q.et===0:!q.ar), vite=bouge&&H(m.vx,m.vz)>.2; if(t-V.env<(h?110:vite?100:400)) return; V.env=t;
 const g={ty:'t',p:S.pas,n:++seq}; if(bouge) g.e=[Math.round(m.x*100)/100,Math.round(m.z*100)/100]; if(h) g.h=V.h; if(!g.e&&!g.h) return; envoyer(g); }
/* Mon cube, chez moi */
function bougerMoi(dt){ const d=V.d, k=S.e.ids.indexOf(moi); if(k<0||!d) return; const q=d.j[k]; if(!V.moi) V.moi={x:q.x,z:q.z,vx:0,vz:0}; const m=V.moi;
 if(pilote(moi)){ const j=W?.j[moi]; if(j){ m.x=j.x; m.z=j.z; m.vx=j.vx; m.vz=j.vz; } else { m.x+=(q.x-m.x)*Math.min(1,dt*12); m.z+=(q.z-m.z)*Math.min(1,dt*12); } return; }
 let ok, v; if(V.k===KC){ ok=q.et===0&&d.st!=='c'&&!d.f; v=C.V; } else { ok=!q.ar&&!d.f; v=L.V*(q.f&1?1.6:1); }
 const [dx,dz]=ok&&S.p==='course'?dirige():[0,0]; marcher(m,m.x+dx*9,m.z+dz*9,v*Math.min(1,H(dx,dz)),dt);
 if(V.k===KC){ separerC(m,d.j.filter((o,i)=>i!==k&&o.et===0).map((o,i)=>o)); bordC(d.N,m); } else resoudre(m,d.g,d.G,L.R); }
function pas(t,dt){ const e=S.e; if(!e?.ids) return; preparerV(e);
 if(estHote()&&S.p==='course'){ if(!W||W.cle!==V.cle){ W=V.h&&V.hp===S.pas?reprendre(e,V.h):creer(e); W.cle=V.cle; }
  const j=W.j[moi]; if(j&&V.moi&&!pilote(moi)&&(W.k===KC?j.et===0&&W.st!=='c':!j.ar)){ j.x=V.moi.x; j.z=V.moi.z; j.vx=V.moi.vx; j.vz=V.moi.vz; }
  for(let r=dt;r>0&&!W.fini;r-=.05) avancer(W,e,Math.min(.05,r)); appliquer(paquet(W,e),t);
  if(W.fini){ finir(e); return; } }
 else if(!estHote()) W=null;
 if(S.p==='course') bougerMoi(dt); envoiPos(t); if(!robot) dessiner(t,dt); }
function finir(e){ const cl=W.k===KC?classementC(W,e):classementL(W,e); V.env=0; envoiPos(1e15);
 e.res={cl,k:W.k,ar:W.k===KL?W.arr.length:0,r:W.k===KC?W.r+1:0,t:Math.round(W.t)};
 for(const [id,pl] of cl) if(S.j[id]) gagner(id,W.k===KL&&!W.j[id].ar?10:PRIX[Math.min(pl-1,PRIX.length-1)]); phase('res',6500); diffuser(); }
function boucle(){ if(!MES.has(S?.jeu)||!['pret','course','res'].includes(S.p)||robot){ enCours=false; return; } requestAnimationFrame(boucle); const t=performance.now(), dt=Math.min(.1,(t-derT)/1000); derT=t; pas(t,dt); }
/* Page cachée : l'hôte continue quand même à faire tourner la partie */
setInterval(()=>{ if(MES.has(S?.jeu)&&S.p==='course'&&estHote()&&!robot&&performance.now()-derT>400){ const t=performance.now(); pas(t,Math.min(1,(t-derT)/1000)); derT=t; } },250);

/* =====================================================================================
   Le rendu 3D
   ===================================================================================== */
let T=null, charge=null, REN=null, sans3D=false, R=null;
function charger(){ if(!charge) charge=import(BASE+'lib/three.module.min.js').then(m=>{ T=m; }).catch(err=>{ console.error('[cubes] three.js',err); charge=null; }); return charge; }
function moteur(){ if(REN||sans3D) return REN; try{ const t=tel(); REN=new T.WebGLRenderer({antialias:!t,powerPreference:'high-performance'}); REN.setPixelRatio(Math.min(devicePixelRatio||1,t?1.35:1.75)); REN.shadowMap.enabled=true; REN.shadowMap.type=T.PCFShadowMap;
 const c=REN.domElement; c.id='route'; c.setAttribute('role','img'); c.setAttribute('aria-label','Le jeu en 3D'); c.addEventListener('webglcontextlost',e=>e.preventDefault()); }catch(err){ console.warn('[cubes] pas de WebGL',err); sans3D=true; REN=null; } return REN; }
function degrade(l){ const cv=document.createElement('canvas'); cv.width=4; cv.height=256; const x=cv.getContext('2d'), g=x.createLinearGradient(0,0,0,256); l.forEach((c,i)=>g.addColorStop(i/(l.length-1),c)); x.fillStyle=g; x.fillRect(0,0,4,256); const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; return t; }
/* Boîte au dessus clair et aux côtés plus sombres (couleurs de sommets, multipliées par la couleur de chaque instance) */
function boite(w,h,d,haut=1,cote=.74,bas=.5){ const g=new T.BoxGeometry(w,h,d), n=g.attributes.normal, c=new Float32Array(n.count*3); for(let i=0;i<n.count;i++){ const ny=n.getY(i), v=ny>.5?haut:ny<-.5?bas:cote*(n.getX(i)!==0?.92:1); c[i*3]=c[i*3+1]=c[i*3+2]=v; } g.setAttribute('color',new T.BufferAttribute(c,3)); return g; }
function etiquette(n,mien){ const cv=document.createElement('canvas'); cv.width=320; cv.height=80; const x=cv.getContext('2d'); x.font='800 38px system-ui,"Segoe UI",sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round'; x.lineWidth=9; x.strokeStyle='rgba(16,10,40,.85)';
 const s=(mien?'▼ ':'')+String(n).slice(0,14); x.strokeText(s,160,42); x.fillStyle=mien?'#ffd166':'#ffffff'; x.fillText(s,160,42); const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace;
 const sp=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,depthWrite:false,transparent:true})); sp.scale.set(1.7,.425,1); sp.renderOrder=10; return sp; }
function creerPerso(o,id,k){ const g=new T.Group(), b=new T.Group(); g.add(b); const mat=new T.MeshStandardMaterial({color:coulJ(k),roughness:.42}); o.jeter.push(mat);
 const corps=new T.Mesh(o.box,mat); corps.scale.setScalar(.56); corps.position.y=.28; corps.castShadow=true; b.add(corps);
 for(const s of [-1,1]){ const oe=new T.Mesh(o.box,o.mBlanc); oe.scale.set(.16,.18,.04); oe.position.set(s*.13,.37,.285); b.add(oe); const pu=new T.Mesh(o.box,o.mNoir); pu.scale.set(.08,.1,.03); pu.position.set(s*.13,.355,.305); b.add(pu); const jo=new T.Mesh(o.box,o.mJoue); jo.scale.set(.09,.05,.02); jo.position.set(s*.2,.24,.283); b.add(jo); }
 const hp=new T.Mesh(o.box,mat); hp.scale.set(.13,.16,.13); hp.position.set(.07,.62,-.02); hp.rotation.z=-.35; b.add(hp);
 const lab=etiquette(S.e.noms[id]||'?',id===moi); lab.position.y=1.05; g.add(lab); o.jeter.push(lab.material.map,lab.material);
 o.sc.add(g); return {g,b,lab,x:null,z:0,a:0,ph:Math.random()*6,y:0}; }
function particules(o,n){ const m=new T.InstancedMesh(o.box,new T.MeshBasicMaterial({color:0xffffff}),n); m.frustumCulled=false; const c=new T.Color(1,1,1), z=new T.Matrix4().makeScale(0,0,0); for(let i=0;i<n;i++){ m.setColorAt(i,c); m.setMatrixAt(i,z); } o.sc.add(m); o.jeter.push(m.material);
 return {m,n,i:0,p:new Float32Array(n*3),v:new Float32Array(n*3),vie:new Float32Array(n),s:new Float32Array(n),r:new Float32Array(n),c}; }
function jaillir(P,x,y,z,n,couls,f=1,haut=1){ if(!P) return; for(let q=0;q<n;q++){ const i=P.i=(P.i+1)%P.n, a=Math.random()*6.283, v=(1+Math.random()*2.6)*f; P.p[i*3]=x; P.p[i*3+1]=y; P.p[i*3+2]=z; P.v[i*3]=Math.cos(a)*v; P.v[i*3+1]=(2+Math.random()*4)*f*haut; P.v[i*3+2]=Math.sin(a)*v; P.vie[i]=1; P.s[i]=.06+Math.random()*.1; P.r[i]=Math.random()*6; P.m.setColorAt(i,P.c.set(couls[q%couls.length])); } P.m.instanceColor.needsUpdate=true; }
const DUM={};
function bougerParts(P,dt){ const d=DUM.o; let vu=false; for(let i=0;i<P.n;i++){ if(P.vie[i]<=0) continue; vu=true; P.vie[i]-=dt*.9; P.v[i*3+1]-=11*dt; for(let a=0;a<3;a++) P.p[i*3+a]+=P.v[i*3+a]*dt; if(P.p[i*3+1]<.04&&P.v[i*3+1]<0&&P.p[i*3+1]>-1){ P.p[i*3+1]=.04; P.v[i*3+1]*=-.35; P.v[i*3]*=.6; P.v[i*3+2]*=.6; }
  const s=P.vie[i]>0?P.s[i]*Math.min(1,P.vie[i]*3):0; d.position.set(P.p[i*3],P.p[i*3+1],P.p[i*3+2]); d.rotation.set(P.r[i]+P.vie[i]*7,P.r[i]*2,P.vie[i]*5); d.scale.setScalar(s); d.updateMatrix(); P.m.setMatrixAt(i,d.matrix); } if(vu) P.m.instanceMatrix.needsUpdate=true; }
function jeterR(o){ for(const x of o.jeter) x?.dispose?.(); o.sc.traverse(x=>{ if(x.isMesh||x.isInstancedMesh) x.geometry?.dispose?.(); }); }
function base(e){ const sc=new T.Scene(), cam=new T.PerspectiveCamera(45,1,.1,150); DUM.o??=new T.Object3D();
 const o={cle:V.cle,k:V.k,sc,cam,jeter:[],persos:[],box:new T.BoxGeometry(1,1,1),mBlanc:new T.MeshBasicMaterial({color:0xffffff}),mNoir:new T.MeshBasicMaterial({color:0x1b1430}),mJoue:new T.MeshBasicMaterial({color:0xff8fb0}),prev:{},sec:0,hud:{},t0:performance.now()};
 o.jeter.push(o.mBlanc,o.mNoir,o.mJoue); const hemi=new T.HemisphereLight(0xffffff,0x7a62c9,1.25); sc.add(hemi); const so=o.soleil=new T.DirectionalLight(0xffffff,1.9); so.castShadow=true; so.shadow.mapSize.set(1024,1024); so.shadow.bias=-.0004; so.shadow.normalBias=.004; sc.add(so,so.target);
 o.parts=particules(o,320); e.ids.forEach((id,k)=>o.persos.push(creerPerso(o,id,k)));
 const ring=o.anneau=new T.Mesh(new T.RingGeometry(.34,.44,28),new T.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:.85,depthWrite:false})); ring.rotation.x=-PI/2; ring.renderOrder=2; o.jeter.push(ring.material); sc.add(ring); return o; }
function construireC(e){ const o=base(e), N=tailleC(e.ids.length); o.N=N; o.sc.background=degrade(['#ffb4dd','#9a6bff','#3a2a8a','#1a1240']); o.sc.fog=new T.Fog(0x2a1d6a,23,44);
 const geo=boite(.93,.5,.93,1.08,.72), cases=o.cases=new T.InstancedMesh(geo,new T.MeshLambertMaterial({color:0xffffff,vertexColors:true}),N*N); cases.receiveShadow=true; cases.castShadow=true; const c=new T.Color(1,1,1); for(let i=0;i<N*N;i++) cases.setColorAt(i,c); o.jeter.push(cases.material); o.sc.add(cases);
  /* des cubes qui flottent dans le vide autour */
 const n=46, dec=o.deco=new T.InstancedMesh(o.box,new T.MeshLambertMaterial({color:0xffffff}),n); o.jeter.push(dec.material); o.decoI=[]; for(let i=0;i<n;i++){ const a=PI*(1.05+Math.random()*.9), r=N*.8+Math.random()*12, s=.3+Math.random()*1.3; o.decoI.push([Math.cos(a)*r*1.2,-2-Math.random()*8+(i%3)*2,Math.sin(a)*r,s,Math.random()*6,.2+Math.random()*.5]); dec.setColorAt(i,c.set(COUL[i%8][1]).lerp(new T.Color(0xffffff),.25)); } o.sc.add(dec);
 o.soleil.position.set(4,14,7); o.soleil.target.position.set(0,0,0); const sh=o.soleil.shadow.camera; sh.left=sh.bottom=-N*.8; sh.right=sh.top=N*.8; sh.near=1; sh.far=40; sh.updateProjectionMatrix();
 o.cam.position.set(0,N*1.28,N*.98); o.cam.lookAt(0,-.6,-.05); o.gid=null; return o; }
function construireL(e){ const o=base(e), G=tailleL(e.ids.length); o.G=G; o.sc.background=degrade(['#7cc8ff','#bfe6ff','#ffe3f1']); o.sc.fog=new T.Fog(0xd5ecff,22,60); const X=v=>v-G/2;
 const herbe=new T.Mesh(new T.PlaneGeometry(140,140),new T.MeshLambertMaterial({color:0x7fd46f})); herbe.rotation.x=-PI/2; herbe.position.y=-.02; herbe.receiveShadow=true; o.jeter.push(herbe.material); o.sc.add(herbe);
 const cv=document.createElement('canvas'), px=24; cv.width=cv.height=G*px; const x=cv.getContext('2d'); for(let k=0;k<G;k++) for(let i=0;i<G;i++){ x.fillStyle=(i+k)%2?'#f4e9d0':'#eadbb9'; x.fillRect(i*px,k*px,px,px); }
 x.fillStyle='#8fd0ff'; x.fillRect(px,px,px,px); x.fillStyle='#8ff0b0'; x.fillRect((G-2)*px,(G-2)*px,px*2,px); const tx=new T.CanvasTexture(cv); tx.colorSpace=T.SRGBColorSpace; tx.magFilter=T.NearestFilter; o.jeter.push(tx);
 const sol=new T.Mesh(new T.PlaneGeometry(G,G),new T.MeshLambertMaterial({map:tx})); sol.rotation.x=-PI/2; sol.position.y=.001; sol.receiveShadow=true; o.jeter.push(sol.material); o.sc.add(sol);
 const sortie=new T.Mesh(new T.PlaneGeometry(1.6,1),new T.MeshBasicMaterial({color:0x6dffa8})); sortie.rotation.x=-PI/2; sortie.position.set(X(G+.2),.004,X(G-1.5)); o.jeter.push(sortie.material); o.sc.add(sortie);
 const mg=new T.BoxGeometry(1,1,1); mg.translate(0,.5,0); const mgt=boite(1,1,1,1.12,.7); mgt.translate(0,.5,0); const murs=o.murs=new T.InstancedMesh(mgt,new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:1}),G*G); murs.castShadow=true; murs.receiveShadow=true; o.jeter.push(murs.material); o.sc.add(murs);
 o.cm=[]; const c=new T.Color(); for(let k=0;k<G;k++) for(let i=0;i<G;i++){ const bordure=i===0||k===0||i===G-1||k===G-1, pil=i%2===0&&k%2===0; if(bordure) c.set('#5a46b0'); else if(pil) c.setHSL((.72+.06*Math.sin(i*.4+k*.3))%1,.5,.36); else c.setHSL((.8+.17*Math.sin(i*.23)+.13*Math.cos(k*.19)+1)%1,.72,.5); murs.setColorAt(k*G+i,c); o.cm.push(c.clone()); }
 o.h=new Float32Array(G*G).fill(-1); o.vise=null;
 const av=o.avert=new T.InstancedMesh(new T.BoxGeometry(.96,.04,.96),new T.MeshBasicMaterial({color:0xff2d55,transparent:true,opacity:.6,depthWrite:false}),40); av.count=0; av.frustumCulled=false; o.jeter.push(av.material); o.sc.add(av);
 const pt=o.pistes=new T.InstancedMesh(new T.BoxGeometry(.22,.22,.22),new T.MeshBasicMaterial({color:0xfff04a}),160); pt.count=0; pt.frustumCulled=false; o.jeter.push(pt.material); o.sc.add(pt);
 /* la porte de sortie : arche dorée et rayon de lumière */
 const or=new T.MeshStandardMaterial({color:0xffc83d,roughness:.3,metalness:.4,emissive:0x553300}); o.jeter.push(or); for(const dz of [-.55,.55]){ const p=new T.Mesh(mg,or); p.scale.set(.25,1.5,.25); p.position.set(X(G-.5),0,X(G-1.5)+dz); p.castShadow=true; o.sc.add(p); } const tp=new T.Mesh(o.box,or); tp.scale.set(.3,.22,1.4); tp.position.set(X(G-.5),1.55,X(G-1.5)); o.sc.add(tp);
 const ray=o.rayon=new T.Mesh(new T.CylinderGeometry(.3,.45,7,16,1,true),new T.MeshBasicMaterial({color:0x7dffb0,transparent:true,opacity:.28,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})); ray.position.set(X(G+.2),3.5,X(G-1.5)); o.jeter.push(ray.material); o.sc.add(ray);
 /* les bonus : cubes qui tournent */
 o.bon=[]; const mv=new T.MeshStandardMaterial({color:0xffd21f,emissive:0x8a6a00,roughness:.3}), mx=new T.MeshStandardMaterial({color:0x2fe0ff,emissive:0x00607a,roughness:.3}); o.jeter.push(mv,mx); o.mBon=[mv,mx];
 for(let i=0;i<8;i++){ const m=new T.Mesh(o.box,mv); m.scale.setScalar(.36); m.castShadow=true; m.visible=false; o.sc.add(m); o.bon.push(m); }
 /* des arbres en cubes autour */
 const n=60, tr=new T.InstancedMesh(o.box,new T.MeshLambertMaterial({color:0x8a5a35}),n), fe=new T.InstancedMesh(o.box,new T.MeshLambertMaterial({color:0xffffff}),n); tr.castShadow=fe.castShadow=true; o.jeter.push(tr.material,fe.material); const d=DUM.o;
 for(let i=0;i<n;i++){ let a, b; do{ a=Math.random()*(G+16)-8; b=Math.random()*(G+16)-8; }while(a>-1.5&&a<G+2.5&&b>-1.5&&b<G+1.5); const s=.7+Math.random()*.8;
  d.position.set(X(a),.4*s,X(b)); d.rotation.set(0,Math.random()*3,0); d.scale.set(.25*s,.8*s,.25*s); d.updateMatrix(); tr.setMatrixAt(i,d.matrix); d.position.y=1.05*s; d.scale.set(.85*s,.75*s,.85*s); d.updateMatrix(); fe.setMatrixAt(i,d.matrix); fe.setColorAt(i,c.setHSL(.28+Math.random()*.12,.6,.42+Math.random()*.12)); } o.sc.add(tr,fe);
 o.cible=new T.Vector3(0,0,.5); o.cam.position.set(0,20,10); o.dec=X; return o; }

/* ---------- Le HUD (par-dessus la 3D) ---------- */
function zone(){ const z=$('cb-zone'); if(!z) return null; if(!z.firstChild){ z.innerHTML='<div class="cb-hud"><div class="cb-haut"><span id="cb-hg"></span><span id="cb-hd"></span></div><div id="cb-ann" class="cb-ann"></div><div id="cb-sous" class="cb-sous"></div><div class="cb-barre" id="cb-barre"><i id="cb-bi"></i></div><div id="cb-centre" class="cb-centre"></div><div id="cb-cote" class="cb-cote"></div><div id="cb-bas" class="cb-bas"></div></div>'; } return z; }
function ecrire(id,html){ if(!R) return; if(R.hud[id]===html) return; R.hud[id]=html; const el=$(id); if(el){ el.innerHTML=html; if(id==='cb-ann'||id==='cb-centre'){ el.classList.remove('cb-pop'); void el.offsetWidth; if(html) el.classList.add('cb-pop'); } } }
const motC=(c,t)=>`<b style="color:${COUL[c][1]}">${t??COUL[c][0]}</b>`;

/* ---------- Image : Couleur fatale ---------- */
const easeBack=p=>{ const s=1.9; p-=1; return p*p*((s+1)*p+s)+1; };
function dessinerC(o,t,dt,e){ const d=V.d, N=o.N, reste=Math.max(0,d.tr-(S.p==='course'?(t-V.recu)/1000:0)), el=d.d0-reste, m=manche(e.seed,d.r,N), st=S.p==='pret'?'m0':d.st, g=grilleDe(m,d.st,reste);
 const pm=d.r>0?manche(e.seed,d.r-1,N):null, pg=pm?grilleDe(pm,'c',0):null, ici=S.e.ids.indexOf(moi), dm=o.dum||(o.dum=new T.Object3D()), cases=o.cases, c=new T.Color(), k0=o.prev;
 if(o.gid!==g){ o.gid=g; for(let i=0;i<N*N;i++) cases.setColorAt(i,c.set(COUL[g[i]][1])); cases.instanceColor.needsUpdate=true; if(d.st==='a'&&g===m.g2){ SON.alerte(); for(let i=0;i<N*N;i+=3) jaillir(o.parts,i%N-N/2+.5,.1,Math.floor(i/N)-N/2+.5,1,[COUL[g[i]][1]],.4); } }
 for(let i=0;i<N*N;i++){ const x=i%N-N/2+.5, z=Math.floor(i/N)-N/2+.5, sur=m.sur.includes(g[i]); let y=-.25, rx=0, rz=0, s=1, ox=0, oz=0;
  if(st==='m0'){ const p=borne((performance.now()-o.t0)/1000*1.3-H(x,z)/N*.8,0,1); y=-3.5+3.25*easeBack(p); s=Math.max(.001,Math.min(1,p*1.4)); }
  else if(d.st==='a'){ if(!sur&&reste<.75&&S.p==='course'){ const f=(.75-reste)*.09; ox=Math.sin(t*.06+i)*f; oz=Math.cos(t*.07+i*1.3)*f; } }
  else if(d.st==='c'){ if(!sur){ const q=Math.max(0,el-.05); y=-.25-.5*15*q*q; rx=q*(i%2?1.3:-1.1); rz=q*(i%3-1); s=Math.max(.001,1-q*.6); } }
  else if(d.st==='m'){ const bas=pm?!pm.sur.includes(pg[i]):false; if(bas){ const p=borne((el-H(x,z)/N*.5)/(d.d0*.62),0,1); y=-3.5+3.25*easeBack(p); s=Math.max(.001,Math.min(1,p*1.4)); } else if(el<.3) s=1+Math.sin(el/.3*PI)*.12; }
  if(y<-14) y=-14; dm.position.set(x+ox,y,z+oz); dm.rotation.set(rx,0,rz); dm.scale.set(s,s>1?1:s,s); dm.updateMatrix(); cases.setMatrixAt(i,dm.matrix); } cases.instanceMatrix.needsUpdate=true;
 for(let i=0;i<o.decoI.length;i++){ const q=o.decoI[i]; dm.position.set(q[0],q[1]+Math.sin(t/1400+q[4])*.4,q[2]); dm.rotation.set(t/2000*q[5]+q[4],t/2600*q[5],0); dm.scale.setScalar(q[3]); dm.updateMatrix(); o.deco.setMatrixAt(i,dm.matrix); } o.deco.instanceMatrix.needsUpdate=true;
 /* les cubes */
 let tombeMoi=false;
 e.ids.forEach((id,k)=>{ const p=o.persos[k], q=d.j[k]; if(!q) return; const mien=k===ici&&V.moi&&!pilote(moi), tx=mien?V.moi.x:q.x, tz=mien?V.moi.z:q.z;
  if(p.x===null){ p.x=tx; p.z=tz; } const ax=p.x, az=p.z, f=Math.min(1,dt*13); p.x+=(tx-p.x)*(mien?1:f); p.z+=(tz-p.z)*(mien?1:f); const vx=(p.x-ax)/Math.max(dt,.001), vz=(p.z-az)/Math.max(dt,.001), vit=H(vx,vz);
  if(vit>.4) p.a+=((Math.atan2(vx,vz)-p.a+PI*3)%(PI*2)-PI)*Math.min(1,dt*14);
  const av=k0['e'+k]; if(av!==undefined&&av!==q.et){ if(q.et>0){ jaillir(o.parts,p.x,.4,p.z,18,[coulJ(k),'#ffffff']); if(k===ici){ tombeMoi=true; q.et===1?SON.rate():SON.chute(); } else SON.chute(); } else { jaillir(o.parts,p.x,.5,p.z,14,['#ffffff','#ffd166']); if(k===ici) SON.pop(); } } k0['e'+k]=q.et;
  let y=0, vis=true, rot=0; if(q.et>0){ if(d.st==='c'){ const qq=Math.max(0,el-.05); y=-.5*15*qq*qq; rot=qq*4; } else vis=q.et===2; }
  if(S.p==='res'&&q.pl===1&&q.et===0){ y=Math.abs(Math.sin(t/180+k))*.6; if(Math.random()<dt*6) jaillir(o.parts,p.x,1,p.z,3,COUL.map(c=>c[1]),.8); }
  p.g.visible=vis&&y>-12; const saut=vit>.5&&q.et===0?Math.abs(Math.sin(t/85+p.ph))*.12:0; p.g.position.set(p.x,Math.max(y,-14)+saut,p.z); p.g.rotation.set(0,p.a,0); p.b.rotation.set(rot,0,rot*.6); const sq=1+saut*.9; p.b.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq)); p.lab.visible=q.et===0||d.st==='c';
  if(k===ici){ o.anneau.visible=q.et===0; o.anneau.position.set(p.x,.02,p.z); } });
 if(ici<0) o.anneau.visible=false;
 /* annonce */
 const k=ici>=0?d.j[ici]:null, nv=d.j.filter(q=>q.et===0).length;
 ecrire('cb-hg',`Manche ${d.r+1}`); ecrire('cb-hd',`👥 ${nv} debout`);
 if(S.p==='pret'){ ecrire('cb-ann',''); ecrire('cb-sous',''); ecrire('cb-centre',String(Math.max(1,Math.ceil((fin-Date.now())/1000)))); ecrire('cb-bas','Prêt ? Regarde bien les couleurs…'); }
 else if(S.p==='res'){ const r=e.res, gag=r?r.cl.filter(x=>x[1]===1).map(x=>esc(e.noms[x[0]]||'?')):[]; ecrire('cb-centre',''); ecrire('cb-ann',gag.length===1?'🏆':'🤝'); ecrire('cb-sous',gag.length===1?`<b>${gag[0]}</b> est le dernier debout !`:gag.length?`Égalité : ${gag.join(', ')}`:''); ecrire('cb-bas',''); }
 else if(d.st==='a'){ const mot=m.tr==='m'?motC(m.b,COUL[m.a][0]):m.tr==='s'?`<small>TOUT SAUF</small><br>${motC(m.a)}`:m.tr==='d'?`${motC(m.a)} <small>ou</small> ${motC(m.b)}`:motC(m.a);
  ecrire('cb-ann',mot); const premier=m.tr==='m'&&![...Array(d.r).keys()].some(r=>manche(e.seed,r,N).tr==='m'); ecrire('cb-sous',m.tr==='m'&&premier?'⚠️ Piège : c’est le MOT qui compte, pas l’encre !':m.tr==='s'?'Toutes les couleurs… sauf celle-là !':m.tr==='x'&&g===m.g2?'😱 Ça se mélange !':m.tr==='x'?'Vite, avant que ça bouge…':''); ecrire('cb-centre','');
  ecrire('cb-bas',k?.et===0?(m.sur.includes(g[caseC(N,V.moi?.x??k.x,V.moi?.z??k.z)])?'✅ Tu es dessus, ne bouge plus !':'🏃 Cours !'):k?'👻 Tu es éliminé, regarde la suite':''); }
 else if(d.st==='c'){ ecrire('cb-ann',''); ecrire('cb-sous',''); ecrire('cb-centre',d.rej?'😅':''); ecrire('cb-bas',d.rej?'Tout le monde est tombé… on vous repêche, on recommence !':k?.et===1?'💀 Raté ! Tu es tombé':k?.et===0?'😮‍💨 Ouf, sauvé !':''); }
 else { ecrire('cb-ann',''); ecrire('cb-sous',''); ecrire('cb-centre',''); ecrire('cb-bas',d.r>0?`Manche ${d.r+1} : de plus en plus vite !`:'C’est parti !'); }
 const b=$('cb-bi'), vb=d.st==='a'&&S.p==='course'; if(b){ $('cb-barre').style.opacity=vb?1:0; b.style.width=(vb?reste/d.d0*100:0)+'%'; b.style.background=reste<1?'#ff4d6d':'#ffd166'; }
 const clef='s'+d.r+d.st; if(k0.st!==clef&&S.p==='course'){ if(d.st==='a') SON.annonce(); if(d.st==='c'&&k?.et===0&&!d.rej&&k0.st) SON.sauve(); k0.st=clef; }
 if(d.st==='a'&&S.p==='course'){ const n=Math.ceil(reste); if(n<=3&&k0.tic!==d.r*10+n){ k0.tic=d.r*10+n; SON.tic(); } }
 if(S.p==='res'&&!k0.fin){ k0.fin=1; SON.gagne(); } }

/* ---------- Image : Labyrinthe ---------- */
function dessinerL(o,t,dt,e){ const d=V.d, G=o.G, X=o.dec, g=d.g, dm=o.dum||(o.dum=new T.Object3D()), ici=S.e.ids.indexOf(moi), moiQ=ici>=0?d.j[ici]:null, k0=o.prev, pu=new Set(d.pu), pdd=new Set(d.pd), vue=!!(moiQ&&moiQ.f&2), c=new T.Color();
 const nxr=Math.max(0,d.nx-(S.p==='course'?(t-V.recu)/1000:0));
 /* murs : on anime la hauteur vers 0 ou 1 */
 let chg=false, col=false;
 for(let i=0;i<G*G;i++){ const but=g[i]?1:0, h=o.h[i], tremble=pdd.has(i)&&g[i]; if(h===but&&!tremble&&!(k0.tr&&k0.tr.has(i))) continue; let nh=h<0?but:h+(but-h)*Math.min(1,dt*9); if(Math.abs(nh-but)<.01) nh=but;
  if(h>=0&&h!==but&&Math.abs(h-but)>.98){ jaillir(o.parts,X(i%G+.5),.2,X((i/G|0)+.5),5,[but?'#ffffff':'#d9c9a3','#b9a07a'],.6); }
  o.h[i]=nh; const x=X(i%G+.5), z=X((i/G|0)+.5), ox=tremble?Math.sin(t/25+i)*.05:0; dm.position.set(x+ox,0,z); dm.rotation.set(0,0,0); if(nh<.01) dm.scale.set(0,0,0); else dm.scale.set(1,nh*L.HM,1); dm.updateMatrix(); o.murs.setMatrixAt(i,dm.matrix); chg=true;
  if(tremble){ o.murs.setColorAt(i,c.copy(o.cm[i]).lerp(new T.Color(0xffffff),.5+.5*Math.sin(t/90))); col=true; } }
 if(k0.tr) for(const i of k0.tr) if(!pdd.has(i)){ o.murs.setColorAt(i,o.cm[i]); col=true; } k0.tr=new Set([...pdd].filter(i=>g[i]));
 if(chg) o.murs.instanceMatrix.needsUpdate=true; if(col) o.murs.instanceColor.needsUpdate=true;
 o.murs.material.opacity+=((vue?.33:1)-o.murs.material.opacity)*Math.min(1,dt*6); o.murs.material.depthWrite=o.murs.material.opacity>.95;
 /* avertissements */
 const av=o.avert; av.count=0; for(const i of d.pu){ if(g[i]||av.count>=40) continue; dm.position.set(X(i%G+.5),.03,X((i/G|0)+.5)); dm.rotation.set(0,0,0); const s=.8+.2*Math.sin(t/80); dm.scale.set(s,1,s); dm.updateMatrix(); av.setMatrixAt(av.count++,dm.matrix); } av.instanceMatrix.needsUpdate=true; av.material.opacity=.45+.35*Math.sin(t/70);
 if(k0.ver!==undefined&&k0.ver!==d.ver){ SON.grondement(); o.sec=.35; } k0.ver=d.ver; if(d.pu.length&&!k0.pe&&S.p==='course'){ SON.alerte(); } k0.pe=d.pu.length>0;
 /* bonus */
 const ids=d.b.map(b=>b[0]).join(); if(k0.b!==undefined&&k0.b!==ids){ const av2=new Set(d.b.map(b=>b[0])); for(const b of (k0.bl||[])) if(!av2.has(b[0])) jaillir(o.parts,X(b[0]%G+.5),.5,X((b[0]/G|0)+.5),16,b[1]?['#2fe0ff','#ffffff']:['#ffd21f','#ffffff'],.9); } k0.b=ids; k0.bl=d.b;
 o.bon.forEach((m,i)=>{ const b=d.b[i]; m.visible=!!b; if(!b) return; m.material=o.mBon[b[1]?1:0]; m.position.set(X(b[0]%G+.5),.45+Math.sin(t/300+i)*.12,X((b[0]/G|0)+.5)); m.rotation.set(t/700,t/500+i,0); });
 o.rayon.material.opacity=.16+.07*Math.sin(t/300); o.rayon.rotation.y=t/2000;
 /* les cubes */
 e.ids.forEach((id,k)=>{ const p=o.persos[k], q=d.j[k]; if(!q) return; const mien=k===ici&&V.moi&&!pilote(moi), tx=mien?V.moi.x:q.x, tz=mien?V.moi.z:q.z;
  if(p.x===null){ p.x=tx; p.z=tz; } const ax=p.x, az=p.z, f=Math.min(1,dt*12); if(H(tx-p.x,tz-p.z)>3){ p.x=tx; p.z=tz; } p.x+=(tx-p.x)*(mien?1:f); p.z+=(tz-p.z)*(mien?1:f); const vx=(p.x-ax)/Math.max(dt,.001), vz=(p.z-az)/Math.max(dt,.001), vit=H(vx,vz);
  if(vit>.4) p.a+=((Math.atan2(vx,vz)-p.a+PI*3)%(PI*2)-PI)*Math.min(1,dt*14);
  const a0=k0['a'+k]; if(a0!==undefined&&!a0&&q.ar){ jaillir(o.parts,X(G+.2),.6,X(G-1.5),30,['#7dffb0','#ffd166','#ffffff'],1.1,1.3); if(k===ici) SON.gagne(); else SON.pop(); } k0['a'+k]=q.ar;
  const f0=k0['f'+k]; if(k===ici&&f0!==undefined&&(q.f&~f0)){ SON.bonus(); o.msg=[q.f&~f0&1?'⚡ TURBO !':'👁️ Tu vois à travers les murs !',t+1800]; } k0['f'+k]=q.f;
  const saut=vit>.5?Math.abs(Math.sin(t/80+p.ph))*.13:0; p.g.visible=!q.ar||S.p==='res'; let y=saut; if(q.ar&&S.p==='res'&&q.ar===1) y=Math.abs(Math.sin(t/180))*.6;
  p.g.position.set(X(p.x),y,X(p.z)); p.g.rotation.set(0,p.a,0); const sq=1+saut*.9; p.b.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq)); if(q.f&1&&Math.random()<dt*20) jaillir(o.parts,X(p.x),.15,X(p.z),1,['#ffd21f'],.3,.3);
  if(k===ici){ o.anneau.visible=!q.ar; o.anneau.position.set(X(p.x),.03,X(p.z)); } });
 if(ici<0) o.anneau.visible=false;
 /* le chemin magique (bonus vision) */
 const pt=o.pistes; pt.count=0; if(vue&&V.moi&&!moiQ.ar){ if(!o.chm||t>o.chmT){ o.chmT=t+400; o.chm=chemin(g,G,blocDe(G,V.moi.x,V.moi.z),sortieL(G),null)||[]; } for(let i=0;i<o.chm.length&&pt.count<160;i++){ const b=o.chm[i]; dm.position.set(X(b%G+.5),.12+Math.max(0,Math.sin(t/120-i*.5))*.15,X((b/G|0)+.5)); dm.rotation.set(0,t/400,0); dm.scale.setScalar(1); dm.updateMatrix(); pt.setMatrixAt(pt.count++,dm.matrix); } pt.instanceMatrix.needsUpdate=true; }
 /* caméra : elle suit mon cube (ou le premier encore dans le labyrinthe) */
 let cx, cz, loin=vue?1:0; if(S.p==='pret'||!moiQ){ cx=G/2; cz=G/2+.5; loin=2; } else if(!moiQ.ar&&V.moi){ cx=V.moi.x; cz=V.moi.z; } else { const q=d.j.find(q=>!q.ar); if(q&&S.p!=='res'){ cx=q.x; cz=q.z; } else { cx=G-1.5; cz=G-1.5; } }
 if(loin<2){ const m=4.2+(loin?2.5:0); cx=borne(cx,m,G-m+1); cz=borne(cz,m-.7,G-m+1.3); } if(o.zoom===undefined) o.zoom=loin; o.zoom+=(loin-o.zoom)*Math.min(1,dt*2.2); const hy=14+o.zoom*(o.zoom>1?G*.55-1:8), hz=4.2+o.zoom*(o.zoom>1?G*.16:2.5); o.cible.x+=(X(cx)-o.cible.x)*Math.min(1,dt*4); o.cible.z+=(X(cz)-o.cible.z)*Math.min(1,dt*4);
 o.sec=Math.max(0,o.sec-dt); const sx=o.sec&&!calme.matches?(Math.random()-.5)*o.sec*.5:0; o.cam.position.set(o.cible.x+sx,hy,o.cible.z+hz); o.cam.lookAt(o.cible.x+sx,0,o.cible.z-.4); const dc=H(hy,hz); o.sc.fog.near=dc*.95; o.sc.fog.far=dc*2.3;
 o.soleil.position.set(o.cible.x+5,14,o.cible.z+6); o.soleil.target.position.copy(o.cible); const sh=o.soleil.shadow.camera, ext=Math.round(12+o.zoom*8); if(sh.right!==ext){ sh.left=sh.bottom=-ext; sh.right=sh.top=ext; sh.near=1; sh.far=45; sh.updateProjectionMatrix(); }
 /* textes */
 const tps=d.t+(S.p==='course'?(t-V.recu)/1000:0), ar=d.j.map((q,k)=>[q.ar,k]).filter(x=>x[0]).sort((a,b)=>a[0]-b[0]);
 ecrire('cb-hg',S.p==='pret'?'🏁 Sortie : en bas à droite':`⏱ ${mmss(tps)}`); ecrire('cb-hd',S.p==='course'?`🧱 ${Math.ceil(nxr)} s`:'');
 ecrire('cb-cote',ar.map(([n,k])=>`<div>${['🥇','🥈','🥉'][n-1]||n+'e'} ${esc(e.noms[e.ids[k]]||'?')}</div>`).join(''));
 if(S.p==='pret'){ ecrire('cb-centre',String(Math.max(1,Math.ceil((fin-Date.now())/1000)))); ecrire('cb-ann',''); ecrire('cb-sous',''); ecrire('cb-bas','Trouve la sortie 🏁 avant les autres !'); }
 else if(S.p==='res'){ const r=e.res, p1=r?.cl?.[0]; ecrire('cb-centre',''); ecrire('cb-ann',p1&&r.ar?'🏆':'⏰'); ecrire('cb-sous',p1&&r.ar?`<b>${esc(e.noms[p1[0]]||'?')}</b> sort en premier !`:'Personne n’est sorti à temps…'); ecrire('cb-bas',''); }
 else { ecrire('cb-centre',''); const msg=o.msg&&t<o.msg[1]?o.msg[0]:''; ecrire('cb-ann',d.pu.length&&nxr<L.AVERT+.1?'<small>⚠️ LES MURS BOUGENT !</small>':''); ecrire('cb-sous',msg);
  ecrire('cb-bas',moiQ?.ar?`🏁 Sorti ! Tu es ${moiQ.ar===1?'1er':moiQ.ar+'e'}${d.lim?' · fin dans '+Math.ceil(d.lim-(t-V.recu)/1000)+' s':''}`:d.lim?`⏳ Plus que ${Math.max(0,Math.ceil(d.lim-(t-V.recu)/1000))} s pour sortir !`:moiQ?[moiQ.f&1?`⚡ Turbo ${moiQ.tv} s`:'',moiQ.f&2?`👁️ Vision ${moiQ.tx} s`:''].filter(Boolean).join(' · ')||'Ramasse ⚡ turbo et 👁️ vision !':'Tu regardes la course 👀'); }
 if(S.p==='res'&&!k0.fin){ k0.fin=1; if(!moiQ?.ar) SON.gagne(); } $('cb-barre')&&($('cb-barre').style.opacity=0); }

function dessiner(t,dt){ const z=zone(); if(!z||!V?.d) return; if(!T){ charger(); if(!z.dataset.att){ z.dataset.att=1; $('cb-centre')&&($('cb-centre').innerHTML='<small>Chargement de la 3D…</small>'); } return; }
 const ren=moteur(); if(!ren){ const c=$('cb-centre'); if(c) c.innerHTML='<small>Ton appareil ne sait pas afficher la 3D 😢</small>'; return; }
 if(!R||R.cle!==V.cle){ if(R) jeterR(R); R=null; try{ R=V.k===KC?construireC(S.e):construireL(S.e); }catch(err){ console.error('[cubes]',err); return; } }
 const c=ren.domElement; if(c.parentNode!==z) z.prepend(c); const w=Math.max(50,Math.round(z.clientWidth)); if(R.w!==w||c.width!==Math.round(w*ren.getPixelRatio())){ R.w=w; ren.setSize(w,w,false); R.cam.aspect=1; R.cam.updateProjectionMatrix(); }
 if(V.k===KC) dessinerC(R,t,dt,S.e); else dessinerL(R,t,dt,S.e); bougerParts(R.parts,dt); ren.render(R.sc,R.cam); }

/* ---------- Le jeu dans Nuit blanche ---------- */
function preparerPartie(e,k){ const hum=actifs().slice(0,10), n=Math.max(hum.length,k===KC?6:5), noms={}, R0=brasser(Math.random,NOMS_BOTS); const ids=[...hum]; let b=0; while(ids.length<Math.min(10,n)){ ids.push('b:'+b); b++; }
 ids.forEach((id,i)=>noms[id]=id.startsWith('b:')?R0[i%R0.length]:S.j[id]?.n||'?'); Object.assign(e,{ids,noms,seed:1+hasard(1e9),res:null}); W=null; phase('pret',3800); }
const zoneHtml='<div id="cb-zone" class="cb-zone"></div>';
function vueJeu(e,regle){ if(robot) return {a:'<p class="centre">🤖</p>'}; if(!enCours){ enCours=true; derT=performance.now(); requestAnimationFrame(boucle); } charger();
 const dedans=e.ids?.includes(moi); return {a:`<p class="centre cb-regle">${regle}</p>`,v:zoneHtml,k:!dedans?'<p class="centre">Tu regardes, tu joueras à la prochaine !</p>':tel()?'<div class="volant" style="grid-template-columns:1fr;height:120px"><div id="manette">🕹️ Glisse ton pouce ici (ou sur le jeu)</div></div>':'<p class="centre">Flèches ou ZQSD pour bouger 🕹️</p>'}; }
const commun=k=>({libre:1,
 init(e){ preparerPartie(e,k); },
 action(){},
 fin(e){ if(S.p==='pret') phase('course',0); else if(S.p==='res') terminer(); }});
TEMPS_REEL.add(KC); TEMPS_REEL.add(KL);
JEUX[KC]={ico:'🟥',nom:'Couleur fatale',txt:'Fonce sur la bonne couleur avant que le sol s’écroule (3D)',...commun(KC),
 vue(e){ return vueJeu(e,'Une couleur s’affiche : fonce sur une case de cette couleur ! Les autres tombent dans le vide. Dernier debout gagne 🏆'); }};
JEUX[KL]={ico:'🧩',nom:'Labyrinthe qui bouge',txt:'Le premier sorti gagne… mais les murs bougent (3D)',...commun(KL),
 vue(e){ return vueJeu(e,'Trouve la sortie 🏁 avant les autres. Toutes les 10 s, des murs montent (case rouge 🟥) et d’autres descendent. Ramasse ⚡ et 👁️ !'); }};
/* Pas de remplacement de joueur en pleine partie (voir remplacerAncien) */
PILOTE[KC]=PILOTE[KL]=()=>{};

/* Bilan : le classement complet, bots compris */
{ const av=vueBilan; vueBilan=()=>{ const v=av(), e=S.e; if(!MES.has(S.jeu)||!e.res?.cl) return v; const r=e.res, med=p=>['🥇','🥈','🥉'][p-1]||p+'e';
 const titre=r.k===KC?(r.cl.filter(x=>x[1]===1).length===1?`🏆 ${esc(e.noms[r.cl[0][0]]||'?')} est le dernier debout !`:'🤝 Égalité au sommet !'):r.ar?`🏆 ${esc(e.noms[r.cl[0][0]]||'?')} sort en premier !`:'⏰ Personne n’est sorti à temps !';
 const info=r.k===KC?`${r.r} manche${r.r>1?'s':''} jouée${r.r>1?'s':''}`:`${r.ar} sorti${r.ar>1?'s':''} sur ${e.ids.length} · ${mmss(r.t)}`;
 return {...v,a:`<div class="carte"><h2>${JEUX[S.jeu].ico} ${titre}</h2><p>${info}</p>${r.cl.map(([id,p])=>rang(`${med(p)} ${esc(e.noms[id]||'?')}${String(id).startsWith('b:')?' 🤖':''}`,S.j[id]?'+'+(+S.g[id]||0):'')).join('')}</div>`}; }; }

const st=document.createElement('style'); st.textContent=`
.cb-zone{position:relative;width:min(100%,62dvh);aspect-ratio:1;margin:auto;border-radius:16px;overflow:hidden;background:#1a1240;touch-action:none}
@media(pointer:fine){.cb-zone{width:min(100%,57dvh)}}
.cb-zone #route{width:100%;height:100%;aspect-ratio:auto;border-radius:0;display:block;background:none}
.cb-hud{position:absolute;inset:0;pointer-events:none;color:#fff;font-weight:800;text-shadow:0 2px 0 #0009,0 0 10px #0007;text-align:center}
.cb-haut{position:absolute;top:8px;left:12px;right:12px;display:flex;justify-content:space-between;font-size:clamp(.8rem,3.2vw,1rem)}
.cb-ann{position:absolute;top:9%;left:4%;right:4%;font-size:clamp(2rem,11vw,4.4rem);line-height:1.02;letter-spacing:.03em}
.cb-ann b{-webkit-text-stroke:2px #140c30;paint-order:stroke fill;text-shadow:0 4px 0 #140c30,0 0 18px #000a}.cb-ann small{font-size:.42em;letter-spacing:.06em}
.cb-sous{position:absolute;top:calc(9% + clamp(2.6rem,14vw,5.6rem));left:6%;right:6%;font-size:clamp(.85rem,3.6vw,1.15rem);color:#ffe38a}
.cb-barre{position:absolute;top:5.5%;left:25%;right:25%;height:8px;border-radius:9px;background:#0006;overflow:hidden;transition:opacity .2s}.cb-barre i{display:block;height:100%;width:0;border-radius:9px}
.cb-centre{position:absolute;top:36%;left:0;right:0;font-size:clamp(3rem,18vw,7.5rem);line-height:1}.cb-centre small{font-size:1.1rem}
.cb-cote{position:absolute;top:34px;right:10px;font-size:.85rem;text-align:right;line-height:1.35}
.cb-bas{position:absolute;bottom:10px;left:8px;right:8px;font-size:clamp(.85rem,3.6vw,1.1rem)}
.cb-pop{animation:cbpop .4s cubic-bezier(.3,1.7,.5,1)}@keyframes cbpop{from{transform:scale(.35);opacity:0}}
.cb-regle{font-size:.9rem}
@media(prefers-reduced-motion:reduce){.cb-pop{animation:none}}`; document.head.append(st);
/* Pour les essais seulement */
JEUX[KC].vu=JEUX[KL].vu=()=>({W,V,R});
})();
