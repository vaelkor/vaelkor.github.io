'use strict';
/* Couvre-feu : un dortoir hanté en 3D, de 4 à 20 joueurs (les places libres sont prises par des bots).
   Au couvre-feu, chacun court se trouver une chambre. La nuit, on dort pour gagner de l'or, on renforce sa porte,
   on pose des tourelles... et on tient jusqu'à l'aube pendant que le monstre fait le tour des portes.
   L'hôte simule tout le monde W (monstres, bots, portes, or) et l'envoie environ 6 fois par seconde dans son message 't' (champ h).
   Chaque joueur bouge son propre personnage pendant le couvre-feu et envoie sa position.
   Les modèles 3D viennent de Blender (couvrefeu/modeles.bin), le rendu de three.js (chargé seulement quand on joue). */
(()=>{
const K='couvrefeu', H=Math.hypot, alea=(a,b)=>a+Math.random()*(b-a), borne=(v,a,b)=>Math.max(a,Math.min(b,v)), PI=Math.PI;
const CW=3.2, RD=4.6, RW=4.4, MUR=0.2, CELL=0.2, HAUT=2.8, VIT=4.2, PORTEE=6.5, PV0=2200, DPS0=55;

/* ---------- Les règles ---------- */
const PERSOS=[['Léo','Costaud','Sa porte est 15 % plus solide','#c8372e'],['Inès','Économe','Tout lui coûte 10 % de moins','#e9b130'],['Sam','Sprinteur','Court 15 % plus vite','#3d8a4f'],['Maya','Bricoleuse','Réparations deux fois plus efficaces','#7d4fb0'],['Noah','Veilleur','Ses tourelles frappent 12 % plus fort','#2f6fc4'],['Jade','Marmotte','Son lit rapporte 12 % de plus','#f08bb0'],['Malik','Électricien','Pas de coupure de courant chez lui','#ec7a2a'],['Lou','Médium','Sel deux fois plus long, esprit deux fois plus rapide','#7d8590']];
const MODP=['leo','ines','sam','maya','noah','jade','malik','lou'];
const DIFS=[
 {n:'Facile',ico:'🙂',pv:1,dg:1,lv:52,soin:.06,bot:.22,nuit:300,deux:0,coupure:0,vise:.15,sortie:10,cf:32},
 {n:'Normal',ico:'😬',pv:1.35,dg:1.25,lv:44,soin:.08,bot:.45,nuit:320,deux:0,coupure:95,vise:.45,sortie:7,cf:30},
 {n:'Difficile',ico:'😨',pv:1.8,dg:1.55,lv:38,soin:.1,bot:.66,nuit:340,deux:0,coupure:70,vise:.7,sortie:5,cf:28},
 {n:'Cauchemar',ico:'😱',pv:2.4,dg:1.9,lv:33,soin:.12,bot:.86,nuit:350,deux:170,coupure:55,vise:.85,sortie:3,cf:26},
 {n:'Enfer',ico:'💀',pv:3.1,dg:2.3,lv:30,soin:.15,bot:1,nuit:360,deux:45,coupure:42,vise:1,sortie:1,cf:24}];
const MONSTRES=[{n:'La Surveillante',mod:'surveillante',pv:1,v:2.7,dg:1,txt:'Son cri éteint les tourelles'},{n:'Le Pantin',mod:'pantin',pv:1.35,v:2.3,dg:.95,txt:'Il se recoud quand il a mal'},{n:'Le Rampeur',mod:'rampeur',pv:.8,v:3.5,dg:1.1,txt:'Très rapide, les pièges ne le gênent pas'}];
const LIT=[2,4,7,12,19,28], LITC=[25,70,170,380,800];
const PORTE=[500,1100,2300,4600,9000,16000], PORTEC=[35,100,240,520,1100];
const TOUR=[10,22,45,85,150], TOURC=[40,90,220,480,1000];
const PIEGEC=[80,200], VEILC=[120,300];
const OBJ={s:['🧂','Sel',90,'Étourdit le monstre devant ta porte'],k:['🧰','Kit',60,'Répare 40 % de la porte'],r:['📻','Radio',140,'Le monstre part frapper ailleurs'],f:['🔌','Fusible',50,'Rallume ta chambre pendant une coupure']};
const FINS=['aube','tue','mort'];
const NOMS_BOTS=['Ophélie','Kenji','Basile','Rose','Yanis','Clémence','Ilyes','Margaux','Théo','Nora','Gaspard','Lina','Hugo','Suzanne','Adam','Capucine','Raphaël','Salomé','Eliott','Agathe'];
const dps=(m,D)=>DPS0*MONSTRES[m.ty].dg*D.dg*(1+.3*(m.lv-1));
const pvBase=(ty,D,lv)=>PV0*MONSTRES[ty].pv*D.pv*(1+.35*(lv-1));
const fente=s=>s.type==='secrete'?3:2+s.lits;

/* ---------- Les cartes ---------- */
function carteVide(nom,mo,lit){ return {nom,mo,lit,cou:[],salles:[],zones:[],lampes:[],deco:[],liens:[],spawn:null,antre:null}; }
function couloir(M,axe,c,a0,a1,lampes=true){ M.cou.push(axe==='x'?{axe,c,a0,a1,x0:a0,x1:a1,z0:c-CW/2,z1:c+CW/2}:{axe,c,a0,a1,x0:c-CW/2,x1:c+CW/2,z0:a0,z1:a1}); if(lampes) for(let u=a0+2.5;u<a1-1;u+=5) M.lampes.push(axe==='x'?[u,c]:[c,u]); }
function salle(M,axe,c,u,cote,lits=1,type){ const p=c+cote*(CW/2+MUR), q=p+cote*RD, lo=Math.min(p,q), hi=Math.max(p,q), b0=Math.min(c+cote*CW/2,p), b1=Math.max(c+cote*CW/2,p), pm=c+cote*(CW/2+MUR/2);
 const s=axe==='x'?{x0:u-RW/2,x1:u+RW/2,z0:lo,z1:hi,porte:{x:u,z:pm},bande:{x0:u-.5,x1:u+.5,z0:b0,z1:b1},devant:[u,c],dir:[0,cote]}
  :{x0:lo,x1:hi,z0:u-RW/2,z1:u+RW/2,porte:{x:pm,z:u},bande:{x0:b0,x1:b1,z0:u-.5,z1:u+.5},devant:[c,u],dir:[cote,0]};
 Object.assign(s,{axe,cote,lits,type:type||(lits>2?'grande':'chambre'),i:M.salles.length,cx:(s.x0+s.x1)/2,cz:(s.z0+s.z1)/2,fond:q});
 const [dx,dz]=s.dir, tx=-dz, tz=dx; // tx,tz : le long du mur de la porte
 s.litsP=[...Array(lits)].map((_,k)=>{ const o=(k-(lits-1)/2)*1.4, d=q-cote*1.12; return axe==='x'?{x:u+o,z:d}:{x:d,z:u+o}; });
 const off=[-1.05,1.05,-1.75,1.75,0], prof=[.65,.65,.65,.65,1.55];
 s.tours=[...Array(fente(s))].map((_,k)=>({x:s.porte.x+dx*prof[k]+tx*off[k],z:s.porte.z+dz*prof[k]+tz*off[k]}));
 s.piege={x:s.porte.x-dx*.95,z:s.porte.z-dz*.95}; s.front={x:s.porte.x-dx*1.05,z:s.porte.z-dz*1.05};
 const tb=s.litsP[0]; s.table={x:tb.x+tx*.85+dx*.55,z:tb.z+tz*.85+dz*.55};
 M.salles.push(s); return s; }
function carteInternat(){ const M=carteVide('L’Internat',0,'lit'); couloir(M,'x',0,-27,27);
 const N=[1,1,2,1,1,3,1,2,1,1], Sd=[1,2,1,1,2,1,1,1,3,1];
 for(let k=0;k<10;k++){ const u=-22.4+k*5; salle(M,'x',0,u,1,N[k],k===6?'secrete':0); salle(M,'x',0,u,-1,Sd[k]); }
 M.zones.push({x0:-33,x1:-26.8,z0:-4,z1:4,t:'hall'},{x0:26.8,x1:33,z0:-4,z1:4,t:'antre'}); M.spawn={x:-30,z:0}; M.antre={x:31,z:0};
 M.liens.push([-30,0,-27,0],[31,0,27,0]); M.lampes.push([-30,-2],[-30,2]);
 M.deco.push(['armoire',-32.5,3,PI/2],['chaise',-31.8,-3.2,.4],['poupee',-26.4,1.4,2.6],['chaise',12,-1.2,2.2],['fauteuil',-6,1.25,PI],['miroir',32.7,0,-PI/2],['poupee',31.6,3.2,-2.4],['chaise',29,-3.4,1]); return M; }
function carteHopital(){ const M=carteVide('L’Hôpital',2,'lit_hopital'); couloir(M,'x',0,-25,25); couloir(M,'z',0,-25,22);
 [6.8,11.8,16.8,21.8].forEach((u,k)=>{ salle(M,'x',0,u,1,k===1?2:1); salle(M,'x',0,u,-1,k===2?2:1); salle(M,'x',0,-u,1,k===3?1:1,k===3?'secrete':0); salle(M,'x',0,-u,-1,k===0?2:1); });
 [9.2,14.2,19.2].forEach((u,k)=>{ salle(M,'z',0,u,1,k===2?3:1); salle(M,'z',0,u,-1,1); salle(M,'z',0,-u,1,k===1?2:1); salle(M,'z',0,-u,-1,1); });
 M.zones.push({x0:-4,x1:4,z0:-31,z1:-24.8,t:'antre'}); M.spawn={x:0,z:0}; M.antre={x:0,z:-28.5}; M.liens.push([0,-28.5,0,-25]); M.lampes.push([0,-28]);
 M.deco.push(['fauteuil',3,1.1,PI],['fauteuil',-24,-1.1,0],['chaise',1.2,15,-PI/2],['poupee',-1.3,-20,1],['fauteuil',22,1.2,PI],['miroir',0,-30.7,0],['lit_hopital',-2.6,-27.5,0.2],['chaise',2.5,-26,2]); return M; }
function carteChalet(){ const M=carteVide('Le Chalet',1,'lit'); couloir(M,'x',12,-13.6,13.6); couloir(M,'x',-12,-13.6,13.6); couloir(M,'z',12,-10.4,10.4); couloir(M,'z',-12,-10.4,10.4);
 [-9.6,-4.8,0,4.8,9.6].forEach((u,k)=>{ salle(M,'x',12,u,1,k===2?3:1); salle(M,'x',-12,u,-1,k===1?2:1,k===4?'secrete':0); salle(M,'z',12,u,1,k===3?2:1); salle(M,'z',-12,u,-1,k===0?2:1); });
 M.zones.push({x0:-7,x1:7,z0:-7,z1:7,t:'hall'},{x0:6.8,x1:10.6,z0:-1.6,z1:1.6,t:'c'},{x0:-10.6,x1:-6.8,z0:-1.6,z1:1.6,t:'c'},{x0:-1.6,x1:1.6,z0:6.8,z1:10.6,t:'c'},{x0:-1.6,x1:1.6,z0:-10.6,z1:-6.8,t:'c'},{x0:12.4,x1:19,z0:12.4,z1:19,t:'antre'});
 M.spawn={x:0,z:0}; M.antre={x:16,z:16}; M.liens.push([0,0,12,0],[0,0,-12,0],[0,0,0,12],[0,0,0,-12],[16,16,12,12]); M.lampes.push([-3.5,-3.5],[3.5,-3.5],[-3.5,3.5],[3.5,3.5],[16,16]);
 M.deco.push(['fauteuil',-5,-5,.8],['fauteuil',5,-5,-.8],['chaise',-5.5,4.5,2.4],['armoire',6.4,5,-PI/2],['poupee',0,6.4,PI],['miroir',18.6,16,-PI/2],['poupee',13.3,17.5,-1]); return M; }
const CARTES=[['L’Internat','Un long couloir, des chambres de chaque côté',carteInternat],['L’Hôpital','Deux couloirs en croix, une morgue au bout',carteHopital],['Le Chalet','Un couloir en carré autour du grand salon',carteChalet]];
const cache={};
function carte(i){ if(cache[i]) return cache[i]; const M=CARTES[i][2](); grille(M); graphe(M); return cache[i]=M; }

/* La grille : 0 mur, 1 couloir, 2 antre, 10+i bande de porte de la salle i, 500+i intérieur de la salle i */
function grille(M){ let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9; const tous=[...M.cou,...M.zones,...M.salles]; for(const r of tous){ x0=Math.min(x0,r.x0); z0=Math.min(z0,r.z0); x1=Math.max(x1,r.x1); z1=Math.max(z1,r.z1); }
 x0=Math.floor(x0)-1; z0=Math.floor(z0)-1; x1=Math.ceil(x1)+1; z1=Math.ceil(z1)+1; const w=Math.round((x1-x0)/CELL), h=Math.round((z1-z0)/CELL), d=new Int16Array(w*h);
 const fill=(r,v)=>{ const i0=Math.round((r.x0-x0)/CELL), i1=Math.round((r.x1-x0)/CELL), k0=Math.round((r.z0-z0)/CELL), k1=Math.round((r.z1-z0)/CELL); for(let k=Math.max(0,k0);k<Math.min(h,k1);k++) for(let i=Math.max(0,i0);i<Math.min(w,i1);i++) d[k*w+i]=v; };
 M.cou.forEach(r=>fill(r,1)); M.zones.forEach(r=>fill(r,r.t==='antre'?2:1)); M.salles.forEach(s=>{ fill(s,500+s.i); fill(s.bande,10+s.i); });
 M.g={x0,z0,x1,z1,w,h,d}; }
const cel=(M,x,z)=>{ const G=M.g, i=Math.floor((x-G.x0)/CELL), k=Math.floor((z-G.z0)/CELL); return i<0||k<0||i>=G.w||k>=G.h?0:G.d[k*G.w+i]; };
const AUTOUR=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]];
function passe(M,x,z,r,porteOk){ for(const [a,b] of AUTOUR){ const v=cel(M,x+a*r,z+b*r); if(!v) return false; if(v>=10&&v<500&&!porteOk(v-10)) return false; } return true; }

/* Le graphe des couloirs, pour que les monstres et les bots trouvent leur chemin */
function graphe(M){ const N=[], cle={}, adj=[]; const noeud=(x,z)=>{ const k=Math.round(x*5)+','+Math.round(z*5); if(cle[k]===undefined){ cle[k]=N.length; N.push([x,z]); adj.push([]); } return cle[k]; };
 const lien=(a,b)=>{ if(a===b) return; const d=H(N[a][0]-N[b][0],N[a][1]-N[b][1]); adj[a].push([b,d]); adj[b].push([a,d]); };
 const pts=M.cou.map(c=>[c.a0,c.a1]);
 M.cou.forEach((A,i)=>M.cou.forEach((B,j)=>{ if(A.axe!=='x'||B.axe!=='z') return; if(B.c>=A.a0-.1&&B.c<=A.a1+.1&&A.c>=B.a0-.1&&A.c<=B.a1+.1){ pts[i].push(borne(B.c,A.a0,A.a1)); pts[j].push(borne(A.c,B.a0,B.a1)); } }));
 const surCouloir=(x,z)=>M.cou.findIndex(c=>c.axe==='x'?Math.abs(z-c.c)<.3&&x>=c.a0-.1&&x<=c.a1+.1:Math.abs(x-c.c)<.3&&z>=c.a0-.1&&z<=c.a1+.1);
 M.salles.forEach(s=>{ const i=surCouloir(...s.devant); if(i>=0) pts[i].push(M.cou[i].axe==='x'?s.devant[0]:s.devant[1]); });
 M.liens.forEach(l=>[[l[0],l[1]],[l[2],l[3]]].forEach(([x,z])=>{ const i=surCouloir(x,z); if(i>=0) pts[i].push(M.cou[i].axe==='x'?x:z); }));
 M.cou.forEach((c,i)=>{ const u=[...new Set(pts[i].map(v=>Math.round(v*100)/100))].sort((a,b)=>a-b); for(let k=0;k<u.length;k++){ const n=noeud(c.axe==='x'?u[k]:c.c,c.axe==='x'?c.c:u[k]); if(k) lien(noeud(c.axe==='x'?u[k-1]:c.c,c.axe==='x'?c.c:u[k-1]),n); } });
 M.liens.forEach(l=>lien(noeud(l[0],l[1]),noeud(l[2],l[3])));
 M.salles.forEach(s=>{ s.nd=noeud(...s.devant); });
 M.N=N; M.adj=adj; M.ndAntre=noeud(M.antre.x,M.antre.z); }
function proche(M,x,z){ let b=0,d=1e9; M.N.forEach(([a,c],i)=>{ const e=H(a-x,c-z); if(e<d){ d=e; b=i; } }); return b; }
function dijkstra(M,a,b){ const n=M.N.length, d=new Float64Array(n).fill(1e9), p=new Int32Array(n).fill(-1), vu=new Uint8Array(n); d[a]=0;
 for(;;){ let u=-1,m=1e9; for(let i=0;i<n;i++) if(!vu[i]&&d[i]<m){ m=d[i]; u=i; } if(u<0||u===b) break; vu[u]=1; for(const [v,w] of M.adj[u]) if(d[u]+w<d[v]){ d[v]=d[u]+w; p[v]=u; } }
 const l=[]; for(let u=b;u>=0;u=p[u]) l.unshift(u); return l[0]===a?l:[a,b]; }
/* Départ ou arrivée dans une salle : on passe par sa porte */
function bout(M,x,z){ const v=cel(M,x,z); if(v>=500){ const s=M.salles[v-500]; return {nd:s.nd,via:[[s.porte.x,s.porte.z]]}; } if(v>=10&&v<500){ const s=M.salles[v-10]; return {nd:s.nd,via:[]}; } return {nd:proche(M,x,z),via:[]}; }
function chemin(M,x,z,tx,tz){ const A=bout(M,x,z), B=bout(M,tx,tz), l=dijkstra(M,A.nd,B.nd).map(i=>M.N[i].slice());
 if(l.length>1&&!A.via.length){ const [a,b]=[l[0],l[1]]; if(H(b[0]-x,b[1]-z)<H(b[0]-a[0],b[1]-a[1])) l.shift(); }
 return [...A.via,...l,...B.via.reverse(),[tx,tz]]; }

/* ---------- Le monde (chez l'hôte) ---------- */
let W=null;
const estBot=id=>id.startsWith('b:')||!!S?.j[id]?.bot;
function ev(W,type,a,b){ W.ev.push([W.evn++,W.t,type,a??0,b??0]); if(W.ev.length>40) W.ev.shift(); }
function nouveauMonstre(M,ty,D,lv=1){ const pv=pvBase(ty,D,lv); return {ty,x:M.antre.x,z:M.antre.z,a:PI,et:0,pv,pmax:pv,lv,tlv:0,ch:[],ci:-1,cj:null,tc:0,tsp:8,lent:0,etd:0,rire:0}; }
function creerMonde(e){ const M=carte(e.c), D=DIFS[e.d];
 const w={t:0,ph:0,tc:D.cf,tn:D.nuit,c:e.c,d:e.d,mo:e.mo,j:{},ids:e.ids.slice(),r:[],m:[],pk:[],ev:[],evn:1,fini:null,coup:D.coupure?D.coupure:0,deux:0,tmort:0};
 e.ids.forEach((id,k)=>{ const a=k/e.ids.length*6.283, p=e.p[id]??0, bot=estBot(id), sk=borne(D.bot+alea(-.12,.08),.05,1);
  w.j[id]={id,p,bot,x:M.spawn.x+Math.cos(a)*1.6,z:M.spawn.z+Math.sin(a)*1.6,a:a+PI,room:-1,lit:-1,viv:1,or:0,inv:p===6?'f':'',hant:0,sk,reac:alea(.2,.4+2.6*(1-sk)),dec:0,cible:null,ch:null}; });
 M.salles.forEach(s=>w.r.push({ferme:0,casse:0,pl:0,pv:PORTE[0],pmax:PORTE[0],tours:Array(fente(s)).fill(0),piege:0,veil:0,ll:Array(s.lits).fill(0),occ:Array(s.lits).fill(null),coupe:0,cri:0,rep:0,vu:s.type!=='secrete'?1:0}));
 w.m.push(nouveauMonstre(M,e.mo,D));
 const n=9+Math.ceil(e.ids.length/2), lettres='skrfoooskro'; let essais=0;
 while(w.pk.length<n&&essais++<400){ const c=M.cou[hasard(M.cou.length)], u=alea(c.a0+1,c.a1-1), x=c.axe==='x'?u:c.c+alea(-1,1), z=c.axe==='x'?c.c+alea(-1,1):u;
  if(H(x-M.spawn.x,z-M.spawn.z)<6||H(x-M.antre.x,z-M.antre.z)<9||w.pk.some(p=>H(p.x-x,p.z-z)<3)) continue; w.pk.push({i:w.pk.length,x,z,o:lettres[hasard(lettres.length)]}); }
 return w; }
const occupee=r=>r.occ.some(id=>id&&W.j[id]?.viv);
const perkSalle=(r,p)=>r.occ.some(id=>id&&W.j[id]?.viv&&W.j[id].p===p);
function puissance(i,M){ const r=W.r[i]; if(r.casse) return 0; let p=r.tours.reduce((a,l)=>a+(l?TOUR[l-1]:0),0); if(perkSalle(r,4)) p*=1.12; if(r.coupe>W.t&&!perkSalle(r,6)) p=0; if(r.cri>W.t) p=0; return p*(1+.15*r.veil); }

function choisirCible(M,m,sauf=-1){ const D=DIFS[W.d], ok=W.r.map((r,i)=>i).filter(i=>i!==sauf&&!W.r[i].casse&&W.r[i].ferme&&occupee(W.r[i]));
 if(!ok.length){ m.ci=-1; m.et=3; m.ch=chemin(M,m.x,m.z,M.antre.x,M.antre.z); return; }
 const autres=W.m.filter(o=>o!==m).map(o=>o.ci), force=i=>W.r[i].pv+puissance(i,M)*25+W.r[i].piege*300+(autres.includes(i)?2500:0);
 let ci; if(Math.random()<D.vise){ ci=ok.reduce((a,b)=>force(b)<force(a)?b:a); } else ci=ok[hasard(ok.length)];
 m.ci=ci; m.et=1; const s=M.salles[ci]; m.ch=chemin(M,m.x,m.z,s.front.x,s.front.z); m.tc=W.t+6+(1-D.vise)*10; }
function suivre(o,v,dt){ let d=v*dt; while(o.ch.length&&d>0){ const [x,z]=o.ch[0], dx=x-o.x, dz=z-o.z, l=H(dx,dz); if(l>.01) o.a=Math.atan2(dx,dz); if(l<=d){ o.x=x; o.z=z; d-=l; o.ch.shift(); } else { o.x+=dx/l*d; o.z+=dz/l*d; d=0; } } return !o.ch.length; }
function tuer(j){ if(!j.viv) return; j.viv=0; j.tmort=W.t; ev(W,'mort',W.ids.indexOf(j.id)); }
function majMonstre(M,m,dt){ const D=DIFS[W.d], T=MONSTRES[m.ty]; if(W.ph<1) return;
 m.tlv+=dt; if(m.tlv>=D.lv){ m.tlv-=D.lv; const f=pvBase(m.ty,D,m.lv+1)/pvBase(m.ty,D,m.lv); m.lv++; m.pmax*=f; m.pv*=f; ev(W,'lv',m.ty,m.lv); }
 if(m.etd>W.t) return;
 const v=T.v*(1+.03*(m.lv-1))*(m.lent>W.t?.5:1);
 if(m.et===0){ if(W.t-W.tc>=D.sortie){ ev(W,'sortie',m.ty); choisirCible(M,m); } return; }
 if(m.et!==3&&m.et!==4&&m.et!==6){ let proie=null, dp=1e9; for(const id of W.ids){ const j=W.j[id]; if(!j.viv||j.room>=0) continue; const d=H(j.x-m.x,j.z-m.z); if(d<dp){ dp=d; proie=j; } }
  if(proie){ if(m.et!==5||m.cj!==proie.id||W.t>m.tc){ m.et=5; m.cj=proie.id; m.ch=chemin(M,m.x,m.z,proie.x,proie.z); m.tc=W.t+.8; } } else if(m.et===5) choisirCible(M,m); }
 if(m.et===5){ const p=W.j[m.cj]; if(!p||!p.viv||p.room>=0){ choisirCible(M,m); return; } const d=H(p.x-m.x,p.z-m.z);
  if(d<3.5&&cel(M,m.x,m.z)===cel(M,p.x,p.z)){ m.ch=[[p.x,p.z]]; } suivre(m,v*1.08,dt); if(d<1.1){ tuer(p); choisirCible(M,m); } return; }
 if(m.et===1){ const r=W.r[m.ci]; if(!r||r.casse||!occupee(r)){ choisirCible(M,m); return; } if(suivre(m,v,dt)){ m.et=2; const s=M.salles[m.ci]; m.a=Math.atan2(s.dir[0],s.dir[1]); m.tsp=Math.min(m.tsp,6); } return; }
 if(m.et===2){ const r=W.r[m.ci], s=M.salles[m.ci]; if(!r||r.casse||!occupee(r)){ choisirCible(M,m); return; }
  let d=dps(m,D)*[1,.75,.6][m.ty===2?0:r.piege]; r.pv-=d*dt; if(r.piege===2&&m.ty!==2) m.pv-=15*dt;
  m.tsp-=dt; if(m.ty===0&&m.tsp<=0){ r.cri=W.t+3.5; m.tsp=22; ev(W,'cri',m.ci); }
  if(m.ty===1&&!m.rire&&m.pv<m.pmax*.5){ m.rire=1; m.pv+=m.pmax*.15; ev(W,'rire',m.ci); }
  if(r.pv<=0){ r.pv=0; r.casse=1; ev(W,'casse',m.ci); m.et=6; m.ch=[[s.porte.x,s.porte.z],[s.cx,s.cz]]; m.tlv+=D.lv*.35; return; }
  if(m.pv<m.pmax*.3){ m.et=3; m.dern=m.ci; m.ci=-1; m.ch=chemin(M,m.x,m.z,M.antre.x,M.antre.z); ev(W,'fuite',m.ty); return; }
  if(W.t>m.tc){ m.tc=W.t+8; const old=m.ci; if(Math.random()<D.vise*.5){ choisirCible(M,m); if(m.ci===old){ m.et=2; m.ch=[]; } } }
  return; }
 if(m.et===6){ if(suivre(m,v*.8,dt)){ const r=W.r[m.ci]; r.occ.forEach(id=>id&&tuer(W.j[id])); choisirCible(M,m); } return; }
 if(m.et===3){ if(suivre(m,v*1.1,dt)) m.et=4; return; }
 if(m.et===4){ m.pv=Math.min(m.pmax,m.pv+m.pmax*D.soin*dt); if(m.pv>=m.pmax*.97){ m.rire=0; choisirCible(M,m); } } }

function entrer(M,j,i){ const r=W.r[i], s=M.salles[i]; if(!r||!j.viv||j.room>=0||r.ferme||r.casse) return false; const k=r.occ.indexOf(null); if(k<0) return false;
 r.occ[k]=j.id; j.room=i; j.lit=k; const b=s.litsP[k]; j.x=b.x; j.z=b.z; j.ch=null; if(!r.occ.includes(null)||W.ph>=1) r.ferme=1; if(!r.vu){ r.vu=1; ev(W,'secret',i); } ev(W,'entre',W.ids.indexOf(j.id),i); return true; }
const prix=(j,c)=>Math.ceil(c*(j.p===1?.9:1));
function acheter(M,j,q,sl){ if(!j.viv||j.room<0) return; const r=W.r[j.room]; if(r.casse) return; const payer=c=>{ c=prix(j,c); if(j.or<c) return false; j.or-=c; return true; };
 if(q==='lit'){ const l=r.ll[j.lit]; if(l<5&&payer(LITC[l])) r.ll[j.lit]++; }
 else if(q==='porte'){ if(r.pl<5&&payer(PORTEC[r.pl])){ const old=r.pmax; r.pl++; r.pmax=PORTE[r.pl]*(perkSalle(r,0)?1.15:1); r.pv+=r.pmax-old; } }
 else if(q==='rep'){ if(r.rep<=W.t&&r.pv<r.pmax&&payer(20+15*r.pl)){ r.pv=Math.min(r.pmax,r.pv+r.pmax*(j.p===3?1:.5)); r.rep=W.t+15; } }
 else if(q==='tour'){ const l=r.tours[sl]; if(l!==undefined&&l<5&&payer(TOURC[l])) r.tours[sl]++; }
 else if(q==='piege'){ if(r.piege<2&&payer(PIEGEC[r.piege])) r.piege++; }
 else if(q==='veil'){ if(r.veil<2&&payer(VEILC[r.veil])) r.veil++; }
 else if(OBJ[q]&&j.inv.length<3&&payer(OBJ[q][2])) j.inv+=q;
 ev(W,'achat',W.ids.indexOf(j.id)); }
function utiliser(M,j,o){ if(!j.viv||j.room<0||!j.inv.includes(o)) return; const r=W.r[j.room], ici=W.m.filter(m=>m.ci===j.room&&(m.et===1||m.et===2)); let ok=false;
 if(o==='s'){ for(const m of ici) if(m.et===2){ m.etd=W.t+(j.p===7?8:4); ok=true; } if(ok) ev(W,'sel',j.room); }
 else if(o==='k'){ r.pv=Math.min(r.pmax,r.pv+r.pmax*(j.p===3?.6:.4)); ok=true; }
 else if(o==='r'){ for(const m of ici){ choisirCible(M,m,j.room); ok=true; } if(ok) ev(W,'radio',j.room); }
 else if(o==='f'){ if(r.coupe>W.t){ r.coupe=0; ok=true; } }
 if(ok) j.inv=j.inv.replace(o,''); }
function hanter(j){ if(j.viv||W.t<j.hant||W.ph!==1) return; for(const m of W.m) m.lent=W.t+3; j.hant=W.t+(j.p===7?10:20); ev(W,'hant',W.ids.indexOf(j.id)); }

/* ---------- Les bots ---------- */
function libreBot(i,j){ const r=W.r[i]; return r&&!r.ferme&&!r.casse&&(r.vu||j.sk>.75)&&r.occ.includes(null); }
function choisirChambre(M,j){ let best=null,bs=1e9; M.salles.forEach((s,i)=>{ if(!libreBot(i,j)) return; const d=H(s.devant[0]-j.x,s.devant[1]-j.z)*1.25, loin=H(s.cx-M.antre.x,s.cz-M.antre.z);
  const sc=d-loin*.35*j.sk-(W.r[i].vu?0:6*j.sk)+alea(0,1)*(1-j.sk)*22+(s.lits>1&&j.sk<.5?-3:0); if(sc<bs){ bs=sc; best=i; } }); return best; }
function majBot(M,j,dt){ if(!j.viv){ if(W.ph===1&&W.t>=j.hant&&Math.random()<dt*.12*(.3+j.sk)) hanter(j); return; }
 if(j.room<0){ if(W.t<j.reac||W.ph>=2) return;
  if(j.cible===null||!libreBot(j.cible,j)){ j.cible=choisirChambre(M,j); j.ch=null; if(j.cible===null) return; }
  if(!j.ch){ const s=M.salles[j.cible]; j.ch=chemin(M,j.x,j.z,s.devant[0],s.devant[1]); j.ch.push([s.porte.x,s.porte.z],[s.cx,s.cz]);
   if(j.sk>.45&&W.ph===0&&W.tc-W.t>14){ const pk=W.pk.find(p=>H(p.x-j.x,p.z-j.z)<5); if(pk) j.ch.unshift([pk.x,pk.z]); } }
  const fin=suivre(j,VIT*(j.p===2?1.15:1)*(.8+.2*j.sk),dt); const v=cel(M,j.x,j.z); if(v===500+j.cible||fin){ if(!entrer(M,j,j.cible)){ j.cible=null; j.ch=null; } } return; }
 if(W.t<j.dec) return; j.dec=W.t+(2.5-2.1*j.sk)*alea(.7,1.3); if(Math.random()>.3+.7*j.sk) return;
 const r=W.r[j.room], D=DIFS[W.d], m0=W.m.find(m=>m.ci===j.room&&(m.et===1||m.et===2)), frappe=m0?.et===2, sante=r.pv/r.pmax, mref=W.m[0], md=mref?dps(mref,D):DPS0;
 if(frappe&&sante<.3&&j.inv.includes('k')) return utiliser(M,j,'k');
 if(frappe&&sante<.18&&j.inv.includes('s')) return utiliser(M,j,'s');
 if(frappe&&sante<.25&&j.sk>.6&&j.inv.includes('r')) return utiliser(M,j,'r');
 if(r.coupe>W.t&&m0&&j.inv.includes('f')) return utiliser(M,j,'f');
 if(m0&&sante<.55&&r.rep<=W.t&&j.or>=prix(j,20+15*r.pl)) return acheter(M,j,'rep');
 const ok=c=>j.or>=prix(j,c), opts=[];
 const tn=Math.max(0,W.t-W.tc), lvVoulu=Math.min(5,1+Math.floor(tn/(45-20*j.sk)));
 if(r.pl<5&&ok(PORTEC[r.pl])&&(r.pmax<md*(m0?28:20)||r.pl<1)) opts.push(['porte',0,m0?9:6]);
 if(r.ll[j.lit]<5&&ok(LITC[r.ll[j.lit]])&&(r.ll[j.lit]<lvVoulu||!m0)) opts.push(['lit',0,m0?2:7]);
 const pt=r.tours.reduce((a,l)=>a+(l?TOUR[l-1]:0),0); let sl=r.tours.indexOf(0); if(sl<0){ sl=r.tours.indexOf(Math.min(...r.tours)); }
 if(r.tours[sl]<5&&ok(TOURC[r.tours[sl]])&&pt<(mref?mref.pmax:PV0)/55) opts.push(['tour',sl,m0?7:4]);
 if(r.piege<2&&ok(PIEGEC[r.piege])&&r.pl>=2) opts.push(['piege',0,3]); if(r.veil<2&&ok(VEILC[r.veil])&&pt>40) opts.push(['veil',0,3]);
 if(j.sk>.5&&j.inv.length<2&&!j.inv.includes('k')&&ok(OBJ.k[2]*2.5)) opts.push(['k',0,2]); if(j.sk>.7&&j.inv.length<3&&!j.inv.includes('s')&&ok(OBJ.s[2]*3)) opts.push(['s',0,1.5]);
 if(!opts.length){ if(r.pl<5&&ok(PORTEC[r.pl])) opts.push(['porte',0,1]); else if(r.tours[sl]<5&&ok(TOURC[r.tours[sl]])) opts.push(['tour',sl,1]); else if(r.ll[j.lit]<5&&ok(LITC[r.ll[j.lit]])) opts.push(['lit',0,1]); }
 if(!opts.length) return; const pick=Math.random()<j.sk?opts.reduce((a,b)=>b[2]>a[2]?b:a):opts[hasard(opts.length)]; acheter(M,j,pick[0],pick[1]); }

/* ---------- Un pas du monde ---------- */
function avancer(dt){ const M=carte(W.c), D=DIFS[W.d]; if(W.fini) return; W.t+=dt;
 if(W.ph===0&&W.t>=W.tc){ W.ph=1; W.r.forEach(r=>{ if(r.occ.some(Boolean)) r.ferme=1; }); ev(W,'nuit'); if(D.coupure) W.coup=W.t+D.coupure*alea(.7,1.1); }
 for(const id of W.ids){ const j=W.j[id]; if(j.bot) majBot(M,j,dt); if(j.viv&&j.room<0) for(const p of W.pk) if(H(p.x-j.x,p.z-j.z)<.9){ if(p.o==='o'){ j.or+=60; } else if(j.inv.length<3) j.inv+=p.o; else continue; W.pk=W.pk.filter(q=>q!==p); ev(W,'pk',W.ids.indexOf(id),'skrfo'.indexOf(p.o)); break; }
  if(j.viv&&j.room<0&&W.ph<2){ const v=cel(M,j.x,j.z); if(v>=10&&v<500&&!W.r[v-10].vu){ W.r[v-10].vu=1; ev(W,'secret',v-10); } } }
 for(const s of M.salles){ const r=W.r[s.i]; if(!r.vu&&W.ids.some(id=>W.j[id].viv&&W.j[id].room<0&&H(W.j[id].x-s.porte.x,W.j[id].z-s.porte.z)<1.6)){ r.vu=1; ev(W,'secret',s.i); } }
 for(const id of W.ids){ const j=W.j[id]; if(!j.viv||j.room<0) continue; const r=W.r[j.room], s=M.salles[j.room]; j.or+=LIT[r.ll[j.lit]]*(j.p===5?1.12:1)*(s.type==='secrete'?1.5:1)*dt; }
 if(W.ph===1){ const tn=W.t-W.tc;
  for(const m of [...W.m]) majMonstre(M,m,dt);
  /* Les tourelles tirent sur le monstre qui frappe à LEUR porte (ou qui s'enfuit de chez elles) ; les voisins proches aident à 30 % */
  W.r.forEach((r,i)=>{ if(r.casse) return; const p=puissance(i,M); if(!p) return; const s=M.salles[i]; for(const m of W.m){ const d=H(m.x-s.porte.x,m.z-s.porte.z);
   if(m.et===2&&m.ci===i||m.et===3&&m.dern===i&&d<PORTEE) m.pv-=p*dt; else if(m.et===2&&d<5.6) m.pv-=p*.3*dt; } });
  const morts=W.m.filter(m=>m.pv<=0); if(morts.length){ morts.forEach(m=>ev(W,'tue',m.ty)); W.m=W.m.filter(m=>m.pv>0); if(!W.m.length){ W.fini='tue'; return; } }
  if(D.coupure&&W.t>=W.coup){ W.coup=W.t+D.coupure*alea(.8,1.2); const l=W.r.map((r,i)=>i).filter(i=>occupee(W.r[i])&&!W.r[i].casse); for(const i of l) if(Math.random()<.55) W.r[i].coupe=W.t+7; ev(W,'coupure'); }
  if(D.deux&&!W.deux&&tn>=D.deux){ W.deux=1; const ty=(W.mo+1+hasard(2))%3, m=nouveauMonstre(M,ty,D,W.m[0]?.lv||1); W.m.push(m); ev(W,'deux',ty); }
  if(tn>=W.tn){ W.fini='aube'; return; }
  const hum=W.ids.filter(id=>!W.j[id].bot); if(hum.length&&hum.every(id=>!W.j[id].viv)){ if(!W.tmort) W.tmort=W.t; if(W.t-W.tmort>3.5) W.fini='mort'; } } }

/* ---------- Ce que l'hôte envoie ---------- */
const r10=v=>Math.round(v*10);
function paquet(){ return {t:r10(W.t),ph:W.ph,f:W.fini?FINS.indexOf(W.fini):-1,tc:W.tc,tn:W.tn,
 j:W.ids.map(id=>{ const j=W.j[id]; return [r10(j.x),r10(j.z),Math.round(j.a*100),j.room,j.lit,j.viv,Math.floor(j.or),j.inv,Math.max(0,Math.ceil(j.hant-W.t))]; }),
 m:W.m.map(m=>[m.ty,r10(m.x),r10(m.z),Math.round(m.a*100),m.etd>W.t?7:m.et,Math.round(m.pv),Math.round(m.pmax),m.lv,m.ci,m.lent>W.t?1:0]),
 r:W.r.map(r=>[(r.ferme?1:0)|(r.casse?2:0)|(r.vu?4:0)|(r.coupe>W.t?8:0)|(r.cri>W.t?16:0),r.pl,Math.round(r.pv),Math.round(r.pmax),r.tours.join(''),r.piege,r.veil,r.ll.join(''),r.occ.map(o=>o===null?-1:W.ids.indexOf(o)),Math.max(0,Math.ceil(r.rep-W.t))]),
 pk:W.pk.map(p=>[p.i,r10(p.x),r10(p.z),p.o]),ev:W.ev.filter(e=>e[1]>W.t-4).map(e=>[e[0],e[2],e[3],e[4]]),mo:W.mo,d:W.d,c:W.c}; }
/* Je deviens l'hôte en pleine partie : je reconstruis le monde à partir du dernier paquet reçu */
function reprendre(e,h){ const M=carte(e.c), D=DIFS[e.d]; W=creerMonde(e); W.t=h.t/10; W.ph=h.ph; W.evn=(h.ev.at(-1)?.[0]||0)+1000; W.coup=W.t+(D.coupure||0); W.deux=h.m.length>1?1:0;
 h.j.forEach((q,k)=>{ const j=W.j[W.ids[k]]; if(!j) return; Object.assign(j,{x:q[0]/10,z:q[1]/10,a:q[2]/100,room:q[3],lit:q[4],viv:q[5],or:q[6],inv:q[7],hant:W.t+q[8]}); });
 W.m=h.m.map(q=>({...nouveauMonstre(M,q[0],D,q[7]),x:q[1]/10,z:q[2]/10,a:q[3]/100,et:q[4]===7?2:q[4],pv:q[5],pmax:q[6],ci:q[8]}));
 W.m.forEach(m=>{ if(m.et===1||m.et===2){ const s=M.salles[m.ci]; if(s) m.ch=chemin(M,m.x,m.z,s.front.x,s.front.z); else choisirCible(M,m); } else if(m.et===3) m.ch=chemin(M,m.x,m.z,M.antre.x,M.antre.z); else if(m.et===5||m.et===6) choisirCible(M,m); });
 h.r.forEach((q,i)=>{ const r=W.r[i]; Object.assign(r,{ferme:q[0]&1,casse:(q[0]>>1)&1,vu:(q[0]>>2)&1,coupe:q[0]&8?W.t+3:0,cri:0,pl:q[1],pv:q[2],pmax:q[3],tours:[...q[4]].map(Number),piege:q[5],veil:q[6],ll:[...q[7]].map(Number),occ:q[8].map(k=>k<0?null:W.ids[k]),rep:W.t+q[9]}); });
 W.pk=h.pk.map(q=>({i:q[0],x:q[1]/10,z:q[2]/10,o:q[3]})); }

/* ---------- Côté joueur : ce que je vois ---------- */
let V=null; // V = {cle, h (dernier paquet), recu, moi:{x,z,a,vx,vz}, vus:Set d'événements, ...}
function preparerV(e){ const cle=e.seed; if(V?.cle===cle) return V; V={cle,h:null,recu:0,moi:null,vus:new Set(),env:0,dem:{},yaw:0,vue:'chambre',suivi:0,peur:0,msg:[],ui:'',hh:'',mort:0}; return V; }
const monIndex=()=>S.e.ids?S.e.ids.indexOf(moi):-1;
function decoder(h){ const M=carte(h.c), ids=S.e.ids;
 return {t:h.t/10,ph:h.ph,f:h.f,tc:h.tc,tn:h.tn,M,
  j:h.j.map((q,k)=>({id:ids[k],k,x:q[0]/10,z:q[1]/10,a:q[2]/100,room:q[3],lit:q[4],viv:q[5],or:q[6],inv:q[7],hant:q[8],p:S.e.p[ids[k]]??0,bot:estBot(ids[k]||'b:')})),
  m:h.m.map(q=>({ty:q[0],x:q[1]/10,z:q[2]/10,a:q[3]/100,et:q[4],pv:q[5],pmax:q[6],lv:q[7],ci:q[8],lent:q[9]})),
  r:h.r.map(q=>({ferme:q[0]&1,casse:(q[0]>>1)&1,vu:(q[0]>>2)&1,coupe:(q[0]>>3)&1,cri:(q[0]>>4)&1,pl:q[1],pv:q[2],pmax:q[3],tours:[...q[4]].map(Number),piege:q[5],veil:q[6],ll:[...q[7]].map(Number),occ:q[8],rep:q[9]})),
  pk:h.pk.map(q=>({i:q[0],x:q[1]/10,z:q[2]/10,o:q[3]})),ev:h.ev}; }
function appliquer(h){ if(!V) return; V.h=h; V.recu=performance.now(); V.d=decoder(h); const k=monIndex(), q=V.d.j[k];
 if(q){ if(!V.moi||q.room>=0||!q.viv) V.moi={x:q.x,z:q.z,a:q.a,vx:0,vz:0,room:q.room}; else if(V.moi.room>=0&&q.room<0) Object.assign(V.moi,{x:q.x,z:q.z,room:-1}); }
 for(const e of V.d.ev) if(!V.vus.has(e[0])){ V.vus.add(e[0]); evenement(e); } }
function recevoirCF(m){ if(!V||m.p!==S.pas) return; if(m.h&&m.de===S.hote&&!estHote()){ if(m.n<=(V.hn||0)&&V.hd===m.de) return; V.hn=m.n; V.hd=m.de; appliquer(m.h); }
 if(estHote()&&W&&Array.isArray(m.e)&&m.e.length>=3&&m.e.every(Number.isFinite)){ const j=W.j[m.de]; if(j&&!j.bot&&j.viv&&j.room<0&&W.ph<2&&!W.fini){ const M=carte(W.c); if(cel(M,m.e[0],m.e[1])){ j.x=m.e[0]; j.z=m.e[1]; j.a=m.e[2]; } } } }
{ const av=recevoirTR; recevoirTR=m=>S?.jeu===K?recevoirCF(m):av(m); }

/* Les messages au centre de l'écran */
function dire(t,c='#fff',d=3200){ if(!V) return; V.msg.push({t,c,f:performance.now()+d}); if(V.msg.length>3) V.msg.shift(); }
function evenement(e){ const [id,ty,a,b]=e, d=V.d, M=d.M, k=monIndex(), moiJ=d.j[k], maSalle=moiJ?.room??-1, nomJ=i=>S.e.noms[S.e.ids[i]]||'?', MO=i=>MONSTRES[i]?.n||'Le monstre';
 const loin=(x,z)=>{ const p=V.cam||V.moi; return p?borne(1-H(x-p.x,z-p.z)/30,0,1):.3; };
 if(ty==='nuit'){ dire('Couvre-feu ! Les portes se ferment…','#ffd166',4000); SON.cloche(); }
 else if(ty==='sortie'){ dire(MO(a)+' est sortie de sa cachette…'.replace('sortie',a===0?'sortie':'sorti'),'#ff6b6b',4000); SON.cri(.5,.6); }
 else if(ty==='casse'){ const s=M.salles[a]; SON.fracas(loin(s.porte.x,s.porte.z)); if(a===maSalle) dire('TA PORTE A CÉDÉ !','#ff3b3b',3000); else dire('Une porte a cédé…','#ff9b9b',2200); }
 else if(ty==='mort'){ const j=d.j[a]; if(a===k){ V.peur=1.6; SON.cri(1,1); } else if(j){ SON.cri(loin(j.x,j.z)*.8,.9); dire(nomJ(a)+' a été attrapé·e','#ff9b9b',2500); } }
 else if(ty==='lv'){ if(b>1&&b%2===0) dire(MO(a)+' devient plus fort'+(a===0?'e':'')+' (niveau '+b+')','#ff9b9b',2600); SON.grogne(.4); }
 else if(ty==='coupure'){ dire('Coupure de courant !','#a0c4ff',2600); SON.coupure(); }
 else if(ty==='deux'){ dire(MO(a)+' rejoint la chasse !','#ff3b3b',4200); SON.cri(.7,.5); }
 else if(ty==='cri'){ const s=M.salles[a]; SON.cri(loin(s.porte.x,s.porte.z)*.9,1.4); if(a===maSalle) dire('Son cri a éteint tes tourelles !','#ff9b9b',2200); }
 else if(ty==='rire'){ const s=M.salles[a]; SON.rire(loin(s.porte.x,s.porte.z)); if(a===maSalle) dire('Il se recoud…','#ff9b9b',2000); }
 else if(ty==='fuite'){ dire(MO(a)+' s’enfuit pour se soigner !','#7dffb0',2500); }
 else if(ty==='tue'){ dire(MO(a)+' est vaincu'+(a===0?'e':'')+' !','#7dffb0',4000); SON.cri(.8,.4); }
 else if(ty==='pk'){ if(a===k){ SON.ding(); dire(b===4?'+60 pièces':OBJ['skrf'[b]][0]+' '+OBJ['skrf'[b]][1]+' ramassé','#ffe08a',1600); } }
 else if(ty==='secret'){ dire('Une pièce secrète a été découverte !','#c8a8ff',3000); SON.ding(); }
 else if(ty==='hant'){ SON.souffle(); if(a!==k) dire('👻 '+nomJ(a)+' hante le monstre','#c8d8ff',1800); }
 else if(ty==='sel'){ if(a===maSalle) dire('🧂 Le sel le brûle !','#ffffff',1800); }
 else if(ty==='radio'){ if(a===maSalle) dire('📻 Il part frapper ailleurs…','#ffffff',2000); }
 else if(ty==='entre'){ if(a===k) SON.porte(.6); }
 else if(ty==='achat'){ if(a===k) SON.clic(); } }

/* ---------- Commandes du joueur ---------- */
function porteOkMoi(i){ const r=V.d?.r[i]; if(!r) return false; const k=monIndex(); if(r.occ.includes(k)) return true; return !r.ferme&&!r.casse&&r.occ.includes(-1); }
function bougerMoi(dt){ const d=V.d, m=V.moi; if(!d||!m) return; const k=monIndex(), q=d.j[k]; if(!q||!q.viv||q.room>=0||d.ph>=2||d.f>=0||S.p!=='course') { if(m){ m.vx=m.vz=0; } return; }
 const M=d.M, [ix,iy]=dirige(), y=V.yaw, fx=Math.sin(y), fz=Math.cos(y), rx=-fz, rz=fx; let mx=rx*ix-fx*iy, mz=rz*ix-fz*iy; if(MODE==='2d'){ mx=ix; mz=iy; } const n=H(mx,mz); if(n>1){ mx/=n; mz/=n; }
 const v=VIT*(q.p===2?1.15:1), kk=Math.min(1,dt*12); m.vx+=(mx*v-m.vx)*kk; m.vz+=(mz*v-m.vz)*kk;
 const ok=(x,z)=>passe(M,x,z,.28,porteOkMoi), nx=m.x+m.vx*dt, nz=m.z+m.vz*dt;
 if(ok(nx,nz)){ m.x=nx; m.z=nz; } else if(ok(nx,m.z)){ m.x=nx; m.vz*=.5; } else if(ok(m.x,nz)){ m.z=nz; m.vx*=.5; } else { m.vx*=.3; m.vz*=.3; }
 const sp=H(m.vx,m.vz); if(sp>.4){ m.a=Math.atan2(m.vx,m.vz); let df=((m.a-V.yaw+PI*3)%(PI*2))-PI; if(Math.abs(df)<2.3) V.yaw+=df*Math.min(1,dt*(1.1+.25*Math.abs(iy))); }
 const v2=cel(M,m.x,m.z); if(v2>=500){ const i=v2-500, t=performance.now(); if(!V.dem[i]||t-V.dem[i]>1500){ V.dem[i]=t; if(V.dem.att&&t-V.dem.att<1600&&V.dem.r===i){ /* toujours pas accepté : on ressort */ const s=M.salles[i]; m.x=s.front.x; m.z=s.front.z; V.dem.att=0; dire('Plus de place dans cette chambre !','#ffb3b3',1800); } else { V.dem.att=t; V.dem.r=i; agir({k2:'entre',r:i}); } } } }
function envoiPos(t){ if(!V||!V.d) return; const q=V.d.j[monIndex()], m=V.moi, h=estHote()&&W; const bouge=q&&q.viv&&q.room<0&&m&&V.d.ph<2&&S.p==='course';
 if(t-V.env<(h?160:bouge&&H(m.vx,m.vz)>.3?110:500)) return; V.env=t; const g={ty:'t',p:S.pas,n:++seq,e:bouge?[Math.round(m.x*100)/100,Math.round(m.z*100)/100,Math.round(m.a*100)/100]:null};
 if(h){ g.h=paquet(); } if(!g.e&&!g.h) return; envoyer(g); }
let seq=Date.now();
const action=a=>agir(a);

/* ---------- La boucle ---------- */
let R=null, enCours=false, derT=0;
function boucle(){ if(S?.jeu!==K||!['pret','course','res'].includes(S.p)||robot){ enCours=false; return; } requestAnimationFrame(boucle); const t=performance.now(), dt=Math.min(.1,(t-derT)/1000); derT=t; pas(t,dt); }
function pas(t,dt){ const e=S.e; preparerV(e);
 if(estHote()&&S.p==='course'){ if(!W||W.cle!==e.seed){ if(V.h&&V.h.t>0) reprendre(e,V.h); else W=creerMonde(e); W.cle=e.seed; }
  const k=monIndex(); if(V.moi&&W.j[moi]&&W.j[moi].viv&&W.j[moi].room<0&&W.ph<2){ W.j[moi].x=V.moi.x; W.j[moi].z=V.moi.z; W.j[moi].a=V.moi.a; }
  for(let r=dt;r>0;r-=.05) avancer(Math.min(.05,r)); appliquer(paquet());
  if(W.fini&&S.p==='course'){ finir(); return; } }
 else if(!estHote()) W=null;
 if(S.p==='course') bougerMoi(dt); envoiPos(t);
 if(!robot) dessiner(t,dt); }
/* Page cachée : l'hôte continue quand même à faire vivre la nuit */
setInterval(()=>{ if(S?.jeu===K&&S.p==='course'&&estHote()&&performance.now()-derT>400){ const t=performance.now(); pas(t,Math.min(1,(t-derT)/1000)); derT=t; } },250);
function finir(){ const e=S.e, surv=W.ids.filter(id=>W.j[id].viv); e.res={v:W.fini,surv,t:Math.round(W.t-W.tc)};
 for(const id of W.ids){ const j=W.j[id]; if(!S.j[id]) continue; const pts=j.viv?(W.fini==='aube'?150:W.fini==='tue'?220:60):10+Math.floor(Math.max(0,(j.tmort||W.t)-W.tc)/6); gagner(id,pts); }
 phase('res',9000); diffuser(); }

/* ---------- Le jeu dans Nuit blanche ---------- */
TEMPS_REEL.add(K);
JEUX[K]={ico:'🏚️',nom:'Couvre-feu',txt:'Dortoir hanté en 3D : survis jusqu’à l’aube (4 à 20 joueurs)',long:1,equipe:1,libre:1,
 init(e){ Object.assign(e,{reg:{n:Math.min(20,Math.max(8,actifs().length)),d:0,c:-1,mo:-1},p:{},ids:null,noms:{},seed:0,res:null}); phase('reglage',0); },
 action(e,p,a){ if(S.p==='reglage'){ if(a.k2==='perso'&&Number.isInteger(a.v)&&PERSOS[a.v]) e.p[p]=a.v;
   else if(p===S.hote&&a.k2==='reg'){ if(Number.isInteger(a.n)) e.reg.n=borne(a.n,4,20); if(Number.isInteger(a.d)&&DIFS[a.d]) e.reg.d=a.d; if(Number.isInteger(a.c)&&a.c>=-1&&a.c<3) e.reg.c=a.c; if(Number.isInteger(a.mo)&&a.mo>=-1&&a.mo<3) e.reg.mo=a.mo; }
   else if(p===S.hote&&a.k2==='go') this.lancer(e); return; }
  if(S.p!=='course'||!W) return; const j=W.j[p]; if(!j) return; const M=carte(W.c);
  if(a.k2==='entre'&&Number.isInteger(a.r)) entrer(M,j,a.r); else if(a.k2==='ferme'&&j.room>=0) W.r[j.room].ferme=1;
  else if(a.k2==='ach'&&typeof a.q==='string') acheter(M,j,a.q,Number.isInteger(a.s)?a.s:0); else if(a.k2==='obj'&&typeof a.o==='string') utiliser(M,j,a.o); else if(a.k2==='hant') hanter(j); },
 lancer(e){ const hum=actifs(), n=Math.max(e.reg.n,hum.length); e.ids=hum.slice(0,20); const pris=new Set(hum.map(i=>e.p[i]).filter(v=>v!==undefined)); let b=0;
  hum.forEach(i=>{ if(e.p[i]===undefined){ const l=[0,1,2,3,4,5,6,7].filter(v=>!pris.has(v)); e.p[i]=l.length?l[hasard(l.length)]:hasard(8); pris.add(e.p[i]); } e.noms[i]=S.j[i]?.n||'?'; });
  const noms=melange(NOMS_BOTS); while(e.ids.length<n){ const id='b:'+b; e.ids.push(id); e.noms[id]=noms[b%noms.length]; e.p[id]=hasard(8); b++; }
  e.c=e.reg.c<0?hasard(3):e.reg.c; e.mo=e.reg.mo<0?carte(e.c).mo:e.reg.mo; e.d=e.reg.d; e.seed=1+hasard(1e9); e.res=null; W=null; phase('pret',4200); },
 fin(e){ if(S.p==='pret') phase('course',0); else if(S.p==='res') terminer(); },
 vue(e){ if(S.p==='reglage') return vueReglage(e);
  if(!robot&&!enCours){ enCours=true; derT=performance.now(); requestAnimationFrame(boucle); } if(!robot) charger();
  return {v:'<div id="cf-hote" class="cf-hote"></div>'}; }};

function vueReglage(e){ const hote=S.hote===moi, r=e.reg, hum=actifs().length; if(!robot) charger();
 const b=(on,a,t,dis)=>`<button class="${on?'pri':''}" ${hote&&!dis?`data-a='${JSON.stringify(a)}'`:'disabled'}>${t}</button>`;
 const mon=e.p[moi];
 return {a:`<div class="carte cf-reg"><h2>🏚️ Couvre-feu</h2><p>Quand la cloche sonne, cours te trouver une chambre et allonge-toi. Dors pour gagner de l’or, renforce ta porte, pose des tourelles… et tiens jusqu’à l’aube.</p>
  <h3>Joueurs : ${r.n} <small>(${hum} humain${hum>1?'s':''}, ${Math.max(0,r.n-hum)} bot${r.n-hum>1?'s':''})</small></h3><div class="cf-ligne">${b(0,{k2:'reg',n:r.n-1},'−',r.n<=Math.max(4,hum))}<input type="range" min="4" max="20" value="${r.n}" style="--p:${(r.n-4)/16*100}%" ${hote?'':'disabled'} id="cf-n" aria-label="Nombre de joueurs">${b(0,{k2:'reg',n:r.n+1},'+',r.n>=20)}</div>
  <h3>Difficulté <small>${DIFS[r.d].n} : bots ${['endormis','réveillés','malins','redoutables','impitoyables'][r.d]}</small></h3><div class="cf-choix">${DIFS.map((d,i)=>b(r.d===i,{k2:'reg',d:i},d.ico+' '+d.n)).join('')}</div>
  <h3>Carte</h3><div class="cf-choix">${b(r.c<0,{k2:'reg',c:-1},'🎲 Au hasard')}${CARTES.map((c,i)=>b(r.c===i,{k2:'reg',c:i},c[0])).join('')}</div>
  <h3>Monstre</h3><div class="cf-choix">${b(r.mo<0,{k2:'reg',mo:-1},'🎲 Celui de la carte')}${MONSTRES.map((m,i)=>b(r.mo===i,{k2:'reg',mo:i},m.n)).join('')}</div>
  ${hote?'':'<p class="centre">C’est '+esc(S.j[S.hote]?.n||'l’hôte')+' qui règle la partie.</p>'}</div>`,
  b:`<div class="carte"><h3 style="margin-top:0">Ton personnage</h3><div class="cf-persos">${PERSOS.map((p,i)=>{ const pris=Object.entries(e.p).filter(([id,v])=>v===i&&id!==moi&&S.j[id]).map(([id])=>S.j[id].n); return `<button data-a='{"k2":"perso","v":${i}}' class="${mon===i?'sel':''}" style="--pc:${p[3]}"><b>${p[0]}</b><small>${p[1]} : ${p[2]}</small>${pris.length?`<em>${esc(pris.join(', '))}</em>`:''}</button>`; }).join('')}</div></div>`,
  c:`<div class="carte centre"><h3 style="margin-top:0">Ta vue</h3><div class="cf-choix"><button data-cfmode="2d" class="${MODE==='2d'?'pri':''}">🗺️ 2D, vu de dessus<br><small>simple, marche partout</small></button><button data-cfmode="3d" class="${MODE==='3d'?'pri':''}">🎮 3D<br><small>plus beau, plus lourd</small></button></div><p id="cf-charge">${MODE==='2d'?'':etatCharge()}</p>${hote?`<button class="pri" data-a='{"k2":"go"}'>🌙 Lancer la nuit</button>`:'<p>On attend que '+esc(S.j[S.hote]?.n||'l’hôte')+' lance la nuit…</p>'}</div>`}; }
document.addEventListener('change',e=>{ if(e.target.id==='cf-n'&&S?.jeu===K) agir({k2:'reg',n:+e.target.value}); });
document.addEventListener('input',e=>{ if(e.target.id==='cf-n') e.target.style.setProperty('--p',(e.target.value-4)/16*100+'%'); });

/* Bilan d'équipe */
{ const av=vueBilan; vueBilan=()=>{ const v=av(), e=S.e; if(S.jeu!==K||!e.res) return v; const r=e.res, n=r.surv.length;
 const titre=r.v==='tue'?'💀 Le monstre est vaincu !':r.v==='aube'?(n?'🌅 L’aube ! '+n+' survivant'+(n>1?'s':''):'🌅 L’aube… mais personne n’a survécu'):(n?'🩸 Tous les humains ont été attrapés… ('+n+' bot'+(n>1?'s':'')+' encore debout)':'🩸 Tout le monde a été attrapé…');
 return {...v,a:`<div class="carte"><h2>${titre}</h2>${S.ordre.map(i=>rang(nom(i)+(r.surv.includes(i)?' 🛏️':' 💀'),'+'+(+S.g[i]||0))).join('')}</div>`,
  cf:`<div class="carte"><h3 style="margin-top:0">Survivants</h3><p>${r.surv.length?r.surv.map(i=>esc(e.noms[i]||'?')+(i.startsWith('b:')?' 🤖':'')).join(', '):'Aucun.'}</p></div>`}; }; }

const st=document.createElement('style'); st.textContent=`
.cf-reg h3{margin:16px 0 8px}.cf.plein{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-height:none;border-radius:0;z-index:9000}body.cf-plein-body{overflow:hidden}.cf .cf-2d{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}.cf-ligne{display:grid;grid-template-columns:56px 1fr 56px;gap:10px;align-items:center}.cf-ligne input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:28px;margin:0;padding:0;border:0;background:none;box-shadow:none;cursor:pointer}.cf-ligne input[type=range]::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#ff6b6b var(--p),#3a3560 var(--p))}.cf-ligne input[type=range]::-moz-range-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#ff6b6b var(--p),#3a3560 var(--p))}.cf-ligne input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-7px;border-radius:50%;background:#fff;border:4px solid #ff6b6b;box-shadow:0 2px 6px #0008}.cf-ligne input[type=range]::-moz-range-thumb{width:14px;height:14px;border-radius:50%;background:#fff;border:4px solid #ff6b6b}.cf-ligne input[type=range]:disabled{opacity:.6;cursor:default}
.cf-choix{display:flex;flex-wrap:wrap;gap:8px}.cf-choix button{flex:1 1 120px}
.cf-persos{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.cf-persos button{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px;border-left:6px solid var(--pc);min-height:84px}
.cf-persos button.sel{outline:3px solid var(--pc);outline-offset:1px}.cf-persos small{color:var(--g);font-weight:400}.cf-persos em{font-size:.8rem;color:var(--j);font-style:normal}
.cf-hote{width:100%}
.cf{position:relative;width:100%;height:min(76dvh,calc(100vw * 1.3));max-height:860px;border-radius:16px;overflow:hidden;background:#000;user-select:none;-webkit-user-select:none;touch-action:none;color:#fff;font:600 15px/1.25 system-ui,sans-serif}
@media(min-width:760px){.cf{height:min(78dvh,680px)}}
.cf:fullscreen{height:100%;max-height:none;border-radius:0}
.cf #route{position:absolute;inset:0;width:100%!important;height:100%!important;aspect-ratio:auto!important;border-radius:0!important;background:#000!important;margin:0}
.cf .ov{position:absolute;inset:0;pointer-events:none}
.cf .vig{background:radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,.75) 100%)}
.cf .rouge{background:radial-gradient(ellipse at center,transparent 35%,rgba(160,0,0,.85) 100%);opacity:0;transition:opacity .25s}
.cf .cctv{display:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 2px,transparent 2px 4px)}
.cf.camera #route{filter:grayscale(1) contrast(1.35) brightness(1.25)}.cf.camera .cctv{display:block}
.cf .rec{position:absolute;top:44px;left:12px;color:#ff4444;font:700 14px ui-monospace,monospace;display:none}.cf.camera .rec{display:block}
.cf .haut{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;gap:8px;padding:10px 12px;background:linear-gradient(#000c,transparent);pointer-events:none}
.cf .haut b{font-size:17px}.cf .or{color:#ffd166;font-size:18px;white-space:nowrap}
.cf .msgs{position:absolute;top:30%;left:0;right:0;text-align:center;pointer-events:none;display:grid;gap:6px;padding:0 12px}
.cf .msgs div{font:800 clamp(18px,4.2vw,30px)/1.1 system-ui;text-shadow:0 2px 12px #000,0 0 4px #000}
.cf .bas{position:absolute;left:0;right:0;bottom:0;pointer-events:none;padding:8px;background:linear-gradient(transparent,#000d 30%);display:grid;gap:6px}
.cf .bas .info{text-align:center;font-size:14px;color:#ddd;text-shadow:0 1px 4px #000}
.cf .pan{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;padding-bottom:2px}.cf .pan::-webkit-scrollbar{display:none}
.cf .pan button{flex:0 0 auto;min-width:64px;min-height:50px;padding:4px 7px;border-radius:12px;border:1px solid #ffffff30;background:#151320e6;color:#fff;font:700 13px/1.15 system-ui;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;pointer-events:auto}
.cf .pan button i{font-style:normal;font-size:20px}.cf .pan button small{color:#ffd166;font-weight:700}.cf .pan button:disabled{opacity:.42}
.cf .pan button.urg{border-color:#ff5252;background:#3a0f14e6}.cf .pan .sep{flex:0 0 1px;background:#ffffff30;margin:4px 2px}
.cf .barre{height:9px;border-radius:5px;background:#0009;overflow:hidden;border:1px solid #fff3}.cf .barre i{display:block;height:100%;background:linear-gradient(90deg,#ff5252,#ffd166 50%,#5dd39e);transition:width .2s}
.cf .coin{position:absolute;z-index:3;right:10px;top:46px;display:flex;flex-direction:column;gap:6px;align-items:flex-end}
.cf .coin button{pointer-events:auto;width:44px;height:44px;border-radius:12px;border:1px solid #ffffff30;background:#151320cc;color:#fff;font-size:20px;display:grid;place-items:center;padding:0}
.cf .carte2{width:128px;height:128px;aspect-ratio:auto;border-radius:12px;background:#000a;border:1px solid #ffffff25;pointer-events:auto;display:block}
.cf .peur{position:absolute;inset:0;background:#b00000;opacity:0;pointer-events:none;mix-blend-mode:multiply}
.cf .voile{position:absolute;inset:0;pointer-events:none;display:grid;place-items:center;text-align:center;background:#000;font:800 clamp(22px,5vw,40px)/1.2 system-ui;padding:20px;transition:opacity 1.2s}
.cf .voile small{display:block;font:600 16px system-ui;color:#bbb;margin-top:10px}
@media(prefers-reduced-motion:reduce){.cf .rouge{transition:none}}`; document.head.append(st);

/* ---------- Chargement : three.js et les modèles Blender, seulement quand on joue ---------- */
let chargeP=null, MOD=null, chargeTxt='';
const etatCharge=()=>MOD?'✅ Le dortoir 3D est prêt':chargeTxt||'⏳ Chargement du dortoir 3D…';
function charger(){ if(chargeP||robot) return chargeP;
 chargeP=(async()=>{ if(!window.THREE) await new Promise((ok,ko)=>{ const s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.onload=ok; s.onerror=()=>ko(new Error('three.js introuvable')); document.head.append(s); });
  const [ix,bin]=await Promise.all([fetch('couvrefeu/modeles.json?v=1').then(r=>r.json()),fetch('couvrefeu/modeles.bin?v=1').then(r=>r.arrayBuffer())]);
  MOD=lireModeles(ix,bin); const c=$('cf-charge'); if(c) c.textContent=etatCharge(); })().catch(err=>{ chargeP=null; chargeTxt='⚠️ Le chargement 3D a échoué ('+err.message+'). Vérifie ta connexion.'; const c=$('cf-charge'); if(c) c.textContent=chargeTxt; });
 return chargeP; }
function lireModeles(ix,bin){ const T=THREE, out={}, q=ix.q;
 for(const [n,parts] of Object.entries(ix.modeles)) out[n]=parts.map(p=>{ const g=new T.BufferGeometry(), pos=new Int16Array(bin,p.vo,p.vc*3), f=new Float32Array(p.vc*3); for(let i=0;i<f.length;i++) f[i]=pos[i]/q;
  const nr=new Int8Array(bin,p.no,p.vc*3), nf=new Float32Array(p.vc*3); for(let i=0;i<nf.length;i++) nf[i]=nr[i]/127;
  const cr=new Uint8Array(bin,p.co,p.vc*3), cf=new Float32Array(p.vc*3); for(let i=0;i<cf.length;i++) cf[i]=cr[i]/255;
  g.setAttribute('position',new T.BufferAttribute(f,3)); g.setAttribute('normal',new T.BufferAttribute(nf,3)); g.setAttribute('color',new T.BufferAttribute(cf,3)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin,p.io,p.ic).slice(),1)); g.computeBoundingSphere();
  return {n:p.n,piv:p.piv,g}; });
 return out; }

/* ---------- Le son, fabriqué sur place (aucun fichier) ---------- */
const SON={x:null,g:null,amb:null,on:true,b:null,
 init(){ if(this.x){ if(this.x.state==='suspended') this.x.resume().catch(()=>{}); return; } try{ const x=this.x=new (window.AudioContext||window.webkitAudioContext)(); this.g=x.createGain(); this.g.gain.value=this.on?.9:0; this.g.connect(x.destination);
  const n=x.sampleRate*2, b=this.b=x.createBuffer(1,n,x.sampleRate), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; this.ambiance(); }catch{ this.x=null; } },
 ok(){ return this.x&&this.on&&this.x.state==='running'; },
 env(g,t,a,d,v){ g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(Math.max(.0002,v),t+a); g.gain.exponentialRampToValueAtTime(.0001,t+a+d); },
 bruit(t,d,f,q,v,type='lowpass',sortie){ const x=this.x, s=x.createBufferSource(); s.buffer=this.b; s.loop=true; const fl=x.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q; const g=x.createGain(); this.env(g,t,.005,d,v); s.connect(fl); fl.connect(g); g.connect(sortie||this.g); s.start(t,Math.random()); s.stop(t+d+.2); return fl; },
 osc(t,d,f0,f1,type,v,a=.005){ const x=this.x, o=x.createOscillator(), g=x.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+d); this.env(g,t,a,d,v); o.connect(g); g.connect(this.g); o.start(t); o.stop(t+a+d+.1); },
 coup(v){ if(!this.ok()||v<.02) return; const t=this.x.currentTime; this.bruit(t,.28,420,1,v); this.osc(t,.32,110,36,'sine',v); this.bruit(t,.07,2600,.8,v*.25,'bandpass'); },
 fracas(v){ if(!this.ok()||v<.02) return; const t=this.x.currentTime; for(let k=0;k<5;k++){ this.bruit(t+k*.06,.4,600-k*80,1,v*.8); this.bruit(t+k*.05,.15,3000,1.2,v*.3,'bandpass'); } this.osc(t,.6,90,30,'sine',v); },
 pas(v,lourd=1){ if(!this.ok()||v<.03) return; const t=this.x.currentTime; this.osc(t,.16*lourd,75,34,'sine',v*.55); this.bruit(t,.08,260,1,v*.3); },
 coeur(v){ if(!this.ok()||v<.03) return; const t=this.x.currentTime; this.osc(t,.13,64,40,'sine',v*.9); this.osc(t+.24,.15,56,36,'sine',v*.7); },
 cri(v,h=1){ if(!this.ok()||v<.03) return; const t=this.x.currentTime; for(const [f,k] of [[640*h,1],[960*h,.6],[420*h,.8]]) this.osc(t,1.3,f,f*.42,'sawtooth',v*.11*k,.05); this.bruit(t,1.2,2800,.7,v*.35,'bandpass'); },
 grogne(v){ if(!this.ok()) return; const t=this.x.currentTime; this.osc(t,1.1,62,44,'sawtooth',v*.18,.2); this.bruit(t,1,160,2,v*.4); },
 rire(v){ if(!this.ok()||v<.03) return; const t=this.x.currentTime; for(let k=0;k<6;k++) this.osc(t+k*.16,.12,520-k*35,380-k*30,'square',v*.08); },
 souffle(){ if(!this.ok()) return; const t=this.x.currentTime, f=this.bruit(t,1.4,300,1,.3); f.frequency.exponentialRampToValueAtTime(2400,t+1.2); },
 ding(){ if(!this.ok()) return; const t=this.x.currentTime; this.osc(t,.35,1250,1250,'sine',.18); this.osc(t+.07,.4,1870,1870,'sine',.12); },
 clic(){ if(!this.ok()) return; const t=this.x.currentTime; this.osc(t,.06,900,500,'square',.06); this.osc(t+.05,.15,1500,1500,'sine',.06); },
 cloche(){ if(!this.ok()) return; const t=this.x.currentTime; for(let k=0;k<3;k++){ this.osc(t+k*.9,2.2,392,388,'sine',.35,.01); this.osc(t+k*.9,1.6,784,780,'sine',.12,.01); this.osc(t+k*.9,1.1,1176,1170,'sine',.05,.01); } },
 coupure(){ if(!this.ok()) return; const t=this.x.currentTime; this.osc(t,.9,140,30,'sawtooth',.12); this.bruit(t,.3,5000,1,.15,'highpass'); },
 porte(v){ if(!this.ok()) return; const t=this.x.currentTime; this.osc(t,.5,210,140,'sawtooth',v*.05,.05); this.bruit(t+.45,.15,500,1,v*.6); },
 zap(v){ if(!this.ok()||v<.03) return; const t=this.x.currentTime; this.osc(t,.07,1700,900,'square',v*.035); },
 chuchote(v){ if(!this.ok()) return; const t=this.x.currentTime; for(let k=0;k<7;k++) this.bruit(t+k*.13+Math.random()*.05,.09,1800+Math.random()*1500,4,v*.25,'bandpass'); },
 ambiance(){ const x=this.x; this.amb=x.createGain(); this.amb.gain.value=0; this.amb.connect(this.g);
  for(const f of [43,45.7,86.5]){ const o=x.createOscillator(); o.frequency.value=f; const g=x.createGain(); g.gain.value=f>80?.012:.05; o.connect(g); g.connect(this.amb); o.start(); }
  const s=x.createBufferSource(); s.buffer=this.b; s.loop=true; const fl=x.createBiquadFilter(); fl.type='lowpass'; fl.frequency.value=170; const g=x.createGain(); g.gain.value=.05; s.connect(fl); fl.connect(g); g.connect(this.amb); s.start();
  const lfo=x.createOscillator(); lfo.frequency.value=.07; const lg=x.createGain(); lg.gain.value=90; lfo.connect(lg); lg.connect(fl.frequency); lfo.start(); },
 fond(v){ if(this.amb&&this.x) this.amb.gain.setTargetAtTime(v,this.x.currentTime,.8); },

 /* Musique : berceuse de boîte à musique le soir, battement grave la nuit (plus rapide quand le danger approche) */
 mon:(()=>{ try{ return localStorage.getItem('cf-mus')!=='0'; }catch{ return true; } })(), mg:null, mt:0, ms:0,
 note(t,m,d,v,type='sine',dt=0){ const x=this.x, f=440*Math.pow(2,(m-69)/12), o=x.createOscillator(), g=x.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); if(dt) o.detune.setValueAtTime(dt,t); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+.006); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g); g.connect(this.mg); o.start(t); o.stop(t+d+.05); },
 boite(t,m,v){ const dt=Math.sin(t*1.7)*14; this.note(t,m,1.6,v,'sine',dt); this.note(t,m+12,.5,v*.35,'sine',dt); this.note(t,m+19,.25,v*.12,'triangle'); },
 musique(mode,dang=0){ if(!this.ok()) return; const x=this.x; if(!this.mg){ this.mg=x.createGain(); this.mg.connect(this.g); }
  this.mg.gain.setTargetAtTime(this.mon&&mode?(mode==='jour'?.55:.5):0,x.currentTime,.4); if(!mode||!this.mon) return;
  const t=x.currentTime; if(this.mt<t||this.mm!==mode){ this.mt=t+.08; this.mm=mode; this.ms=0; }
  const MEL=[69,72,76,81,79,76,77,76,74,72,71,72,69,0,64,0,69,72,76,79,77,76,74,72,71,74,72,71,69,0,0,0], BASSE=[45,41,43,40,45,41,40,40];
  while(this.mt<t+.3){ const k=this.ms, q=this.mt;
   if(mode==='jour'){ const n=MEL[k%32]; if(n) this.boite(q,n,.16); if(k%4===0) this.note(q,BASSE[(k>>2)%8],1.4,.1,'triangle'); this.mt+=.34; }
   else { const b=k%8; this.note(q,33,.5,.2+.1*dang,'sine'); if(b===4) this.note(q,34,.35,.12+.1*dang,'sine');
    if(k%16===0) this.note(q,57,3,.035,'sawtooth',-20), this.note(q,58,3,.03,'sawtooth',15);
    if(k%32===8){ for(let i=0;i<4;i++){ const n=MEL[i*2]; this.boite(q+i*.6,n-12,.05); } }
    if(dang>.5&&k%2===1) this.note(q,81+((k>>1)%3),.12,.025*dang,'square');
    this.mt+=.95-.5*dang; }
   this.ms++; } },
 basculerMus(){ this.mon=!this.mon; try{ localStorage.setItem('cf-mus',this.mon?'1':'0'); }catch{} return this.mon; },
 basculer(){ this.on=!this.on; if(this.g) this.g.gain.value=this.on?.9:0; return this.on; } };

/* ---------- Le rendu 3D ---------- */
const CF={el:null,R:null,carte:-1,seed:0};
function texture(f,w=256,h=256){ const T=THREE, c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=4; return t; }
function taches(x,w,h,n,c,r0,r1){ for(let i=0;i<n;i++){ const a=Math.random()*w, b=Math.random()*h, r=alea(r0,r1), g=x.createRadialGradient(a,b,0,a,b,r); g.addColorStop(0,c); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(a-r,b-r,r*2,r*2); } }
function textures(){ return {
 carrelage:texture((x,w,h)=>{ for(let i=0;i<4;i++) for(let k=0;k<4;k++){ x.fillStyle=(i+k)%2?'#6f6b60':'#5d5a51'; x.fillRect(i*64,k*64,64,64); } x.strokeStyle='#34322c'; x.lineWidth=3; for(let i=0;i<=4;i++){ x.beginPath(); x.moveTo(i*64,0); x.lineTo(i*64,h); x.moveTo(0,i*64); x.lineTo(w,i*64); x.stroke(); }
  taches(x,w,h,14,'rgba(30,22,12,.45)',10,46); x.strokeStyle='rgba(20,18,14,.7)'; x.lineWidth=1; for(let i=0;i<5;i++){ let a=Math.random()*w,b=Math.random()*h; x.beginPath(); x.moveTo(a,b); for(let k=0;k<6;k++){ a+=alea(-14,14); b+=alea(-14,14); x.lineTo(a,b); } x.stroke(); } }),
 parquet:texture((x,w,h)=>{ for(let k=0;k<8;k++){ x.fillStyle=['#5a3f2c','#664833','#523826','#6b4c35'][k%4]; x.fillRect(0,k*32,w,32); x.fillStyle='rgba(0,0,0,.35)'; x.fillRect(0,k*32,w,2); const o=(k*97)%w; x.fillRect(o,k*32,2,32); x.fillRect((o+128)%w,k*32,2,32); x.strokeStyle='rgba(30,18,10,.25)'; for(let g=0;g<4;g++){ x.beginPath(); x.moveTo(0,k*32+6+g*6); x.bezierCurveTo(80,k*32+4+g*6,170,k*32+10+g*6,w,k*32+6+g*6); x.stroke(); } } taches(x,w,h,6,'rgba(20,10,5,.35)',14,40); }),
 papier:texture((x,w,h)=>{ x.fillStyle='#4c5745'; x.fillRect(0,0,w,h); for(let i=0;i<8;i++){ x.fillStyle=i%2?'#56624d':'#4a5443'; x.fillRect(i*32,0,16,h); } x.fillStyle='rgba(220,210,170,.08)'; for(let i=0;i<8;i++) for(let k=0;k<8;k++){ x.beginPath(); x.arc(i*32+24,k*32+16,4,0,7); x.fill(); }
  taches(x,w,h,10,'rgba(60,40,15,.5)',12,50); const g=x.createLinearGradient(0,h*.6,0,h); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(10,8,4,.6)'); x.fillStyle=g; x.fillRect(0,0,w,h); x.fillStyle='rgba(150,140,110,.5)'; for(let i=0;i<3;i++){ const a=Math.random()*w,b=Math.random()*h*.6; x.beginPath(); x.moveTo(a,b); x.lineTo(a+alea(10,30),b+alea(5,20)); x.lineTo(a+alea(0,20),b+alea(20,40)); x.fill(); } }),
 chambre:texture((x,w,h)=>{ x.fillStyle='#6a5a49'; x.fillRect(0,0,w,h); x.strokeStyle='rgba(230,200,150,.12)'; x.lineWidth=2; for(let i=-8;i<16;i++){ x.beginPath(); x.moveTo(i*32,0); x.lineTo(i*32+h,h); x.moveTo(i*32+h,0); x.lineTo(i*32,h); x.stroke(); } taches(x,w,h,9,'rgba(50,30,10,.5)',12,50); const g=x.createLinearGradient(0,h*.65,0,h); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(10,6,2,.55)'); x.fillStyle=g; x.fillRect(0,0,w,h); }),
 plafond:texture((x,w,h)=>{ x.fillStyle='#262624'; x.fillRect(0,0,w,h); taches(x,w,h,8,'rgba(70,55,30,.4)',20,70); }),
 antre:texture((x,w,h)=>{ x.fillStyle='#2b2222'; x.fillRect(0,0,w,h); taches(x,w,h,12,'rgba(90,5,5,.6)',10,60); taches(x,w,h,8,'rgba(0,0,0,.6)',10,40); }),
 fissure:texture((x,w,h)=>{ x.fillStyle='#4c5745'; x.fillRect(0,0,w,h); for(let i=0;i<8;i++){ x.fillStyle=i%2?'#56624d':'#4a5443'; x.fillRect(i*32,0,16,h); } x.strokeStyle='#0b0b08'; x.lineWidth=3; for(let i=0;i<4;i++){ let a=w/2,b=h*.2; x.beginPath(); x.moveTo(a,b); for(let k=0;k<10;k++){ a+=alea(-22,22); b+=alea(8,22); x.lineTo(a,b); } x.stroke(); } }),
 sang:texture((x,w,h)=>{ taches(x,w,h,1,'rgba(90,0,0,.0)',1,2); for(let i=0;i<14;i++){ const a=w/2+alea(-70,70), b=h/2+alea(-70,70), r=alea(10,48), g=x.createRadialGradient(a,b,0,a,b,r); g.addColorStop(0,'rgba(95,0,0,.95)'); g.addColorStop(.7,'rgba(70,0,0,.8)'); g.addColorStop(1,'rgba(40,0,0,0)'); x.fillStyle=g; x.beginPath(); x.arc(a,b,r,0,7); x.fill(); } }),
 lueur:texture((x,w,h)=>{ const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(255,255,255,.6)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); },64,64)}; }

/* Fusionne des morceaux de modèles immobiles en une seule géométrie (beaucoup moins de dessins par image) */
function fusion(lst){ const T=THREE; let nv=0, ni=0; for(const [g] of lst){ nv+=g.attributes.position.count; ni+=g.index.count; }
 const P=new Float32Array(nv*3), N=new Float32Array(nv*3), C=new Float32Array(nv*3), I=new Uint32Array(ni); let ov=0, oi=0; const v=new T.Vector3(), nm=new T.Matrix3();
 for(const [g,m] of lst){ const p=g.attributes.position, n=g.attributes.normal, c=g.attributes.color, ix=g.index; nm.getNormalMatrix(m);
  for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(m); P.set([v.x,v.y,v.z],(ov+i)*3); v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize(); N.set([v.x,v.y,v.z],(ov+i)*3); C.set([c.getX(i),c.getY(i),c.getZ(i)],(ov+i)*3); }
  for(let i=0;i<ix.count;i++) I[oi+i]=ix.getX(i)+ov; ov+=p.count; oi+=ix.count; }
 const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(P,3)); g.setAttribute('normal',new T.BufferAttribute(N,3)); g.setAttribute('color',new T.BufferAttribute(C,3)); g.setIndex(new T.BufferAttribute(I,1)); g.computeBoundingSphere(); return g; }
function poser(lst,nom,x,y,z,ry,s=1){ const T=THREE, m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),new T.Vector3(s,s,s)); for(const p of MOD[nom]||[]) lst.push([p.g,m.clone().multiply(new T.Matrix4().makeTranslation(...p.piv))]); }
/* Un modèle animable : un groupe par partie, placé à son pivot */
function instance(nom,mat){ const T=THREE, g=new T.Group(), p={}; for(const q of MOD[nom]){ const piv=new T.Group(); piv.position.set(...q.piv); piv.add(new T.Mesh(q.g,mat)); g.add(piv); p[q.n]=piv; } return {g,p}; }
const lacet=(dx,dz)=>Math.atan2(dx,dz);

function boiteFixe(lst,x,y,z,w,h,d,col,assomb=0){ const T=THREE, g=new T.BoxGeometry(w,h,d), n=g.attributes.position.count, c=new Float32Array(n*3), cc=new T.Color(col); if(assomb) cc.lerp(new T.Color(0),assomb);
 for(let i=0;i<n;i++){ const k=.82+.18*(g.attributes.normal.getY(i)>.5?1:0); c[i*3]=cc.r*k; c[i*3+1]=cc.g*k; c[i*3+2]=cc.b*k; } g.setAttribute('color',new T.BufferAttribute(c,3)); g.deleteAttribute('uv'); lst.push([g,new T.Matrix4().makeTranslation(x,y,z)]); }
function creerRendu(cont,M,ci){ const T=THREE, TX=textures();
 const ren=new T.WebGLRenderer({antialias:devicePixelRatio<1.6,powerPreference:'high-performance'}); ren.setPixelRatio(Math.min(devicePixelRatio,1.5)); ren.domElement.id='route'; cont.prepend(ren.domElement);
 const sc=new T.Scene(); sc.background=new T.Color(0x020306); sc.fog=new T.FogExp2(0x030407,.085);
 const cam=new T.PerspectiveCamera(64,1,.05,70); cam.rotation.order='YXZ';
 const hemi=new T.HemisphereLight(0x6070a0,0x0c0a08,.34); sc.add(hemi);
 const mat=new T.MeshLambertMaterial({vertexColors:true}), matN=new T.MeshLambertMaterial({vertexColors:true,color:0x777777});
 const mats={carrelage:new T.MeshLambertMaterial({map:TX.carrelage}),parquet:new T.MeshLambertMaterial({map:TX.parquet}),antre:new T.MeshLambertMaterial({map:TX.antre}),papier:new T.MeshLambertMaterial({map:TX.papier,side:T.DoubleSide}),chambre:new T.MeshLambertMaterial({map:TX.chambre,side:T.DoubleSide}),plafond:new T.MeshLambertMaterial({map:TX.plafond,side:T.DoubleSide}),plinthe:new T.MeshLambertMaterial({color:0x241a12,side:T.DoubleSide}),fissure:new T.MeshLambertMaterial({map:TX.fissure})};
 const lueur=c=>new T.SpriteMaterial({map:TX.lueur,color:c,blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false});
 /* sols */
 const sols={carrelage:[],parquet:[],antre:[]}; const sol=(r,m)=>{ const w=r.x1-r.x0, d=r.z1-r.z0, g=new T.PlaneGeometry(w,d); g.rotateX(-PI/2); g.translate((r.x0+r.x1)/2,0,(r.z0+r.z1)/2); const uv=g.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,(g.attributes.position.getX(i))/2,(g.attributes.position.getZ(i))/2); sols[m].push(g); };
 M.cou.forEach(r=>sol(r,'carrelage')); M.zones.forEach(r=>sol(r,r.t==='antre'?'antre':'carrelage')); M.salles.forEach(s=>{ sol(s,'parquet'); sol(s.bande,'parquet'); });
 const fondre=l=>{ const g=new T.BufferGeometry(); let n=0; l.forEach(x=>n+=x.index.count); const P=[],N=[],U=[],I=[]; let o=0; for(const x of l){ P.push(...x.attributes.position.array); N.push(...x.attributes.normal.array); U.push(...x.attributes.uv.array); for(const i of x.index.array) I.push(i+o); o+=x.attributes.position.count; } g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',new T.Float32BufferAttribute(N,3)); g.setAttribute('uv',new T.Float32BufferAttribute(U,2)); g.setIndex(I); return g; };
 for(const k in sols) if(sols[k].length) sc.add(new T.Mesh(fondre(sols[k]),mats[k]));
 const G=M.g, pl=new T.PlaneGeometry(G.x1-G.x0,G.z1-G.z0); pl.rotateX(PI/2); pl.translate((G.x0+G.x1)/2,HAUT,(G.z0+G.z1)/2); const uv=pl.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*(G.x1-G.x0)/3,uv.getY(i)*(G.z1-G.z0)/3); const plaf=new T.Mesh(pl,mats.plafond); sc.add(plaf);
 /* murs : on suit le bord de la grille */
 const murs=[[],[]], plinthes=[]; const val=(i,k)=>(i<0||k<0||i>=G.w||k>=G.h)?0:G.d[k*G.w+i], ty=v=>v>=10?1:0;
 const quad=(L,x0,z0,x1,z1,nx,nz,h0,h1,dec)=>{ const ox=nx*dec, oz=nz*dec, b=L.length/8; L.push([x0+ox,h0,z0+oz,nx,nz,(x0+z0)/1.6,h0/HAUT],[x1+ox,h0,z1+oz,nx,nz,(x1+z1)/1.6,h0/HAUT],[x1+ox,h1,z1+oz,nx,nz,(x1+z1)/1.6,h1/HAUT],[x0+ox,h1,z0+oz,nx,nz,(x0+z0)/1.6,h1/HAUT]); };
 const run=(x0,z0,x1,z1,nx,nz,t)=>{ quad(murs[t],x0,z0,x1,z1,nx,nz,0,HAUT,0); quad(plinthes,x0,z0,x1,z1,nx,nz,0,.13,.012); };
 for(let k=0;k<=G.h;k++){ let deb=0,s0=0,t0=0; for(let i=0;i<=G.w;i++){ let s=0,t=0; if(i<G.w){ const a=val(i,k-1), b=val(i,k); if(b&&!a){ s=1; t=ty(b); } else if(a&&!b){ s=-1; t=ty(a); } } if(s!==s0||t!==t0){ if(s0) run(G.x0+deb*CELL,G.z0+k*CELL,G.x0+i*CELL,G.z0+k*CELL,0,s0,t0); deb=i; s0=s; t0=t; } } }
 for(let i=0;i<=G.w;i++){ let deb=0,s0=0,t0=0; for(let k=0;k<=G.h;k++){ let s=0,t=0; if(k<G.h){ const a=val(i-1,k), b=val(i,k); if(b&&!a){ s=1; t=ty(b); } else if(a&&!b){ s=-1; t=ty(a); } } if(s!==s0||t!==t0){ if(s0) run(G.x0+i*CELL,G.z0+deb*CELL,G.x0+i*CELL,G.z0+k*CELL,s0,0,t0); deb=k; s0=s; t0=t; } } }
 const geoQuads=L=>{ const P=[],N=[],U=[],I=[]; for(let q=0;q<L.length;q+=4){ const o=P.length/3; for(let k=0;k<4;k++){ const v=L[q+k]; P.push(v[0],v[1],v[2]); N.push(v[3],0,v[4]); U.push(v[5],v[6]); } I.push(o,o+1,o+2,o,o+2,o+3); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',new T.Float32BufferAttribute(N,3)); g.setAttribute('uv',new T.Float32BufferAttribute(U,2)); g.setIndex(I); return g; };
 murs.forEach((L,t)=>L.length&&sc.add(new T.Mesh(geoQuads(L),t?mats.chambre:mats.papier))); if(plinthes.length) sc.add(new T.Mesh(geoQuads(plinthes),mats.plinthe));
 /* meubles immobiles, fusionnés */
 const fixe=[], lampes=[];
 M.lampes.forEach(([x,z],k)=>{ poser(fixe,'lampe',x,HAUT+.32,z,0); lampes.push({x,y:HAUT-.75,z,c:0xffc98a,f:Math.random()<.3?2:Math.random()<.4?1:0,s:-1}); });
 M.salles.forEach(s=>{ const [dx,dz]=s.dir, ry=lacet(-dx,-dz);
  { /* déco : tapis, posters, bureau, étagère, cartons… (toujours la même pour une chambre donnée) */
   const h=(n)=>{ let v=Math.sin((s.i+1)*12.9898+n*78.233)*43758.5453; return v-Math.floor(v); }, tx=-dz, tz=dx, L=Math.abs(dx)>.5, c=(x,y,z)=>[x,y,z];
   const tapis=[0x5b2333,0x2f4a6b,0x4b5b2f,0x6b4a2f,0x3e2f5b][Math.floor(h(1)*5)], rx=s.cx-dx*.6, rz=s.cz-dz*.6;
   boiteFixe(fixe,rx,.012,rz,L?RD*.42:RW*.55,.02,L?RW*.55:RD*.42,tapis); boiteFixe(fixe,rx,.016,rz,L?RD*.34:RW*.45,.02,L?RW*.45:RD*.34,new THREE.Color(tapis).lerp(new THREE.Color(0xd8c8a8),.35).getHex());
   for(let k=0;k<2;k++){ if(h(2+k)<.35) continue; const side=k?1:-1, px=s.cx+tx*side*(RW/2-.025)+dx*(h(4+k)-.5)*1.4, pz=s.cz+tz*side*(RW/2-.025)+dz*(h(4+k)-.5)*1.4, col=[0xc94f4f,0x4f8fc9,0xd9b44a,0x7ac96a,0xb36ad9,0xe8e0d0][Math.floor(h(6+k)*6)];
    boiteFixe(fixe,px,1.55,pz,L?.55:.02,.75,L?.02:.55,col); boiteFixe(fixe,px+tx*side*-.005,1.55,pz+tz*side*-.005,L?.45:.02,.6,L?.02:.45,0x111111,.25); }
   const sb=h(8)<.5?-1:1, bx=s.cx-dx*(RD/2-.55)+tx*sb*(RW/2-.45), bz=s.cz-dz*(RD/2-.55)+tz*sb*(RW/2-.45);
   if(h(9)<.55){ boiteFixe(fixe,bx,.74,bz,L?.6:1.1,.05,L?1.1:.6,0x6b4a2f); for(const o of [-.45,.45]) boiteFixe(fixe,bx+(L?0:o),.37,bz+(L?o:0),.05,.72,.05,0x3a2818); boiteFixe(fixe,bx,.8,bz,.28,.04,.2,0xd8d0c0); poser(fixe,'chaise',bx+dx*.55,0,bz+dz*.55,lacet(dx,dz)); }
   else { for(let k=0;k<1+Math.floor(h(10)*3);k++) boiteFixe(fixe,bx+alea(-.2,.2),.18+k*.34,bz+alea(-.2,.2),.5,.34,.45,[0x8a6a45,0x9a7a50,0x7a5a38][k%3]); }
   if(h(11)<.6){ const ex=s.cx+tx*-sb*(RW/2-.17), ez=s.cz+tz*-sb*(RW/2-.17); boiteFixe(fixe,ex,1.25,ez,L?.9:.3,.04,L?.3:.9,0x4a3322); boiteFixe(fixe,ex,1.7,ez,L?.9:.3,.04,L?.3:.9,0x4a3322); for(let k=0;k<4;k++) boiteFixe(fixe,ex+(L?-.3+k*.18:0),1.38,ez+(L?0:-.3+k*.18),L?.08:.18,.22,L?.18:.08,[0x8c2f2f,0x2f5a8c,0x2f8c4a,0xc9a23a][k]); }
  }
  s.litsP.forEach(b=>poser(fixe,M.lit,b.x,0,b.z,ry)); poser(fixe,'table_nuit',s.table.x,0,s.table.z,ry+PI);
  const fx=s.cx+dx*(RD/2-.07), fz=s.cz+dz*(RD/2-.07); poser(fixe,'fenetre',fx,.95,fz,ry);
  poser(fixe,'lampe',s.cx,HAUT+.32,s.cz,0); lampes.push({x:s.cx,y:HAUT-.75,z:s.cz,c:0xffd9a8,f:0,s:s.i});
  if(s.type!=='secrete') poser(fixe,'cadre',s.axe==='x'?s.porte.x-.48:s.porte.x,0,s.axe==='x'?s.porte.z:s.porte.z-.48,s.axe==='x'?0:-PI/2);
  if(s.lits===1){ const tx=-dz, tz=dx, ox=s.cx+dx*(RD/2-.4)-tx*1.55, oz=s.cz+dz*(RD/2-.4)-tz*1.55; poser(fixe,'armoire',ox,0,oz,lacet(-dx,-dz)); }
  if(s.i%5===2){ const tx=-dz, tz=dx; poser(fixe,'poupee',s.cx+dx*(RD/2-.35)+tx*1.75,0,s.cz+dz*(RD/2-.35)+tz*1.75,ry+PI+.6); } });
 M.deco.forEach(([n,x,z,r])=>poser(fixe,n,x,0,z,r)); lampes.push({x:M.antre.x,y:2.2,z:M.antre.z,c:0xff2a1a,f:1,s:-1});
 const matFixe=new T.MeshLambertMaterial({vertexColors:true}); sc.add(new T.Mesh(fusion(fixe),matFixe));
 /* portes, tourelles, pièges, veilleuses (ce qui change) */
 const portes=M.salles.map(s=>{ const piv=new T.Group(); piv.position.set(s.axe==='x'?s.porte.x-.48:s.porte.x,0,s.axe==='x'?s.porte.z:s.porte.z-.48); piv.rotation.y=s.axe==='x'?0:-PI/2; sc.add(piv);
  let me; if(s.type==='secrete'){ const g=new T.BoxGeometry(.96,2.1,.14); g.translate(.48,1.05,0); me=new T.Mesh(g,mats.fissure); } else me=new T.Mesh(MOD.porte1[0].g,matFixe); piv.add(me);
  const deb=new T.Group(); for(let k=0;k<5;k++){ const b=new T.Mesh(new T.BoxGeometry(alea(.2,.6),.05,alea(.1,.25)),mat===mat?new T.MeshLambertMaterial({color:0x5a3e28}):mat); b.position.set(alea(.1,.9),.03,alea(-.5,.5)); b.rotation.set(0,alea(0,3),alea(-.2,.2)); deb.add(b); } deb.visible=false; piv.add(deb);
  const tours=s.tours.map(p=>{ const t=instance('tourelle',mat); t.g.position.set(p.x,0,p.z); t.g.visible=false; const l=new T.Sprite(lueur(0xb388ff)); l.position.set(0,.02,.26); l.scale.setScalar(.35); t.p.tete.add(l); t.l=l; sc.add(t.g); return t; });
  const pg=instance('piege',mat); pg.g.position.set(s.piege.x,0,s.piege.z); pg.g.visible=false; sc.add(pg.g);
  const vl=instance('veilleuse',mat); vl.g.position.set(s.table.x,.55,s.table.z); vl.g.visible=false; const vs=new T.Sprite(lueur(0xffe9a0)); vs.position.y=.28; vs.scale.setScalar(.6); vl.g.add(vs); sc.add(vl.g);
  return {piv,me,deb,tours,pg,vl,niv:-1,ang:0,sec:s.type==='secrete',choc:0}; });
 /* lumières : un petit groupe de lampes déplacé vers les plus proches de la caméra */
 const pool=[...Array(6)].map(()=>{ const l=new T.PointLight(0xffc98a,0,10,2); sc.add(l); return l; });
 const torche=new T.SpotLight(0xfff1d8,0,15,.55,.55,1.4); torche.target=new T.Object3D(); sc.add(torche,torche.target);
 const rayons=[...Array(14)].map(()=>{ const m=new T.Mesh(new T.CylinderGeometry(.025,.025,1,5,1,true),new T.MeshBasicMaterial({color:0xc9a8ff,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false,fog:false})); m.visible=false; sc.add(m); return m; });
 /* personnages */
 const noms={}; const etiquette=(t,c)=>{ const k=t+c; if(noms[k]) return noms[k]; const cv=document.createElement('canvas'); cv.width=256; cv.height=64; const x=cv.getContext('2d'); x.font='700 30px system-ui'; x.textAlign='center'; x.lineWidth=6; x.strokeStyle='#000'; x.strokeText(t,128,42); x.fillStyle=c; x.fillText(t,128,42); return noms[k]=new T.SpriteMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false}); };
 const gens={}, monstres=[], objets={}, sang=[];
 ren.localClippingEnabled=true; const coupe=new T.Plane(new T.Vector3(0,-1,0),1.3), aDecouper=[mats.papier,mats.chambre,mats.plinthe,mats.fissure,matFixe], camO=new T.OrthographicCamera(-5,5,5,-5,.1,90);
 const marques=[...Array(10)].map(()=>{ const g=new T.Group(), an=new T.Mesh(new T.RingGeometry(.2,.27,28),new T.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:.9,depthWrite:false,fog:false,side:T.DoubleSide})); an.rotation.x=-PI/2; an.position.y=.03; const sp=new T.Sprite(); sp.scale.set(1.25,.31,1); sp.position.y=.55; g.add(an,sp); g.visible=false; g.an=an; g.sp=sp; sc.add(g); return g; });
 const ray=new T.Raycaster(), sol0=new T.Plane(new T.Vector3(0,1,0),0);
 ren.domElement.addEventListener('pointerup',e=>{ if(!R.iso||!R.hits?.length) return; const r=ren.domElement.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),camO); const p=new T.Vector3(); if(!ray.ray.intersectPlane(sol0,p)) return;
  let best=null,bd=1e9; for(const h of R.hits){ const dd=H(h.x-p.x,h.z-p.z); if(dd<h.r&&dd<bd){ bd=dd; best=h; } } if(best){ SON.init(); SON.clic(); const [k,v,w]=best.cf.split(':'); action({k2:'ach',q:v,s:+w||0}); } });
 const R={ren,sc,cam,M,ci,portes,pool,lampes,torche,rayons,gens,monstres,objets,mat,matN,hemi,lueur,etiquette,sang,TX,t:0,camO,marques,hits:[],iso:false,
  metIso(on){ if(R.iso===on) return; R.iso=on; for(const m of aDecouper){ m.clippingPlanes=on?[coupe]:null; m.needsUpdate=true; } plaf.visible=!on; sc.fog.density=on?.012:.085; },
  dispose(){ ren.dispose(); ren.domElement.remove(); sc.traverse(o=>{ o.geometry?.dispose?.(); }); } };
 return R; }

/* Un personnage de la partie */
function perso(R,j){ const T=THREE; let o=R.gens[j.id]; if(o) return o; const it=instance(MODP[j.p]||'leo',R.mat); R.sc.add(it.g);
 const n=new T.Sprite(R.etiquette((S.e.noms[j.id]||'?').slice(0,14)+(j.bot?' 🤖':''),j.id===moi?'#ffe08a':'#ffffff')); n.scale.set(1.5,.375,1); n.position.y=2.1; it.g.add(n);
 return R.gens[j.id]={...it,n,x:j.x,z:j.z,a:j.a,ph:0,v:0,mort:0,sang:null}; }
function monstre(R,k,ty){ const T=THREE; let o=R.monstres[k]; if(o&&o.ty===ty) return o; if(o) R.sc.remove(o.g);
 const it=instance(MONSTRES[ty].mod,R.mat); R.sc.add(it.g); const yeux=[[[-.05,.26,.15],[.05,.26,.15]],[[-.1,.31,.255],[.1,.31,.255]],[[-.08,.05,.51],[.08,.05,.51],[-.14,.12,.43],[.14,.12,.43]]][ty];
 const tete=it.p.tete; yeux.forEach(p=>{ const s=new T.Sprite(R.lueur(ty===0?0xfff3c0:0xff2a2a)); s.position.set(...p); s.scale.setScalar(ty===2?.12:.16); tete.add(s); });
 const l=new T.PointLight(0xff2010,.9,5,2); l.position.set(0,ty===2?1:2.2,.4); it.g.add(l);
 return R.monstres[k]={...it,ty,x:null,z:null,a:0,ph:0,coup:0,pas:0,l}; }

function vise(o,x,y,z){ o.lookAt(x,y,z); }
/* Une image */
function rendre3d(R,dt,t){ const T=THREE, d=V.d, M=R.M, cam=R.cam; if(!d) return; R.t+=dt; const k=monIndex(), me=d.j[k], maSalle=me?.room??-1, nuit=d.ph>=1;
 /* joueurs */
 const vus=new Set();
 d.j.forEach(j=>{ const o=perso(R,j); vus.add(j.id); let x=j.x, z=j.z, a=j.a; if(j.id===moi&&V.moi&&j.viv&&j.room<0){ x=V.moi.x; z=V.moi.z; a=V.moi.a; }
  const g=o.g, s=j.room>=0?M.salles[j.room]:null;
  if(!j.viv){ if(!o.mort){ o.mort=1; o.mx=o.x; o.mz=o.z; const p=new T.Mesh(new T.PlaneGeometry(1.6,1.6),new T.MeshLambertMaterial({map:R.TX.sang,transparent:true,depthWrite:false})); p.rotation.x=-PI/2; p.position.set(o.x,.015,o.z); R.sc.add(p); o.sang=p; }
   g.position.set(o.mx,.12,o.mz); g.rotation.order='YXZ'; g.rotation.set(-PI/2,o.a,0); o.n.visible=false; for(const q of ['brasG','brasD']) o.p[q].rotation.x=-1.4; return; }
  if(s){ const b=s.litsP[j.lit]||s.litsP[0], [dx,dz]=s.dir, hy=M.lit==='lit'?.68:.8; g.rotation.order='YXZ'; g.rotation.set(-PI/2,lacet(-dx,-dz),0); g.position.set(b.x-dx*.9,hy,b.z-dz*.9); o.x=b.x; o.z=b.z; o.n.visible=false;
   for(const q of ['brasG','brasD','jambeG','jambeD']) o.p[q].rotation.set(0,0,0); o.p.torse.position.y=.86+Math.sin(R.t*1.3+j.k)*.008; g.visible=true; return; }
  const kk=Math.min(1,dt*10), px=o.x, pz=o.z; o.x+=(x-o.x)*(j.id===moi?1:kk); o.z+=(z-o.z)*(j.id===moi?1:kk); if(H(x-o.x,z-o.z)>4){ o.x=x; o.z=z; }
  const v=H(o.x-px,o.z-pz)/Math.max(dt,.001); o.v+=(v-o.v)*Math.min(1,dt*8); let da=((a-o.a+PI*3)%(PI*2))-PI; o.a+=da*Math.min(1,dt*12);
  g.rotation.order='YXZ'; g.rotation.set(0,o.a,0); g.position.set(o.x,0,o.z); g.visible=H(o.x-cam.position.x,o.z-cam.position.z)<30; o.n.visible=j.id!==moi;
  const w=Math.min(1,o.v/3); o.ph+=dt*o.v*2.4; const sw=Math.sin(o.ph)*.75*w; o.p.jambeG.rotation.x=sw; o.p.jambeD.rotation.x=-sw; o.p.brasG.rotation.x=-sw*.8; o.p.brasD.rotation.x=sw*.8; o.p.torse.position.y=.86+Math.abs(Math.cos(o.ph))*.04*w; o.p.tete.rotation.x=0; });
 for(const id in R.gens) if(!vus.has(id)){ R.sc.remove(R.gens[id].g); delete R.gens[id]; }
 /* monstres */
 d.m.forEach((m,i)=>{ const o=monstre(R,i,m.ty); if(o.x===null){ o.x=m.x; o.z=m.z; o.a=m.a; } const px=o.x, pz=o.z, kk=Math.min(1,dt*6); o.x+=(m.x-o.x)*kk; o.z+=(m.z-o.z)*kk; if(H(m.x-o.x,m.z-o.z)>5){ o.x=m.x; o.z=m.z; }
  let da=((m.a-o.a+PI*3)%(PI*2))-PI; o.a+=da*Math.min(1,dt*6); const v=H(o.x-px,o.z-pz)/Math.max(dt,.001); o.g.position.set(o.x,0,o.z); o.g.rotation.y=o.a; o.g.visible=m.et!==0||d.ph>=1||H(o.x-cam.position.x,o.z-cam.position.z)<14;
  o.ph+=dt*(1+v*1.6); const P=o.p, at=m.et===2, ss=m.et===7, rt=R.t;
  if(m.ty===0){ P.corps.rotation.z=Math.sin(rt*.9)*.04; o.g.position.y=Math.sin(rt*1.7)*.04+.02; P.tete.rotation.z=Math.sin(rt*.6)*.35+(ss?Math.sin(rt*30)*.2:0); P.tete.rotation.x=at?-.25:.1;
   const b=at?-1.9+Math.max(0,Math.sin(rt*7.4))*1.1:-.35+Math.sin(o.ph)*.15; P.brasG.rotation.x=b; P.brasD.rotation.x=at?-1.9+Math.max(0,Math.sin(rt*7.4+1.6))*1.1:-.35-Math.sin(o.ph)*.15; }
  else if(m.ty===1){ const sw=Math.sin(o.ph*2.2)*.6*Math.min(1,v/2); P.jambeG.rotation.x=sw; P.jambeD.rotation.x=-sw; P.tete.rotation.z=Math.round(Math.sin(rt*1.3)*3)/3*.3; P.machoire.rotation.x=.25+Math.max(0,Math.sin(rt*(at?9:2)))*.35;
   P.brasG.rotation.x=at?-2.2+Math.max(0,Math.sin(rt*7))*1.4:Math.sin(o.ph*2.2)*.3; P.brasD.rotation.x=at?-2.2+Math.max(0,Math.sin(rt*7+1.7))*1.4:-Math.sin(o.ph*2.2)*.3; P.corps.rotation.y=Math.sin(rt*1.1)*.1; }
  else { for(let q=0;q<6;q++){ const pp=P['p'+q]; if(pp){ pp.rotation.x=Math.sin(o.ph*3.2+q*1.7)*.35; pp.rotation.y=Math.cos(o.ph*3.2+q*1.7)*.18; } } P.corps.position.y=.7+Math.sin(o.ph*6.4)*.04; P.tete.rotation.x=at?-.3+Math.max(0,Math.sin(rt*8))*.6:Math.sin(rt*.8)*.1; P.tete.rotation.y=Math.sin(rt*1.4)*.25; }
  o.l.intensity=ss?.2:.9+Math.sin(rt*9)*.15;
  /* les bruits */
  const p=cam.position, dist=H(o.x-p.x,o.z-p.z), vol=borne(1-dist/22,0,1)*(maSalle>=0&&m.ci!==maSalle?.55:1);
  if(at){ o.coup-=dt; if(o.coup<=0){ o.coup=.85; SON.coup(m.ci===maSalle?1:vol); const pt=R.portes[m.ci]; if(pt) pt.choc=1; } } else if(v>.4){ o.pas-=dt; if(o.pas<=0){ o.pas=m.ty===2?.22:m.ty===1?.7:.55; SON.pas(vol*(m.ty===2?.5:1),m.ty===1?1.3:1); } } });
 for(let i=d.m.length;i<R.monstres.length;i++) if(R.monstres[i]){ R.sc.remove(R.monstres[i].g); R.monstres[i]=null; }
 R.monstres.length=d.m.length;
 /* portes et défenses */
 d.r.forEach((r,i)=>{ const s=M.salles[i], P=R.portes[i]; const niv=r.casse?-2:[1,2,3,3,4,4][r.pl]; if(niv!==P.niv){ P.niv=niv; if(niv>0&&!P.sec) P.me.geometry=MOD['porte'+niv][0].g; P.me.visible=niv>0; P.deb.visible=niv===-2; }
  const voulu=r.casse?0:r.ferme?0:-1.35*(s.axe==='x'?s.cote:-s.cote); P.ang+=(voulu-P.ang)*Math.min(1,dt*4); P.choc=Math.max(0,P.choc-dt*3);
  P.piv.rotation.y=(s.axe==='x'?0:-PI/2)+P.ang+(P.choc?Math.sin(R.t*60)*.03*P.choc:0); P.me.position.z=P.choc*.05*(s.axe==='x'?-s.cote:s.cote);
  P.tours.forEach((tt,k)=>{ const l=r.tours[k]; tt.g.visible=l>0; if(l>0){ tt.p.tete.scale.setScalar(1+.07*l); tt.l.material.color.setHex(r.coupe||r.cri?0x220022:[0xb388ff,0x9a7cff,0x7aa8ff,0xff7ad9,0xff4040][l-1]); } });
  P.pg.g.visible=r.piege>0; P.pg.g.scale.setScalar(r.piege>1?1.3:1); P.vl.g.visible=r.veil>0; P.vl.g.children.at(-1).scale.setScalar(r.coupe?.1:.45+.2*r.veil); });
 /* rayons des tourelles */
 let nr=0; const p=cam.position;
 d.r.forEach((r,i)=>{ if(r.casse||r.coupe||r.cri||!r.tours.some(Boolean)) return; const s=M.salles[i]; for(const m of d.m){ const o=R.monstres[d.m.indexOf(m)]; if(!o) continue; const dd=H(o.x-s.porte.x,o.z-s.porte.z); if(!(m.et===2&&(m.ci===i||dd<5.6)||m.et===3&&dd<PORTEE*.7)) continue;
  R.portes[i].tours.forEach((tt,k)=>{ if(!r.tours[k]) return; const hy=m.ty===2?.8:1.5; tt.p.tete.lookAt(o.x,hy,o.z); if(nr<R.rayons.length&&Math.random()<.8){ const ry=R.rayons[nr++], a=new T.Vector3(); tt.l.getWorldPosition(a); const b=new T.Vector3(o.x+alea(-.15,.15),hy+alea(-.2,.2),o.z+alea(-.15,.15)), l=a.distanceTo(b);
    ry.visible=true; ry.position.copy(a).lerp(b,.5); ry.scale.set(1+r.tours[k]*.3,l,1+r.tours[k]*.3); ry.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize()); ry.material.opacity=alea(.35,.85); } });
  if(H(s.porte.x-p.x,s.porte.z-p.z)<10&&Math.random()<dt*3) SON.zap(.5); } });
 for(let i=nr;i<R.rayons.length;i++) R.rayons[i].visible=false;
 /* objets par terre */
 const vk=new Set(); d.pk.forEach(q=>{ vk.add(q.i); let o=R.objets[q.i]; const nom={s:'sel',k:'kit',r:'radio',f:'fusible',o:'piece'}[q.o]; if(!o){ o=instance(nom,R.mat); const l=new T.Sprite(R.lueur(q.o==='o'?0xffd34a:0x9ad8ff)); l.scale.setScalar(.9); l.position.y=.2; o.g.add(l); R.sc.add(o.g); R.objets[q.i]=o; }
  o.g.position.set(q.x,.25+Math.sin(R.t*2+q.i)*.08,q.z); o.g.rotation.y=R.t*1.5+q.i; o.g.scale.setScalar(q.o==='o'?1.6:1.5); });
 for(const i in R.objets) if(!vk.has(+i)){ R.sc.remove(R.objets[i].g); delete R.objets[i]; }
 /* caméra */
 camera(R,dt,me,maSalle);
 /* lumières les plus proches */
 const cx=cam.position.x, cz=cam.position.z; const tri=R.lampes.map((l,i)=>[H(l.x-cx,l.z-cz),i]).sort((a,b)=>a[0]-b[0]).slice(0,R.pool.length);
 tri.forEach(([dd,i],n)=>{ const l=R.lampes[i], L=R.pool[n]; L.position.set(l.x,l.y,l.z); let f=1; if(l.f===2) f=Math.random()<.08?.05:(.6+.4*Math.sin(R.t*23+i)); else if(l.f===1) f=.85+.15*Math.sin(R.t*3+i)*Math.sin(R.t*11.7+i);
  let c=l.c, I=nuit?.95:1.25; if(l.s>=0){ const r=d.r[l.s]; if(r.coupe) f=.03; if(r.casse) f*=.25; const att=d.m.some(m=>m.ci===l.s&&m.et===2); if(att){ c=0xff2a2a; f*=.7+.3*Math.sin(R.t*8); } I=1.3; } L.color.setHex(c); L.intensity=I*f; L.distance=l.s>=0?7:10; });
 R.hemi.intensity=R.iso?.62:CF.el.classList.contains('camera')?.75:d.ph>=1?.2:.3;
 marquesIso(R,d,me);
 R.ren.render(R.sc,R.iso?R.camO:cam); }
/* Les emplacements cliquables de sa chambre, en vue iso */
function emplacements(d,M,me){ const out=[]; if(!me||!me.viv||me.room<0) return out; const r=d.r[me.room], s=M.salles[me.room], or=me.or, P=c=>Math.ceil(c*(me.p===1?.9:1)), [dx,dz]=s.dir;
 const add=(x,z,cf,t,prix,niv)=>out.push({x,z,r:.5,cf,t:prix===null?t+' max':t+' '+prix+'🪙',ok:prix!==null&&or>=prix,vide:!niv});
 s.tours.forEach((p,j)=>{ const l=r.tours[j]; add(p.x,p.z,'ach:tour:'+j,l?'🔦'+l+' ↑':'＋🔦',l<5?P(TOURC[l]):null,l); });
 add(s.piege.x,s.piege.z,'ach:piege',r.piege?'🪤 ↑':'＋🪤',r.piege<2?P(PIEGEC[r.piege]):null,r.piege);
 add(s.table.x,s.table.z,'ach:veil',r.veil?'🌙 ↑':'＋🌙',r.veil<2?P(VEILC[r.veil]):null,r.veil);
 const b=s.litsP[me.lit]||s.litsP[0], l=r.ll[me.lit]; add(b.x-dx*.5,b.z-dz*.5,'ach:lit','🛏️'+(l+1)+' ↑',l<5?P(LITC[l]):null,1);
 add(s.porte.x+dx*.6,s.porte.z+dz*.6,'ach:porte','🚪'+(r.pl+1)+' ↑',r.pl<5?P(PORTEC[r.pl]):null,1);
 return out; }
function marquesIso(R,d,me){ const l=R.iso?emplacements(d,R.M,me):[]; R.hits=l; const t=R.t;
 R.marques.forEach((g,i)=>{ const h=l[i]; g.visible=!!h; if(!h) return; g.position.set(h.x,0,h.z); const pul=h.vide?1+.15*Math.sin(t*4):1; g.an.scale.setScalar(pul); g.an.material.color.setHex(h.ok?0xffd166:0x888888); g.an.material.opacity=h.vide?.95:.5;
  const k=h.t+(h.ok?'1':'0'); if(g.k!==k){ g.k=k; g.sp.material=R.etiquette(h.t,h.ok?'#ffe08a':'#aaaaaa').clone(); g.sp.material.depthTest=false; g.sp.renderOrder=20; g.an.material.depthTest=false; g.an.renderOrder=19; } }); }

/* La caméra : derrière soi dehors, dans la chambre la nuit, sur la porte en mode caméra, sur le monstre quand on est mort */
function camera(R,dt,me,maSalle){ const T=THREE, cam=R.cam, M=R.M, d=V.d, el=CF.el; let mode='spectre';
 if(V.peur>0) mode='peur'; else if(S.p==='pret') mode='intro'; else if(me&&me.viv&&me.room<0) mode='dehors'; else if(me&&me.viv) mode=V.vue==='couloir'?'couloir':'chambre';
 el.classList.toggle('camera',mode==='couloir');
 const lisse=(x,y,z,lx,ly,lz,k=6)=>{ const f=Math.min(1,dt*k); cam.position.x+=(x-cam.position.x)*f; cam.position.y+=(y-cam.position.y)*f; cam.position.z+=(z-cam.position.z)*f; V.look=V.look||new T.Vector3(lx,ly,lz); V.look.x+=(lx-V.look.x)*f; V.look.y+=(ly-V.look.y)*f; V.look.z+=(lz-V.look.z)*f; cam.lookAt(V.look); };
 const recule=(x,z,tx,tz)=>{ const dd=H(tx-x,tz-z), n=Math.ceil(dd/.1); let bx=x,bz=z; for(let i=1;i<=n;i++){ const px=x+(tx-x)*i/n, pz=z+(tz-z)*i/n, v=cel(M,px,pz); if(!v||(v>=10&&v<500&&d.r[v-10].ferme&&!d.r[v-10].casse)) break; bx=px; bz=pz; } const k=Math.max(0,H(bx-x,bz-z)-.3)/Math.max(dd,.001); return [x+(tx-x)*k,z+(tz-z)*k]; };
 R.torche.intensity=0; R.metIso(mode==='chambre');
 if(mode==='peur'){ const m=V.d.m.reduce((a,b)=>!a||H(b.x-V.moi.x,b.z-V.moi.z)<H(a.x-V.moi.x,a.z-V.moi.z)?b:a,null), o=m&&R.monstres[V.d.m.indexOf(m)];
  if(o){ const hy=o.ty===2?.85:o.ty===1?2.15:2.4, fx=Math.sin(o.a), fz=Math.cos(o.a); cam.position.set(o.x+fx*(o.ty===2?1.7:.75)+alea(-.04,.04),hy+alea(-.04,.04),o.z+fz*(o.ty===2?1.7:.75)); cam.lookAt(o.x+fx*(o.ty===2?1.2:0),hy,o.z+fz*(o.ty===2?1.2:0)); V.look=null; } return; }
 if(mode==='intro'){ const t=R.t*.12; lisse(M.spawn.x+Math.cos(t)*4,2.2,M.spawn.z+Math.sin(t)*4,M.spawn.x,1,M.spawn.z,2); return; }
 if(mode==='dehors'){ const m=V.moi, fx=Math.sin(V.yaw), fz=Math.cos(V.yaw), [cx,cz]=recule(m.x,m.z,m.x-fx*3.4,m.z-fz*3.4); lisse(cx,2.05,cz,m.x+fx*1.6,1.1,m.z+fz*1.6,7);
  R.torche.position.set(m.x+Math.sin(m.a)*.3,1.35,m.z+Math.cos(m.a)*.3); R.torche.target.position.set(m.x+Math.sin(m.a)*6,.5,m.z+Math.cos(m.a)*6); R.torche.intensity=1.5; return; }
 if(mode==='chambre'){ const s=M.salles[maSalle], [dx,dz]=s.dir, tx=-dz, tz=dx, cx=s.cx-dx*.75, cz=s.cz-dz*.75; cam.position.set(cx,1.3,cz); V.look=null;
  const O=R.camO, D=22; O.position.set(cx+(-dx*.62+tx*.42)*D,D*.95,cz+(-dz*.62+tz*.42)*D); O.lookAt(cx,.2,cz);
  const W=el.clientWidth, Hh=el.clientHeight, haut=52, bas=Math.max(haut+120,Hh-($('cf-bas')?.offsetHeight||0)-4), us=bas-haut, ppw=Math.min(W/(RW+1.2),us/((RD+1.6)*.66+.5)), cy=haut+us/2;
  O.left=-W/2/ppw; O.right=W/2/ppw; O.top=cy/ppw; O.bottom=-(Hh-cy)/ppw; O.near=.1; O.far=90; O.updateProjectionMatrix(); return; }
 if(mode==='couloir'){ const s=M.salles[maSalle], [dx,dz]=s.dir, tx=-dz, tz=dx; lisse(s.porte.x-dx*(CW+.05)+tx*1.3,2.45,s.porte.z-dz*(CW+.05)+tz*1.3,s.porte.x,1,s.porte.z,8); return; }
 /* esprit / spectateur : on suit le monstre ou un joueur en vie */
 const cibles=[...d.m.map((m,i)=>['m',i]),...d.j.filter(j=>j.viv).map(j=>['j',j.k])]; if(!cibles.length) return; const c=cibles[V.suivi%cibles.length];
 let x,z,a; if(c[0]==='m'){ const o=R.monstres[c[1]]; if(!o) return; x=o.x; z=o.z; a=o.a; } else { const o=R.gens[d.j[c[1]].id]; if(!o) return; x=o.x; z=o.z; a=o.a; const j=d.j[c[1]]; if(j.room>=0){ const s=M.salles[j.room]; lisse(s.porte.x-s.dir[0]*(CW+.05),2.45,s.porte.z-s.dir[1]*(CW+.05),s.porte.x,1,s.porte.z,4); return; } }
 const fx=Math.sin(a), fz=Math.cos(a), [cx,cz]=recule(x,z,x-fx*4,z-fz*4); lisse(cx,2.4,cz,x+fx*2,1.1,z+fz*2,4); }

/* ---------- L'écran du jeu ---------- */
function construireEcran(){ const el=document.createElement('div'); el.className='cf'; el.id='cf';
 el.innerHTML=`<div class="ov vig"></div><div class="ov rouge" id="cf-rouge"></div><div class="ov cctv"></div><div class="rec" id="cf-rec">● REC</div><div class="peur" id="cf-peur"></div>
 <div class="haut"><div id="cf-ph"></div><div class="or" id="cf-or"></div></div>
 <div class="coin"><canvas class="carte2" id="cf-mini" width="256" height="256" aria-label="Plan"></canvas><button id="cf-mode" title="Passer en 2D / 3D" aria-label="Passer en 2D ou 3D">${MODE==='2d'?'3D':'2D'}</button><button id="cf-vue" title="Changer de vue (V)" aria-label="Changer de vue">👁️</button><button id="cf-plein" title="Plein écran" aria-label="Plein écran">⛶</button><button id="cf-mus" title="Musique" aria-label="Couper la musique">${SON.mon?'🎵':'🔕'}</button><button id="cf-son" title="Son" aria-label="Couper le son">🔊</button></div>
 <div class="msgs" id="cf-msgs"></div><div class="bas" id="cf-bas"></div><div class="voile" id="cf-voile">⏳ Chargement du dortoir…</div>`;
 el.addEventListener('pointerdown',()=>SON.init(),true); el.addEventListener('keydown',()=>SON.init(),true);
 el.addEventListener('click',e=>{ SON.init(); const b=e.target.closest('button'); if(!b) return; if(b.id==='cf-vue'){ basculerVue(); return; } if(b.id==='cf-mode'){ choisirMode(MODE==='2d'?'3d':'2d'); return; } if(b.id==='cf-plein'){ pleinEcran(); return; } if(b.id==='cf-mus'){ b.textContent=SON.basculerMus()?'🎵':'🔕'; return; } if(b.id==='cf-son'){ b.textContent=SON.basculer()?'🔊':'🔇'; return; }
  const a=b.dataset.cf; if(!a) return; const [k,v,w]=a.split(':'); if(k==='ach') action({k2:'ach',q:v,s:+w||0}); else if(k==='obj') action({k2:'obj',o:v}); else if(k==='ferme') action({k2:'ferme'}); else if(k==='hant') action({k2:'hant'}); else if(k==='suivre'){ V.suivi++; } });
 return el; }
function basculerVue(){ if(!V) return; V.vue=V.vue==='chambre'?'couloir':'chambre'; }
addEventListener('keydown',e=>{ if(S?.jeu!==K||S.p!=='course'||/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; if(e.code==='KeyV'){ basculerVue(); } });
const mmss=s=>{ s=Math.max(0,Math.ceil(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
function bouton(cf,ic,t,c,dis,urg){ return `<button data-cf="${cf}" ${dis?'disabled':''} class="${urg?'urg':''}"><i>${ic}</i>${t}${c!==''?`<small>${c}</small>`:''}</button>`; }
function panneau(){ const d=V.d, k=monIndex(), me=d?.j[k];
 if(S.p==='res'){ const r=S.e.res; if(!r) return ''; return `<div class="info" style="font-size:18px">${r.v==='tue'?'💀 Le monstre est vaincu !':r.v==='aube'?'🌅 L’aube se lève. '+r.surv.length+' survivant'+(r.surv.length>1?'s':''):(r.surv.length?'🩸 Tous les humains ont été attrapés…':'🩸 Tout le monde a été attrapé…')}</div>`; }
 if(!me) return `<div class="info">Tu regardes la partie. Tu joueras à la prochaine !</div><div class="pan">${bouton('suivre','🎥','Suivre','',0)}</div>`;
 if(!me.viv){ const pret=me.hant<=0&&d.ph===1; return `<div class="info">👻 Tu es un esprit. Tu peux encore ralentir le monstre !</div><div class="pan">${bouton('hant','👻','Hanter',pret?'prêt':me.hant+' s',!pret)}${bouton('suivre','🎥','Suivre','',0)}</div>`; }
 const inv=[...me.inv].map(o=>OBJ[o]?OBJ[o][0]:'').join(' ');
 if(me.room<0) return `<div class="info">${d.ph===0?'🏃 Trouve une chambre libre et entre dedans !':'😱 Le couvre-feu est passé : entre vite dans une chambre vide !'}<br><small>${matchMedia('(pointer:coarse)').matches?'Glisse ton doigt sur l’écran pour courir':'ZQSD ou flèches pour courir'}${inv?' · '+inv:''}</small></div>`;
 const r=d.r[me.room], or=me.or, P=c=>Math.ceil(c*(me.p===1?.9:1)), s=d.M.salles[me.room], att=d.m.find(m=>m.ci===me.room&&(m.et===1||m.et===2)), frappe=att?.et===2;
 const l=r.ll[me.lit], b=[];
 const deux=MODE==='2d'||V.vue!=='couloir'; if(!deux){b.push(bouton('ach:lit','🛏️','Lit '+(l+1),l<5?P(LITC[l]):'max',l>=5||or<P(LITC[l])));
 b.push(bouton('ach:porte','🚪','Porte '+(r.pl+1),r.pl<5?P(PORTEC[r.pl]):'max',r.pl>=5||or<P(PORTEC[r.pl]),frappe&&r.pv<r.pmax*.4&&r.pl<5&&or>=P(PORTEC[r.pl])));
 } const rc=P(20+15*r.pl); b.push(bouton('ach:rep','🔧','Réparer',r.rep>0?r.rep+' s':rc,r.rep>0||r.pv>=r.pmax||or<rc,frappe&&r.pv<r.pmax*.5&&!r.rep&&or>=rc));
 if(!deux) r.tours.forEach((t,i)=>b.push(bouton('ach:tour:'+i,'🔦',t?'Tourelle '+(t+1):'Tourelle',t<5?P(TOURC[t]):'max',t>=5||or<P(TOURC[t]))));
 if(!deux) b.push(bouton('ach:piege','🪤',r.piege?'Piège 2':'Piège',r.piege<2?P(PIEGEC[r.piege]):'max',r.piege>=2||or<P(PIEGEC[r.piege])));
 if(!deux) b.push(bouton('ach:veil','🌙',r.veil?'Veilleuse 2':'Veilleuse',r.veil<2?P(VEILC[r.veil]):'max',r.veil>=2||or<P(VEILC[r.veil])));
 b.push('<span class="sep"></span>'); for(const o of me.inv) b.push(bouton('obj:'+o,OBJ[o][0],'Utiliser','',0,(o==='s'&&frappe)||(o==='k'&&r.pv<r.pmax*.5)||(o==='f'&&r.coupe)||(o==='r'&&frappe)));
 b.push('<span class="sep"></span>'); for(const o of 'skrf') b.push(bouton('ach:'+o,OBJ[o][0],OBJ[o][1],P(OBJ[o][2]),me.inv.length>=3||or<P(OBJ[o][2])));
 if(!r.ferme) b.unshift(bouton('ferme','🔒','Fermer','',0));
 const pv=Math.max(0,r.pv/r.pmax*100);
 return `<div class="info">${frappe?'⚠️ <b style="color:#ff6b6b">On frappe à ta porte !</b>':att?'👣 Ça vient vers ta chambre…':r.coupe?'🔌 Plus de courant : tes tourelles sont éteintes':s.type==='secrete'?'🕯️ Pièce secrète : ton lit rapporte 50 % de plus':(deux?'➕ Touche ta chambre pour acheter · ':'')+'🛏️ Tu dors : '+Math.round(LIT[l]*(me.p===5?1.12:1)*(s.type==='secrete'?1.5:1))+' 🪙 par seconde'}</div>
  <div class="barre" title="Porte"><i style="width:${pv}%"></i></div><div class="pan">${b.join('')}</div>`; }
function minicarte(R){ const c=$('cf-mini'); if(!c) return; const x=c.getContext('2d'), M=R.M, G=M.g, d=V.d, w=c.width, sx=w/Math.max(G.x1-G.x0,G.z1-G.z0), ox=(w-(G.x1-G.x0)*sx)/2, oz=(w-(G.z1-G.z0)*sx)/2, X=v=>ox+(v-G.x0)*sx, Z=v=>oz+(v-G.z0)*sx;
 x.clearRect(0,0,w,w); x.fillStyle='#55585e'; for(const r of [...M.cou,...M.zones]) x.fillRect(X(r.x0),Z(r.z0),(r.x1-r.x0)*sx,(r.z1-r.z0)*sx);
 const k=monIndex(), me=d.j[k]; M.salles.forEach((s,i)=>{ const r=d.r[i]; if(!r.vu) return; x.fillStyle=r.casse?'#7a1a1a':me&&me.room===i?'#2f9e5f':r.occ.some(o=>o>=0)?(r.ferme?'#3b4a6b':'#4a6b9b'):'#26282e'; x.fillRect(X(s.x0),Z(s.z0),(s.x1-s.x0)*sx,(s.z1-s.z0)*sx); if(!r.ferme&&!r.casse&&r.occ.includes(-1)){ x.strokeStyle='#9be7b0'; x.lineWidth=2; x.strokeRect(X(s.x0)+1,Z(s.z0)+1,(s.x1-s.x0)*sx-2,(s.z1-s.z0)*sx-2); } });
 if(d.ph===0) for(const p of d.pk){ x.fillStyle='#ffd34a'; x.fillRect(X(p.x)-2,Z(p.z)-2,4,4); }
 d.j.forEach(j=>{ if(!j.viv||j.room>=0||j.k===k) return; x.fillStyle='#ddd'; x.beginPath(); x.arc(X(j.x),Z(j.z),3,0,7); x.fill(); });
 d.m.forEach(m=>{ x.fillStyle='#ff2a2a'; x.beginPath(); x.arc(X(m.x),Z(m.z),5+Math.sin(performance.now()/150)*1.5,0,7); x.fill(); });
 if(V.moi&&me?.viv){ const m=V.moi; x.save(); x.translate(X(m.x),Z(m.z)); x.rotate(-m.a+PI); x.fillStyle='#fff'; x.beginPath(); x.moveTo(0,7); x.lineTo(5,-5); x.lineTo(-5,-5); x.fill(); x.restore(); } }

let tUI=0, tMini=0, tCoeur=0, tChuch=20;
function dessiner(t,dt){ const host=$('cf-hote'); if(!host) return; if(!CF.el) CF.el=construireEcran(); if(CF.el.parentNode!==host) host.append(CF.el);
 const e=S.e, voile=$('cf-voile'); SON.fond(.9);
 const deux=MODE==='2d', el=CF.el; let R=CF.R;
 if(!deux&&!MOD){ voile.style.opacity=1; voile.innerHTML=etatCharge()+'<small><button data-cfmode="2d" style="pointer-events:auto">🗺️ Jouer en 2D en attendant</button></small>'; return; }
 if(!deux){ if(!CF.R||CF.seed!==e.seed){ CF.R?.dispose(); CF.R=creerRendu(CF.el,carte(e.c),e.c); CF.seed=e.seed; V.look=null; } R=CF.R; const w=el.clientWidth, h=el.clientHeight; if(R.w!==w||R.h!==h){ R.w=w; R.h=h; R.ren.setSize(w,h,false); R.cam.aspect=w/Math.max(1,h); R.cam.updateProjectionMatrix(); } }
 if(R){ R.ren.domElement.style.display=deux?'none':''; R.ren.domElement.id=deux?'route3d':'route'; } if(P2.c){ P2.c.style.display=deux?'':'none'; P2.c.id=deux?'route':'route2d'; } if(deux) el.classList.remove('camera');
 if(S.p==='pret'||!V.d){ voile.style.opacity=S.p==='pret'?.55:1; voile.innerHTML=`🌙 ${CARTES[e.c][0]}<small>${MONSTRES[e.mo].n} rôde. ${DIFS[e.d].ico} ${DIFS[e.d].n} · ${e.ids.length} joueurs</small><small>Quand la cloche sonne, cours te trouver une chambre !</small>`; SON.musique('jour',0); if(!V.d){ if(R&&!deux) R.ren.render(R.sc,R.cam); return; } }
 else voile.style.opacity=0;
 V.peur=Math.max(0,V.peur-dt); if(deux) dessiner2d(dt,t); else rendre3d(R,dt,t);
 const d=V.d, k=monIndex(), me=d.j[k], maSalle=me?.room??-1;
 /* danger : vignette rouge et battements de coeur */
 let dang=0; for(const m of d.m){ if(maSalle>=0&&m.ci===maSalle){ dang=Math.max(dang,m.et===2?.55+.45*(1-d.r[maSalle].pv/d.r[maSalle].pmax):.3); } else if(me?.viv&&me.room<0&&d.ph>=1){ dang=Math.max(dang,borne(1-H(m.x-V.moi.x,m.z-V.moi.z)/14,0,1)); } }
 $('cf-rouge').style.opacity=calme.matches?dang*.5:dang*.9; $('cf-peur').style.opacity=V.peur>0?(.35+.35*Math.sin(t/40)):0;
 SON.musique(S.p==='res'?'':d.ph===0?'jour':'nuit',dang);
 if(dang>.2&&me?.viv){ tCoeur-=dt; if(tCoeur<=0){ tCoeur=1.1-.55*dang; SON.coeur(.4+.6*dang); } }
 if(d.ph===1&&me?.viv){ tChuch-=dt; if(tChuch<=0){ tChuch=alea(25,50); SON.chuchote(.5); } }
 /* textes */
 if(t-tUI>200){ tUI=t; const ph=$('cf-ph'), m0=d.m[0];
  ph.innerHTML=S.p==='res'?'<b>Fin de la nuit</b>':d.ph===0?`<b>🔔 Couvre-feu dans ${mmss(d.tc-d.t)}</b>`:`<b>🌙 Aube dans ${mmss(d.tc+d.tn-d.t)}</b>${d.m.map(m=>`<br><small>${MONSTRES[m.ty].n} · niv. ${m.lv} · ❤️ ${Math.round(m.pv/m.pmax*100)} %${m.et===4?' (se soigne)':m.et===0?' (cachée)':''}</small>`).join('')}`;
  $('cf-or').innerHTML=me?`🪙 ${me.or}${me.inv?' '+[...me.inv].map(o=>OBJ[o]?.[0]||'').join(''):''}`:''; $('cf-rec').textContent='● REC  '+mmss(d.t);
  const html=panneau(); if(html!==V.ui){ V.ui=html; $('cf-bas').innerHTML=html; }
  const n=performance.now(); V.msg=V.msg.filter(q=>q.f>n); const mh=V.msg.map(q=>`<div style="color:${q.c}">${esc(q.t)}</div>`).join(''); if(mh!==V.hh){ V.hh=mh; $('cf-msgs').innerHTML=mh; }
  $('cf-vue').hidden=deux||!(me?.viv&&me.room>=0); }
 if(t-tMini>200){ tMini=t; minicarte({M:d.M}); } }
/* ---------- Mode 2D : le dortoir vu de dessus (plus lisible, et léger pour les petits PC et téléphones) ---------- */
let MODE=(()=>{ try{ return localStorage.getItem('cf-mode')||'3d'; }catch{ return '3d'; } })();
function choisirMode(m){ MODE=m; try{ localStorage.setItem('cf-mode',m); }catch{} if(V) V.ui=''; const b=$('cf-mode'); if(b) b.textContent=m==='2d'?'3D':'2D'; if(m==='3d') charger(); }
document.addEventListener('click',e=>{ const b=e.target.closest?.('[data-cfmode]'); if(b) choisirMode(b.dataset.cfmode); });
const P2={c:null,seed:-1,img:null,ppm:28,cx:0,cz:0,sc:40,hits:[],pos:{},mon:[],coup:[],pas:[]};
const NIV_PORTE=['#7a5534','#93703f','#7f8a94','#a3b0bb','#d1b84c','#c9b8ff'], NIV_TOUR=['#b388ff','#9a7cff','#7aa8ff','#ff7ad9','#ff4040'];
function plan2d(M){ const G=M.g, ppm=P2.ppm, w=Math.ceil((G.x1-G.x0)*ppm), h=Math.ceil((G.z1-G.z0)*ppm), c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'), cs=CELL*ppm, val=(i,k)=>(i<0||k<0||i>=G.w||k>=G.h)?0:G.d[k*G.w+i];
 x.fillStyle='#050507'; x.fillRect(0,0,w,h);
 for(let k=0;k<G.h;k++) for(let i=0;i<G.w;i++){ const v=val(i,k); if(v){ x.fillStyle=v===1?(((i>>2)+(k>>2))%2?'#3d3f46':'#34363c'):v===2?((i+k)%3?'#3a1414':'#461818'):v>=500?(((M.salles[v-500].axe==='x'?i:k)>>1)%2?'#5e412b':'#553a26'):'#4a3322'; x.fillRect(i*cs,k*cs,cs+.6,cs+.6); }
  else if(val(i-1,k)||val(i+1,k)||val(i,k-1)||val(i,k+1)){ x.fillStyle='#24202c'; x.fillRect(i*cs,k*cs,cs+.6,cs+.6); } }
 const X=v=>(v-G.x0)*ppm, Z=v=>(v-G.z0)*ppm;
 /* lits et tables de nuit */
 M.salles.forEach(s=>{ const [dx,dz]=s.dir; s.litsP.forEach(b=>{ const hx=b.x+dx*.55, hz=b.z+dz*.55, fx=b.x-dx*1.45, fz=b.z-dz*1.45, L=Math.abs(dx)>.5;
   const x0=Math.min(hx,fx)-(L?0:.47), x1=Math.max(hx,fx)+(L?0:.47), z0=Math.min(hz,fz)-(L?.47:0), z1=Math.max(hz,fz)+(L?.47:0);
   x.fillStyle='#2a1a12'; x.fillRect(X(x0)-2,Z(z0)-2,(x1-x0)*ppm+4,(z1-z0)*ppm+4); x.fillStyle='#7d2430'; x.fillRect(X(x0),Z(z0),(x1-x0)*ppm,(z1-z0)*ppm);
   x.fillStyle='#e8e0d0'; const px=hx-dx*.3, pz=hz-dz*.3; x.fillRect(X(px-(L?.17:.35)),Z(pz-(L?.35:.17)),(L?.34:.7)*ppm,(L?.7:.34)*ppm); });
  x.fillStyle='#3a2616'; x.fillRect(X(s.table.x-.25),Z(s.table.z-.25),.5*ppm,.5*ppm); });
 /* antre */
 const a=M.antre, g=x.createRadialGradient(X(a.x),Z(a.z),0,X(a.x),Z(a.z),2.5*ppm); g.addColorStop(0,'rgba(150,0,0,.55)'); g.addColorStop(1,'rgba(150,0,0,0)'); x.fillStyle=g; x.fillRect(X(a.x)-3*ppm,Z(a.z)-3*ppm,6*ppm,6*ppm);
 return c; }
function hitsEtSlots(x,d,M,k,me,t){ P2.hits=[]; const mine=me&&me.viv&&me.room>=0?me.room:-1, P=c=>Math.ceil(c*(me?.p===1?.9:1));
 const slot=(px,pz,r,cf,txt,prix,plein)=>{ if(mine<0) return; P2.hits.push({x:px,z:pz,r:r+.12,cf}); if(plein) return; x.save(); x.setLineDash([.08,.07]); x.lineWidth=.04; x.strokeStyle='rgba(255,230,140,'+(.55+.35*Math.sin(t/260))+')'; x.beginPath(); x.arc(px,pz,r,0,7); x.stroke(); x.restore();
  x.fillStyle='#ffe08a'; x.font='700 .26px system-ui'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('+',px,pz-.02); if(prix!=='') { x.font='700 .17px system-ui'; x.fillText(prix+'🪙',px,pz+r+.16); } };
 d.r.forEach((r,i)=>{ const s=M.salles[i], mien=i===mine;
  /* tourelles */
  s.tours.forEach((p,j)=>{ const l=r.tours[j]; if(l>0){ const on=!(r.coupe||r.cri); x.fillStyle='#1a1726'; x.beginPath(); x.arc(p.x,p.z,.24,0,7); x.fill(); x.fillStyle=on?NIV_TOUR[l-1]:'#3a2a44'; x.beginPath(); x.arc(p.x,p.z,.17,0,7); x.fill(); x.fillStyle='#fff'; x.font='800 .18px system-ui'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(l,p.x,p.z+.01);
     if(mien){ P2.hits.push({x:p.x,z:p.z,r:.34,cf:'ach:tour:'+j}); if(l<5){ x.fillStyle='#ffd166'; x.font='700 .15px system-ui'; x.fillText('↑'+P(TOURC[l]),p.x,p.z+.38); } } }
   else if(mien) slot(p.x,p.z,.22,'ach:tour:'+j,'',P(TOURC[0])); });
  /* piège */
  if(r.piege){ x.font='.36px system-ui'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('🪤',s.piege.x,s.piege.z); if(mien){ P2.hits.push({x:s.piege.x,z:s.piege.z,r:.3,cf:'ach:piege'}); if(r.piege<2){ x.fillStyle='#ffd166'; x.font='700 .15px system-ui'; x.fillText('↑'+P(PIEGEC[r.piege]),s.piege.x,s.piege.z+.34); } } }
  else if(mien) slot(s.piege.x,s.piege.z,.22,'ach:piege','',P(PIEGEC[0]));
  /* veilleuse */
  if(r.veil){ const g=x.createRadialGradient(s.table.x,s.table.z,0,s.table.x,s.table.z,1.3+.4*r.veil); g.addColorStop(0,r.coupe?'rgba(255,230,160,.05)':'rgba(255,230,160,.35)'); g.addColorStop(1,'rgba(255,230,160,0)'); x.fillStyle=g; x.beginPath(); x.arc(s.table.x,s.table.z,2,0,7); x.fill(); x.font='.3px system-ui'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('🌙',s.table.x,s.table.z);
   if(mien){ P2.hits.push({x:s.table.x,z:s.table.z,r:.3,cf:'ach:veil'}); if(r.veil<2){ x.fillStyle='#ffd166'; x.font='700 .15px system-ui'; x.fillText('↑'+P(VEILC[r.veil]),s.table.x,s.table.z+.34); } } }
  else if(mien) slot(s.table.x,s.table.z,.22,'ach:veil','',P(VEILC[0]));
  /* lit (amélioration) */
  if(mien){ const b=s.litsP[me.lit]||s.litsP[0], l=r.ll[me.lit]; P2.hits.push({x:b.x-s.dir[0]*.4,z:b.z-s.dir[1]*.4,r:.6,cf:'ach:lit'}); x.fillStyle='#ffe08a'; x.font='700 .17px system-ui'; x.textAlign='center'; x.fillText('🛏️ Lit '+(l+1)+(l<5?'  ↑'+P(LITC[l]):''),b.x-s.dir[0]*.4,b.z-s.dir[1]*.4+.05); }
  /* porte */
  const sec=s.type==='secrete', ax=s.axe==='x', px=s.porte.x, pz=s.porte.z;
  if(r.casse){ x.strokeStyle='#ff4a4a'; x.lineWidth=.05; x.beginPath(); x.moveTo(px-.3,pz-.3); x.lineTo(px+.3,pz+.3); x.moveTo(px+.3,pz-.3); x.lineTo(px-.3,pz+.3); x.stroke(); }
  else if(sec&&!mien&&!r.vu){ /* on dirait un mur */ }
  else { const ouv=!r.ferme; x.fillStyle=sec?'#4c5745':NIV_PORTE[r.pl]; if(ouv){ x.globalAlpha=.45; } const w=.96, e=.16; if(ax) x.fillRect(px-w/2,pz-e/2,w,e); else x.fillRect(px-e/2,pz-w/2,e,w); x.globalAlpha=1;
   if(r.ferme&&(mien||r.pv<r.pmax)&&r.occ.some(o=>o)){ const f=Math.max(0,r.pv/r.pmax); x.fillStyle='#000a'; const bx=px-.45, bz=pz-s.dir[1]*.0+(ax?-.3*s.dir[1]:0)-(ax?0:.0); x.fillRect(px-.45,pz-.42,.9,.1); x.fillStyle=f>.5?'#5be07a':f>.25?'#ffc44d':'#ff4d4d'; x.fillRect(px-.45,pz-.42,.9*f,.1); }
   if(mien){ P2.hits.push({x:px,z:pz,r:.55,cf:'ach:porte'}); if(r.pl<5){ x.fillStyle='#ffd166'; x.font='700 .16px system-ui'; x.textAlign='center'; x.fillText('🚪↑'+P(PORTEC[r.pl]),px-s.dir[0]*.55,pz-s.dir[1]*.55+.05); } } } }); }
function cible2d(d,M,me,vue){ /* où regarder et de combien zoomer */
 const W=vue.w, Hh=vue.h, m=Math.min(W,Hh);
 if(me&&me.viv&&me.room>=0){ const s=M.salles[me.room], cx=(s.cx+s.porte.x-s.dir[0]*CW*.7)/2, cz=(s.cz+s.porte.z-s.dir[1]*CW*.7)/2, L=Math.abs(s.dir[0])>.5, ew=L?RD+CW*.7+.6:RW+1.4, eh=L?RW+1.4:RD+CW*.7+.6; return [cx,cz,Math.min(W/ew,Hh/eh)]; }
 if(me&&me.viv&&V.moi) return [V.moi.x,V.moi.z,m/11];
 const cibles=[...d.m.map((q,i)=>P2.mon[i]||q),...d.j.filter(j=>j.viv).map(j=>P2.pos[j.id]||j)]; const c=cibles[V.suivi%Math.max(1,cibles.length)]||M.spawn; return [c.x,c.z,m/13]; }
function dessiner2d(dt,t){ const d=V.d, M=d.M, el=CF.el; let c=P2.c;
 if(!c){ c=P2.c=document.createElement('canvas'); c.className='cf-2d'; el.prepend(c);
  c.addEventListener('pointerup',e=>{ if(MODE!=='2d') return; const r=c.getBoundingClientRect(), sx=e.clientX-r.left, sy=e.clientY-r.top, wx=P2.cx+(sx-r.width/2)/P2.sc, wz=P2.cz+(sy-(P2.oy??r.height/2))/P2.sc;
   let best=null, bd=1e9; for(const h of P2.hits){ const dd=H(h.x-wx,h.z-wz); if(dd<h.r&&dd<bd){ bd=dd; best=h; } } if(best){ SON.init(); SON.clic(); const [k,v,w]=best.cf.split(':'); action({k2:'ach',q:v,s:+w||0}); } }); }
 if(P2.seed!==S.e.seed){ P2.img=plan2d(M); P2.seed=S.e.seed; P2.pos={}; P2.mon=[]; }
 const W=el.clientWidth, Hh=el.clientHeight, dpr=Math.min(devicePixelRatio||1,2); if(c.width!==Math.round(W*dpr)||c.height!==Math.round(Hh*dpr)){ c.width=Math.round(W*dpr); c.height=Math.round(Hh*dpr); }
 const x=c.getContext('2d'), k=monIndex(), me=d.j[k], nuit=d.ph>=1;
 /* positions lissées */
 d.j.forEach(j=>{ let p=P2.pos[j.id]; const tx=j.id===moi&&V.moi&&j.viv&&j.room<0?V.moi.x:j.x, tz=j.id===moi&&V.moi&&j.viv&&j.room<0?V.moi.z:j.z; if(!p||H(tx-p.x,tz-p.z)>4) p=P2.pos[j.id]={x:tx,z:tz}; const f=j.id===moi?1:Math.min(1,dt*10); p.x+=(tx-p.x)*f; p.z+=(tz-p.z)*f; });
 d.m.forEach((m,i)=>{ let p=P2.mon[i]; if(!p||H(m.x-p.x,m.z-p.z)>5) p=P2.mon[i]={x:m.x,z:m.z,a:m.a}; const f=Math.min(1,dt*6); p.x+=(m.x-p.x)*f; p.z+=(m.z-p.z)*f; let da=((m.a-p.a+PI*3)%(PI*2))-PI; p.a+=da*f; }); P2.mon.length=d.m.length;
 const haut=52, bas=Math.max(haut+120,Hh-($('cf-bas')?.offsetHeight||0)-4), oy=(haut+bas)/2; P2.oy=oy;
 const [tx,tz,ts]=cible2d(d,M,me,{w:W,h:bas-haut}), f=Math.min(1,dt*5); P2.cx+=(tx-P2.cx)*f; P2.cz+=(tz-P2.cz)*f; P2.sc+=(ts-P2.sc)*f; if(!P2.vu){ P2.vu=1; P2.cx=tx; P2.cz=tz; P2.sc=ts; }
 const sc=P2.sc; x.setTransform(1,0,0,1,0,0); x.fillStyle='#000'; x.fillRect(0,0,c.width,c.height);
 x.setTransform(sc*dpr,0,0,sc*dpr,(W/2-P2.cx*sc)*dpr,(oy-P2.cz*sc)*dpr); x.imageSmoothingEnabled=true;
 const G=M.g; x.drawImage(P2.img,G.x0,G.z0,G.x1-G.x0,G.z1-G.z0);
 /* lampes */
 x.globalCompositeOperation='lighter'; for(const [lx,lz] of M.lampes){ const fl=.5+.08*Math.sin(t/90+lx); const g=x.createRadialGradient(lx,lz,0,lx,lz,2.6); g.addColorStop(0,`rgba(255,200,130,${.16*fl})`); g.addColorStop(1,'rgba(255,200,130,0)'); x.fillStyle=g; x.fillRect(lx-2.6,lz-2.6,5.2,5.2); }
 M.salles.forEach((s,i)=>{ const r=d.r[i]; if(r.coupe) return; const att=d.m.some(m=>m.ci===i&&m.et===2), g=x.createRadialGradient(s.cx,s.cz,0,s.cx,s.cz,2.6); g.addColorStop(0,att?`rgba(255,40,40,${.18+.1*Math.sin(t/120)})`:'rgba(255,215,160,.13)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(s.cx-2.6,s.cz-2.6,5.2,5.2); });
 x.globalCompositeOperation='source-over';
 hitsEtSlots(x,d,M,k,me,t);
 /* objets par terre */
 x.textAlign='center'; x.textBaseline='middle'; for(const q of d.pk){ const b=Math.sin(t/300+q.i)*.05; x.font='.34px system-ui'; x.fillText(q.o==='o'?'🪙':OBJ[q.o]?.[0]||'❔',q.x,q.z+b); }
 /* rayons des tourelles */
 x.lineCap='round'; d.r.forEach((r,i)=>{ if(r.casse||r.coupe||r.cri) return; const s=M.salles[i]; d.m.forEach((m,mi)=>{ const p=P2.mon[mi]; if(!p||!(m.et===2&&m.ci===i)) return; s.tours.forEach((q,j)=>{ const l=r.tours[j]; if(!l||Math.random()<.25) return; x.strokeStyle=NIV_TOUR[l-1]; x.globalAlpha=.5+Math.random()*.4; x.lineWidth=.03+.015*l; x.beginPath(); x.moveTo(q.x,q.z); x.lineTo(p.x+alea(-.15,.15),p.z+alea(-.15,.15)); x.stroke(); }); }); }); x.globalAlpha=1;
 /* joueurs */
 d.j.forEach(j=>{ const p=P2.pos[j.id]; if(!p) return; const col=PERSOS[j.p]?.[3]||'#ccc'; let px=p.x, pz=p.z;
  if(j.room>=0&&j.viv){ const s=M.salles[j.room], b=s.litsP[j.lit]||s.litsP[0]; px=b.x+s.dir[0]*.15; pz=b.z+s.dir[1]*.15; }
  if(!j.viv){ x.font='.4px system-ui'; x.fillText('💀',px,pz); return; }
  x.fillStyle='#0009'; x.beginPath(); x.arc(px+.04,pz+.06,.27,0,7); x.fill(); x.fillStyle=col; x.beginPath(); x.arc(px,pz,.25,0,7); x.fill(); x.lineWidth=j.id===moi?.07:.035; x.strokeStyle=j.id===moi?'#ffe08a':'#111'; x.stroke();
  if(j.room<0){ const a=j.id===moi&&V.moi?V.moi.a:j.a; x.fillStyle='#fff'; x.beginPath(); x.arc(px+Math.sin(a)*.15,pz+Math.cos(a)*.15,.07,0,7); x.fill(); }
  if(j.id!==moi||j.room<0){ x.font='700 .2px system-ui'; x.lineWidth=.05; x.strokeStyle='#000'; const n=(S.e.noms[j.id]||'?').slice(0,16)+(j.bot?' 🤖':''); x.strokeText(n,px,pz-.42); x.fillStyle=j.id===moi?'#ffe08a':'#fff'; x.fillText(n,px,pz-.42); } });
 /* monstres */
 d.m.forEach((m,i)=>{ const p=P2.mon[i]; if(!p) return; const ty=m.ty, R=ty===1?.5:.45, pul=1+.06*Math.sin(t/(m.et===2?70:200));
  const g=x.createRadialGradient(p.x,p.z,0,p.x,p.z,R*3); g.addColorStop(0,'rgba(255,0,0,.35)'); g.addColorStop(1,'rgba(255,0,0,0)'); x.fillStyle=g; x.beginPath(); x.arc(p.x,p.z,R*3,0,7); x.fill();
  x.save(); x.translate(p.x,p.z); x.rotate(-p.a); x.scale(pul,pul);
  if(ty===2){ x.strokeStyle='#1a0d0d'; x.lineWidth=.07; for(let q=0;q<6;q++){ const s=q<3?-1:1, o=(q%3-1)*.25, w=Math.sin(t/90+q)*.08; x.beginPath(); x.moveTo(s*.15,o); x.lineTo(s*.55,o+.15+w); x.stroke(); } x.fillStyle='#2a1212'; x.beginPath(); x.ellipse(0,0,.28,.55,0,0,7); x.fill(); }
  else { x.fillStyle=ty===0?'#1d1b22':'#3a2a1d'; x.beginPath(); x.arc(0,0,R,0,7); x.fill(); x.fillStyle=ty===0?'#d8d0c0':'#b8a88a'; x.beginPath(); x.arc(0,R*.35,R*.5,0,7); x.fill(); }
  x.fillStyle=m.et===7?'#555':ty===0?'#fff3c0':'#ff2a2a'; x.shadowColor=x.fillStyle; x.shadowBlur=8; const ey=ty===2?.42:R*.55; x.beginPath(); x.arc(-.1,ey,.06,0,7); x.arc(.1,ey,.06,0,7); x.fill(); x.shadowBlur=0; x.restore();
  if(m.et===7){ x.font='.3px system-ui'; x.fillText('💫',p.x,p.z-R-.2); }
  const fpv=Math.max(0,m.pv/m.pmax); x.fillStyle='#000a'; x.fillRect(p.x-.5,p.z-R-.42,1,.1); x.fillStyle='#ff3b3b'; x.fillRect(p.x-.5,p.z-R-.42,fpv,.1);
  /* bruits */
  const o=me&&me.room>=0?M.salles[me.room]:P2.pos[moi]||{x:P2.cx,z:P2.cz}, ox=o.cx??o.x, oz=o.cz??o.z, dist=H(p.x-ox,p.z-oz), vol=borne(1-dist/22,0,1)*(me&&me.room>=0&&m.ci!==me.room?.55:1);
  if(m.et===2){ P2.coup[i]=(P2.coup[i]||0)-dt; if(P2.coup[i]<=0){ P2.coup[i]=.85; SON.coup(me&&m.ci===me.room?1:vol); } }
  else if(m.et!==0&&m.et!==7&&m.et!==4){ P2.pas[i]=(P2.pas[i]||0)-dt; if(P2.pas[i]<=0){ P2.pas[i]=ty===2?.22:ty===1?.7:.55; SON.pas(vol*(ty===2?.5:1),ty===1?1.3:1); } } });
 /* obscurité de la nuit autour de soi */
 x.setTransform(1,0,0,1,0,0); if(nuit&&me&&me.viv&&me.room<0){ const cx=c.width/2+(P2.pos[moi]?(P2.pos[moi].x-P2.cx)*sc*dpr:0), cy=oy*dpr+(P2.pos[moi]?(P2.pos[moi].z-P2.cz)*sc*dpr:0), r0=3.2*sc*dpr, r1=8.5*sc*dpr, g=x.createRadialGradient(cx,cy,r0,cx,cy,r1); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.82)'); x.fillStyle=g; x.fillRect(0,0,c.width,c.height); }
 else if(nuit){ const g=x.createRadialGradient(c.width/2,c.height/2,Math.min(c.width,c.height)*.35,c.width/2,c.height/2,Math.max(c.width,c.height)*.75); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.6)'); x.fillStyle=g; x.fillRect(0,0,c.width,c.height); } }
function pleinEcran(){ const el=CF.el, on=!el.classList.contains('plein'); el.classList.toggle('plein',on); document.body.classList.toggle('cf-plein-body',on);
 if(on){ try{ document.documentElement.requestFullscreen?.({navigationUI:'hide'})?.catch?.(()=>{}); }catch{} } else if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); }
document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement&&CF.el?.classList.contains('plein')){ CF.el.classList.remove('plein'); document.body.classList.remove('cf-plein-body'); } });

{ const av=JEUX[K].vue; setInterval(()=>{ if(S?.jeu!==K||!['pret','course','res'].includes(S?.p)){ SON.fond(0); SON.musique(''); } },500); }
JEUX[K].vu=()=>({W,V,P2,CF}); JEUX[K].son=()=>SON; JEUX[K].essai=s=>{ if(W) for(let r=s;r>0;r-=.05) avancer(.05); };
})();
