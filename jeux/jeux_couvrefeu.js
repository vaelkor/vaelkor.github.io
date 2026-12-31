'use strict';
/* Couvre-feu : un dortoir hanté vu de dessus, de 4 à 20 joueurs (les places libres sont prises par des bots).
   Au couvre-feu, chacun court se trouver une chambre. La nuit, on dort pour gagner de l'or, on renforce sa porte,
   et on construit ce qu'on veut sur les 6 x 6 cases de sa chambre (tourelles, pièges, générateurs, autels, miroirs, talismans)...
   et on tient jusqu'à l'aube pendant que le monstre fait le tour des portes.
   L'hôte simule tout le monde W (monstres, bots, portes, or) et l'envoie environ 6 fois par seconde dans son message 't' (champ h).
   Chaque joueur bouge son propre personnage pendant le couvre-feu et envoie sa position.
   Vue iso : sprites et textures faits dans Blender (dossier couvrefeu/ : atlas WebP + index.json), chargés à l'ouverture ;
   tant qu'ils ne sont pas là (ou si ça échoue), tout est dessiné à la main (canvas 2D), comme la vue de dessus. */
(()=>{
const K='couvrefeu', H=Math.hypot, alea=(a,b)=>a+Math.random()*(b-a), borne=(v,a,b)=>Math.max(a,Math.min(b,v)), PI=Math.PI;
const CW=3.2, RD=4.6, RW=4.4, MUR=0.2, CELL=0.2, HAUT=2.8, VIT=4.2, PORTEE=6.5, PV0=2200, DPS0=55;

/* ---------- Les règles ---------- */
const PERSOS=[['Léo','Costaud','Sa porte est 15 % plus solide','#c8372e'],['Inès','Économe','Tout lui coûte 10 % de moins','#e9b130'],['Sam','Sprinteur','Court 15 % plus vite','#3d8a4f'],['Maya','Bricoleuse','Réparations deux fois plus efficaces','#7d4fb0'],['Noah','Veilleur','Ses tourelles frappent 12 % plus fort','#2f6fc4'],['Jade','Marmotte','Son lit rapporte 12 % de plus','#f08bb0'],['Malik','Électricien','Pas de coupure de courant chez lui','#ec7a2a'],['Lou','Médium','Sel deux fois plus long, esprit deux fois plus rapide','#7d8590']];
const MODP=['leo','ines','sam','maya','noah','jade','malik','lou'];
const DIFS=[
 {n:'Facile',ico:'🙂',pv:1,dg:1,lv:52,soin:.06,bot:.22,nuit:300,deux:0,coupure:0,vise:.15,sortie:10,cf:32},
 {n:'Normal',ico:'😬',pv:1.35,dg:1.25,lv:44,soin:.08,bot:.45,nuit:320,deux:0,coupure:95,vise:.45,sortie:7,cf:30},
 {n:'Difficile',ico:'😨',pv:1.9,dg:1.75,lv:35,soin:.1,bot:.66,nuit:340,deux:260,coupure:70,vise:.7,sortie:5,cf:28},
 {n:'Cauchemar',ico:'😱',pv:2.4,dg:1.9,lv:33,soin:.12,bot:.86,nuit:350,deux:170,coupure:55,vise:.85,sortie:3,cf:26},
 {n:'Enfer',ico:'💀',pv:2.85,dg:2.1,lv:30,soin:.15,bot:1,nuit:360,deux:80,coupure:42,vise:1,sortie:1,cf:24}];
const MONSTRES=[{n:'La Surveillante',mod:'surveillante',pv:1,v:2.7,dg:1,txt:'Son cri éteint les tourelles'},{n:'Le Pantin',mod:'pantin',pv:1.35,v:2.3,dg:.95,txt:'Il se recoud quand il a mal'},{n:'Le Rampeur',mod:'rampeur',pv:.8,v:3.5,dg:1.1,txt:'Très rapide, les pièges ne le gênent pas'}];
const LIT=[2,4,7,12,19,28], LITC=[25,70,170,380,800];
const PORTE=[500,1100,2300,4600,9000,16000], PORTEC=[35,100,240,520,1100];
const NC=6, NR=6; /* la chambre : 6 x 6 cases, la rangée 0 touche la porte */
/* Ce qu'on peut poser sur une case libre (5 niveaux ; chaque exemplaire en plus du même objet coûte 35 % de plus) */
const BAT={
 t:{ico:'🔦',n:'Tourelle',cat:'def',c:[45,100,230,500,1000],v:[10,22,45,85,150],txt:'Brûle le monstre qui frappe à ta porte, ou qui entre'},
 x:{ico:'🏹',n:'Arbalète',cat:'def',c:[140,320,700,1400,2600],v:[26,55,105,190,320],txt:'De gros carreaux : beaucoup de dégâts'},
 z:{ico:'🌩️',n:'Tesla',cat:'def',e:1,c:[40,110,260,560,1100],v:[18,40,80,150,260],txt:'Électrocute le monstre et l’étourdit parfois'},
 l:{ico:'🔥',n:'Lance-flammes',cat:'def',e:1,c:[90,220,500,1000,2000],v:[40,85,160,290,480],txt:'Énorme, mais il dévore l’énergie'},
 p:{ico:'🪤',n:'Piège',cat:'def',c:[70,170,380,800,1500],v:[.1,.16,.22,.28,.34],txt:'Il frappe moins fort, et s’il entre il reste coincé'},
 o:{ico:'🐷',n:'Tirelire',cat:'or',c:[30,80,190,420,900],v:[1,2.5,5,9,15],txt:'Un peu d’or chaque seconde'},
 q:{ico:'🪨',n:'Mine de cuivre',cat:'or',e:1,c:[40,100,240,520,1100],v:[4,8,15,26,42],txt:'De l’or chaque seconde, payée en énergie'},
 w:{ico:'🥈',n:'Mine d’argent',cat:'or',e:1,c:[160,380,850,1800,3600],v:[12,24,44,75,120],txt:'Plus d’or, payée en énergie'},
 y:{ico:'🥇',n:'Mine d’or',cat:'or',e:1,c:[600,1400,3000,6200,12000],v:[34,66,120,200,320],txt:'Beaucoup d’or, payée en énergie'},
 d:{ico:'💎',n:'Mine de diamant',cat:'or',e:1,c:[2000,4500,9500,19000,36000],v:[90,170,300,500,800],txt:'Une fortune, payée en énergie'},
 g:{ico:'⚡',n:'Générateur',cat:'en',c:[60,150,340,720,1500],v:[1,2,3.5,6,10],txt:'Produit de l’énergie ⚡ chaque seconde'},
 h:{ico:'☢️',n:'Réacteur',cat:'en',c:[700,1600,3500,7000,13000],v:[6,11,18,28,44],txt:'Énormément d’énergie ⚡'},
 a:{ico:'🕯️',n:'Autel',cat:'mag',c:[110,260,560,1100,2000],v:[5,11,22,40,65],txt:'Répare ta porte tout seul'},
 m:{ico:'🪞',n:'Miroir',cat:'mag',c:[130,300,650,1300,2400],v:[.12,.2,.28,.36,.44],txt:'Renvoie au monstre une partie de ses coups'},
 c:{ico:'🧿',n:'Talisman',cat:'mag',c:[160,380,800,1600,3000],v:[.12,.2,.28,.36,.44],txt:'Défenses plus fortes, et allumées même sans courant'},
 b:{ico:'🎁',n:'Coffre mystère',cat:'mag',c:[10,100,1000],ce:[0,10,100],v:[30,20,12],txt:'Un cadeau au hasard toutes les quelques secondes… ou une mauvaise surprise'}};
const CATS=[['def','🛡️','Défense'],['or','💰','Or'],['en','⚡','Énergie'],['mag','🔮','Magie']];
const ARMES='txzl', OR_B='oqwyd';
const sommes=(r,l)=>[...l].reduce((a,q)=>a+somme(r,q),0);
const TYPES=Object.keys(BAT);
const somme=(r,q)=>r.b.reduce((a,x)=>a+(x&&x[0]===q?BAT[q].v[x[1]-1]:0),0);
const compte=(r,q)=>r.b.reduce((a,x)=>a+(x&&x[0]===q?1:0),0);
const caseLibre=(s,r,c)=>Number.isInteger(c)&&c>=0&&c<NC*NR&&!r.b[c]&&!s.litC.some(l=>l.includes(c));
const codeB=b=>b.map((x,c)=>x?c.toString(36)+x[0]+x[1]:'').join('');
const lireB=s=>{ const b=Array(NC*NR).fill(null); for(let i=0;i+2<s.length;i+=3){ const c=parseInt(s[i],36); if(c>=0&&c<NC*NR&&BAT[s[i+1]]) b[c]=[s[i+1],+s[i+2]]; } return b; };
const OBJ={s:['🧂','Sel',90,'Étourdit le monstre devant ta porte'],k:['🧰','Kit',60,'Répare 40 % de la porte'],r:['📻','Radio',140,'Le monstre part frapper ailleurs'],f:['🔌','Fusible',50,'Rallume ta chambre pendant une coupure']};
const FINS=['aube','tue','mort'];
const NOMS_BOTS=['Ophélie','Kenji','Basile','Rose','Yanis','Clémence','Ilyes','Margaux','Théo','Nora','Gaspard','Lina','Hugo','Suzanne','Adam','Capucine','Raphaël','Salomé','Eliott','Agathe'];
const dps=(m,D)=>DPS0*MONSTRES[m.ty].dg*D.dg*(1+.3*(m.lv-1))*.7*Math.pow(1.2,(W?.man||1)-1)*((W?.man||1)%4===0&&!W?.ent?1.35:1);
const pvBase=(ty,D,lv)=>PV0*MONSTRES[ty].pv*D.pv*(1+.35*(lv-1));

/* ---------- Les cartes ---------- */
function carteVide(nom,mo,lit){ return {nom,mo,lit,cou:[],salles:[],zones:[],lampes:[],deco:[],liens:[],spawn:null,antre:null}; }
function couloir(M,axe,c,a0,a1,lampes=true){ M.cou.push(axe==='x'?{axe,c,a0,a1,x0:a0,x1:a1,z0:c-CW/2,z1:c+CW/2}:{axe,c,a0,a1,x0:c-CW/2,x1:c+CW/2,z0:a0,z1:a1}); if(lampes) for(let u=a0+2.5;u<a1-1;u+=5) M.lampes.push(axe==='x'?[u,c]:[c,u]); }
function salle(M,axe,c,u,cote,lits=1,type){ const p=c+cote*(CW/2+MUR), q=p+cote*RD, lo=Math.min(p,q), hi=Math.max(p,q), b0=Math.min(c+cote*CW/2,p), b1=Math.max(c+cote*CW/2,p), pm=c+cote*(CW/2+MUR/2);
 const s=axe==='x'?{x0:u-RW/2,x1:u+RW/2,z0:lo,z1:hi,porte:{x:u,z:pm},bande:{x0:u-.5,x1:u+.5,z0:b0,z1:b1},devant:[u,c],dir:[0,cote]}
  :{x0:lo,x1:hi,z0:u-RW/2,z1:u+RW/2,porte:{x:pm,z:u},bande:{x0:b0,x1:b1,z0:u-.5,z1:u+.5},devant:[c,u],dir:[cote,0]};
 Object.assign(s,{axe,cote,lits,type:type||(lits>2?'grande':'chambre'),i:M.salles.length,cx:(s.x0+s.x1)/2,cz:(s.z0+s.z1)/2,fond:q});
 const [dx,dz]=s.dir, cw=RW/NC, rd=RD/NR, cols=[[3],[1,4],[0,2,4],[0,2,4,5]][lits-1]||[3];
 s.cases=[...Array(NC*NR)].map((_,c)=>{ const a=(c%NC-(NC-1)/2)*cw, pr=p+cote*(Math.floor(c/NC)+.5)*rd; return axe==='x'?{x:u+a,z:pr}:{x:pr,z:u+a}; });
 s.tw=axe==='x'?cw:rd; s.th=axe==='x'?rd:cw;
 s.litC=cols.map(col=>[(NR-2)*NC+col,(NR-1)*NC+col]);
 s.litsP=s.litC.map(([a,b])=>({x:(s.cases[a].x+s.cases[b].x)/2,z:(s.cases[a].z+s.cases[b].z)/2}));
 s.front={x:s.porte.x-dx*1.05,z:s.porte.z-dz*1.05};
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
 const w={t:0,ph:0,tc:D.cf,tn:D.nuit,c:e.c,d:e.d,mo:e.mo,j:{},ids:e.ids.slice(),r:[],m:[],pk:[],ev:[],evn:1,fini:null,coup:D.coupure?D.coupure:0,deux:0,tmort:0,man:1,ent:0,rit:0,cg:0,tr:e.tr||null};
 e.ids.forEach((id,k)=>{ const a=k/e.ids.length*6.283, p=e.p[id]??0, bot=estBot(id), sk=borne(D.bot+alea(-.12,.08),.05,1);
  w.j[id]={id,p,bot,home:-1,litH:0,x:M.spawn.x+Math.cos(a)*1.6,z:M.spawn.z+Math.sin(a)*1.6,a:a+PI,room:-1,lit:-1,viv:1,or:0,inv:p===6?'f':'',en:0,hant:0,sk,reac:alea(.2,.4+2.6*(1-sk)),dec:0,cible:null,ch:null,vol:null,nv:0,sab:0,toc:0,vt:null,voleur:0}; });
 M.salles.forEach(s=>w.r.push({ferme:0,casse:0,pl:0,pv:PORTE[0],pmax:PORTE[0],b:Array(NC*NR).fill(null),ll:Array(s.lits).fill(0),occ:Array(s.lits).fill(null),coupe:0,cri:0,rep:0,vu:s.type!=='secrete'?1:0}));
 w.m.push(nouveauMonstre(M,e.mo,D));
 { const l=melange(M.salles.filter(s=>s.type!=='secrete').map(s=>s.i)); l.slice(0,Math.max(1,Math.round(M.salles.length/9))).forEach(i=>w.r[i].mau=1); }
 w.pkn=0; w.tpk=0; w.npk=9+Math.ceil(e.ids.length/2); let essais=0; while(w.pk.length<w.npk&&essais++<40) semer(M,w);
 return w; }
function semer(M,w){ const lettres='skrfoooskroo'; for(let essai=0;essai<12;essai++){ const c=M.cou[hasard(M.cou.length)], u=alea(c.a0+1,c.a1-1), x=c.axe==='x'?u:c.c+alea(-1,1), z=c.axe==='x'?c.c+alea(-1,1):u;
  if(H(x-M.spawn.x,z-M.spawn.z)<6||H(x-M.antre.x,z-M.antre.z)<9||w.pk.some(p=>H(p.x-x,p.z-z)<3)||w.m.some(m=>H(m.x-x,m.z-z)<6)) continue; w.pk.push({i:w.pkn++,x,z,o:lettres[hasard(lettres.length)]}); return; } }
function coffreSurvie(M,w){ for(let essai=0;essai<60;essai++){ const c=M.cou[hasard(M.cou.length)], u=alea(c.a0+1,c.a1-1), x=c.axe==='x'?u:c.c+alea(-.6,.6), z=c.axe==='x'?c.c+alea(-.6,.6):u;
  if(H(x-M.spawn.x,z-M.spawn.z)<(essai<40?9:5)||H(x-M.antre.x,z-M.antre.z)<5||w.pk.some(p=>H(p.x-x,p.z-z)<2)||w.ids.some(id=>w.j[id].viv&&H(w.j[id].x-x,w.j[id].z-z)<(essai<40?6:3))) continue; w.pk.push({i:w.pkn++,x,z,o:'c'}); ev(w,'cofspawn'); return; } }
function runes(M,w){ w.pk=w.pk.filter(p=>p.o!=='u'); w.rit=0; let n=0; for(let essai=0;essai<80&&n<3;essai++){ const c=M.cou[hasard(M.cou.length)], u=alea(c.a0+1,c.a1-1), x=c.axe==='x'?u:c.c+alea(-1,1), z=c.axe==='x'?c.c+alea(-1,1):u;
  if(H(x-M.spawn.x,z-M.spawn.z)<(essai<40?10:6)||H(x-M.antre.x,z-M.antre.z)<4||w.pk.some(p=>p.o==='u'&&H(p.x-x,p.z-z)<(essai<40?9:5))) continue; w.pk.push({i:w.pkn++,x,z,o:'u'}); n++; } }
const occupee=r=>r.occ.some(id=>id&&W.j[id]?.viv);
const perkSalle=(r,p)=>r.occ.some(id=>id&&W.j[id]?.viv&&W.j[id].p===p);
function puissance(i,M){ const r=W.r[i]; let p=sommes(r,ARMES); if(!p) return 0; if(perkSalle(r,4)) p*=1.12; const tal=somme(r,'c'); if(r.coupe>W.t&&!perkSalle(r,6)&&!tal) p=0; if(r.cri>W.t) p=0; return p*(1+tal); }

const EMOS=[['🆘','Au secours !'],['👋','Salut !'],['🙏','Merci !'],['😱','Il arrive !'],['💰','J’ai de l’or'],['😂','MDR'],['🗡️','Traître !'],['❤️','Courage']];
function emote(j,v){ if(!j||!EMOS[v]||(j.temo||0)>W.t) return; j.temo=W.t+2.5; W.nemo=(W.nemo||0)+1; ev(W,'emo',W.ids.indexOf(j.id),v); }
function choisirCible(M,m,sauf=-1){ const D=DIFS[W.d], ok=W.r.map((r,i)=>i).filter(i=>i!==sauf&&!W.r[i].casse&&W.r[i].ferme&&occupee(W.r[i]));
 if(!ok.length){ m.ci=-1; m.et=3; m.ch=chemin(M,m.x,m.z,M.antre.x,M.antre.z); return; }
 const autres=W.m.filter(o=>o!==m).map(o=>o.ci), force=i=>W.r[i].pv+puissance(i,M)*25+Math.min(.7,somme(W.r[i],'p'))*3000+(autres.includes(i)?2500:0);
 let ci; const mm=ok.filter(i=>W.r[i].mau&&!autres.includes(i)); if(mm.length&&Math.random()<.45) ci=mm[hasard(mm.length)]; else if(Math.random()<D.vise){ ci=ok.reduce((a,b)=>force(b)<force(a)?b:a); } else ci=ok[hasard(ok.length)];
 m.ci=ci; m.et=1; const s=M.salles[ci]; m.ch=chemin(M,m.x,m.z,s.front.x,s.front.z); m.tc=W.t+6+(1-D.vise)*10; }
function suivre(o,v,dt){ let d=v*dt; while(o.ch.length&&d>0){ const [x,z]=o.ch[0], dx=x-o.x, dz=z-o.z, l=H(dx,dz); if(l>.01) o.a=Math.atan2(dx,dz); if(l<=d){ o.x=x; o.z=z; d-=l; o.ch.shift(); } else { o.x+=dx/l*d; o.z+=dz/l*d; d=0; } } return !o.ch.length; }
function tuer(j){ if(!j.viv) return; j.viv=0; j.tmort=W.t; ev(W,'mort',W.ids.indexOf(j.id)); const v=W.ids.filter(id=>W.j[id].viv), tot=Math.floor(j.or*.5); if(v.length&&tot>=20){ const part=Math.floor(tot/v.length); if(part>0){ j.or-=part*v.length; v.forEach(id=>W.j[id].or+=part); ev(W,'herit',W.ids.indexOf(j.id),part); const bb=v.map(id=>W.j[id]).filter(b=>b.bot); if(bb.length&&Math.random()<.6) emote(bb[hasard(bb.length)],Math.random()<.5?2:7); W.nher=(W.nher||0)+1; } } }
function majMonstre(M,m,dt){ const D=DIFS[W.d], T=MONSTRES[m.ty]; if(W.ph<1) return;
 m.tlv+=dt; if(m.tlv>=D.lv){ m.tlv-=D.lv; const f=pvBase(m.ty,D,m.lv+1)/pvBase(m.ty,D,m.lv); m.lv++; m.pmax*=f; m.pv*=f; ev(W,'lv',m.ty,m.lv); }
 if(m.etd>W.t) return;
 const v=T.v*(1+.03*(m.lv-1))*(m.lent>W.t?.5:1);
 if(m.et===0){ if(W.t-W.tc>=D.sortie){ ev(W,'sortie',m.ty); choisirCible(M,m); } return; }
 if(m.et!==3&&m.et!==4&&m.et!==6){ let proie=null, dp=1e9; for(const id of W.ids){ const j=W.j[id]; if(!j.viv||j.room>=0) continue; const d=H(j.x-m.x,j.z-m.z); if(d<dp&&(d<(m.ty===2?13:10)||m.et===5&&m.cj===id&&d<18)){ dp=d; proie=j; } }
  if(proie){ if(m.et!==5||m.cj!==proie.id||W.t>m.tc){ m.et=5; m.cj=proie.id; m.ch=chemin(M,m.x,m.z,proie.x,proie.z); m.tc=W.t+.8; } } else if(m.et===5) choisirCible(M,m); }
 if(m.et===5){ const p=W.j[m.cj]; if(!p||!p.viv||p.room>=0){ choisirCible(M,m); return; } const d=H(p.x-m.x,p.z-m.z);
  if(d<3.5&&cel(M,m.x,m.z)===cel(M,p.x,p.z)){ m.ch=[[p.x,p.z]]; } suivre(m,v*1.08,dt); if(d<1.1){ tuer(p); choisirCible(M,m); } return; }
 if(m.et===1){ const r=W.r[m.ci]; if(!r||r.casse||!occupee(r)){ choisirCible(M,m); return; } if(suivre(m,v,dt)){ m.et=2; r.occ.forEach(id=>{ const b=id&&W.j[id]; if(b&&b.bot&&b.viv&&Math.random()<.5) emote(b,Math.random()<.7?0:3); }); const s=M.salles[m.ci]; m.a=Math.atan2(s.dir[0],s.dir[1]); m.tsp=Math.min(m.tsp,6); } return; }
 if(m.et===2){ const r=W.r[m.ci], s=M.salles[m.ci]; if(!r||r.casse||!occupee(r)){ choisirCible(M,m); return; }
  const d=dps(m,D)*(m.ty===2?1:1-Math.min(.7,somme(r,'p'))); r.pv-=d*dt; const mir=Math.min(.8,somme(r,'m')); if(mir) m.pv-=d*mir*dt;
  m.tsp-=dt; if(m.ty===0&&m.tsp<=0){ r.cri=W.t+3.5; m.tsp=22; ev(W,'cri',m.ci); }
  if(m.ty===1&&!m.rire&&m.pv<m.pmax*.5){ m.rire=1; m.pv+=m.pmax*.15; ev(W,'rire',m.ci); }
  if(r.pv<=0){ r.pv=0; r.casse=1; ev(W,'casse',m.ci); m.et=6; const b=s.litsP[0]; m.ch=[[s.porte.x,s.porte.z],[b.x,b.z]]; m.tlv+=D.lv*.35; const pg=compte(r,'p'); if(pg&&m.ty!==2) m.etd=W.t+Math.min(8,1.2+somme(r,'p')*7); return; }
  if(m.pv<m.pmax*.3){ const pr=Math.round(50+25*m.lv); r.occ.forEach(id=>{ const j=id&&W.j[id]; if(j&&j.viv){ j.or+=pr; j.nfuite=(j.nfuite||0)+1; } }); ev(W,'fuite',m.ty,(m.ci+1)*1000+pr); m.et=3; m.dern=m.ci; m.ci=-1; m.ch=chemin(M,m.x,m.z,M.antre.x,M.antre.z); return; }
  if(W.t>m.tc){ m.tc=W.t+8; const old=m.ci; if(Math.random()<D.vise*.5){ choisirCible(M,m); if(m.ci===old){ m.et=2; m.ch=[]; } } }
  return; }
 if(m.et===6){ if(suivre(m,v*.8,dt)){ const r=W.r[m.ci]; r.occ.forEach(id=>id&&tuer(W.j[id])); choisirCible(M,m); } return; }
 if(m.et===3){ if(suivre(m,v*1.1,dt)) m.et=4; return; }
 if(m.et===4){ m.pv=Math.min(m.pmax,m.pv+m.pmax*D.soin*dt); if(m.pv>=m.pmax*.97){ m.rire=0; choisirCible(M,m); } } }

const reservee=(i,j)=>W.ids.some(id=>{ const q=W.j[id]; return q!==j&&q.viv&&q.home===i&&q.room!==i; });
function entrer(M,j,i){ const r=W.r[i], s=M.salles[i]; if(!r||!j.viv||j.room>=0||r.casse) return false; const chezMoi=j.home===i; if(r.ferme&&!chezMoi&&!(r.ouv>W.t)) return false; if(!chezMoi&&reservee(i,j)) return false; const k=r.occ.indexOf(null); if(k<0) return false;
 const vieux=j.home>=0&&j.home!==i?W.r[j.home]:null, litV=j.litH??0;
 r.occ[k]=j.id; j.room=i; j.lit=k; j.home=i; j.litH=k;
 if(vieux&&!vieux.occ.some(o=>o&&W.j[o]?.viv)&&!reservee(j.home===i?W.r.indexOf(vieux):-1,j)){ demenager(M,j,vieux,r,litV,k); } if(j.vol){ let o=-1; for(let q=0;q<NC*NR;q++) if(caseLibre(s,r,q)){ o=q; break; } if(o>=0) r.b[o]=j.vol; else { let v=0; for(let l=0;l<j.vol[1];l++) v+=BAT[j.vol[0]].c[l]; j.or+=Math.floor(v*.5); } ev(W,'posevol',W.ids.indexOf(j.id),TYPES.indexOf(j.vol[0])); j.vol=null; }
 const b=s.litsP[k]; j.x=b.x; j.z=b.z; j.ch=null; if(!r.occ.includes(null)||W.ph>=1) r.ferme=1; if(!r.vu){ r.vu=1; ev(W,'secret',i); } ev(W,'entre',W.ids.indexOf(j.id),i); return true; }
/* Déménager : on emporte tout (objets, porte, lit) ; ce qui ne rentre pas est revendu à moitié prix */
function demenager(M,j,a,b,litA,litB){ const s=M.salles[W.r.indexOf(b)]; let pris=0, rend=0;
 a.b.forEach((x,c)=>{ if(!x) return; let o=caseLibre(s,b,c)?c:-1; if(o<0) for(let q=0;q<NC*NR;q++) if(caseLibre(s,b,q)){ o=q; break; } if(o>=0){ b.b[o]=x; pris++; } else { let v=0; for(let l=0;l<x[1];l++) v+=BAT[x[0]].c[l]; rend+=Math.floor(v*.5); } });
 if(a.pl>b.pl){ const f=a.casse?1:a.pv/a.pmax; b.pl=a.pl; b.pmax=PORTE[b.pl]*(perkSalle(b,0)?1.15:1); b.pv=b.pmax*Math.max(.35,f); }
 b.ll[litB]=Math.max(b.ll[litB],a.ll[litA]||0); j.or+=rend;
 Object.assign(a,{b:Array(NC*NR).fill(null),pl:0,pv:PORTE[0],pmax:PORTE[0],ll:a.ll.map(()=>0),casse:0,ferme:0,rep:0});
 if(pris||rend) ev(W,'demenage',W.ids.indexOf(j.id),pris); }
/* Sortir de sa chambre : seulement si aucun monstre ne vient chez soi ni ne rôde tout près */
function sortieSure(M,i){ const s=M.salles[i]; return !W.m.some(m=>(m.ci===i&&[1,2,6].includes(m.et))||H(m.x-s.porte.x,m.z-s.porte.z)<9); }
function sortir(M,j){ if(!j.viv||j.room<0||W.fini) return; const i=j.room, r=W.r[i], s=M.salles[i]; if(!r.casse&&!sortieSure(M,i)) return;
 r.occ[j.lit]=null; j.litH=j.lit; j.room=-1; j.lit=-1; j.x=s.front.x-s.dir[0]*.3; j.z=s.front.z-s.dir[1]*.3; j.ch=null; if(!r.occ.some(o=>o&&W.j[o]?.viv)) r.ferme=0; ev(W,'sort',W.ids.indexOf(j.id),i); }
/* Entracte : tout le monde dehors, le monstre dort. On peut voler UN objet dans une chambre dont la porte n'est pas fermée par quelqu'un dedans */
const protegee=r=>r.ferme&&occupee(r);
const valeur=x=>{ let v=0; for(let l=0;l<x[1];l++) v+=BAT[x[0]].c[l]; return v; };
function volable(M,j,i){ const r=W.r[i]; return W.ent>0&&j.viv&&j.room<0&&!j.vol&&!j.nv&&i!==j.home&&r&&!r.casse&&!protegee(r)&&r.b.some(Boolean); }
const presPorte=(M,j,i)=>{ const s=M.salles[i]; return s&&H(j.x-s.porte.x,j.z-s.porte.z)<1.9; };
function voler(M,j,i){ if(!volable(M,j,i)||!presPorte(M,j,i)) return; const r=W.r[i]; let c=-1; r.b.forEach((x,q)=>{ if(x&&(c<0||valeur(x)>valeur(r.b[c]))) c=q; }); if(c<0) return;
 j.vol=r.b[c]; j.nvol=(j.nvol||0)+1; r.b[c]=null; j.nv=1; ev(W,'vol',W.ids.indexOf(j.id),i*20+TYPES.indexOf(j.vol[0])); }
function toquer(M,j,i){ const r=W.r[i]; if(!j.viv||j.room>=0||W.t<j.toc||!r||r.casse||!occupee(r)||!presPorte(M,j,i)) return; j.toc=W.t+5; ev(W,'toc',i,W.ids.indexOf(j.id)); }
function ouvrir(M,j){ if(!j.viv||j.room<0) return; const i=j.room, r=W.r[i], s=M.salles[i]; if(r.casse) return; r.ferme=0; r.ouv=W.t+7; ev(W,'ouvre',i,W.ids.indexOf(j.id));
 if(r.imi>W.t){ r.imi=0; let m=W.m[0], dm=1e9; for(const q of W.m){ const d=H(q.x-s.porte.x,q.z-s.porte.z); if(d<dm){ dm=d; m=q; } } if(m){ m.x=s.front.x; m.z=s.front.z; m.ci=i; m.et=2; m.ch=[]; m.etd=0; } r.pv=Math.max(1,r.pv-r.pmax*.5); ev(W,'piege',i,m?m.ty:0); } }
function saboter(M,j,i){ const r=W.r[i]; if(j.id!==W.tr||!j.viv||j.room>=0||W.ph!==1||W.t<j.sab||i===j.home||!r||r.casse||!presPorte(M,j,i)) return;
 j.sab=W.t+40; r.pv=Math.max(1,r.pv-r.pmax*.35); r.coupe=W.t+8; j.or+=80; ev(W,'sabo',i); }
function fouiller(M,j,mortId){ const q=W.j[mortId]; if(!q||q.viv||!j.viv||q.or<1) return; const loinOk=j.room<0?H(j.x-q.x,j.z-q.z)<1.6:q.room===j.room; if(!loinOk) return; const g=Math.floor(q.or); j.or+=g; q.or=0; ev(W,'fouille',W.ids.indexOf(j.id),g); }
const prix=(j,c)=>Math.ceil(c*(j.p===1?.9:1));
function acheter(M,j,q,sl){ if(!j.viv||j.room<0) return; const r=W.r[j.room]; if(r.casse) return; const payer=c=>{ c=prix(j,c); if(j.or<c) return false; j.or-=c; return true; };
 if(q==='lit'){ const l=r.ll[j.lit]; if(l<5&&payer(LITC[l])) r.ll[j.lit]++; }
 else if(q==='porte'){ if(r.pl<5&&payer(PORTEC[r.pl])){ const old=r.pmax; r.pl++; r.pmax=PORTE[r.pl]*(perkSalle(r,0)?1.15:1); r.pv+=r.pmax-old; } }
 else if(q==='rep'){ if(r.rep<=W.t&&r.pv<r.pmax&&payer(20+15*r.pl)){ r.pv=Math.min(r.pmax,r.pv+r.pmax*(j.p===3?1:.5)); r.rep=W.t+15; } }
 else if(OBJ[q]&&j.inv.length<3&&payer(OBJ[q][2])) j.inv+=q;
 ev(W,'achat',W.ids.indexOf(j.id)); }
const prixBat=(j,r,q,l)=>prix(j,BAT[q].c[l]*(l===0?1+.35*compte(r,q):1));
const prixE=(j,r,q,l)=>BAT[q].ce?prix(j,BAT[q].ce[l]*(l===0?1+.35*compte(r,q):1)):0;
const bourse=(j,q)=>BAT[q].e?j.en:j.or, payerB=(j,q,p,pe=0)=>{ if(bourse(j,q)<p||j.en<pe) return false; if(BAT[q].e) j.en-=p; else j.or-=p; j.en-=pe; return true; };
function construire(M,j,c,q){ if(!j.viv||j.room<0||!BAT[q]) return false; const r=W.r[j.room], s=M.salles[j.room]; if(r.casse||!caseLibre(s,r,c)) return false; const p=prixBat(j,r,q,0); if(!payerB(j,q,p,prixE(j,r,q,0))) return false; r.b[c]=[q,1]; ev(W,'pose',W.ids.indexOf(j.id),j.room); return true; }
function ameliorer(M,j,c){ if(!j.viv||j.room<0||!Number.isInteger(c)) return false; const r=W.r[j.room], x=r.b[c]; if(r.casse||!x||x[1]>=BAT[x[0]].c.length) return false; const p=prixBat(j,r,x[0],x[1]); if(!payerB(j,x[0],p,prixE(j,r,x[0],x[1]))) return false; x[1]++; ev(W,'achat',W.ids.indexOf(j.id)); return true; }
function vendre(M,j,c){ if(!j.viv||j.room<0||!Number.isInteger(c)) return; const r=W.r[j.room], x=r.b[c]; if(!x) return; let v=0; for(let l=0;l<x[1];l++) v+=BAT[x[0]].c[l]; if(BAT[x[0]].e) j.en+=Math.floor(v*.5); else j.or+=Math.floor(v*.5); if(BAT[x[0]].ce){ let ve=0; for(let l=0;l<x[1];l++) ve+=BAT[x[0]].ce[l]; j.en+=Math.floor(ve*.5); } r.b[c]=null; ev(W,'achat',W.ids.indexOf(j.id)); }
function utiliser(M,j,o){ if(!j.viv||j.room<0||!j.inv.includes(o)) return; const r=W.r[j.room], ici=W.m.filter(m=>m.ci===j.room&&(m.et===1||m.et===2)); let ok=false;
 if(o==='s'){ for(const m of ici) if(m.et===2){ m.etd=W.t+(j.p===7?8:4); ok=true; } if(ok) ev(W,'sel',j.room); }
 else if(o==='k'){ r.pv=Math.min(r.pmax,r.pv+r.pmax*(j.p===3?.6:.4)); ok=true; }
 else if(o==='r'){ for(const m of ici){ choisirCible(M,m,j.room); ok=true; } if(ok) ev(W,'radio',j.room); }
 else if(o==='f'){ if(r.coupe>W.t){ r.coupe=0; ok=true; } }
 if(ok) j.inv=j.inv.replace(o,''); }
/* Le coffre mystère : un cadeau au hasard */
function cadeau(M,j,r,i,l){ const k=W.ids.indexOf(j.id), L=l-1, s=M.salles[i], al=()=>.6+Math.random()*.8; let ty=-1, n=0;
 const ici=W.m.filter(m=>m.ci===i&&[2,6].includes(m.et)), poids=[.3,.22,.12,.1,l>1?.14:.08,ici.length?.12:0,l>1?.07:0,[.09,.06,.03][L]], tot=poids.reduce((a,b)=>a+b,0); let u=Math.random()*tot; for(let q=0;q<poids.length;q++){ u-=poids[q]; if(u<=0){ ty=q; break; } } if(ty<0) ty=0;
 if(ty===2){ const o='skrf'[Math.random()*4|0]; if(j.inv.length<3){ j.inv+=o; n='skrf'.indexOf(o); } else ty=0; }
 if(ty===4){ const l2=r.b.map((x,c)=>c).filter(c=>r.b[c]&&r.b[c][0]!=='b'&&r.b[c][1]<BAT[r.b[c][0]].c.length); if(l2.length){ const x=r.b[l2[Math.random()*l2.length|0]]; x[1]++; n=TYPES.indexOf(x[0]); } else ty=0; }
 if(ty===6){ const lib=s.cases.map((q,c)=>c).filter(c=>caseLibre(s,r,c)); if(lib.length){ const q='txzpogac'[Math.random()*8|0]; r.b[lib[Math.random()*lib.length|0]]=[q,1]; n=TYPES.indexOf(q); } else ty=1; }
 if(ty===0){ n=Math.round([25,220,2000][L]*al()); j.or+=n; }
 else if(ty===1){ n=Math.round([8,45,350][L]*al()); j.en+=n; }
 else if(ty===3){ n=[25,50,100][L]; r.pv=Math.min(r.pmax,r.pv+r.pmax*n/100); }
 else if(ty===5){ n=3+l; for(const m of ici) m.etd=W.t+n; }
 ev(W,'cadeau',k,ty*10000+Math.min(9999,n)); }
function coffres(M){ W.r.forEach((r,i)=>{ if(r.casse||!r.b.some(x=>x&&x[0]==='b')) return; const occ=W.ids.filter(id=>W.j[id].viv&&W.j[id].room===i); if(!occ.length) return; r.bt=r.bt||{};
  r.b.forEach((x,c)=>{ if(!x||x[0]!=='b') return; const v=BAT.b.v[x[1]-1]; if(r.bt[c]==null||r.bt[c]>W.t+v*1.3) r.bt[c]=W.t+v*(.5+Math.random()*.5); if(W.t<r.bt[c]) return; r.bt[c]=W.t+v*(.75+Math.random()*.5); cadeau(M,W.j[occ[Math.random()*occ.length|0]],r,i,x[1]); }); }); }
function hanter(j){ if(j.viv||W.t<j.hant||W.ph!==1) return; for(const m of W.m) m.lent=W.t+3; j.hant=W.t+(j.p===7?10:20); ev(W,'hant',W.ids.indexOf(j.id)); }

/* ---------- Les bots ---------- */
function libreBot(i,j){ const r=W.r[i]; return r&&!r.ferme&&!r.casse&&(r.vu||j.sk>.75)&&r.occ.includes(null); }
function choisirChambre(M,j){ let best=null,bs=1e9; M.salles.forEach((s,i)=>{ if(!libreBot(i,j)) return; const d=H(s.devant[0]-j.x,s.devant[1]-j.z)*1.25, loin=H(s.cx-M.antre.x,s.cz-M.antre.z);
  const sc=d-loin*.35*j.sk-(W.r[i].vu?0:6*j.sk)+alea(0,1)*(1-j.sk)*22+(s.lits>1&&j.sk<.5?-3:0); if(sc<bs){ bs=sc; best=i; } }); return best; }
function majBot(M,j,dt){ if(!j.viv){ if(W.ph===1&&W.t>=j.hant&&Math.random()<dt*.12*(.3+j.sk)) hanter(j); return; }
 if(j.room<0){ if(W.t<j.reac||W.ph>=2) return;
  if(W.ent&&j.voleur&&j.vt==null){ const tr=W.tr===j.id; let best=null, bd=1e9; M.salles.forEach((s,i)=>{ if(tr?(i===j.home||W.r[i].casse):!volable(M,j,i)) return; const d=H(s.devant[0]-j.x,s.devant[1]-j.z); if(d<bd){ bd=d; best=i; } }); j.voleur=0; if(best!==null&&bd<26){ j.vt=best; j.ch=null; } }
  if(j.vt!=null){ const s=M.salles[j.vt], tr=W.tr===j.id; if(!W.ent||(!tr&&!volable(M,j,j.vt))){ j.vt=null; j.ch=null; } else { if(!j.ch){ j.ch=chemin(M,j.x,j.z,s.devant[0],s.devant[1]); }
    suivre(j,VIT*(.85+.25*j.sk),dt); if(presPorte(M,j,j.vt)||!j.ch.length){ if(tr) saboter(M,j,j.vt); voler(M,j,j.vt); j.vt=null; j.ch=null; j.cible=null; } return; } }
  if(W.ent&&j.vt==null&&!j.vc&&!j.vcf&&W.ent-W.t>8&&j.sk>.5){ const cf=W.pk.find(p=>p.o==='c'); j.vcf=1; if(cf&&H(cf.x-j.x,cf.z-j.z)<14){ j.vc=1; j.ch=chemin(M,j.x,j.z,cf.x,cf.z); } }
  if(j.vc){ const cf=W.pk.find(p=>p.o==='c'); if(!cf||!W.ent||!j.ch){ j.vc=0; j.ch=null; } else { suivre(j,VIT*(.85+.25*j.sk),dt); if(!j.ch.length){ j.vc=0; j.ch=null; } return; } }
  if(j.home>=0&&!W.r[j.home].casse&&j.cible!==j.home&&(W.ent||W.ph>=1)){ j.cible=j.home; j.ch=null; }
  if(j.cible===null||(j.cible!==j.home&&!libreBot(j.cible,j))){ j.cible=choisirChambre(M,j); j.ch=null; if(j.cible===null) return; }
  if(!j.ch){ const s=M.salles[j.cible]; j.ch=chemin(M,j.x,j.z,s.devant[0],s.devant[1]); j.ch.push([s.porte.x,s.porte.z],[s.cx,s.cz]);
   if(j.sk>.45&&W.ph===0&&W.tc-W.t>14){ const pk=W.pk.find(p=>H(p.x-j.x,p.z-j.z)<5); if(pk) j.ch.unshift([pk.x,pk.z]); } }
  const fin=suivre(j,VIT*(j.p===2?1.15:1)*(.8+.2*j.sk),dt); const v=cel(M,j.x,j.z); if(v===500+j.cible||fin){ if(!entrer(M,j,j.cible)){ if(j.cible===j.home) j.home=-1; j.cible=null; j.ch=null; } } return; }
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
 const s=M.salles[j.room], libres=[...Array(NC*NR).keys()].filter(c=>caseLibre(s,r,c)), rang=c=>Math.floor(c/NC), okP=(q,l)=>bourse(j,q)>=prixBat(j,r,q,l);
 const pres=()=>{ const m=Math.min(...libres.map(rang)), l=libres.filter(c=>rang(c)===m); return l[hasard(l.length)]; }, loin=()=>{ const m=Math.max(...libres.map(rang)), l=libres.filter(c=>rang(c)===m); return l[hasard(l.length)]; };
 const pt=sommes(r,ARMES), tours=r.b.map((x,c)=>x&&x[0]==='t'?c:-1).filter(c=>c>=0).sort((a,b)=>r.b[a][1]-r.b[b][1]), pv0=mref?mref.pmax:PV0;
 if(pt<pv0/55){ if(libres.length&&tours.length<3+Math.floor(j.sk*5)&&okP('t',0)) opts.push(['pose:t',pres(),m0?7:4]); else if(tours.length&&r.b[tours[0]][1]<5&&okP('t',r.b[tours[0]][1])) opts.push(['up',tours[0],m0?7:4]); }
 if(libres.length&&r.pl>=2&&compte(r,'p')<1+Math.floor(j.sk*2)&&okP('p',0)) opts.push(['pose:p',pres(),3]);
 if(libres.length&&!m0&&compte(r,'g')<1+Math.floor(j.sk*3)&&okP('g',0)) opts.push(['pose:g',loin(),4]);
 if(libres.length>2){ const mine=[...'dywq'].find(q=>okP(q,0)&&compte(r,q)<2); if(mine) opts.push(['pose:'+mine,loin(),m0?3:6]); if(okP('z',0)&&pt<pv0/45&&compte(r,'z')<2+Math.floor(j.sk*3)) opts.push(['pose:z',pres(),m0?8:5]); if(j.sk>.6&&okP('h',0)&&compte(r,'h')<1) opts.push(['pose:h',loin(),3]); if(okP('x',0)&&pt<pv0/45&&compte(r,'x')<1+Math.floor(j.sk*3)) opts.push(['pose:x',pres(),m0?6:3]); }
 { const z=r.b.map((x,c)=>x&&'zqwydgh'.includes(x[0])&&x[1]<5?c:-1).filter(c=>c>=0&&okP(r.b[c][0],r.b[c][1])); if(z.length&&j.sk>.3) opts.push(['up',z[hasard(z.length)],4]); }
 if(libres.length&&r.pl>=1&&compte(r,'a')<1+(j.sk>.7?1:0)&&okP('a',0)) opts.push(['pose:a',loin(),3]);
 if(libres.length&&j.sk>.55&&pt>40&&compte(r,'c')<1&&okP('c',0)) opts.push(['pose:c',loin(),3]);
 if(libres.length&&j.sk>.7&&r.pl>=2&&compte(r,'m')<1&&okP('m',0)) opts.push(['pose:m',pres(),2]);
 const autres=r.b.map((x,c)=>x&&'pamc'.includes(x[0])&&x[1]<5?c:-1).filter(c=>c>=0).sort((a,b)=>r.b[a][1]-r.b[b][1]);
 if(autres.length&&j.sk>.35&&okP(r.b[autres[0]][0],r.b[autres[0]][1])) opts.push(['up',autres[0],r.b[autres[0]][0]==='p'?(m0?6:4):3]);
 if(j.sk>.5&&j.inv.length<2&&!j.inv.includes('k')&&ok(OBJ.k[2]*2.5)) opts.push(['k',0,2]); if(j.sk>.7&&j.inv.length<3&&!j.inv.includes('s')&&ok(OBJ.s[2]*3)) opts.push(['s',0,1.5]);
 if(!opts.length){ if(r.pl<5&&ok(PORTEC[r.pl])) opts.push(['porte',0,1]); else if(tours.length&&r.b[tours[0]][1]<5&&okP('t',r.b[tours[0]][1])) opts.push(['up',tours[0],1]); else if(libres.length&&okP('t',0)) opts.push(['pose:t',pres(),1]); else if(r.ll[j.lit]<5&&ok(LITC[r.ll[j.lit]])) opts.push(['lit',0,1]); }
 if(!opts.length) return; const pick=Math.random()<j.sk?opts.reduce((a,b)=>b[2]>a[2]?b:a):opts[hasard(opts.length)];
 if(pick[0].startsWith('pose:')) construire(M,j,pick[1],pick[0].slice(5)); else if(pick[0]==='up') ameliorer(M,j,pick[1]); else acheter(M,j,pick[0],pick[1]); }

const ENT=25;
function entracte(M){ if(W.man%4===0){ const g=120*W.man; for(const id of W.ids){ const j=W.j[id]; if(j.viv) j.or+=g; } ev(W,'sangok',g); } W.ent=W.t+ENT; W.r.forEach(r=>{ r.imi=0; r.ouv=0; });
 W.m.forEach(m=>{ m.x=M.antre.x; m.z=M.antre.z; m.et=0; m.ci=-1; m.ch=[]; m.etd=0; m.tc=W.t+ENT+2; });
 for(const id of W.ids){ const j=W.j[id]; j.nv=0; j.vt=null; j.vc=0; j.vcf=0; j.cible=null; j.ch=null; j.reac=W.t+alea(.3,1.8); j.voleur=j.bot&&(W.tr===id||Math.random()<.2+.55*j.sk)?1:0; if(!j.viv||j.room<0) continue; const i=j.room, r=W.r[i], s=M.salles[i];
  r.occ[j.lit]=null; j.home=i; j.litH=j.lit; j.room=-1; j.lit=-1; j.x=s.front.x-s.dir[0]*.3+alea(-.3,.3); j.z=s.front.z-s.dir[1]*.3+alea(-.3,.3); }
 W.r.forEach(r=>{ if(!r.casse) r.ferme=0; }); ev(W,'entracte',W.man); coffreSurvie(M,W); }
/* ---------- Un pas du monde ---------- */
function avancer(dt){ const M=carte(W.c), D=DIFS[W.d]; if(W.fini) return; W.t+=dt;
 { const morts=W.m.filter(m=>m.pv<=0); if(morts.length){ morts.forEach(m=>{ W.lvm=Math.max(W.lvm||1,m.lv); W.tues=(W.tues||0)+1; ev(W,'tue',m.ty); }); W.m=W.m.filter(m=>m.pv>0); if(!W.m.length) W.resp=W.t+10; } }
 if(W.ph===1&&!W.m.length&&!W.ent&&W.t>=(W.resp||0)){ const ty=(W.mo+(W.tues||0))%3, m=nouveauMonstre(M,ty,D,(W.lvm||1)+2); W.m.push(m); choisirCible(M,m); ev(W,'revient',ty,m.lv); }
 if(W.ph===0&&W.t>=W.tc){ W.ph=1; W.r.forEach(r=>{ if(r.occ.some(Boolean)) r.ferme=1; }); ev(W,'nuit'); if(D.coupure) W.coup=W.t+D.coupure*alea(.7,1.1); runes(M,W); }
 for(const id of W.ids){ const j=W.j[id]; if(j.bot) majBot(M,j,dt); if(j.viv&&j.room<0) for(const p of W.pk) if(H(p.x-j.x,p.z-j.z)<.9){ if(p.o==='c'){ if(!W.ent) continue; W.pk=W.pk.filter(q=>q!==p); const man=W.man||1; let r=hasard(4), v=0; if(r===3&&j.inv.length>=3) r=0; if(r===0){ v=150+80*man; j.or+=v; } else if(r===1){ v=20+10*man; j.en+=v; } else if(r===2){ v=80*man; j.or+=v; j.en+=8*man; } else { j.inv=(j.inv+'ks'+'rf'[hasard(2)]).slice(0,3); } j.ncof=(j.ncof||0)+1; W.ncof=(W.ncof||0)+1; ev(W,'coffre',W.ids.indexOf(id),r*100000+v); break; } if(p.o==='u'){ if(W.ph!==1) continue; W.pk=W.pk.filter(q=>q!==p); W.rit++; ev(W,'rune',W.ids.indexOf(id),W.rit); if(W.rit>=3){ W.rit=9; for(const m of W.m){ m.pv-=m.pmax*.45; m.etd=W.t+6; } ev(W,'rituel'); } break; } if(p.o==='o'){ j.or+=60; } else if(j.inv.length<3) j.inv+=p.o; else continue; W.pk=W.pk.filter(q=>q!==p); ev(W,'pk',W.ids.indexOf(id),'skrfo'.indexOf(p.o)); break; }
  if(j.viv&&j.room<0&&W.ph<2){ const v=cel(M,j.x,j.z); if(v>=10&&v<500&&!W.r[v-10].vu){ W.r[v-10].vu=1; ev(W,'secret',v-10); } } }
 for(const s of M.salles){ const r=W.r[s.i]; if(!r.vu&&W.ids.some(id=>W.j[id].viv&&W.j[id].room<0&&H(W.j[id].x-s.porte.x,W.j[id].z-s.porte.z)<1.6)){ r.vu=1; ev(W,'secret',s.i); } }
 for(const id of W.ids){ const j=W.j[id]; if(!j.viv||j.room<0) continue; const r=W.r[j.room], s=M.salles[j.room], n=r.occ.filter(o=>o&&W.j[o]?.viv).length||1; j._g=(LIT[r.ll[j.lit]]*(j.p===5?1.12:1)*(s.type==='secrete'?1.5:1)*(r.mau?2.2:1)+sommes(r,OR_B)/n)*dt*(j.dern?1.5:1); j.or+=j._g; j.gg=(j.gg||0)+j._g; j.en+=sommes(r,'gh')/n*dt; }
 coffres(M);
 for(const id of W.ids){ const j=W.j[id]; if(!j.viv||j.room>=0||j.home<0||W.ph<1) continue; const r=W.r[j.home], s=M.salles[j.home]; if(r.casse) continue; const n=r.occ.filter(o=>o&&W.j[o]?.viv).length+1; j.or+=2*(LIT[r.ll[j.litH]||0]*(j.p===5?1.12:1)*(s.type==='secrete'?1.5:1)*(r.mau?2.2:1)+sommes(r,OR_B)/n)*dt; j.en+=sommes(r,'gh')/n*dt; }
 for(const id of W.ids){ const j=W.j[id]; if(j.bot&&j.viv&&j.room<0) for(const q of W.ids){ const o=W.j[q]; if(!o.viv&&o.or>=1&&o.room<0&&H(o.x-j.x,o.z-j.z)<1.2){ fouiller(M,j,q); break; } } }
 W.r.forEach(r=>{ if(r.ouv&&r.ouv<=W.t){ r.ouv=0; if(occupee(r)&&W.ph>=1&&!W.ent) r.ferme=1; } });
 W.r.forEach(r=>{ if(!r.casse&&occupee(r)){ const a=somme(r,'a'); if(a&&r.pv<r.pmax) r.pv=Math.min(r.pmax,r.pv+a*dt); } });
 W.tpk-=dt; if(W.tpk<=0){ W.tpk=W.ph===1?14:6; if(W.pk.length<W.npk) semer(M,W); }
 if(W.ph===1&&W.ent){ W.tc+=dt; if(W.t>=W.ent){ W.ent=0; W.pk=W.pk.filter(p=>p.o!=='c'); W.man++; for(const id of W.ids){ const j=W.j[id]; j.vt=null; j.voleur=0; } W.r.forEach(r=>{ if(occupee(r)) r.ferme=1; }); runes(M,W); W.m.forEach(m=>{ const f=pvBase(m.ty,D,m.lv+1)/pvBase(m.ty,D,m.lv); m.lv++; m.pmax*=f*1.12; m.pv=m.pmax; choisirCible(M,m); }); ev(W,"reprise",W.man); } }
 else if(W.ph===1&&W.t-W.tc>=W.tn*W.man/3){ entracte(M); }
 else if(W.ph===1){ const tn=W.t-W.tc;
  for(const m of [...W.m]) majMonstre(M,m,dt);
  for(const m of W.m) if(m.et===1&&m.ci>=0){ const r=W.r[m.ci], s=M.salles[m.ci]; if(!(r.imi>W.t-25)&&H(m.x-s.porte.x,m.z-s.porte.z)<8&&Math.random()<dt*.35){ const l=W.ids.filter(id=>!r.occ.includes(id)); if(l.length){ r.imi=W.t+9; ev(W,'toc',m.ci,W.ids.indexOf(l[hasard(l.length)])); } } }
  if(W.man>=3&&W.cg!==W.man&&tn-W.tn*(W.man-1)/3>=W.tn/3*.85){ W.cg=W.man; W.r.forEach(r=>{ if(!r.casse) r.coupe=W.t+12; }); ev(W,'cg'); }
  /* Les tourelles tirent sur le monstre qui frappe à LEUR porte (ou qui s'enfuit de chez elles) ; les voisins proches aident à 30 % */
  W.r.forEach((r,i)=>{ const p=puissance(i,M); if(!p) return; const s=M.salles[i]; for(const m of W.m){ const d=H(m.x-s.porte.x,m.z-s.porte.z);
   if((m.et===2||m.et===6)&&m.ci===i||m.et===3&&m.dern===i&&d<PORTEE){ m.pv-=p*dt; const zz=somme(W.r[i],'z'); if(zz&&m.ty!==2&&m.etd<W.t&&Math.random()<dt*Math.min(.25,.04+zz/1500)){ m.etd=W.t+1.3; } } else if(m.et===2&&d<5.6) m.pv-=p*.3*dt; } });

  if(D.coupure&&W.t>=W.coup){ W.coup=W.t+D.coupure*alea(.8,1.2); const l=W.r.map((r,i)=>i).filter(i=>occupee(W.r[i])&&!W.r[i].casse); for(const i of l) if(Math.random()<.55) W.r[i].coupe=W.t+7; ev(W,'coupure'); }
  if(D.deux&&!W.deux&&tn>=D.deux){ W.deux=1; const ty=(W.mo+1+hasard(2))%3, m=nouveauMonstre(M,ty,D,W.m[0]?.lv||1); W.m.push(m); ev(W,'deux',ty); }
  { const viv=W.ids.filter(id=>W.j[id].viv); if(!W.dern&&W.ids.length>=4&&viv.length===1){ W.dern=1; const j=W.j[viv[0]]; j.dern=1; j.or+=250; ev(W,'dernier',W.ids.indexOf(viv[0])); } }
  if(!W.ids.some(id=>W.j[id].viv)){ W.fini='mort'; return; }
  const hum=W.ids.filter(id=>!W.j[id].bot); if(hum.length&&hum.every(id=>!W.j[id].viv)){ if(!W.tmort) W.tmort=W.t; if(W.t-W.tmort>3.5) W.fini='mort'; } } }

/* ---------- Ce que l'hôte envoie ---------- */
const r10=v=>Math.round(v*10);
function paquet(){ return {t:r10(W.t),ph:W.ph,f:W.fini?FINS.indexOf(W.fini):-1,tc:W.tc,tn:W.tn,man:W.man,ent:W.ent?Math.ceil(W.ent-W.t):0,rit:W.rit,cg:W.cg,
 j:W.ids.map(id=>{ const j=W.j[id]; return [r10(j.x),r10(j.z),Math.round(j.a*100),j.room,j.lit,j.viv,Math.floor(j.or),j.inv,Math.max(0,Math.ceil(j.hant-W.t)),j.home,j.vol?j.vol[0]+j.vol[1]:'',j.nv,Math.max(0,Math.ceil(j.sab-W.t)),Math.floor(j.en)]; }),
 m:W.m.map(m=>[m.ty,r10(m.x),r10(m.z),Math.round(m.a*100),m.etd>W.t?7:m.et,Math.round(m.pv),Math.round(m.pmax),m.lv,m.ci,m.lent>W.t?1:0]),
 r:W.r.map((r,i)=>[(r.ferme?1:0)|(r.casse?2:0)|(r.vu?4:0)|(r.coupe>W.t?8:0)|(r.cri>W.t?16:0)|(reservee(i,null)?32:0)|(r.mau?64:0)|(r.ouv>W.t?128:0),r.pl,Math.round(r.pv),Math.round(r.pmax),codeB(r.b),r.ll.join(''),r.occ.map(o=>o===null?-1:W.ids.indexOf(o)),Math.max(0,Math.ceil(r.rep-W.t))]),
 pk:W.pk.map(p=>[p.i,r10(p.x),r10(p.z),p.o]),ev:W.ev.filter(e=>e[1]>W.t-4).map(e=>[e[0],e[2],e[3],e[4]]),mo:W.mo,d:W.d,c:W.c}; }
/* Je deviens l'hôte en pleine partie : je reconstruis le monde à partir du dernier paquet reçu */
function reprendre(e,h){ const M=carte(e.c), D=DIFS[e.d]; W=creerMonde(e); W.t=h.t/10; W.ph=h.ph; W.evn=(h.ev.at(-1)?.[0]||0)+1000; W.coup=W.t+(D.coupure||0); W.deux=h.m.length>1?1:0; W.man=h.man||1; W.ent=h.ent?W.t+h.ent:0; W.rit=h.rit||0; W.cg=h.cg||0;
 h.j.forEach((q,k)=>{ const j=W.j[W.ids[k]]; if(!j) return; Object.assign(j,{x:q[0]/10,z:q[1]/10,a:q[2]/100,room:q[3],lit:q[4],viv:q[5],or:q[6],inv:q[7],hant:W.t+q[8],home:q[9]??-1,vol:q[10]?[q[10][0],+q[10][1]]:null,nv:q[11]||0,sab:W.t+(q[12]||0),en:q[13]||0}); });
 W.m=h.m.map(q=>({...nouveauMonstre(M,q[0],D,q[7]),x:q[1]/10,z:q[2]/10,a:q[3]/100,et:q[4]===7?2:q[4],pv:q[5],pmax:q[6],ci:q[8]}));
 W.m.forEach(m=>{ if(m.et===1||m.et===2){ const s=M.salles[m.ci]; if(s) m.ch=chemin(M,m.x,m.z,s.front.x,s.front.z); else choisirCible(M,m); } else if(m.et===3) m.ch=chemin(M,m.x,m.z,M.antre.x,M.antre.z); else if(m.et===5||m.et===6) choisirCible(M,m); });
 h.r.forEach((q,i)=>{ const r=W.r[i]; Object.assign(r,{mau:(q[0]>>6)&1,ferme:q[0]&1,casse:(q[0]>>1)&1,vu:(q[0]>>2)&1,coupe:q[0]&8?W.t+3:0,cri:0,pl:q[1],pv:q[2],pmax:q[3],b:lireB(q[4]),ll:[...q[5]].map(Number),occ:q[6].map(k=>k<0?null:W.ids[k]),rep:W.t+q[7]}); });
 W.pk=h.pk.map(q=>({i:q[0],x:q[1]/10,z:q[2]/10,o:q[3]})); }

/* ---------- Côté joueur : ce que je vois ---------- */
let V=null; // V = {cle, h (dernier paquet), recu, moi:{x,z,a,vx,vz}, vus:Set d'événements, ...}
function preparerV(e){ const cle=e.seed; if(V?.cle===cle) return V; V={cle,h:null,recu:0,moi:null,vus:new Set(),env:0,dem:{},yaw:0,vue:'chambre',suivi:0,peur:0,msg:[],ui:'',hh:'',mort:0}; return V; }
const monIndex=()=>S.e.ids?S.e.ids.indexOf(moi):-1;
function decoder(h){ const M=carte(h.c), ids=S.e.ids;
 return {t:h.t/10,ph:h.ph,f:h.f,tc:h.tc,tn:h.tn,man:h.man||1,ent:h.ent||0,rit:h.rit||0,cg:h.cg||0,M,
  j:h.j.map((q,k)=>({id:ids[k],k,x:q[0]/10,z:q[1]/10,a:q[2]/100,room:q[3],lit:q[4],viv:q[5],or:q[6],inv:q[7],hant:q[8],home:q[9]??-1,vol:q[10]||'',nv:q[11]||0,sab:q[12]||0,en:q[13]||0,p:S.e.p[ids[k]]??0,bot:estBot(ids[k]||'b:')})),
  m:h.m.map(q=>({ty:q[0],x:q[1]/10,z:q[2]/10,a:q[3]/100,et:q[4],pv:q[5],pmax:q[6],lv:q[7],ci:q[8],lent:q[9]})),
  r:h.r.map(q=>({ferme:q[0]&1,casse:(q[0]>>1)&1,vu:(q[0]>>2)&1,coupe:(q[0]>>3)&1,cri:(q[0]>>4)&1,res:(q[0]>>5)&1,mau:(q[0]>>6)&1,ouv:(q[0]>>7)&1,pl:q[1],pv:q[2],pmax:q[3],b:lireB(q[4]),ll:[...q[5]].map(Number),occ:q[6],rep:q[7]})),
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
 if(ty==='nuit'){ dire('Couvre-feu ! Les portes se ferment…','#ffd166',4000); SON.cloche(); if(traitre(moiJ)) setTimeout(()=>dire('🗡️ Tu es le TRAÎTRE. Sabote les portes des autres sans te faire repérer.','#ff6b6b',6500),2500); }
 else if(ty==='emo'){ const em=EMOS[b], jid=S.e.ids[a]; if(!em||!jid) return; (P2.emo||(P2.emo={}))[jid]={e:em[0],t:performance.now()+3800}; if(a!==k) dire(nomJ(a)+' : '+em[0]+' '+em[1],'#cfe8ff',2400); SON.clic(); }
 else if(ty==='cofspawn'){ setTimeout(()=>dire('📦 Un COFFRE DE SURVIE est tombé dans un couloir ! Premier arrivé, premier servi…','#ffb347',4200),2600); }
 else if(ty==='coffre'){ const r=Math.floor(b/100000), v=b%100000, man=d.man||1, txt=r===0?'+'+v+' 🪙':r===1?'+'+v+' ⚡':r===2?'+'+v+' 🪙 et ⚡':'des objets 🧰🧂'; if(a===k){ SON.ding(); SON.ding(); dire('📦 COFFRE DE SURVIE : '+txt+' !','#ffe08a',3200); } else dire('📦 '+nomJ(a)+' a pris le coffre de survie ('+txt+')','#ffd9a0',2400); }
 else if(ty==='entracte'){ dire('⏸️ ENTRACTE ! Le monstre dort. Vole un objet… ou rentre t’enfermer.','#d6b3ff',5500); SON.cloche(); }
 else if(ty==='reprise'){ dire('▶️ MANCHE '+a+' : IL SE RÉVEILLE… PLUS FORT.','#ff3b3b',4000); SON.cri(.45,.5); P2.sec=.5; if(a===3) setTimeout(()=>dire('🌫️ Le brouillard tombe…','#bbb',4000),1500); if(a%4===0) setTimeout(()=>{ dire('🩸 NUIT DE SANG : il est enragé ! Tenez bon jusqu’à l’entracte (prime pour les survivants)','#ff1f3d',6000); SON.cri(.8,.3); P2.sec=1; },900); }
 else if(ty==='sangok'){ dire('🩸 Nuit de sang survécue ! +'+a+' 🪙 pour chaque survivant','#ffd166',5000); }
 else if(ty==='vol'){ const room=Math.floor(b/20), ico=BAT[TYPES[b%20]]?.ico||'?'; if(a===k) dire('🫳 Tu as volé '+ico+' ! Rentre chez toi pour le poser.','#7bed9f',4000); else if(moiJ?.home===room){ dire('🫳 '+nomJ(a)+' t’a volé ton '+ico+' !','#ff9f43',4500); SON.non(); } }
 else if(ty==='posevol'){ if(a===k){ dire('Ton butin est posé chez toi '+(BAT[TYPES[b]]?.ico||''),'#7bed9f',2500); SON.pose(); } }
 else if(ty==='toc'){ const s=M.salles[a]; if(a===maSalle&&moiJ?.viv){ V.toc={r:a,n:nomJ(b),f:performance.now()+7000}; dire('🚪 TOC TOC TOC… « Ouvre, c’est '+nomJ(b)+' ! »','#ffd166',4500); } SON.coup(a===maSalle?.8:loin(s.porte.x,s.porte.z)*.5); }
 else if(ty==='ouvre'){ if(a===maSalle) V.toc=null; }
 else if(ty==='piege'){ if(a===maSalle&&moiJ?.viv){ dire('CE N’ÉTAIT PAS '+(V.toc?.n||'LUI').toUpperCase()+'…','#ff0000',4500); faireJumpscare(b,1300); V.peur=1.5; } else SON.rire(.3); V.toc=null; }
 else if(ty==='sabo'){ if(a===maSalle||moiJ?.home===a){ dire('🗡️ Quelqu’un a saboté ta porte… il y a un traître parmi vous.','#ff6b6b',4500); P2.sec=.7; SON.fracas(.6); } else SON.chuchote(.4); }
 else if(ty==='fouille'){ if(a===k) dire('🔍 Tu fouilles le corps… +'+b+' 🪙','#ffd166',2500); }
 else if(ty==='rune'){ dire('🔮 Rune '+Math.min(3,b)+'/3 trouvée par '+nomJ(a),'#d6b3ff',3000); SON.pose(); }
 else if(ty==='rituel'){ dire('🔮 LE RITUEL EST ACCOMPLI ! Le monstre hurle de douleur…','#d6b3ff',4500); SON.cri(.8,.4); P2.sec=.8; }
 else if(ty==='revient'){ dire('😱 '+MO(a)+' surgit des ténèbres… niveau '+b+' !','#ff3b3b',4500); SON.cri(.7,.5); P2.sec=.8; }
 else if(ty==='cg'){ dire('⚡ COUPURE GÉNÉRALE…','#ff3b3b',4000); SON.coupure(); const t=performance.now(); for(let i=0;i<M.lampes.length;i++) P2.lampOff[i]=t+12000; P2.strob=t; }
 else if(ty==='sortie'){ dire((a===0?'Elle':'Il')+' est sorti'+(a===0?'e':'')+'. '+MO(a)+' a faim…','#ff6b6b',4000); SON.cri(.5,.6); P2.sec=.6; }
 else if(ty==='casse'){ const s=M.salles[a]; SON.fracas(loin(s.porte.x,s.porte.z)); if(a===maSalle&&moiJ?.viv){ dire('TA PORTE A CÉDÉ !','#ff3b3b',3000); const m=d.m.find(q=>q.ci===a); faireJumpscare(m?m.ty:0,700); } else dire('Une porte a cédé…','#ff9b9b',2200); }
 else if(ty==='dernier'){ if(a===k){ dire('🕯️ TU ES LE DERNIER SURVIVANT… +250 🪙 et revenus ×1,5. Tiens bon.','#ffd166',6500); SON.cri(.7,.25); P2.sec=1; V.peur=Math.max(V.peur||0,1); } else dire('🕯️ '+nomJ(a)+' est le dernier survivant…','#ffd166',4500); }
 else if(ty==='herit'){ if(moiJ?.viv) setTimeout(()=>dire('💰 '+nomJ(a)+' te lègue '+b+' 🪙… fais-en bon usage.','#ffd166',3500),1400); }
 else if(ty==='mort'){ const j=d.j[a]; if(a===k){ V.peur=1.6; let m=d.m[0], dm=1e9; for(const q of d.m){ const dd=j?H(q.x-j.x,q.z-j.z):0; if(dd<dm){ dm=dd; m=q; } } faireJumpscare(m?m.ty:0,1300); } else if(j){ SON.cri(loin(j.x,j.z)*.8,.9); dire(nomJ(a)+' a été attrapé·e','#ff9b9b',2500); } }
 else if(ty==='lv'){ if(b>1&&b%2===0) dire(MO(a)+' devient plus fort'+(a===0?'e':'')+' (niveau '+b+')','#ff9b9b',2600); SON.grogne(.4); }
 else if(ty==='coupure'){ dire('Coupure de courant !','#a0c4ff',2600); SON.coupure(); }
 else if(ty==='deux'){ dire(MO(a)+' rejoint la chasse !','#ff3b3b',4200); SON.cri(.7,.5); }
 else if(ty==='cri'){ const s=M.salles[a]; SON.cri(loin(s.porte.x,s.porte.z)*.9,1.4); if(a===maSalle) dire('Son cri a éteint tes tourelles !','#ff9b9b',2200); }
 else if(ty==='rire'){ const s=M.salles[a]; SON.rire(loin(s.porte.x,s.porte.z)); if(a===maSalle) dire('Il se recoud…','#ff9b9b',2000); }
 else if(ty==='fuite'){ const sl=Math.floor((b||0)/1000)-1, pr=(b||0)%1000; if(sl>=0&&sl===maSalle&&moiJ?.viv){ dire('🛡️ TA CHAMBRE A TENU ! '+MO(a)+' s’enfuit… prime +'+pr+' 🪙','#7dffb0',4000); } else dire(MO(a)+' s’enfuit pour se soigner !','#7dffb0',2500); }
 else if(ty==='tue'){ dire(MO(a)+' est vaincu'+(a===0?'e':'')+' !','#7dffb0',4000); SON.cri(.8,.4); }
 else if(ty==='pk'){ if(a===k){ SON.ding(); dire(b===4?'+60 pièces':OBJ['skrf'[b]][0]+' '+OBJ['skrf'[b]][1]+' ramassé','#ffe08a',1600); } }
 else if(ty==='secret'){ dire('Une pièce secrète a été découverte !','#c8a8ff',3000); SON.ding(); }
 else if(ty==='hant'){ SON.souffle(); if(a!==k) dire('👻 '+nomJ(a)+' hante le monstre','#c8d8ff',1800); }
 else if(ty==='sel'){ if(a===maSalle) dire('🧂 Le sel le brûle !','#ffffff',1800); }
 else if(ty==='radio'){ if(a===maSalle) dire('📻 Il part frapper ailleurs…','#ffffff',2000); }
 else if(ty==='entre'){ if(a===k) SON.porte(.6); }
 else if(ty==='achat'){ if(a===k) SON.clic(); }
 else if(ty==='cadeau'){ if(a===k){ const q=Math.floor(b/10000), n=b%10000, B=BAT[TYPES[n]]||BAT.t, o=OBJ['skrf'[n]]||OBJ.s;
   const t=[`🎁 +${n} 🪙 !`,`🎁 +${n} ⚡ !`,`🎁 ${o[0]} ${o[1]} gratuit !`,`🎁 Ta porte se répare de ${n} % !`,`🎁 ${B.ico} ${B.n} monte d’un niveau !`,`🎁 Le monstre est sonné ${n} s !`,`🎁 ${B.ico} ${B.n} offert !`,'🎁 … vide. Quelque chose rit sous ton lit.'][q]||'🎁';
   dire(t,q===7?'#ff5050':'#ffe08a',2800); if(q===7){ SON.rire?.(); P2.sec=Math.min(1,P2.sec+.5); popup(d,1,0); } else { SON.pose?.(); const s=M.salles[maSalle]; if(s) P2.flash.push({x:s.cx,z:s.cz,t:performance.now()}); } } }
 else if(ty==='pose'){ if(a===k) SON.pose(); }
 else if(ty==='sort'){ if(a===k){ SON.porte(.7); dire('Tu sors… reste discret.','#ffe08a',2200); } }
 else if(ty==='demenage'){ if(a===k){ SON.ding(); dire('📦 Déménagement réussi : tes affaires ont suivi !','#9be7b0',2800); } else if(b) dire('📦 '+nomJ(a)+' a déménagé','#c8d8ff',1800); } }

/* ---------- Commandes du joueur ---------- */
function porteOkMoi(i){ const r=V.d?.r[i]; if(!r) return false; const k=monIndex(), me=V.d.j[k]; if(r.occ.includes(k)) return true; if(r.casse||!r.occ.includes(-1)) return false; if(me&&me.home===i) return true; return (!r.ferme||r.ouv)&&!r.res; }
const traitre=me=>!!(me&&S.e?.tr&&me.id===S.e.tr);
function porteProche(d){ const m=V.moi; if(!m) return -1; let b=-1, bd=1.9; d.M.salles.forEach((s,i)=>{ const q=H(m.x-s.porte.x,m.z-s.porte.z); if(q<bd){ bd=q; b=i; } }); return b; }
function corpsProche(d){ const m=V.moi; if(!m) return null; return d.j.find(j=>!j.viv&&j.or>=1&&j.room<0&&H(j.x-m.x,j.z-m.z)<1.6)||null; }
function bougerMoi(dt){ const d=V.d, m=V.moi; if(!d||!m) return; const k=monIndex(), q=d.j[k]; if(!q||!q.viv||q.room>=0||d.ph>=2||d.f>=0||S.p!=='course') { if(m){ m.vx=m.vz=0; } return; }
 const M=d.M, [ix,iy]=dirige(); let mx=ix, mz=iy; if((P2.isoF||0)>.5){ const l0=H(ix,iy); mx=.5*ix+iy; mz=-.5*ix+iy; const l1=H(mx,mz)||1; mx*=l0/l1; mz*=l0/l1; } const n=H(mx,mz); if(n>1){ mx/=n; mz/=n; }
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
function recordCF(r){ if(!V.maMan) return ''; const cle='cf_rec_'+(S.e.d??1), m=V.maMan, t=Math.round(V.maT||0); let b={}; try{ b=JSON.parse(localStorage.getItem(cle)||'{}'); }catch{}
 if(V.recNote!==S.e.res){ V.recNote=S.e.res; V.recNouveau=!b.m||m>b.m||(m===b.m&&t>(b.t||0)); if(V.recNouveau){ try{ localStorage.setItem(cle,JSON.stringify({m,t})); }catch{} if(b.m) dire('🏆 NOUVEAU RECORD !','#ffd166',4000); } V.recAvant=b; }
 const f=x=>Math.floor(x/60)+' min '+String(x%60).padStart(2,'0'), a=V.recAvant||{};
 return `<div class="info" style="font-size:15px">Tu as tenu jusqu'à la manche <b>${m}</b> (${f(t)}) en ${DIFS[S.e.d??1].n}.<br>${V.recNouveau?(a.m?'🏆 <b style="color:#ffd166">Nouveau record !</b> (avant : manche '+a.m+')':'🏆 Premier record enregistré !'):'Ton record : manche <b>'+a.m+'</b> ('+f(a.t||0)+')'}</div>`; }
function tropheesCF(){ const L=W.ids.map(id=>({id,j:W.j[id],vie:Math.max(0,(W.j[id].viv?W.t:(W.j[id].tmort||W.t))-W.tc)})), t=[], max=(f,ok)=>{ let b=null; for(const o of L){ const v=f(o); if(ok(v)&&(!b||v>b.v)) b={o,v}; } return b; };
 let b=max(o=>o.vie,v=>v>0); if(b) t.push(['🕯️','A tenu le plus longtemps',b.o.id,(b.v<60?Math.round(b.v)+' s':Math.floor(b.v/60)+' min '+String(Math.floor(b.v%60)).padStart(2,'0'))]);
 b=max(o=>o.j.gg||0,v=>v>=1); if(b) t.push(['💰','Le plus riche',b.o.id,Math.round(b.v)+' 🪙 gagnées']);
 b=max(o=>o.j.nfuite||0,v=>v>=1); if(b) t.push(['🛡️','A fait fuir le monstre',b.o.id,b.v+' fois']);
 b=max(o=>o.j.nvol||0,v=>v>=1); if(b) t.push(['🫳','Le pire voleur',b.o.id,b.v+' vol'+(b.v>1?'s':'')]);
 const m=L.filter(o=>!o.j.viv&&o.j.tmort).sort((a,c)=>a.j.tmort-c.j.tmort)[0]; if(m) t.push(['💀','Le premier à tomber',m.id,'au bout de '+Math.round(m.vie)+' s']);
 return t; }
function finir(){ const e=S.e, surv=W.ids.filter(id=>W.j[id].viv); e.res={v:W.fini,surv,t:Math.round(W.t-W.tc),tr:W.tr,man:W.man,tro:tropheesCF()};
 for(const id of W.ids){ const j=W.j[id]; if(!S.j[id]) continue; const vie=Math.max(0,(j.viv?W.t:(j.tmort||W.t))-W.tc), pts=Math.floor(vie/4)+(j.viv?(W.fini==='tue'?200:80):10); gagner(id,pts); }
 phase('res',9000); diffuser(); }

/* ---------- Le jeu dans Nuit blanche ---------- */
TEMPS_REEL.add(K);
JEUX[K]={ico:'🏚️',nom:'Couvre-feu',txt:'Dortoir hanté : construis ta chambre et survis jusqu’à l’aube (4 à 20 joueurs)',long:1,equipe:1,libre:1,
 init(e){ Object.assign(e,{reg:{n:Math.min(20,Math.max(8,actifs().length)),d:0,c:-1,mo:-1,tr:0,ef:1},p:{},ids:null,noms:{},seed:0,res:null}); phase('reglage',0); },
 action(e,p,a){ if(S.p==='reglage'){ if(a.k2==='perso'&&Number.isInteger(a.v)&&PERSOS[a.v]) e.p[p]=a.v;
   else if(p===S.hote&&a.k2==='reg'){ if(Number.isInteger(a.n)) e.reg.n=borne(a.n,4,20); if(Number.isInteger(a.d)&&DIFS[a.d]) e.reg.d=a.d; if(Number.isInteger(a.c)&&a.c>=-1&&a.c<3) e.reg.c=a.c; if(Number.isInteger(a.mo)&&a.mo>=-1&&a.mo<3) e.reg.mo=a.mo; if(a.tr===0||a.tr===1) e.reg.tr=a.tr; if([0,1,2].includes(a.ef)) e.reg.ef=a.ef; }
   else if(p===S.hote&&a.k2==='go') this.lancer(e); return; }
  if(S.p!=='course'||!W) return; const j=W.j[p]; if(!j) return; const M=carte(W.c);
  if(a.k2==='entre'&&Number.isInteger(a.r)) entrer(M,j,a.r); else if(a.k2==='ferme'&&j.room>=0) W.r[j.room].ferme=1;
  else if(a.k2==='ach'&&typeof a.q==='string') acheter(M,j,a.q,Number.isInteger(a.s)?a.s:0); else if(a.k2==='pose'&&Number.isInteger(a.c)&&typeof a.q==='string') construire(M,j,a.c,a.q); else if(a.k2==='up'&&Number.isInteger(a.c)) ameliorer(M,j,a.c); else if(a.k2==='sort') sortir(M,j); else if(a.k2==='vend'&&Number.isInteger(a.c)) vendre(M,j,a.c); else if(a.k2==='obj'&&typeof a.o==='string') utiliser(M,j,a.o); else if(a.k2==='hant') hanter(j); else if(a.k2==='emo'&&Number.isInteger(a.v)) emote(j,a.v); else if(a.k2==='vole'&&Number.isInteger(a.r)) voler(M,j,a.r); else if(a.k2==='toc'&&Number.isInteger(a.r)) toquer(M,j,a.r); else if(a.k2==='ouvre') ouvrir(M,j); else if(a.k2==='sabo'&&Number.isInteger(a.r)) saboter(M,j,a.r); else if(a.k2==='fouille'&&typeof a.q==='string') fouiller(M,j,a.q); },
 lancer(e){ const hum=actifs(), n=Math.max(e.reg.n,hum.length); e.ids=hum.slice(0,20); const pris=new Set(hum.map(i=>e.p[i]).filter(v=>v!==undefined)); let b=0;
  hum.forEach(i=>{ if(e.p[i]===undefined){ const l=[0,1,2,3,4,5,6,7].filter(v=>!pris.has(v)); e.p[i]=l.length?l[hasard(l.length)]:hasard(8); pris.add(e.p[i]); } e.noms[i]=S.j[i]?.n||'?'; });
  const noms=melange(NOMS_BOTS); while(e.ids.length<n){ const id='b:'+b; e.ids.push(id); e.noms[id]=noms[b%noms.length]; e.p[id]=hasard(8); b++; }
  e.c=e.reg.c<0?hasard(3):e.reg.c; e.mo=e.reg.mo<0?carte(e.c).mo:e.reg.mo; e.d=e.reg.d; e.tr=e.reg.tr?e.ids[hasard(e.ids.length)]:null; e.ef=e.reg.ef??1; e.seed=1+hasard(1e9); e.res=null; W=null; phase('pret',4200); },
 fin(e){ if(S.p==='pret') phase('course',0); else if(S.p==='res') terminer(); },
 vue(e){ try{ chargerAssets(); }catch{} if(S.p==='reglage') return vueReglage(e);
  if(!robot&&!enCours){ enCours=true; derT=performance.now(); requestAnimationFrame(boucle); }
  return {v:'<div id="cf-hote" class="cf-hote"></div>'}; }};

function vueReglage(e){ const hote=S.hote===moi, r=e.reg, hum=actifs().length;
 const b=(on,a,t,dis)=>`<button class="${on?'pri':''}" ${hote&&!dis?`data-a='${JSON.stringify(a)}'`:'disabled'}>${t}</button>`;
 const mon=e.p[moi];
 return {a:`<div class="carte cf-reg"><h2>🏚️ Couvre-feu</h2><p>Quand la cloche sonne, cours te trouver une chambre et allonge-toi. Dors pour gagner de l’or, puis construis ce que tu veux sur les cases de ta chambre : tourelles, pièges, générateurs, autels, miroirs, talismans. Renforce ta porte… et tiens jusqu’à l’aube.</p><p>Quand le monstre est loin, tu peux <b>sortir</b> : ta chambre rapporte double pendant que tu ramasses ce qui traîne, et si tu entres dans une autre chambre libre, seul ou avec un pote, <b>tu déménages avec toutes tes affaires</b>. Le bouton 🏘️ montre les abris des autres. Mais s’il te voit dehors…</p><p>La nuit <b>ne s’arrête jamais</b> : elle dure tant qu’il reste quelqu’un en vie, et le monstre devient plus fort à chaque manche. Le gagnant, c’est celui qui tient le plus longtemps. Entre deux manches, c’est l’<b>entracte</b> : le monstre dort et tout le monde est mis dehors. Tu peux <b>voler un objet</b> chez quelqu’un qui n’est pas rentré, ou rentrer t’enfermer… pendant que les autres essaient de te voler. Ramasse les 3 🔮 runes pour blesser le monstre, fouille les corps, méfie-toi des chambres maudites ☠️ et de ceux qui toquent à ta porte : <i>« ouvre, c’est moi… »</i></p>
  <h3>Joueurs : ${r.n} <small>(${hum} humain${hum>1?'s':''}, ${Math.max(0,r.n-hum)} bot${r.n-hum>1?'s':''})</small></h3><div class="cf-ligne">${b(0,{k2:'reg',n:r.n-1},'−',r.n<=Math.max(4,hum))}<input type="range" min="4" max="20" value="${r.n}" style="--p:${(r.n-4)/16*100}%" ${hote?'':'disabled'} id="cf-n" aria-label="Nombre de joueurs">${b(0,{k2:'reg',n:r.n+1},'+',r.n>=20)}</div>
  <h3>Difficulté <small>${DIFS[r.d].n} : bots ${['endormis','réveillés','malins','redoutables','impitoyables'][r.d]}</small></h3><div class="cf-choix">${DIFS.map((d,i)=>b(r.d===i,{k2:'reg',d:i},d.ico+' '+d.n)).join('')}</div>
  <h3>Carte</h3><div class="cf-choix">${b(r.c<0,{k2:'reg',c:-1},'🎲 Au hasard')}${CARTES.map((c,i)=>b(r.c===i,{k2:'reg',c:i},c[0])).join('')}</div>
  <h3>Monstre</h3><div class="cf-choix">${b(r.mo<0,{k2:'reg',mo:-1},'🎲 Celui de la carte')}${MONSTRES.map((m,i)=>b(r.mo===i,{k2:'reg',mo:i},m.n)).join('')}</div>
  <h3>Traître <small>${r.tr?'un joueur au hasard sabote les portes en secret':'personne ne trahit'}</small></h3><div class="cf-choix">${b(!r.tr,{k2:'reg',tr:0},'🙅 Pas de traître')}${b(!!r.tr,{k2:'reg',tr:1},'🗡️ Un traître caché')}</div>
  <h3>Frissons</h3><div class="cf-choix">${b(r.ef===0,{k2:'reg',ef:0},'🙂 Doux (sans jumpscare)')}${b((r.ef??1)===1,{k2:'reg',ef:1},'😱 Normal')}${b(r.ef===2,{k2:'reg',ef:2},'💀 Extrême')}</div>
  ${hote?'':'<p class="centre">C’est '+esc(S.j[S.hote]?.n||'l’hôte')+' qui règle la partie.</p>'}</div>`,
  b:`<div class="carte"><h3 style="margin-top:0">Ton personnage</h3><div class="cf-persos">${PERSOS.map((p,i)=>{ const pris=Object.entries(e.p).filter(([id,v])=>v===i&&id!==moi&&S.j[id]).map(([id])=>S.j[id].n); return `<button data-a='{"k2":"perso","v":${i}}' class="${mon===i?'sel':''}" style="--pc:${p[3]}"><b>${p[0]}</b><small>${p[1]} : ${p[2]}</small>${pris.length?`<em>${esc(pris.join(', '))}</em>`:''}</button>`; }).join('')}</div></div>`,
  c:`<div class="carte centre">${hote?`<button class="pri" data-a='{"k2":"go"}'>🌙 Lancer la nuit</button>`:'<p>On attend que '+esc(S.j[S.hote]?.n||'l’hôte')+' lance la nuit…</p>'}</div>`}; }
document.addEventListener('change',e=>{ if(e.target.id==='cf-n'&&S?.jeu===K) agir({k2:'reg',n:+e.target.value}); });
document.addEventListener('input',e=>{ if(e.target.id==='cf-n') e.target.style.setProperty('--p',(e.target.value-4)/16*100+'%'); });

/* Bilan d'équipe */
{ const av=vueBilan; vueBilan=()=>{ const v=av(), e=S.e; if(S.jeu!==K||!e.res) return v; const r=e.res, n=r.surv.length;
 const tenu=' · vous avez tenu '+mmss(Math.max(0,r.t||0))+' (manche '+(r.man||1)+')';
 const titre=r.v==='tue'?'💀 Le monstre est vaincu !'+tenu:r.v==='mort'?(n?'🩸 Tous les humains ont été attrapés… ('+n+' bot'+(n>1?'s':'')+' encore debout)':'🩸 La nuit a tout pris…')+tenu:r.v==='aube'?(n?'🌅 L’aube ! '+n+' survivant'+(n>1?'s':''):'🌅 L’aube… mais personne n’a survécu'):(n?'🩸 Tous les humains ont été attrapés… ('+n+' bot'+(n>1?'s':'')+' encore debout)':'🩸 Tout le monde a été attrapé…');
 return {...v,a:`<div class="carte"><h2>${titre}</h2>${S.ordre.map(i=>rang(nom(i)+(r.surv.includes(i)?' 🛏️':' 💀'),'+'+(+S.g[i]||0))).join('')}</div>`,
  cf:`<div class="carte"><h3 style="margin-top:0">Survivants</h3>${r.tr?'<p>🗡️ Le traître était <b>'+esc(e.noms[r.tr]||'?')+'</b>'+(r.tr.startsWith('b:')?' 🤖':'')+'</p>':''}<p>${r.surv.length?r.surv.map(i=>esc(e.noms[i]||'?')+(i.startsWith('b:')?' 🤖':'')).join(', '):'Aucun.'}</p></div>`}; }; }

const st=document.createElement('style'); st.textContent=`
.cf-reg h3{margin:16px 0 8px}.cf.plein{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-height:none;border-radius:0;z-index:9000}body.cf-plein-body{overflow:hidden}.cf .cf-2d{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}.cf-ligne{display:grid;grid-template-columns:56px 1fr 56px;gap:10px;align-items:center}.cf-ligne input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:28px;margin:0;padding:0;border:0;background:none;box-shadow:none;cursor:pointer}.cf-ligne input[type=range]::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#ff6b6b var(--p),#3a3560 var(--p))}.cf-ligne input[type=range]::-moz-range-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#ff6b6b var(--p),#3a3560 var(--p))}.cf-ligne input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-7px;border-radius:50%;background:#fff;border:4px solid #ff6b6b;box-shadow:0 2px 6px #0008}.cf-ligne input[type=range]::-moz-range-thumb{width:14px;height:14px;border-radius:50%;background:#fff;border:4px solid #ff6b6b}.cf-ligne input[type=range]:disabled{opacity:.6;cursor:default}
.cf-tro{margin:14px auto;max-width:440px;padding:12px 14px;border-radius:14px;background:rgba(120,10,20,.18);border:1px solid rgba(255,80,90,.35);text-align:left;line-height:1.9}
.cf-tro>b{display:block;text-align:center;margin-bottom:4px}
.cf-tro span{opacity:.75}
.cf-tro i{opacity:.6;font-size:.9em}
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
.cf .cf-emos{pointer-events:auto;display:grid;grid-template-columns:repeat(4,44px);gap:5px;background:#0d0b14ee;border:1px solid #ffffff30;border-radius:14px;padding:6px}.cf .cf-emos[hidden]{display:none}.cf .coin button{pointer-events:auto;width:44px;height:44px;border-radius:12px;border:1px solid #ffffff30;background:#151320cc;color:#fff;font-size:20px;display:grid;place-items:center;padding:0}
.cf .carte2{width:128px;height:128px;aspect-ratio:auto;border-radius:12px;background:#000a;border:1px solid #ffffff25;pointer-events:auto;display:block}
.cf .peur{position:absolute;inset:0;background:#b00000;opacity:0;pointer-events:none;mix-blend-mode:multiply}
.cf .voile{position:absolute;inset:0;pointer-events:none;display:grid;place-items:center;text-align:center;background:#000;font:800 clamp(22px,5vw,40px)/1.2 system-ui;padding:20px;transition:opacity 1.2s}
.cf .voile small{display:block;font:600 16px system-ui;color:#bbb;margin-top:10px}
@media(prefers-reduced-motion:reduce){.cf .rouge{transition:none}}`; document.head.append(st);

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
 pose(){ if(!this.ok()) return; const t=this.x.currentTime; this.osc(t,.12,180,90,'square',.07); this.bruit(t,.1,900,1,.25); this.osc(t+.06,.25,660,990,'sine',.08); },
 non(){ if(!this.ok()) return; const t=this.x.currentTime; this.osc(t,.18,160,120,'square',.07); this.osc(t+.12,.22,120,90,'square',.07); },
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

/* ---------- L'écran du jeu : le dortoir vu de dessus, dans le noir ---------- */
const CF={el:null};
const prixV=(me,r,q,l)=>Math.ceil(BAT[q].c[l]*(l===0?1+.35*compte(r,q):1)*(me.p===1?.9:1));
const prixEV=(me,r,q,l)=>BAT[q].ce?Math.ceil(BAT[q].ce[l]*(l===0?1+.35*compte(r,q):1)*(me.p===1?.9:1)):0, etiq=(p,pe,q)=>p+(BAT[q].e?' ⚡':'')+(pe?' + '+pe+' ⚡':'');
const vendV=x=>{ let v=0, ve=0; for(let l=0;l<x[1];l++){ v+=BAT[x[0]].c[l]; ve+=BAT[x[0]].ce?.[l]||0; } return Math.floor(v*.5)+(BAT[x[0]].e?' ⚡':'')+(ve?' + '+Math.floor(ve*.5)+' ⚡':''); };
const bourseV=(me,q)=>BAT[q].e?me.en:me.or, effet=(q,v)=>q==='b'?'un cadeau toutes les ~'+v+' s':ARMES.includes(q)?v+' dégâts/s':OR_B.includes(q)?'+'+v+' 🪙/s':'gh'.includes(q)?'+'+v+' ⚡/s':q==='a'?'+'+v+' ❤️/s pour la porte':Math.round(v*100)+' %';
function construireEcran(){ const el=document.createElement('div'); el.className='cf'; el.id='cf';
 el.innerHTML=`<canvas class="cf-2d" id="route"></canvas><div class="ov vig"></div><div class="ov rouge" id="cf-rouge"></div><div class="peur" id="cf-peur"></div><div id="cf-flk"></div><div id="cf-pop"></div><div id="cf-ent"></div><canvas class="cf-js" id="cf-js"></canvas>
 <div class="haut"><div id="cf-ph"></div><div class="or" id="cf-or"></div></div>
 <div class="coin"><canvas class="carte2" id="cf-mini" width="256" height="256" aria-label="Plan"></canvas><button id="cf-plein" title="Plein écran" aria-label="Plein écran">⛶</button><button id="cf-mus" title="Musique" aria-label="Couper la musique">${SON.mon?'🎵':'🔕'}</button><button id="cf-son" title="Son" aria-label="Couper le son">🔊</button><button id="cf-emo" title="Réactions (touche E)" aria-label="Réactions">💬</button><div class="cf-emos" id="cf-emos" hidden>${EMOS.map((m,i)=>`<button data-cf="emo:${i}" title="${m[1]}" aria-label="${m[1]}">${m[0]}</button>`).join('')}</div></div>
 <div class="msgs" id="cf-msgs"></div><div class="bas" id="cf-bas"></div><div class="voile" id="cf-voile">⏳ Le dortoir s’éveille…</div>`;
 el.addEventListener('pointerdown',()=>SON.init(),true); el.addEventListener('keydown',()=>SON.init(),true);
 el.addEventListener('click',e=>{ SON.init(); const b=e.target.closest('button'); if(!b) return; if(b.id==='cf-plein'){ pleinEcran(); return; } if(b.id==='cf-mus'){ b.textContent=SON.basculerMus()?'🎵':'🔕'; return; } if(b.id==='cf-son'){ b.textContent=SON.basculer()?'🔊':'🔇'; return; } if(b.id==='cf-emo'){ const pa=$('cf-emos'); if(pa) pa.hidden=!pa.hidden; return; }
  const a=b.dataset.cf; if(!a) return; const [k,v,w]=a.split(':'); V.ui='';
  if(k==='emo'){ action({k2:'emo',v:+v}); const pa=$('cf-emos'); if(pa) pa.hidden=true; return; }
  if(k==='sel'){ V.sel=V.sel===v?null:v; V.fiche=null; SON.clic(); }
  else if(k==='cat'){ V.cat=v; V.sel=null; V.fiche=null; }
  else if(k==='onglet'){ V.onglet=v; V.sel=null; V.fiche=null; }
  else if(k==='fx'){ V.fiche=null; }
  else if(k==='vole'||k==='toc'||k==='sabo') action({k2:k,r:+v});
  else if(k==='ouvre'){ action({k2:'ouvre'}); V.toc=null; }
  else if(k==='fouille') action({k2:'fouille',q:a.slice(8)});
  else if(k==='sort'){ action({k2:'sort'}); V.sel=null; V.fiche=null; }
  else if(k==='abri'){ const l=abris(V.d); if(!l.length){ V.abri=null; dire('Personne n’a encore d’abri','#ddd',1500); } else V.abri=v==='x'?null:((+v)%l.length+l.length)%l.length; V.sel=null; V.fiche=null; }
  else if(k==='up'){ action({k2:'up',c:+v}); }
  else if(k==='vend'){ action({k2:'vend',c:+v}); V.fiche=null; }
  else if(k==='ach') action({k2:'ach',q:v,s:+w||0}); else if(k==='obj') action({k2:'obj',o:v}); else if(k==='ferme') action({k2:'ferme'}); else if(k==='hant') action({k2:'hant'}); else if(k==='suivre'){ V.suivi++; } });
 const c=el.querySelector('#route'); let dn=null;
 c.addEventListener('pointerdown',e=>{ dn=[e.clientX,e.clientY]; });
 c.addEventListener('pointerup',e=>{ if(!dn||H(e.clientX-dn[0],e.clientY-dn[1])>12){ dn=null; return; } dn=null; toucher(e); });
 return el; }
addEventListener('keydown',e=>{ if(S?.jeu!==K||S.p!=='course'||!V||/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; const i='&é"\'(-'.indexOf(e.key)>=0?'&é"\'(-'.indexOf(e.key):'123456'.indexOf(e.key), LT=TYPES.filter(q=>BAT[q].cat===(V.cat||'def')); if(i>=0&&LT[i]){ V.sel=V.sel===LT[i]?null:LT[i]; V.fiche=null; V.onglet='bat'; V.ui=''; } if(e.key==='Escape'){ V.sel=null; V.fiche=null; V.ui=''; const pa=$('cf-emos'); if(pa) pa.hidden=true; } if(e.key==='e'||e.key==='E'){ const pa=$('cf-emos'); if(pa) pa.hidden=!pa.hidden; } });
/* Un toucher sur le plan : poser, ouvrir la fiche d'un objet, de la porte ou du lit */
function toucher(e){ const d=V?.d; if(!d||S.p!=='course'||V.abri!=null) return; const k=monIndex(), me=d.j[k]; if(!me||!me.viv||me.room<0) return;
 const c=P2.c, r0=c.getBoundingClientRect(), [ma,mb,mc,md,me0,mf0]=P2.mat||[P2.sc,0,0,P2.sc,r0.width/2-P2.cx*P2.sc,P2.oy-P2.cz*P2.sc], sx=e.clientX-r0.left-me0, sy=e.clientY-r0.top-mf0, det=ma*md-mb*mc, wx=(md*sx-mc*sy)/det, wz=(-mb*sx+ma*sy)/det, M=d.M, s=M.salles[me.room], r=d.r[me.room];
 SON.init(); V.ui='';
 const ci=s.cases.findIndex(q=>Math.abs(q.x-wx)<s.tw/2&&Math.abs(q.z-wz)<s.th/2);
 if(ci<0){ if(H(wx-s.porte.x,wz-s.porte.z)<.7){ V.fiche={k:'porte'}; V.sel=null; SON.clic(); } else V.fiche=null; return; }
 if(s.litC.some(l=>l.includes(ci))){ V.fiche={k:'lit'}; V.sel=null; SON.clic(); return; }
 const x=r.b[ci]; if(x){ V.fiche={k:'case',c:ci}; V.sel=null; SON.clic(); return; }
 if(!V.sel){ V.fiche=null; dire('Choisis d’abord quoi poser, en bas 👇','#ffe08a',1600); return; }
 if(r.casse){ dire('Ta porte est cassée…','#ff9b9b',1400); return; }
 const p=prixV(me,r,V.sel,0); if(bourseV(me,V.sel)<p){ dire(BAT[V.sel].e?'Pas assez d’énergie ('+p+' ⚡)':'Pas assez d’or ('+p+' 🪙)','#ffb3b3',1400); SON.non(); return; }
 action({k2:'pose',c:ci,q:V.sel}); P2.flash.push({x:s.cases[ci].x,z:s.cases[ci].z,t:performance.now()}); SON.pose(); }
const mmss=s=>{ s=Math.max(0,Math.ceil(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
function bouton(cf,ic,t,c,dis,urg,cls=''){ return `<button data-cf="${cf}" ${dis?'disabled':''} class="${urg?'urg':''} ${cls}"><i>${ic}</i>${t}${c!==''?`<small>${c}</small>`:''}</button>`; }
function panneau(){ const d=V.d, k=monIndex(), me=d?.j[k];
 if(S.p==='res'){ const r=S.e.res; if(!r) return ''; return `<div class="info" style="font-size:18px">${r.v==='tue'?'💀 Le monstre est vaincu !':r.v==='aube'?'🌅 L’aube se lève. '+r.surv.length+' survivant'+(r.surv.length>1?'s':''):(r.surv.length?'🩸 Tous les humains ont été attrapés…':'🩸 Tout le monde a été attrapé…')}</div>${recordCF(r)}${(r.tro||[]).length?`<div class="cf-tro"><b>🏅 Les trophées de la nuit</b>${r.tro.map(([i,l,id,v])=>`<div>${i} <span>${l}</span> : <b>${esc(S.e.noms?.[id]||'?')}</b> <i>(${v})</i></div>`).join('')}</div>`:''}`; }
 if(!me) return `<div class="info">Tu regardes la partie. Tu joueras à la prochaine !</div><div class="pan">${bouton('suivre','🎥','Suivre','',0)}</div>`;
 if(!me.viv){ const pret=me.hant<=0&&d.ph===1; return `<div class="info">👻 Tu es mort. Ton esprit peut encore ralentir le monstre…</div><div class="pan">${bouton('hant','👻','Hanter',pret?'prêt':me.hant+' s',!pret)}${bouton('suivre','🎥','Suivre','',0)}</div>`; }
 const inv=[...me.inv].map(o=>OBJ[o]?OBJ[o][0]:'').join(' ');
 if(V.abri!=null) return vueAbri(d,me);
 if(me.room<0){ const h=me.home>=0?d.r[me.home]:null, gx2=h&&!h.casse&&d.ph>=1?Math.round(2*(LIT[h.ll[me.litH??0]||0]*(h.mau?2.2:1)+sommes(h,OR_B))):0;
  const pi=porteProche(d), pr=pi>=0?d.r[pi]:null, acts=[], c0=corpsProche(d), lui=pr&&pi!==me.home;
  if(d.ent&&lui){ const prot=pr.ferme&&pr.occ.some(o=>o>=0&&d.j[o]?.viv), rien=!pr.b.some(Boolean), non=me.vol?'mains pleines':me.nv?'déjà fait':prot?'il est dedans':rien?'rien à voler':''; acts.push(bouton('vole:'+pi,'🫳','Voler',non||'1 objet',!!non,!non)); }
  if(!d.ent&&d.ph===1&&lui&&pr.occ.some(o=>o>=0&&d.j[o]?.viv)) acts.push(bouton('toc:'+pi,'✊','Toquer','« ouvre ! »',0));
  if(traitre(me)&&d.ph===1&&lui&&!pr.casse) acts.push(bouton('sabo:'+pi,'🗡️','Saboter',me.sab?me.sab+' s':'prêt',me.sab>0));
  if(c0) acts.push(bouton('fouille:'+c0.id,'🔍','Fouiller','+'+c0.or+' 🪙',0));
  const butin=me.vol?`<br>🎒 Tu portes ${BAT[me.vol[0]]?.ico||''} niv. ${me.vol[1]} : rentre chez toi pour le poser.`:'';
  if(d.ent) return `<div class="info ent"><b>⏸️ ENTRACTE</b> : le monstre dort, tout le monde a été mis dehors.<br>🫳 Tu peux voler <b>UN</b> objet chez quelqu’un : va devant sa porte. Impossible s’il est rentré et a fermé.<br>🔒 Ou rentre chez toi : ta porte se ferme et personne ne peut plus te voler.<br>⚠️ Tant que tu es dehors, <b>ta chambre est ouverte : on peut te voler !</b>${d.pk.some(p=>p.o==='c')?'<br>📦 Un <b>coffre de survie</b> brille en orange sur le plan : premier arrivé, premier servi !':''}${butin}</div><div class="pan">${acts.join('')}${bouton('abri:0','🏘️','Abris','',0)}</div>`;
  return `<div class="info">${me.home<0?(d.ph===0?'🏃 Trouve une chambre libre et entre dedans !':'😱 Le couvre-feu est passé… entre dans une chambre, VITE !'):'🚶 Tu es dehors'+(gx2?' : ta chambre rapporte double (+'+gx2+' 🪙/s)':'')+'. Retourne chez toi, ou entre dans une autre chambre libre pour <b>déménager avec toutes tes affaires</b>.'}<br><small>${matchMedia('(pointer:coarse)').matches?'Glisse ton doigt sur l’écran pour courir':'ZQSD ou flèches pour courir'}${inv?' · '+inv:''} · ramasse ce qui traîne par terre${d.ph===1&&d.rit<3?' · 🔮 trouve les runes du rituel':''}</small>${butin}</div><div class="pan">${acts.join('')}${bouton('abri:0','🏘️','Voir les abris','',0)}</div>`; }
 const r=d.r[me.room], or=me.or, P=c=>Math.ceil(c*(me.p===1?.9:1)), s=d.M.salles[me.room], att=d.m.find(m=>m.ci===me.room&&(m.et===1||m.et===2||m.et===7)), frappe=att&&att.et!==1;
 const l=r.ll[me.lit], rc=P(20+15*r.pl), pv=Math.max(0,r.pv/r.pmax*100), nOcc=Math.max(1,r.occ.filter(o=>o>=0&&d.j[o]?.viv).length), gain=Math.round(LIT[l]*(me.p===5?1.12:1)*(s.type==='secrete'?1.5:1)*(r.mau?2.2:1)+sommes(r,OR_B)/nOcc), gainE=Math.round(sommes(r,'gh')/nOcc*10)/10;
 let info=frappe?'⚠️ <b style="color:#ff6b6b">IL FRAPPE À TA PORTE</b>':att?'👣 Quelque chose vient vers ta chambre…':r.coupe&&!somme(r,'c')?'🔌 Plus de courant : tes tourelles sont éteintes':'🛏️ Tu dors : +'+gain+' 🪙/s'+(gainE?' · +'+gainE+' ⚡/s':'');
 let fiche='';
 const f=V.fiche;
 if(f?.k==='case'){ const x=r.b[f.c]; if(!x) V.fiche=null; else { const B=BAT[x[0]], n=x[1], max=n>=B.c.length, pu=max?0:prixV(me,r,x[0],n), pe=max?0:prixEV(me,r,x[0],n), eff=effet(x[0],B.v[n-1])+(max?'':' → '+effet(x[0],B.v[n]));
   fiche=`<div class="fiche"><div><b>${B.ico} ${B.n} · niveau ${n}</b><small>${B.txt} · ${eff}</small></div><div class="pan">${bouton('up:'+f.c,'⬆️','Améliorer',max?'max':etiq(pu,pe,x[0]),max||bourseV(me,x[0])<pu||me.en<pe)}${bouton('vend:'+f.c,'💰','Vendre','+'+vendV(x),0)}${bouton('fx','✖','Fermer','',0)}</div></div>`; } }
 else if(f?.k==='porte'){ const max=r.pl>=5, pu=max?0:P(PORTEC[r.pl]); fiche=`<div class="fiche"><div><b>🚪 Porte · niveau ${r.pl+1}</b><small>${Math.round(r.pv)} / ${Math.round(r.pmax)} de solidité${max?'':' → '+PORTE[r.pl+1]}</small></div><div class="pan">${bouton('ach:porte','⬆️','Renforcer',max?'max':pu,max||or<pu,frappe&&pv<40&&!max&&or>=pu)}${bouton('ach:rep','🔧','Réparer',r.rep>0?r.rep+' s':rc,r.rep>0||r.pv>=r.pmax||or<rc)}${r.ferme?'':bouton('ferme','🔒','Fermer','',0)}${bouton('fx','✖','Fermer la fiche','',0)}</div></div>`; }
 else if(f?.k==='lit'){ const max=l>=5, pu=max?0:P(LITC[l]); fiche=`<div class="fiche"><div><b>🛏️ Lit · niveau ${l+1}</b><small>${LIT[l]} 🪙/s${max?'':' → '+LIT[l+1]+' 🪙/s'}</small></div><div class="pan">${bouton('ach:lit','⬆️','Améliorer',max?'max':pu,max||or<pu)}${bouton('fx','✖','Fermer','',0)}</div></div>`; }
 if(fiche) return `<div class="info">${info}</div><div class="barre" title="Porte"><i style="width:${pv}%"></i></div>${fiche}`;
 const b=[];
 if(V.onglet==='obj'){ for(const o of me.inv) b.push(bouton('obj:'+o,OBJ[o][0],'Utiliser','',0,(o==='s'&&frappe)||(o==='k'&&r.pv<r.pmax*.5)||(o==='f'&&r.coupe)||(o==='r'&&frappe)));
  if(me.inv) b.push('<span class="sep"></span>'); for(const o of 'skrf') b.push(bouton('ach:'+o,OBJ[o][0],OBJ[o][1],P(OBJ[o][2]),me.inv.length>=3||or<P(OBJ[o][2])));
  b.push(bouton('onglet:bat','🔨','Construire','',0)); }
 else { const cat=V.cat||'def'; b.push('<div class="cats">'+CATS.map(([k,i,n])=>bouton('cat:'+k,i,n,'',0,0,cat===k?'on':'')).join('')+'</div>');
  for(const q of TYPES){ const B=BAT[q]; if(B.cat!==cat) continue; const p=prixV(me,r,q,0); b.push(bouton('sel:'+q,B.ico,B.n,etiq(p,prixEV(me,r,q,0),q),0,0,(V.sel===q?'on ':'')+(bourseV(me,q)<p?'pauvre':''))); }
  b.push('<span class="sep"></span>'); b.push(bouton('ach:rep','🔧','Réparer',r.rep>0?r.rep+' s':rc,r.rep>0||r.pv>=r.pmax||or<rc,frappe&&pv<50&&!r.rep&&or>=rc));
  b.push(bouton('onglet:obj','🎒','Objets',me.inv?[...me.inv].map(o=>OBJ[o][0]).join(''):'',0,frappe&&me.inv.length>0)); if(!r.ferme) b.unshift(bouton('ferme','🔒','Fermer','',0));
  const sure=!d.m.some(m=>(m.ci===me.room&&[1,2,6,7].includes(m.et))||H(m.x-s.porte.x,m.z-s.porte.z)<9)||r.casse; b.push(bouton('sort','🚶','Sortir',sure?'':'danger',!sure)); if(V.toc&&V.toc.f>performance.now()&&V.toc.r===me.room) b.unshift(bouton('ouvre','🚪','Ouvrir','« c’est '+esc(V.toc.n)+' »',0,1)); b.push(bouton('abri:0','🏘️','Abris','',0)); }
 const aide=V.sel?`👆 Touche une case libre pour poser : <b>${BAT[V.sel].ico} ${BAT[V.sel].n}</b> · ${BAT[V.sel].txt}`:info+' · <small>touche un objet, ta porte ou ton lit pour l’améliorer</small>';
 return `<div class="info">${aide}</div><div class="barre" title="Porte"><i style="width:${pv}%"></i></div><div class="pan">${b.join('')}</div>`; }
/* Les abris des autres : on peut aller voir où ils en sont */
function abris(d){ const k=monIndex(); return d.r.map((r,i)=>i).filter(i=>d.r[i].occ.some(o=>o>=0&&d.j[o]?.viv)||d.r[i].b.some(Boolean)&&d.j.some(j=>j.viv&&j.home===i)).sort((a,b)=>(d.r[b].occ.includes(k)?1:0)-(d.r[a].occ.includes(k)?1:0)||force2(d.r[b])-force2(d.r[a])); }
const force2=r=>r.pl*400+r.b.reduce((a,x)=>a+(x?BAT[x[0]].c.slice(0,x[1]).reduce((p,q)=>p+q,0):0),0);
function vueAbri(d,me){ const l=abris(d); if(!l.length){ V.abri=null; return ''; } const n=V.abri%l.length, i=l[n], r=d.r[i], s=d.M.salles[i];
 const qui=d.j.filter(j=>j.viv&&(r.occ.includes(j.k)||j.home===i)).map(j=>esc(S.e.noms[j.id]||'?')+(j.bot?' 🤖':'')+(j.room!==i?' (dehors)':'')).join(', ')||'personne';
 const obj=TYPES.map(q=>{ const c=compte(r,q); if(!c) return ''; const nv=r.b.filter(x=>x&&x[0]===q).map(x=>x[1]); return `<span>${BAT[q].ico}×${c} <small>niv. ${Math.max(...nv)}</small></span>`; }).join(' ');
 const att=d.m.some(m=>m.ci===i&&m.et===2);
 return `<div class="fiche"><div><b>🏘️ Abri ${n+1}/${l.length} · ${qui}</b><small>${att?'⚠️ attaqué en ce moment · ':''}🚪 porte niv. ${r.pl+1} (${Math.round(Math.max(0,r.pv)/r.pmax*100)} %) · 🛏️ lits niv. ${r.ll.map(x=>x+1).join('/')} · puissance ${Math.round(sommes(r,ARMES)*(1+somme(r,'c')))}/s${s.type==='secrete'?' · 🕯️ pièce secrète':''}</small><small class="abri-obj">${obj||'Aucune défense'}</small></div><div class="pan">${bouton('abri:'+(n-1),'◀','Avant','',l.length<2)}${bouton('abri:'+(n+1),'▶','Suivant','',l.length<2)}${bouton('abri:x','✖','Fermer','',0)}</div></div>`; }
function minicarte(M){ const c=$('cf-mini'); if(!c) return; const x=c.getContext('2d'), G=M.g, d=V.d, w=c.width, sx=w/Math.max(G.x1-G.x0,G.z1-G.z0), ox=(w-(G.x1-G.x0)*sx)/2, oz=(w-(G.z1-G.z0)*sx)/2, X=v=>ox+(v-G.x0)*sx, Z=v=>oz+(v-G.z0)*sx;
 x.clearRect(0,0,w,w); x.fillStyle='#3a3c42'; for(const r of [...M.cou,...M.zones]) x.fillRect(X(r.x0),Z(r.z0),(r.x1-r.x0)*sx,(r.z1-r.z0)*sx);
 const k=monIndex(), me=d.j[k]; M.salles.forEach((s,i)=>{ const r=d.r[i]; if(!r.vu) return; x.fillStyle=r.casse?'#7a1a1a':me&&me.room===i?'#2f9e5f':r.occ.some(o=>o>=0)?(r.ferme?'#33405e':'#4a6b9b'):'#202228'; x.fillRect(X(s.x0),Z(s.z0),(s.x1-s.x0)*sx,(s.z1-s.z0)*sx); if(!r.ferme&&!r.casse&&r.occ.includes(-1)){ x.strokeStyle='#9be7b0'; x.lineWidth=2; x.strokeRect(X(s.x0)+1,Z(s.z0)+1,(s.x1-s.x0)*sx-2,(s.z1-s.z0)*sx-2); } });
 if(d.ph===0) for(const p of d.pk){ x.fillStyle='#ffd34a'; x.fillRect(X(p.x)-2,Z(p.z)-2,4,4); }
 for(const p of d.pk) if(p.o==='c'){ const pu=Math.sin(performance.now()/140); x.fillStyle='#ff9a1f'; x.fillRect(X(p.x)-5,Z(p.z)-5,10,10); x.strokeStyle='#ffe0a0'; x.lineWidth=2; x.beginPath(); x.arc(X(p.x),Z(p.z),10+pu*3,0,7); x.stroke(); }
 d.j.forEach(j=>{ if(!j.viv||j.room>=0||j.k===k) return; x.fillStyle='#ddd'; x.beginPath(); x.arc(X(j.x),Z(j.z),3,0,7); x.fill(); });
 d.m.forEach(m=>{ x.fillStyle='#ff2a2a'; x.beginPath(); x.arc(X(m.x),Z(m.z),5+Math.sin(performance.now()/150)*1.5,0,7); x.fill(); });
 if(V.moi&&me?.viv&&me.room<0){ const m=V.moi; x.fillStyle='#fff'; x.beginPath(); x.arc(X(m.x),Z(m.z),4,0,7); x.fill(); } }

let tUI=0, tMini=0, tCoeur=0, tChuch=20, tPeur=25;
function dessiner(t,dt){ const host=$('cf-hote'); if(!host) return; if(!CF.el) CF.el=construireEcran(); if(CF.el.parentNode!==host) host.append(CF.el);
 const e=S.e, voile=$('cf-voile'); SON.fond(.9);
 if(S.p==='pret'||!V.d){ voile.style.opacity=S.p==='pret'?.7:1; voile.innerHTML=`🌙 ${CARTES[e.c][0]}<small>${MONSTRES[e.mo].n} rôde. ${DIFS[e.d].ico} ${DIFS[e.d].n} · ${e.ids.length} joueurs</small><small>Quand la cloche sonne, cours te trouver une chambre…<br>et ne sors plus.</small>`; SON.musique('jour',0); if(!V.d) return; }
 else voile.style.opacity=0;
 V.peur=Math.max(0,V.peur-dt); dessiner2d(dt,t); jumpscare(t,dt);
 const d=V.d, k=monIndex(), me=d.j[k], maSalle=me?.room??-1;
 /* danger : vignette rouge et battements de coeur */
 let dang=0; for(const m of d.m){ if(maSalle>=0&&m.ci===maSalle){ dang=Math.max(dang,m.et===2||m.et===7?.55+.45*(1-d.r[maSalle].pv/d.r[maSalle].pmax):.3); } else if(me?.viv&&me.room<0&&d.ph>=1&&V.moi){ dang=Math.max(dang,borne(1-H(m.x-V.moi.x,m.z-V.moi.z)/14,0,1)); } }
 if(me?.viv&&S.p!=='res'){ V.maMan=d.man||1; V.maT=(V.maT||0)+dt; } V.dang=dang; $('cf-rouge').style.opacity=calme.matches?dang*.5:dang*.9*(.85+.15*Math.sin(t/(130-60*dang))); $('cf-peur').style.opacity=V.peur>0?(.35+.35*Math.sin(t/40)):0;
 SON.musique(S.p==='res'?'':d.ph===0?'jour':'nuit',dang);
 if(dang>.2&&me?.viv){ tCoeur-=dt; if(tCoeur<=0){ tCoeur=1.1-.55*dang; SON.coeur(.4+.6*dang); } }
 const EF=S.e?.ef??1;
 if(d.ph===1&&me?.viv){ tChuch-=dt; if(tChuch<=0){ tChuch=alea(22,45); SON.chuchote(.5); } tPeur-=dt*(EF===2?1.8:EF===0?.6:1); if(tPeur<=0){ tPeur=alea(18,40); hallucination(d,me); } }
 const attMoi=me?.viv&&me.room>=0&&d.m.some(m=>m.ci===me.room&&(m.et===2||m.et===7));
 if(me?.viv&&(me.room<0||attMoi)&&d.ph===1&&EF>0&&S.p==='course'){ V.tPop=(V.tPop??alea(3,6))-dt*(EF===2?1.8:1)*(1+dang*2.5); if(V.tPop<=0){ V.tPop=attMoi?alea(2.2,4.5):alea(5,10); popup(d,dang,attMoi); } }
 if(d.ph===1&&!d.ent&&EF>0&&!calme.matches){ V.tStrob=(V.tStrob??alea(8,16))-dt*(EF===2?2:1)*(1+dang); if(V.tStrob<=0){ V.tStrob=alea(9,20); P2.strob=t; } }
 { const f=$('cf-flk'), a=t-(P2.strob||-1e9); let o=0; if(a<900&&!calme.matches&&EF>0){ const k2=Math.floor(a/170); o=(k2%2?.62:.05)*(1-a/1200); } if(f) f.style.opacity=o; }
 /* textes */
 if(t-tUI>200){ tUI=t; const ph=$('cf-ph');
  ph.innerHTML=S.p==='res'?'<b>Fin de la nuit</b>':d.ph===0?`<b>🔔 Couvre-feu dans ${mmss(d.tc-d.t)}</b>`:(d.ent?`<b>⏸️ Entracte ${mmss(d.ent)}</b> <small>· manche ${d.man+1} ensuite, il sera plus fort</small>`:`<b>${d.man%4===0?"🩸 Nuit de sang":"🌙 Manche"} ${d.man} · entracte dans ${mmss(d.tc+d.tn*d.man/3-d.t)}</b> <small>· tenu ${mmss(d.t-d.tc)} · 👥 ${d.j.filter(j=>j.viv).length}/${d.j.length} en vie · 🔮 ${d.rit>=9?'rituel accompli':d.rit+'/3'}</small>`)+(traitre(me)?'<br><small style="color:#ff6b6b">🗡️ Tu es le traître</small>':'')+(me&&me.room>=0&&d.r[me.room]?.mau?'<br><small style="color:#ff6b6b">☠️ Chambre maudite : lit ×2,2… mais il l’adore</small>':'')+`${d.m.map(m=>`<br><small>${MONSTRES[m.ty].n} · niv. ${m.lv} · ❤️ ${Math.round(m.pv/m.pmax*100)} %${m.et===4?' (se soigne)':m.et===0?' (cachée)':''}</small>`).join('')}`;
  $('cf-or').innerHTML=me?`🪙 ${me.or}<br><small>⚡ ${me.en}</small>`:''; const en=$('cf-ent'); if(en){ const h2=d.ent&&S.p==='course'?`⏸️ ENTRACTE · ${mmss(d.ent)}<small>le monstre dort… pour l’instant</small>`:''; if(en.innerHTML!==h2) en.innerHTML=h2; }
  const html=panneau(); if(html!==V.ui){ V.ui=html; $('cf-bas').innerHTML=html; }
  const n=performance.now(); V.msg=V.msg.filter(q=>q.f>n); const mh=V.msg.map(q=>`<div style="color:${q.c}">${esc(q.t)}</div>`).join(''); if(mh!==V.hh){ V.hh=mh; $('cf-msgs').innerHTML=mh; } }
 if(t-tMini>200){ tMini=t; minicarte(d.M); } }

/* ---------- Le dessin ---------- */
const P2={c:null,seed:-1,img:null,ppm:30,cx:0,cz:0,sc:40,oy:0,pos:{},mon:[],coup:[],pas:[],trace:[],flash:[],sang:[],ecrits:[],ombre:null,lum:null,lampOff:{},sec:0,vu:0};
const NIV_PORTE=['#6b4a2e','#86643a','#727d88','#98a6b3','#c9ad3f','#b9a6ff'], NIV=['#8a8a8a','#5fb0ff','#5ce08a','#ffcf4a','#ff5a5a'];
/* un petit hasard qui donne la même chose chez tout le monde */
const graine=s=>()=>{ s=(s*16807)%2147483647; return (s-1)/2147483646; };
function plan2d(M,seed){ const G=M.g, ppm=P2.ppm, w=Math.ceil((G.x1-G.x0)*ppm), h=Math.ceil((G.z1-G.z0)*ppm), c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'), cs=CELL*ppm, val=(i,k)=>(i<0||k<0||i>=G.w||k>=G.h)?0:G.d[k*G.w+i], rnd=graine(seed%2147483646+1);
 x.fillStyle='#030304'; x.fillRect(0,0,w,h);
 const mS=document.createElement('canvas'), mT=document.createElement('canvas'); mS.width=mT.width=w; mS.height=mT.height=h; const xs=mS.getContext('2d'), xt=mT.getContext('2d'); xs.fillStyle='#17131c'; xt.fillStyle='#3b3445'; P2.murS=mS; P2.murT=mT;
 for(let k=0;k<G.h;k++) for(let i=0;i<G.w;i++){ const v=val(i,k), n=rnd()*10|0; if(v){ x.fillStyle=v===1?(((i>>2)+(k>>2))%2?`rgb(${44+n},${44+n},${48+n})`:`rgb(${36+n},${37+n},${40+n})`):v===2?`rgb(${48+n*2},${12+n},${12+n})`:v>=500?(((M.salles[v-500].axe==='x'?i:k)>>1)%2?`rgb(${70+n},${48+n},${32})`:`rgb(${62+n},${42+n},${28})`):'#3e2a1b'; x.fillRect(i*cs,k*cs,cs+.6,cs+.6); }
  else if(val(i-1,k)||val(i+1,k)||val(i,k-1)||val(i,k+1)){ x.fillStyle=n<3?'#1d1a22':'#221e28'; x.fillRect(i*cs,k*cs,cs+.6,cs+.6); xs.fillRect(i*cs,k*cs,cs+.6,cs+.6); xt.fillRect(i*cs,k*cs,cs+.6,cs+.6); } }
 const X=v=>(v-G.x0)*ppm, Z=v=>(v-G.z0)*ppm;
 /* crasse, taches de sang, griffures */
 for(let q=0;q<G.w*G.h/60;q++){ const i=rnd()*G.w|0, k=rnd()*G.h|0; if(!val(i,k)) continue; const g=x.createRadialGradient(i*cs,k*cs,0,i*cs,k*cs,cs*(2+rnd()*5)); g.addColorStop(0,'rgba(0,0,0,.35)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(i*cs-cs*7,k*cs-cs*7,cs*14,cs*14); }
 const tache=(px,pz,r)=>{ x.fillStyle='rgba(90,0,0,.75)'; x.beginPath(); for(let a=0;a<6.28;a+=.4){ const rr=r*(.6+rnd()*.6); x.lineTo(X(px)+Math.cos(a)*rr*ppm,Z(pz)+Math.sin(a)*rr*ppm); } x.fill(); for(let q=0;q<6;q++){ x.beginPath(); x.arc(X(px+(rnd()-.5)*r*3),Z(pz+(rnd()-.5)*r*3),rnd()*r*.25*ppm,0,7); x.fill(); } };
 for(const cc of M.cou) for(let q=0;q<(cc.a1-cc.a0)/7;q++){ const u=cc.a0+rnd()*(cc.a1-cc.a0), o=(rnd()-.5)*CW*.8; tache(cc.axe==='x'?u:cc.c+o,cc.axe==='x'?cc.c+o:u,.25+rnd()*.4); }
 const a=M.antre; for(let q=0;q<9;q++) tache(a.x+(rnd()-.5)*5,a.z+(rnd()-.5)*5,.3+rnd()*.6);
 x.strokeStyle='rgba(20,0,0,.8)'; x.lineWidth=2; for(let q=0;q<14;q++){ const px=a.x+(rnd()-.5)*6, pz=a.z+(rnd()-.5)*6, an=rnd()*6; for(let g=0;g<4;g++){ x.beginPath(); x.moveTo(X(px)+g*5,Z(pz)); x.lineTo(X(px+Math.cos(an)*.9)+g*5,Z(pz+Math.sin(an)*.9)); x.stroke(); } }
 /* écrits au sang sur le sol des couloirs */
 const MOTS=['NE DORS PAS','IL REVIENT','FERME TA PORTE','AIDEZ-MOI','PAS UN BRUIT','TROP TARD','IL ENTEND TOUT'];
 x.font=`900 ${Math.round(ppm*.55)}px Georgia,serif`; x.textAlign='center'; x.textBaseline='middle'; for(const cc of M.cou){ if(rnd()<.35) continue; const u=cc.a0+2+rnd()*(cc.a1-cc.a0-4); x.save(); x.translate(X(cc.axe==='x'?u:cc.c),Z(cc.axe==='x'?cc.c+(rnd()-.5):u)); x.rotate((cc.axe==='x'?0:PI/2)+(rnd()-.5)*.3); x.fillStyle='rgba(120,0,0,.6)'; x.fillText(MOTS[rnd()*MOTS.length|0],0,0); x.restore(); }
 /* lits */
 M.salles.forEach(s=>{ const [dx,dz]=s.dir; s.litsP.forEach(b=>{ const L=Math.abs(dx)>.5, lw=.62, ll=1.42, x0=b.x-(L?ll/2:lw/2), z0=b.z-(L?lw/2:ll/2), ww=L?ll:lw, hh=L?lw:ll;
   x.fillStyle='#1a100a'; x.fillRect(X(x0)-3,Z(z0)-3,ww*ppm+6,hh*ppm+6); x.fillStyle='#5a1c22'; x.fillRect(X(x0),Z(z0),ww*ppm,hh*ppm);
   x.fillStyle='rgba(0,0,0,.25)'; for(let q=0;q<4;q++) x.fillRect(X(x0)+rnd()*ww*ppm*.8,Z(z0)+rnd()*hh*ppm*.8,ppm*.2,ppm*.15);
   const hx=b.x+dx*.5, hz=b.z+dz*.5; x.fillStyle='#d8cfbd'; x.fillRect(X(hx-(L?.14:.24)),Z(hz-(L?.24:.14)),(L?.28:.48)*ppm,(L?.48:.28)*ppm); }); });
 return c; }
/* Les monstres, dessinés à la main */
function dessinMonstre(x,ty,t,et,R){ const att=et===2, sec=att?.04:0;
 x.translate(alea(-sec,sec),alea(-sec,sec));
 /* ombre qui bave */
 const g=x.createRadialGradient(0,0,0,0,0,R*2.4); g.addColorStop(0,'rgba(0,0,0,.85)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.beginPath(); x.arc(0,0,R*2.4,0,7); x.fill();
 if(ty===0){ /* La Surveillante : longue robe, cheveux noirs, bras trop longs */
  x.strokeStyle='#050505'; x.lineWidth=.035; for(let q=0;q<11;q++){ const o=(q-5)*.045, w=Math.sin(t/260+q)*.12; x.beginPath(); x.moveTo(o,-.05); x.quadraticCurveTo(o+w,-.45,o*1.6+w*1.5,-.85-((q*7)%3)*.08); x.stroke(); }
  x.fillStyle='#0c0b10'; x.beginPath(); x.ellipse(0,-.05,.36,.42,0,0,7); x.fill();
  const bras=att?.45+.12*Math.sin(t/60):.18; x.strokeStyle='#cfc6b4'; x.lineWidth=.05; for(const s of [-1,1]){ x.beginPath(); x.moveTo(s*.25,.05); x.lineTo(s*.32,.25+bras); x.stroke(); x.lineWidth=.02; for(let f=-1;f<=1;f++){ x.beginPath(); x.moveTo(s*.32,.25+bras); x.lineTo(s*.32+f*.05,.33+bras); x.stroke(); } x.lineWidth=.05; }
  x.fillStyle='#e6dfcf'; x.beginPath(); x.ellipse(0,.2,.17,.2,0,0,7); x.fill();
  x.fillStyle='#000'; x.beginPath(); x.ellipse(-.065,.25,.045,.06,0,0,7); x.ellipse(.065,.25,.045,.06,0,0,7); x.fill();
  x.fillStyle='#fff'; x.beginPath(); x.arc(-.065,.26,.012,0,7); x.arc(.065,.26,.012,0,7); x.fill(); }
 else if(ty===1){ /* Le Pantin : poupée recousue, yeux-boutons, fils au-dessus */
  x.strokeStyle='rgba(200,200,200,.35)'; x.lineWidth=.01; for(const s of [-1,1]){ x.beginPath(); x.moveTo(s*.2,0); x.lineTo(s*.35,-1.2); x.stroke(); }
  x.fillStyle='#4a3020'; x.beginPath(); x.ellipse(0,-.08,.34,.4,0,0,7); x.fill(); x.fillStyle='#6b2a2a'; x.fillRect(-.12,-.3,.24,.3);
  x.strokeStyle='#111'; x.lineWidth=.02; for(let q=0;q<5;q++){ const y=-.35+q*.1; x.beginPath(); x.moveTo(-.05,y-.03); x.lineTo(.05,y+.03); x.moveTo(.05,y-.03); x.lineTo(-.05,y+.03); x.stroke(); }
  x.fillStyle='#c9b48e'; x.beginPath(); x.arc(0,.22,.22,0,7); x.fill(); x.strokeStyle='#3a2a1a'; x.lineWidth=.015; x.beginPath(); x.arc(0,.22,.22,0,7); x.stroke();
  x.fillStyle='#111'; x.beginPath(); x.arc(-.08,.27,.055,0,7); x.fill(); x.beginPath(); x.arc(.08,.21+.02*Math.sin(t/200),.05,0,7); x.fill(); x.strokeStyle='#111'; x.beginPath(); x.moveTo(.08,.26); x.lineTo(.08,.21); x.stroke();
  x.fillStyle='#ccc'; x.beginPath(); x.arc(-.08,.27,.012,0,7); x.fill();
  x.strokeStyle='#5a0000'; x.lineWidth=.018; x.beginPath(); x.moveTo(-.1,.36); x.lineTo(.1,.36); x.stroke(); for(let q=-2;q<=2;q++){ x.beginPath(); x.moveTo(q*.04,.33); x.lineTo(q*.04,.39); x.stroke(); } }
 else { /* Le Rampeur : trop de pattes, trop d'yeux */
  x.strokeStyle='#120707'; x.lineWidth=.06; for(let q=0;q<8;q++){ const s=q<4?-1:1, o=((q%4)-1.5)*.18, w=Math.sin(t/(att?40:80)+q*1.7)*.12; x.beginPath(); x.moveTo(s*.12,o); x.lineTo(s*.45,o+.1+w); x.lineTo(s*.62,o+.3+w); x.stroke(); }
  x.fillStyle='#1f0c0c'; x.beginPath(); x.ellipse(0,0,.24,.5,0,0,7); x.fill(); x.fillStyle='#2b1010'; x.beginPath(); x.ellipse(0,.38,.18,.16,0,0,7); x.fill(); }
 /* les yeux, qui brillent dans le noir */
 const oe=ty===2?[[-.08,.44],[.08,.44],[-.04,.5],[.04,.5],[0,.4]]:ty===0?[[-.065,.26],[.065,.26]]:[[-.08,.27]];
 x.fillStyle=et===7?'#555':'#ff1a1a'; x.shadowColor='#ff0000'; x.shadowBlur=10; x.beginPath(); for(const [a,b] of oe){ x.moveTo(a+.025,b); x.arc(a,b,ty===2?.022:.018,0,7); } x.fill(); x.shadowBlur=0; }
/* Les monstres debout (vue iso). Pieds en (0,0), le haut vers les y négatifs. yeux=1 : seulement les yeux qui brillent dans le noir */
function dessinMonstreDebout(x,ty,t,et,pul,yeux){ const att=et===2||et===6, sonne=et===7, sw=Math.sin(t/420)*.04, sh=att?alea(-.03,.03):0;
 const oeil=(a,b,r)=>{ x.fillStyle=sonne?'#666':'#ff1414'; x.shadowColor='#ff0000'; x.shadowBlur=yeux?18:9; x.beginPath(); x.arc(a,b,r,0,7); x.fill(); x.shadowBlur=0; if(!sonne){ x.fillStyle='#ffd0d0'; x.beginPath(); x.arc(a,b,r*.35,0,7); x.fill(); } };
 const clig=Math.sin(t/1300+ty)>.97;
 x.translate(sh,0); x.scale(pul,pul); x.lineCap='round'; x.lineJoin='round';
 if(!yeux){ const g=x.createRadialGradient(0,-.9,0,0,-.9,1.5); g.addColorStop(0,'rgba(0,0,0,.55)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(-1.6,-2.5,3.2,2.8);
  x.fillStyle='rgba(0,0,0,.75)'; x.beginPath(); x.ellipse(0,0,ty===2?.85:.5,ty===2?.26:.17,0,0,7); x.fill();
  if(att){ x.fillStyle='rgba(110,0,0,.7)'; x.beginPath(); x.ellipse(.1,.03,.42,.12,0,0,7); x.fill(); } }
 if(ty===0){ /* La Surveillante : immense, robe déchirée, bras jusqu'aux genoux, visage caché */
  const fl=-.07-Math.sin(t/600)*.04, tete=[sw*2+.04,-1.66+fl], rot=.38+Math.sin(t/900)*.08+(att?Math.sin(t/55)*.12:0);
  if(!yeux){
   x.fillStyle='#bdb6a8'; x.beginPath(); x.moveTo(-.17,-1.42+fl); x.quadraticCurveTo(-.36,-.7,-.42,-.12+fl); for(let q=0;q<9;q++){ const u=-.42+q*.105; x.lineTo(u+.05,(q%2?-.02:-.2)+fl+Math.sin(t/200+q)*.02); } x.lineTo(.42,-.12+fl); x.quadraticCurveTo(.36,-.7,.17,-1.42+fl); x.closePath(); x.fill();
   const gr=x.createLinearGradient(0,-1.4,0,0); gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(40,20,10,.55)'); x.fillStyle=gr; x.fill();
   x.fillStyle='rgba(120,0,0,.75)'; for(const [a,b,r] of [[-.15,-.5,.07],[.12,-.35,.05],[.02,-.8,.04],[-.25,-.2,.06]]){ x.beginPath(); x.arc(a,b+fl,r,0,7); x.fill(); x.fillRect(a-.01,b+fl,.02,.12); }
   const lev=att?Math.sin(t/70)*.08:0; x.strokeStyle='#d6cebd'; for(const s of [-1,1]){ const ex=s*.21, ey=-1.38+fl, mx=s*(att?.42:.33), my=att?-1.05:-.85, hx=s*(att?.55:.4), hy=(att?-1.75+lev*s:-.28)+fl; x.lineWidth=.06; x.beginPath(); x.moveTo(ex,ey); x.quadraticCurveTo(mx,my,hx,hy); x.stroke();
    x.lineWidth=.022; x.strokeStyle='#cfc5b0'; for(let f=0;f<4;f++){ const a=(att?-1.9:1.35)+(f-1.5)*.32*s; x.beginPath(); x.moveTo(hx,hy); x.quadraticCurveTo(hx+Math.cos(a)*.1,hy+Math.sin(a)*.1,hx+Math.cos(a+.3*s)*.2,hy+Math.sin(a+.3*s)*.2); x.stroke(); } x.strokeStyle='#d6cebd'; }
   x.strokeStyle='#cfc6b4'; x.lineWidth=.05; x.beginPath(); x.moveTo(0,-1.42+fl); x.lineTo(tete[0],tete[1]+.12); x.stroke();
   x.save(); x.translate(tete[0],tete[1]); x.rotate(rot); x.fillStyle='#e9e2d2'; x.beginPath(); x.ellipse(0,0,.13,.17,0,0,7); x.fill();
   x.fillStyle='#120303'; x.beginPath(); x.moveTo(-.1,.04); x.quadraticCurveTo(0,.08,.11,.03); x.quadraticCurveTo(.06,att?.16:.12,0,att?.15:.11); x.quadraticCurveTo(-.06,att?.15:.11,-.1,.04); x.fill();
   x.fillStyle='#dccfa5'; for(let q=-4;q<=4;q++){ x.fillRect(q*.022-.007,.045+Math.abs(q)*-.002,.014,.022); }
   x.fillStyle='#000'; x.beginPath(); x.ellipse(-.055,-.04,.04,.035,0,0,7); x.ellipse(.055,-.04,.04,.035,0,0,7); x.fill(); x.fillStyle='#eee'; x.beginPath(); x.ellipse(-.055,-.04,.024,.02,0,0,7); x.ellipse(.055,-.04,.024,.02,0,0,7); x.fill();
   x.strokeStyle='#040404'; x.lineWidth=.03; for(let q=0;q<16;q++){ const o=(q-7.5)*.02; if(Math.abs(o)<.1) continue; const w=Math.sin(t/300+q*1.3)*.04; x.beginPath(); x.moveTo(o*.6,-.17); x.quadraticCurveTo(o*1.6+w,.15,o*1.9+w*1.5,.5+((q*7)%4)*.07); x.stroke(); }
   x.fillStyle='#040404'; x.beginPath(); x.ellipse(0,-.1,.15,.1,0,0,7); x.fill(); x.restore(); }
  x.save(); x.translate(tete[0],tete[1]); x.rotate(rot); if(!clig){ oeil(-.055,-.04,.017); oeil(.055,-.04,.017); } x.restore(); }
 else if(ty===1){ /* Le Pantin : grande marionnette recousue qui pend à ses fils */
  const bal=Math.sin(t/500)*.08, hy=-1.5+Math.abs(Math.sin(t/250))*(et===1||et===5?.06:0), rot=-.3+Math.sin(t/700)*.1+(att?Math.sin(t/60)*.15:0);
  if(!yeux){
   x.strokeStyle='rgba(220,220,220,.35)'; x.lineWidth=.01; for(const [a,b] of [[-.45,-.9],[.45,-.95],[0,hy-.3]]){ x.beginPath(); x.moveTo(a+bal*2,-3.2); x.lineTo(a+bal*(b+1.5),b); x.stroke(); }
   x.strokeStyle='#3a2617'; x.lineWidth=.08; for(const s of [-1,1]){ x.beginPath(); x.moveTo(s*.12,-.55); x.lineTo(s*.18+bal*.5,-.3); x.lineTo(s*(s<0?.05:.25),-.04); x.stroke(); }
   x.fillStyle='#5b3b23'; x.beginPath(); x.moveTo(-.28,-1.18); x.lineTo(.28,-1.18); x.lineTo(.22,-.5); x.lineTo(-.22,-.5); x.closePath(); x.fill();
   x.fillStyle='#2a0505'; x.beginPath(); x.ellipse(.04,-.78,.1,.15,0,0,7); x.fill(); x.fillStyle='#d8cfb8'; for(let q=0;q<5;q++){ x.beginPath(); x.arc(.04+Math.cos(q*1.3)*.08,-.78+Math.sin(q*2.1)*.12,.035,0,7); x.fill(); }
   x.fillStyle='rgba(140,0,0,.85)'; x.fillRect(.02,-.66,.025,.18+.04*Math.sin(t/400));
   x.strokeStyle='#120a05'; x.lineWidth=.018; for(let q=0;q<4;q++){ const y=-1.12+q*.14; x.beginPath(); x.moveTo(-.2,y-.03); x.lineTo(-.14,y+.03); x.moveTo(-.14,y-.03); x.lineTo(-.2,y+.03); x.stroke(); }
   x.strokeStyle='#4a2f1b'; x.lineWidth=.07; x.beginPath(); x.moveTo(-.27,-1.12); x.lineTo(-.5+bal,-.95); x.lineTo(-.45+bal,-.62); x.stroke(); x.beginPath(); x.moveTo(.27,-1.12); x.lineTo(.48+bal,-1.25); x.lineTo(.45+bal,att?-1.6:-.9); x.stroke();
   x.save(); x.translate(bal*.6,hy); x.rotate(rot);
   x.fillStyle='#bfa77f'; x.beginPath(); x.arc(0,0,.32,0,7); x.fill(); x.strokeStyle='#6b5434'; x.lineWidth=.02; x.beginPath(); x.moveTo(0,-.32); x.lineTo(0,.32); x.stroke(); for(let q=-3;q<=3;q++){ x.beginPath(); x.moveTo(-.03,q*.09); x.lineTo(.03,q*.09); x.stroke(); }
   x.fillStyle='#0d0d0d'; x.beginPath(); x.arc(-.12,-.06,.085,0,7); x.fill(); x.fillStyle='#444'; for(const [a,b] of [[-.03,-.03],[.03,-.03],[-.03,.03],[.03,.03]]){ x.beginPath(); x.arc(-.12+a,-.06+b,.012,0,7); x.fill(); }
   const pend=.18+Math.sin(t/350)*.03; x.strokeStyle='#222'; x.lineWidth=.012; x.beginPath(); x.moveTo(.12,-.08); x.lineTo(.13,pend); x.stroke(); x.fillStyle='#0d0d0d'; x.beginPath(); x.arc(.13,pend+.05,.06,0,7); x.fill(); x.fillStyle='#1a0000'; x.beginPath(); x.arc(.12,-.07,.045,0,7); x.fill();
   const ouv=att?.08+.04*Math.sin(t/50):.012; x.fillStyle='#0a0000'; x.beginPath(); x.moveTo(-.24,.1); x.quadraticCurveTo(0,.2+ouv*2.2,.24,.08); x.quadraticCurveTo(0,.16,-.24,.1); x.fill();
   if(att){ x.fillStyle='#e8e0c8'; for(let q=0;q<7;q++){ const u=-.18+q*.06; x.beginPath(); x.moveTo(u,.13); x.lineTo(u+.02,.2); x.lineTo(u+.04,.13); x.fill(); } x.fillStyle='rgba(150,0,0,.9)'; x.fillRect(.05,.2,.02,.12); }
   x.strokeStyle='#3a1010'; x.lineWidth=.016; for(let q=-4;q<=4;q++){ const u=q*.055; x.beginPath(); x.moveTo(u,.09); x.lineTo(u,.17); x.stroke(); }
   x.restore(); }
  else if(!clig){ x.save(); x.translate(bal*.6,hy); x.rotate(rot); oeil(.12,-.07,.024); x.restore(); } }
 else { /* Le Rampeur : un corps tordu à l'envers, trop de pattes, trop d'yeux */
  const vit=et===5||et===1?60:120, by=-.72+Math.sin(t/vit)*.03, rot=PI+.2+Math.sin(t/300)*.15;
  if(!yeux){
   x.strokeStyle='#d9d4cc'; for(let q=0;q<6;q++){ const s=q<3?-1:1, o=(q%3-1)*.22, ph=Math.sin(t/vit+q*2.1)*.12, kx=s*(.45+Math.abs(o)*.5)+ph*.3, ky=-1.15-Math.abs(ph), fx=s*(.85+Math.abs(o)*.3)+ph, fy=0; x.lineWidth=.055; x.beginPath(); x.moveTo(o*.8,by); x.lineTo(kx,ky); x.lineTo(fx,fy); x.stroke(); x.lineWidth=.02; x.beginPath(); x.moveTo(fx,fy); x.lineTo(fx+s*.06,fy+.02); x.moveTo(fx,fy); x.lineTo(fx-s*.03,fy+.03); x.stroke(); }
   x.fillStyle='#cfc8bd'; x.beginPath(); x.moveTo(-.48,by+.02); x.quadraticCurveTo(0,by-.32,.5,by-.02); x.quadraticCurveTo(0,by+.14,-.48,by+.02); x.fill();
   x.strokeStyle='rgba(60,40,40,.6)'; x.lineWidth=.015; for(let q=-3;q<=3;q++){ x.beginPath(); x.moveTo(q*.1,by-.16+Math.abs(q)*.03); x.quadraticCurveTo(q*.1+.04,by-.05,q*.1,by+.04); x.stroke(); }
   x.strokeStyle='#050505'; x.lineWidth=.025; for(let q=0;q<12;q++){ const o=.42+q*.012, w=Math.sin(t/250+q)*.04; x.beginPath(); x.moveTo(o+.08,by+.05); x.quadraticCurveTo(o+.1+w,by+.4,o+.06+w*2,-.02); x.stroke(); }
   x.save(); x.translate(.55,by+.12); x.rotate(rot); x.fillStyle='#e4ddd0'; x.beginPath(); x.ellipse(0,0,.14,.17,0,0,7); x.fill();
   x.fillStyle='#070000'; x.beginPath(); x.ellipse(0,.09,att?.05:.025,att?.07:.045,0,0,7); x.fill(); if(att){ x.fillStyle='#ddd'; for(let q=0;q<4;q++){ x.fillRect(-.03+q*.016,.03,.008,.03); } }
   x.restore(); }
  x.save(); x.translate(.55,by+.12); x.rotate(rot); if(!clig) for(const [a,b,r] of [[-.06,-.05,.022],[.06,-.05,.022],[0,-.1,.018],[-.09,.01,.014],[.09,.01,.014]]) oeil(a,b,r); x.restore(); } }

/* Ce qu'on construit, dessiné sur sa case */
function dessinObjet(x,q,l,cx,cz,w,h,t,on,plat){ const B=BAT[q], m=Math.min(w,h);
 if(plat!==2){ x.fillStyle='rgba(10,8,14,.82)'; x.fillRect(cx-w/2+.03,cz-h/2+.03,w-.06,h-.06); x.strokeStyle=NIV[l-1]; x.lineWidth=.035; x.strokeRect(cx-w/2+.05,cz-h/2+.05,w-.1,h-.1); }
 if(q==='t'&&on){ const g=x.createRadialGradient(cx,cz,0,cx,cz,m*.6); g.addColorStop(0,'rgba(180,160,255,.35)'); g.addColorStop(1,'rgba(180,160,255,0)'); x.fillStyle=g; x.fillRect(cx-m,cz-m,m*2,m*2); }
 if(q==='a'){ const fl=.7+.3*Math.sin(t/90+cx*7); const g=x.createRadialGradient(cx,cz,0,cx,cz,m*.7); g.addColorStop(0,`rgba(255,170,60,${.45*fl})`); g.addColorStop(1,'rgba(255,170,60,0)'); x.fillStyle=g; x.fillRect(cx-m,cz-m,m*2,m*2); }
 if(plat) return; x.globalAlpha=on?1:.45; x.font=`${m*.52}px system-ui`; x.textAlign='center'; x.textBaseline='middle'; x.fillText(B.ico,cx,cz-.03); x.globalAlpha=1;
 for(let p=0;p<l;p++){ x.fillStyle=NIV[l-1]; x.beginPath(); x.arc(cx-(l-1)*.055+p*.11,cz+h/2-.12,.035,0,7); x.fill(); } }
/* ---------- Les images faites dans Blender : atlas de sprites + textures (dossier couvrefeu/), chargées à part.
   Tant qu'elles ne sont pas là (ou si ça échoue), on garde le dessin à la main. ---------- */
const BASE_CF=(()=>{ try{ const s=document.currentScript&&document.currentScript.src; if(s) return s.replace(/[?#].*$/,'').replace(/[^\/]*$/,'')+'couvrefeu/'; }catch{} return 'couvrefeu/'; })();
const ASS={etat:0,img:[],f:null,an:null,tex:{},pat:null,pret:false};
function chargerAssets(){ if(ASS.etat) return; ASS.etat=1; try{
 const ld=src=>new Promise((ok,ko)=>{ const im=new Image(); im.decoding='async'; im.onload=()=>ok(im); im.onerror=()=>ko(src); im.src=BASE_CF+src+'?v=2'; });
 fetch(BASE_CF+'index.json?v=2').then(r=>r.ok?r.json():Promise.reject(r.status))
  .then(ix=>Promise.all([Promise.all(ix.pages.map(ld)),Promise.all(Object.entries(ix.tex).map(([k,v])=>ld(v.f).then(im=>[k,Object.assign({im},v)])))]).then(([p,tx])=>{ ASS.img=p; ASS.f=ix.f; ASS.an=ix.anims; tx.forEach(([k,v])=>{ ASS.tex[k]=v; }); ASS.etat=2; ASS.pret=true; }))
  .catch(e=>{ ASS.etat=3; try{ console.warn('couvre-feu : images non chargées, dessin de secours',e); }catch{} }); }catch{ ASS.etat=3; } }
/* les motifs (sols, murs) : 1 unité du motif = 1 mètre, donc nets à tout zoom */
function motifs(x){ if(ASS.pat) return ASS.pat; const P={}, T=ASS.tex;
 /* plusieurs tailles de chaque motif (le canvas ne fait pas de mipmaps : sans ça, le sol fourmille quand on dézoome) */
 const mk=(k,src,sx,sy)=>{ const l=[]; let im=src, f=1; for(let n=0;n<4;n++){ const p=x.createPattern(im,'repeat'); if(!p) break; try{ p.setTransform(new DOMMatrix([sx*f,0,0,sy*f,0,0])); }catch{ break; } l.push([p,1/(sx*f)]);
   if(im.width<96) break; const c=document.createElement('canvas'); c.width=Math.round(im.width/2); c.height=Math.round(im.height/2); const g=c.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(im,0,0,c.width,c.height); im=c; f=src.width/c.width; }
  if(l.length) P[k]=l; };
 const teinte=(im,col,haut)=>{ const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0); g.globalCompositeOperation='multiply'; g.fillStyle=col; g.fillRect(0,0,c.width,c.height);
  if(haut){ g.globalCompositeOperation='source-over'; const gr=g.createLinearGradient(0,0,0,c.height); gr.addColorStop(0,'rgba(255,235,210,.10)'); gr.addColorStop(.06,'rgba(0,0,0,0)'); gr.addColorStop(.75,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(0,0,0,.45)'); g.fillStyle=gr; g.fillRect(0,0,c.width,c.height); } return c; };
 for(const k of ['parquet','plancher_chalet','lino_hopital','carrelage_couloir','beton_hall','sol_antre']){ const t=T[k]; if(t) mk(k,teinte(t.im,'#c9c4cc'),t.m[0]/t.px[0],t.m[1]/t.px[1]); }
 for(const k of ['mur_face','mur_face_hopital','mur_face_chalet']){ const t=T[k]; if(!t) continue; const sx=t.m[0]/t.px[0], sy=t.m[1]/t.px[1]; mk(k+'_z',teinte(t.im,'#b4adb8',1),sx,sy); mk(k+'_x',teinte(t.im,'#6a6474',1),sx,sy); }
 if(T.mur_dessus){ const t=T.mur_dessus; mk('dessus',teinte(t.im,'#3e3840'),t.m[0]/t.px[0]*.5,t.m[1]/t.px[1]*.5); }
 return ASS.pat=P; }
/* la carte en blocs : sols par zone, murs fusionnés en rectangles puis coupés en tronçons courts (pour bien trier avec les sprites) */
function isoCarte(M){ if(M.iso) return M.iso; const G=M.g, w=G.w, h=G.h, val=(i,k)=>(i<0||k<0||i>=w||k>=h)?0:G.d[k*w+i];
 const kind=M.lit==='lit_hopital'?1:/Chalet/.test(M.nom)?2:0, solCh=['parquet','lino_hopital','plancher_chalet'][kind], solCo=['carrelage_couloir','carrelage_couloir','parquet'][kind], solHall=['beton_hall','beton_hall','plancher_chalet'][kind];
 const sols=[]; M.cou.forEach(r=>sols.push([r.x0,r.z0,r.x1,r.z1,solCo])); M.zones.forEach(r=>sols.push([r.x0,r.z0,r.x1,r.z1,r.t==='antre'?'sol_antre':r.t==='hall'?solHall:solCo]));
 M.salles.forEach(s=>{ const b=s.bande; sols.push([b.x0,b.z0,b.x1,b.z1,solCh],[s.x0,s.z0,s.x1,s.z1,solCh]); });
 const mur=new Uint8Array(w*h); for(let k=0;k<h;k++) for(let i=0;i<w;i++){ if(val(i,k)) continue; let p=0; for(let b=-2;b<=2&&!p;b++) for(let a=-2;a<=2;a++) if(val(i+a,k+b)){ p=1; break; } mur[k*w+i]=p; }
 /* le vide enfermé entre les chambres (pas relié au bord de la carte) : un toit plein, à hauteur de mur */
 const dehors=new Uint8Array(w*h), pile=[]; for(let i=0;i<w;i++) pile.push(i,(h-1)*w+i); for(let k=0;k<h;k++) pile.push(k*w,k*w+w-1);
 while(pile.length){ const o=pile.pop(); if(dehors[o]||val(o%w,o/w|0)||mur[o]) continue; dehors[o]=1; const i=o%w, k=o/w|0; if(i>0) pile.push(o-1); if(i<w-1) pile.push(o+1); if(k>0) pile.push(o-w); if(k<h-1) pile.push(o+w); }
 const solide=(i,k)=>i>=0&&k>=0&&i<w&&k<h&&!val(i,k)&&!dehors[k*w+i];
 const pris=new Uint8Array(w*h), murs=[];
 for(let k=0;k<h;k++) for(let i=0;i<w;i++){ const o=k*w+i; if(!mur[o]||pris[o]) continue; let i1=i; while(i1+1<w&&mur[o+i1+1-i]&&!pris[o+i1+1-i]) i1++; let k1=k;
  ext: while(k1+1<h){ for(let a=i;a<=i1;a++){ const q=(k1+1)*w+a; if(!mur[q]||pris[q]) break ext; } k1++; }
  for(let b=k;b<=k1;b++) for(let a=i;a<=i1;a++) pris[b*w+a]=1;
  const cw=i1-i+1, ch=k1-k+1, lx=cw>=ch, n=lx?cw:ch, pas=3;
  for(let u=0;u<n;u+=pas){ const v=Math.min(n,u+pas), a0=lx?i+u:i, a1=lx?i+v:i1+1, b0=lx?k:k+u, b1=lx?k1+1:k+v;
   const x0=G.x0+a0*CELL, x1=G.x0+a1*CELL, z0=G.z0+b0*CELL, z1=G.z0+b1*CELL; let fx=0, fz=0; for(let b=b0;b<b1;b++) if(!solide(a1,b)) fx=1; for(let a=a0;a<a1;a++) if(!solide(a,b1)) fz=1;
   murs.push({x0,x1,z0,z1,cx:(x0+x1)/2,cz:(z0+z1)/2,r:H(x1-x0,z1-z0)/2,key:Math.min(x0+z1,x1+z0),fx,fz}); } }
 const toits=[], pt2=new Uint8Array(w*h), plein=o=>!val(o%w,o/w|0)&&!mur[o]&&!dehors[o];
 for(let k=0;k<h;k++) for(let i=0;i<w;i++){ const o=k*w+i; if(!plein(o)||pt2[o]) continue; let i1=i; while(i1+1<w&&plein(o+i1+1-i)&&!pt2[o+i1+1-i]) i1++; let k1=k;
  ext2: while(k1+1<h){ for(let a=i;a<=i1;a++){ const q=(k1+1)*w+a; if(!plein(q)||pt2[q]) break ext2; } k1++; }
  for(let b=k;b<=k1;b++) for(let a=i;a<=i1;a++) pt2[b*w+a]=1; const x0=G.x0+i*CELL, x1=G.x0+(i1+1)*CELL, z0=G.z0+k*CELL, z1=G.z0+(k1+1)*CELL; toits.push({x0,x1,z0,z1,cx:(x0+x1)/2,cz:(z0+z1)/2,r:H(x1-x0,z1-z0)/2}); }
 return M.iso={kind,sols,murs,toits,murT:['mur_face','mur_face_hopital','mur_face_chalet'][kind]}; }
/* ce qui est peint sur le sol : crasse, ombre au pied des murs, sang, griffures, écrits (une seule image transparente) */
function decalIso(M,seed){ const G=M.g, ppm=32, w=Math.ceil((G.x1-G.x0)*ppm), h=Math.ceil((G.z1-G.z0)*ppm), c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'), rnd=graine(seed%2147483646+7), X=v=>(v-G.x0)*ppm, Z=v=>(v-G.z0)*ppm, T=ASS.tex, iso=isoCarte(M);
 const val=(i,k)=>(i<0||k<0||i>=G.w||k>=G.h)?0:G.d[k*G.w+i];
 /* crasse (texture transparente) posée sur tous les sols, à une autre échelle que les sols pour casser la répétition */
 if(T.crasse){ const p=x.createPattern(T.crasse.im,'repeat'); try{ p.setTransform(new DOMMatrix([ppm*3.1/512,0,0,ppm*3.1/512,0,0])); }catch{} x.globalAlpha=.8; x.fillStyle=p; for(const s of iso.sols) x.fillRect(X(s[0]),Z(s[1]),(s[2]-s[0])*ppm,(s[3]-s[1])*ppm); x.globalAlpha=1; }
 /* ombre douce au pied des murs (calculée par case, puis agrandie en douceur) */
 const ao=document.createElement('canvas'); ao.width=G.w; ao.height=G.h; const ax=ao.getContext('2d'), id=ax.createImageData(G.w,G.h);
 for(let k=0;k<G.h;k++) for(let i=0;i<G.w;i++){ if(!val(i,k)) continue; let n=0; for(let b=-2;b<=2;b++) for(let a=-2;a<=2;a++) if(!val(i+a,k+b)) n+=(Math.abs(a)<2&&Math.abs(b)<2)?2:1; const o=(k*G.w+i)*4; id.data[o+3]=Math.min(225,n*26); }
 ax.putImageData(id,0,0); x.imageSmoothingEnabled=true; x.drawImage(ao,0,0,w,h);
 /* taches de sang (vraies images) */
 const sang=T.sang, cel=sang&&sang.cel, pose=(px,pz,r,ty)=>{ if(!sang) return; const q=cel[ty]; x.save(); x.translate(X(px),Z(pz)); x.rotate(rnd()*6.28); x.globalAlpha=.75+rnd()*.25; const s=r*ppm*2/Math.max(q[2],q[3]); x.drawImage(sang.im,q[0],q[1],q[2],q[3],-q[2]*s/2,-q[3]*s/2,q[2]*s,q[3]*s); x.restore(); };
 for(const cc of M.cou) for(let q=0;q<(cc.a1-cc.a0)/6;q++){ const u=cc.a0+rnd()*(cc.a1-cc.a0), o=(rnd()-.5)*CW*.8; pose(cc.axe==='x'?u:cc.c+o,cc.axe==='x'?cc.c+o:u,.35+rnd()*.5,[0,1,3,0,1,3][rnd()*6|0]); }
 for(const cc of M.cou) for(let q=0;q<(cc.a1-cc.a0)/14;q++){ const u=cc.a0+rnd()*(cc.a1-cc.a0), o=(rnd()-.5)*CW*.6; pose(cc.axe==='x'?u:cc.c+o,cc.axe==='x'?cc.c+o:u,.6+rnd()*.4,2); }
 const a=M.antre; for(let q=0;q<12;q++) pose(a.x+(rnd()-.5)*5.5,a.z+(rnd()-.5)*5.5,.4+rnd()*.7,[0,1,2,5,5,0][rnd()*6|0]);
 for(let q=0;q<M.salles.length/3;q++){ const s=M.salles[rnd()*M.salles.length|0]; pose(s.x0+.5+rnd()*(s.x1-s.x0-1),s.z0+.5+rnd()*(s.z1-s.z0-1),.3+rnd()*.3,[3,4,0][rnd()*3|0]); }
 /* écrits au sang sur le sol des couloirs */
 const MOTS=['NE DORS PAS','IL REVIENT','FERME TA PORTE','AIDEZ-MOI','PAS UN BRUIT','TROP TARD','IL ENTEND TOUT'];
 x.font=`900 ${Math.round(ppm*.5)}px Georgia,serif`; x.textAlign='center'; x.textBaseline='middle'; for(const cc of M.cou){ if(rnd()<.35) continue; const u=cc.a0+2+rnd()*(cc.a1-cc.a0-4); x.save(); x.translate(X(cc.axe==='x'?u:cc.c),Z(cc.axe==='x'?cc.c+(rnd()-.5):u)); x.rotate((cc.axe==='x'?0:PI/2)+(rnd()-.5)*.3); x.fillStyle='rgba(110,0,0,.72)'; x.shadowColor='rgba(40,0,0,.8)'; x.shadowBlur=3; x.fillText(MOTS[rnd()*MOTS.length|0],0,0); x.restore(); }
 return c; }
/* direction d'un sprite : face = vers +x (bas-droite), dos = vers -z (haut-droite), miroir pour la gauche */
const sensSpr=a=>{ const dx=Math.sin(a), dz=Math.cos(a); return [dx+dz>=0?'face':'dos',dx-dz<0]; };
const RAM={o:'ram_piece',u:'ram_rune',s:'ram_sel',k:'ram_kit',r:'ram_radio',f:'ram_fusible'};
function cible2d(d,M,me,vue){ const W=vue.w, Hh=vue.h, m=Math.min(W,Hh);
 if(V.abri!=null){ const l=abris(d); if(l.length){ const s=M.salles[l[V.abri%l.length]]; return [(s.cx*2+s.porte.x)/3,(s.cz*2+s.porte.z)/3,Math.min(W,Hh)/8.4]; } }
 if(me&&me.viv&&me.room>=0){ const s=M.salles[me.room], cx=(s.cx+s.porte.x-s.dir[0]*CW*.55)/2, cz=(s.cz+s.porte.z-s.dir[1]*CW*.55)/2, L=Math.abs(s.dir[0])>.5, ew=L?RD+CW*.55+.5:RW+.9, eh=L?RW+.9:RD+CW*.55+.5, KI=Math.SQRT1_2; return [cx,cz,Math.min(W/(KI*(ew+eh)),Hh/(.5*KI*(ew+eh)+1.1))]; }
 if(me&&me.viv&&V.moi) return [V.moi.x,V.moi.z,m/8.2];
 const cibles=[...d.m.map((q,i)=>P2.mon[i]||q),...d.j.filter(j=>j.viv).map(j=>P2.pos[j.id]||j)]; const c=cibles[V.suivi%Math.max(1,cibles.length)]||M.spawn; return [c.x,c.z,m/12]; }
function dessiner2d(dt,t){ const d=V.d, M=d.M, el=CF.el, c=P2.c=$('route');
 chargerAssets();
 if(P2.seed!==S.e.seed){ P2.img=plan2d(M,S.e.seed); P2.seed=S.e.seed; P2.pos={}; P2.mon=[]; P2.trace=[]; P2.vu=0; P2.dec=null; }
 if(ASS.pret&&!P2.dec){ try{ isoCarte(M); P2.dec=decalIso(M,S.e.seed); }catch(e){ ASS.pret=false; try{ console.warn('couvre-feu iso',e); }catch{} } }
 const W=el.clientWidth, Hh=el.clientHeight, dpr=Math.min(devicePixelRatio||1,1.5); if(c.width!==Math.round(W*dpr)||c.height!==Math.round(Hh*dpr)){ c.width=Math.round(W*dpr); c.height=Math.round(Hh*dpr); }
 const x=c.getContext('2d'), k=monIndex(), me=d.j[k], nuit=d.ph>=1, maSalle=me&&me.viv?me.room:-1;
 d.j.forEach(j=>{ let p=P2.pos[j.id]; const tx=j.id===moi&&V.moi&&j.viv&&j.room<0?V.moi.x:j.x, tz=j.id===moi&&V.moi&&j.viv&&j.room<0?V.moi.z:j.z; if(!p||H(tx-p.x,tz-p.z)>4) p=P2.pos[j.id]={x:tx,z:tz,v:0}; const f=j.id===moi?1:Math.min(1,dt*10), ox=p.x, oz=p.z; p.x+=(tx-p.x)*f; p.z+=(tz-p.z)*f; p.v=(p.v||0)*.85+.15*H(p.x-ox,p.z-oz)/Math.max(dt,.001); });
 d.m.forEach((m,i)=>{ let p=P2.mon[i]; if(!p||H(m.x-p.x,m.z-p.z)>5) p=P2.mon[i]={x:m.x,z:m.z,a:m.a,tp:0,pied:0}; const f=Math.min(1,dt*6); const ox=p.x, oz=p.z; p.x+=(m.x-p.x)*f; p.z+=(m.z-p.z)*f; let da=((m.a-p.a+PI*3)%(PI*2))-PI; p.a+=da*f;
  { const dd=H(p.x-ox,p.z-oz); p.cyc=(p.cyc||0)+dd; p.v=(p.v||0)*.85+.15*dd/Math.max(dt,.001); }
  p.tp+=H(p.x-ox,p.z-oz); if(p.tp>.45){ p.tp=0; p.pied^=1; P2.trace.push({x:p.x+Math.cos(p.a)*(p.pied?.12:-.12),z:p.z-Math.sin(p.a)*(p.pied?.12:-.12),a:p.a,t,ty:m.ty}); if(P2.trace.length>160) P2.trace.shift(); } }); P2.mon.length=d.m.length;
 const haut=52, bas=Math.max(haut+120,Hh-($('cf-bas')?.offsetHeight||0)-4), oy=(haut+bas)/2; P2.oy=oy;
 const [tx,tz,ts]=cible2d(d,M,me,{w:W,h:bas-haut}), f=Math.min(1,dt*5); P2.cx+=(tx-P2.cx)*f; P2.cz+=(tz-P2.cz)*f; P2.sc+=(ts-P2.sc)*f; if(!P2.vu){ P2.vu=1; P2.cx=tx; P2.cz=tz; P2.sc=ts; }
 P2.sec=Math.max(0,P2.sec-dt*2.2); const sk=calme.matches?0:P2.sec*P2.sec*14, shx=alea(-sk,sk), shz=alea(-sk,sk);
 const sc=P2.sc, enIso=S.p==='course'; P2.isoF=borne((P2.isoF||0)+(enIso?dt:-dt)*2.5,0,1); const fI=P2.isoF*P2.isoF*(3-2*P2.isoF), KI=Math.SQRT1_2;
 const ma=sc*(1+(KI-1)*fI), mb=sc*.5*KI*fI, mc=-sc*KI*fI, md=sc*(1+(.5*KI-1)*fI), me0=W/2-(ma*P2.cx+mc*P2.cz)+shx, mf0=oy-(mb*P2.cx+md*P2.cz)+shz;
 P2.mat=[ma,mb,mc,md,me0,mf0]; const vue=(ctx,k=dpr,dy=0)=>ctx.setTransform(ma*k,mb*k,mc*k,md*k,me0*k,(mf0-dy)*k);
 const ecran=(px,pz)=>[(ma*px+mc*pz+me0)*dpr,(mb*px+md*pz+mf0)*dpr];
 /* dessine quelque chose debout (joueurs, monstres) : couché de dessus, dressé en vue iso */
 const debout=(px,pz,f)=>{ x.save(); if(fI<.5){ vue(x); x.translate(px,pz); f(false); } else { const [X,Y]=ecran(px,pz), k=sc*dpr*(.85+.1*fI); x.setTransform(k,0,0,k,X,Y); f(true); } x.restore(); };
 x.setTransform(1,0,0,1,0,0); x.fillStyle='#000'; x.fillRect(0,0,c.width,c.height);
 const G=M.g, NV=fI>=.5&&ASS.pret&&!!P2.dec, KS=sc*dpr, PT=NV?motifs(x):null, ISO=NV?isoCarte(M):null; P2.lampOn=P2.lampOn||{};
 P2.hmF=(P2.hmF??.95)+(((me&&me.room>=0)||V.abri!=null?.42:.95)-(P2.hmF??.95))*Math.min(1,dt*4);
 const VR=Math.hypot(W,Hh)/(2*sc)*(1+fI*1.4), vis=(a,b,r=3)=>H(a-P2.cx,b-P2.cz)<VR+r;
 /* vue iso avec les images : sprite à l'échelle du jeu (ppm du sprite -> sc), un bloc de mur, etc. */
 const hpx=sc*P2.hmF*1.12*fI, mt=ISO&&ISO.murT, pt=(k,def)=>{ const l=PT&&PT[k]; if(!l) return def; let b=l[0]; for(const e of l) if(e[1]>=KS*.85) b=e; return b[0]; };
 const spr=(nom,px,pz,o)=>{ const f=ASS.f&&ASS.f[nom]; if(!f) return null; const im=ASS.img[f[0]]; if(!im) return null; o=o||{}; const [X0,Y0]=ecran(px,pz), X=X0+(o.ox||0), Y=Y0-(o.dy||0), s=KS*(o.k||1)/f[7], sy=s*(o.sy||1);
  x.setTransform(o.flip?-1:1,0,0,1,X,Y); if(o.a!=null) x.globalAlpha=o.a; if(o.add) x.globalCompositeOperation='lighter'; x.drawImage(im,f[1],f[2],f[3],f[4],-f[5]*s,-f[6]*sy,f[3]*s,f[4]*sy); x.globalAlpha=1; x.globalCompositeOperation='source-over'; return [X,Y-f[6]*sy]; };
 const murBox=(b,al)=>{ const e=.006; x.globalAlpha=al;
  if(b.fz!==0){ x.setTransform(ma*dpr,mb*dpr,0,hpx/1.2*dpr,(mc*b.z1+me0)*dpr,(md*b.z1+mf0-hpx)*dpr); x.fillStyle=pt(mt+'_z','#2b2630'); x.fillRect(b.x0-e,0,b.x1-b.x0+2*e,1.2); }
  if(b.fx!==0){ x.setTransform(mc*dpr,md*dpr,0,hpx/1.2*dpr,(ma*b.x1+me0)*dpr,(mb*b.x1+mf0-hpx)*dpr); x.fillStyle=pt(mt+'_x','#1c1820'); x.fillRect(b.z0-e,0,b.z1-b.z0+2*e,1.2); }
  vue(x,dpr,hpx); x.fillStyle=pt('dessus','#2a252c'); x.fillRect(b.x0-e,b.z0-e,b.x1-b.x0+2*e,b.z1-b.z0+2*e);
  if(b.fz||b.fx){ x.strokeStyle='rgba(255,232,205,.16)'; x.lineWidth=.022; x.beginPath(); if(b.fz){ x.moveTo(b.x0,b.z1); x.lineTo(b.x1,b.z1); } else x.moveTo(b.x1,b.z1); if(b.fx) x.lineTo(b.x1,b.z0); x.stroke(); } x.globalAlpha=1; };
 if(NV){ /* le sol : une texture par zone, puis la crasse, l'ombre au pied des murs et le sang */
  vue(x); for(const q of ISO.sols){ if(!vis((q[0]+q[2])/2,(q[1]+q[3])/2,H(q[2]-q[0],q[3]-q[1])/2)) continue; x.fillStyle=pt(q[4],'#2a2830'); x.fillRect(q[0]-.004,q[1]-.004,q[2]-q[0]+.008,q[3]-q[1]+.008); }
  if(ISO.kind===2&&ASS.tex.tapis&&vis(0,0)){ x.globalAlpha=.95; x.drawImage(ASS.tex.tapis.im,-2.8,-2.8,5.6,5.6); x.globalAlpha=1; }
  x.drawImage(P2.dec,G.x0,G.z0,G.x1-G.x0,G.z1-G.z0);
  vue(x,dpr,hpx); x.fillStyle=pt('dessus','#2a252c'); for(const b of ISO.toits) if(vis(b.cx,b.cz,b.r+2)) x.fillRect(b.x0-.01,b.z0-.01,b.x1-b.x0+.02,b.z1-b.z0+.02); }
 else { vue(x); x.drawImage(P2.img,G.x0,G.z0,G.x1-G.x0,G.z1-G.z0); }
 if(!NV&&fI>.02&&P2.murS){ const hm=sc*P2.hmF*fI, N=6; for(let q=1;q<=N;q++){ vue(x,dpr,hm*q/N); x.globalAlpha=q===N?1:.95; x.drawImage(q===N?P2.murT:P2.murS,G.x0,G.z0,G.x1-G.x0,G.z1-G.z0); } x.globalAlpha=1; vue(x); }
 /* chambres maudites : un pentagramme qui palpite */
 d.r.forEach((r,i)=>{ if(!r.mau) return; const s=M.salles[i]; if(!vis(s.cx,s.cz)) return; const R=Math.min(s.tw*NC,s.th*NR)*.28; x.save(); x.translate(s.cx,s.cz); x.globalAlpha=.35+.2*Math.sin(t/300+i); x.strokeStyle='#b00000'; x.lineWidth=.06; x.beginPath(); x.arc(0,0,R,0,7); x.stroke(); x.beginPath(); for(let q=0;q<6;q++){ const a=-PI/2+q*PI*4/5; q?x.lineTo(Math.cos(a)*R,Math.sin(a)*R):x.moveTo(Math.cos(a)*R,Math.sin(a)*R); } x.stroke(); x.restore(); });
 /* traces de pas sanglantes */
 for(const p of P2.trace){ const age=(t-p.t)/1000; if(age>14||!vis(p.x,p.z)) continue; x.save(); x.translate(p.x,p.z); x.rotate(-p.a); x.fillStyle=`rgba(110,0,0,${.7*(1-age/14)})`; x.beginPath(); if(p.ty===2){ x.arc(0,0,.05,0,7); } else { x.ellipse(0,0,.06,.11,0,0,7); } x.fill(); x.restore(); }
 P2.debouts=[]; const sur=[];
 if(NV){ /* les murs, en tronçons triés avec tout ce qui est debout ; ceux qui cachent le joueur deviennent transparents */
  const mo=me&&me.viv&&me.room<0&&V.moi?V.moi:null, pk=mo?mo.x+mo.z:0, pu=mo?mo.x-mo.z:0;
  for(const b of ISO.murs){ if(!vis(b.cx,b.cz,b.r+1.5)) continue; let al=1; if(mo&&(b.z0>mo.z+.05||b.x0>mo.x+.05)){ const dk=b.cx+b.cz-pk, du=Math.abs(b.cx-b.cz-pu)-b.r; if(dk>0&&dk<3.8&&du<1.6) al=.28+.72*borne((du-.7)/.9,0,1); } P2.debouts.push([b.key,0,al<1?()=>murBox(b,al):()=>murBox(b,1)]); }
  for(const [ty,a,b,an] of M.deco){ if(!vis(a,b)) continue; const nom=ty==='lit_hopital'?'lit_hopital_'+(Math.abs(Math.cos(an))>.7?'tz':'tx'):ty; P2.debouts.push([a+b,0,()=>spr(nom,a,b)]); }
  M.lampes.forEach(([a,b],q)=>{ if(!vis(a,b)) return; P2.debouts.push([a+b+.6,0,()=>{ const bas=(P2.hmF??.95)<.7, dy=bas?0:hpx*dpr*.98; if((!bas&&!spr('lampe_plafond',a,b,{dy}))||!P2.lampOn[q]) return; const [X,Y]=ecran(a,b), by=Y-dy+.5*.866*KS, R=KS*.55; x.setTransform(1,0,0,1,0,0); x.globalCompositeOperation='lighter'; const g=x.createRadialGradient(X,by,0,X,by,R); g.addColorStop(0,'rgba(255,214,150,.55)'); g.addColorStop(1,'rgba(255,160,80,0)'); x.fillStyle=g; x.fillRect(X-R,by-R,2*R,2*R); x.globalCompositeOperation='source-over'; }]); }); }
 const porteNV=(s,r,i,mien,sec,attq)=>{ const ax=s.axe==='x', px=s.porte.x, pz=s.porte.z;
  if(sec&&!mien&&!r.vu&&!r.casse){ const b=s.bande, bb={x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1}; P2.debouts.push([Math.min(bb.x0+bb.z1,bb.x1+bb.z0),0,()=>murBox(bb,1)]); return; }
  const f0=Math.max(0,r.pv/r.pmax), o=ax?'x':'z', nom=r.casse?'porte'+[0,0,2,2,4,4][r.pl]+'_'+o+'_cassee':'porte'+r.pl+'_'+o+(r.ferme?'':'_ouverte'), sy=r.casse?1:Math.min(1,hpx*dpr/(1.04*KS)+.06);
  if(mien&&!r.casse){ vue(x); x.strokeStyle=`rgba(255,224,138,${V.fiche?.k==='porte'?.9:.25+.15*Math.sin(t/300)})`; x.lineWidth=.03; x.beginPath(); x.arc(px,pz,.62,0,7); x.stroke(); }
  P2.debouts.push([px+pz-.4,0,()=>{ const jit=attq?alea(-.03,.03)*KS:0, r0=spr(nom,px,pz,{sy,ox:jit}); if(!r0||r.casse||!r.ferme) return;
   const [X,Y]=ecran(px,pz), vh=-.866*KS*sy; if(ax) x.setTransform(ma*dpr,mb*dpr,0,vh,X+jit,Y); else x.setTransform(mc*dpr,md*dpr,0,vh,X+jit,Y);
   if(f0<.85){ x.strokeStyle='rgba(12,6,4,.9)'; x.lineWidth=.022; x.lineCap='round'; const n=Math.ceil((1-f0)*8); for(let q=0;q<n;q++){ const u=((q*37+i*11)%10)/10*.76-.38, v=((q*53+i*7)%10)/10*.8+.25; x.beginPath(); x.moveTo(u,v); x.lineTo(u+.09,v-.13); x.lineTo(u+.03,v-.27); x.moveTo(u+.09,v-.13); x.lineTo(u+.19,v-.1); x.stroke(); } }
   if(f0<.6){ x.fillStyle='rgba(125,0,0,.88)'; const n=Math.ceil((1-f0)*6); for(let q=0;q<n;q++){ const u=((q*53+i*7)%10)/10*.7-.35, v=.4+((q*31+i*3)%10)/10*.6; x.beginPath(); x.arc(u,v,.045,0,7); x.fill(); x.fillRect(u-.011,v-.2-((q*7)%3)*.06,.022,.2+((q*7)%3)*.06); } }
   if(mien||f0<1) sur.push(()=>{ x.setTransform(1,0,0,1,0,0); const bw=KS*.8, bh=Math.max(4,KS*.065), bx=X-bw/2, by=r0[1]-bh-KS*.1; x.fillStyle='#000c'; x.fillRect(bx-1,by-1,bw+2,bh+2); x.fillStyle=f0>.5?'#5be07a':f0>.25?'#ffc44d':'#ff4d4d'; x.fillRect(bx,by,bw*f0,bh); }); }]); };
 /* chambres : objets, grille, portes */
 const P=c0=>Math.ceil(c0*(me?.p===1?.9:1));
 M.salles.forEach((s,i)=>{ const r=d.r[i]; if(!vis(s.cx,s.cz)) return; const mien=i===maSalle&&V.abri==null, on=!(r.coupe&&!somme(r,'c'))&&!r.cri;
  if(NV){ vue(x); const L=Math.abs(s.dir[0])>.5, nl=(M.lit||'lit')+(L?'_tx':'_tz'); s.litsP.forEach(b=>P2.debouts.push([b.x+b.z-.4,0,()=>spr(nl,b.x,b.z)])); }
  if(mien&&!r.casse){ x.lineWidth=.012; x.strokeStyle='rgba(255,255,255,.07)'; for(const q of s.cases) x.strokeRect(q.x-s.tw/2,q.z-s.th/2,s.tw,s.th);
   if(V.sel){ const p=prixV(me,r,V.sel,0), okp=bourseV(me,V.sel)>=p, pul=.25+.2*Math.sin(t/200); s.cases.forEach((q,ci)=>{ if(!caseLibre(s,r,ci)) return; x.fillStyle=okp?`rgba(120,255,160,${pul*.5})`:`rgba(255,90,90,${pul*.35})`; x.fillRect(q.x-s.tw/2+.04,q.z-s.th/2+.04,s.tw-.08,s.th-.08); }); } }
  r.b.forEach((o,ci)=>{ if(!o) return; const q=s.cases[ci], plat=fI>=.5; dessinObjet(x,o[0],o[1],q.x,q.z,s.tw,s.th,t,on,NV?2:plat);
   if(NV) P2.debouts.push([q.x+q.z,0,()=>{ const r0=spr('bat_'+o[0]+'_'+Math.min(o[1],o[0]==='b'?3:5),q.x,q.z,{a:on?1:.5}); if(!r0||!mien) return; sur.push(()=>{ x.setTransform(1,0,0,1,0,0); x.lineWidth=Math.max(1,dpr); x.strokeStyle='#000'; x.fillStyle=NIV[o[1]-1]; for(let p=0;p<o[1];p++){ x.beginPath(); x.arc(r0[0]+(p-(o[1]-1)/2)*KS*.085,r0[1]-KS*.04,KS*.026,0,7); x.fill(); x.stroke(); } }); }]);
   else if(plat){ const m0=Math.min(s.tw,s.th); P2.debouts.push([q.x,q.z,()=>debout(q.x,q.z,()=>{ x.globalAlpha=on?1:.45; x.textAlign='center'; x.textBaseline='alphabetic'; x.fillStyle='rgba(0,0,0,.55)'; x.beginPath(); x.ellipse(0,0,m0*.32,m0*.13,0,0,7); x.fill(); const bob=o[0]==='t'&&on?Math.sin(t/300+ci)*.02:0; x.font=`${m0*.62}px system-ui`; x.fillText(BAT[o[0]].ico,0,-m0*.06+bob); x.globalAlpha=1; for(let p=0;p<o[1];p++){ x.fillStyle=NIV[o[1]-1]; x.beginPath(); x.arc(-(o[1]-1)*.05+p*.1,-m0*.78,.032,0,7); x.fill(); } })]); } if(mien&&V.fiche?.k==='case'&&V.fiche.c===ci){ x.strokeStyle=`rgba(255,224,138,${.6+.4*Math.sin(t/120)})`; x.lineWidth=.06; x.strokeRect(q.x-s.tw/2,q.z-s.th/2,s.tw,s.th); } });
  /* porte */
  const sec=s.type==='secrete', ax=s.axe==='x', px=s.porte.x, pz=s.porte.z, attq=d.m.some(m=>m.ci===i&&m.et===2), jit=attq?alea(-.03,.03):0;
  if(NV) porteNV(s,r,i,mien,sec,attq);
  else if(r.casse){ x.fillStyle='#2a1a10'; for(let q=0;q<5;q++){ const a=q*1.3+i; x.save(); x.translate(px+Math.cos(a)*.4-s.dir[0]*.3,pz+Math.sin(a)*.4-s.dir[1]*.3); x.rotate(a); x.fillRect(-.15,-.03,.3,.06); x.restore(); } }
  else if(!(sec&&!mien&&!r.vu)){ const ouv=!r.ferme, f0=Math.max(0,r.pv/r.pmax), w=.96, e=.16; x.fillStyle=sec?'#3c4636':NIV_PORTE[r.pl]; if(ouv) x.globalAlpha=.4; x.save(); x.translate(px+jit,pz+jit); if(ax) x.fillRect(-w/2,-e/2,w,e); else x.fillRect(-e/2,-w/2,e,w);
   if(f0<.85){ x.strokeStyle='#120a06'; x.lineWidth=.02; const n=Math.ceil((1-f0)*7); for(let q=0;q<n;q++){ const u=((q*37+i*11)%10)/10-.5; x.beginPath(); if(ax){ x.moveTo(u*w,-e/2); x.lineTo(u*w+.08,0); x.lineTo(u*w-.04,e/2); } else { x.moveTo(-e/2,u*w); x.lineTo(0,u*w+.08); x.lineTo(e/2,u*w-.04); } x.stroke(); } }
   if(f0<.6){ x.fillStyle='rgba(120,0,0,.8)'; const n=Math.ceil((1-f0)*5); for(let q=0;q<n;q++){ const u=((q*53+i*7)%10)/10-.5, ox=ax?u*w*.8:-s.dir[0]*.1, oz=ax?-s.dir[1]*.1:u*w*.8; x.beginPath(); x.arc(ox,oz,.05,0,7); x.fill(); for(let g=0;g<4;g++){ x.fillRect(ox+(ax?(g-1.5)*.025:0)-.008,oz+(ax?0:(g-1.5)*.025)-.008,.016,.016); } } }
   x.restore(); x.globalAlpha=1;
   if(r.ferme&&(mien||f0<1)&&r.occ.some(o=>o>=0)){ x.fillStyle='#000a'; x.fillRect(px-.45,pz-.42,.9,.09); x.fillStyle=f0>.5?'#5be07a':f0>.25?'#ffc44d':'#ff4d4d'; x.fillRect(px-.45,pz-.42,.9*f0,.09); }
   if(mien){ x.strokeStyle=`rgba(255,224,138,${V.fiche?.k==='porte'?.9:.25+.15*Math.sin(t/300)})`; x.lineWidth=.03; x.beginPath(); x.arc(px,pz,.55,0,7); x.stroke(); } }
  if(mien){ const b=s.litsP[me.lit]||s.litsP[0]; if(V.fiche?.k==='lit'){ x.strokeStyle='rgba(255,224,138,.9)'; x.lineWidth=.05; x.strokeRect(b.x-.45,b.z-.45,.9,.9); } } });
 /* objets par terre */
 if(NV) for(const q of d.pk){ if(!vis(q.x,q.z)) continue; P2.debouts.push([q.x+q.z,0,()=>{ const b=(Math.sin(t/300+q.i)*.5+.5)*.07*KS; vue(x); if(q.o==='c'){ const pu=.5+.5*Math.sin(t/160); x.fillStyle=`rgba(255,160,40,${.18+.22*pu})`; x.beginPath(); x.arc(q.x,q.z,.55+.12*pu,0,7); x.fill(); x.strokeStyle=`rgba(255,200,90,${.5+.4*pu})`; x.lineWidth=.05; x.beginPath(); x.arc(q.x,q.z,.75+.25*pu,0,7); x.stroke(); spr('carton',q.x,q.z,{dy:b}); return; } x.fillStyle=q.o==='u'?'rgba(190,130,255,.25)':'rgba(255,215,110,.22)'; x.beginPath(); x.arc(q.x,q.z,.24,0,7); x.fill(); spr(RAM[q.o]||'ram_piece',q.x,q.z,{dy:b}); }]); }
 else for(const q of d.pk){ if(!vis(q.x,q.z)) continue; const b=Math.sin(t/300+q.i)*.05; debout(q.x,q.z,up=>{ x.textAlign='center'; x.textBaseline='middle'; if(up){ x.fillStyle='rgba(255,220,120,.18)'; x.beginPath(); x.ellipse(0,0,.25,.12,0,0,7); x.fill(); } x.font='.34px system-ui'; x.fillText(q.o==='o'?'🪙':q.o==='c'?'📦':q.o==='u'?'🔮':OBJ[q.o]?.[0]||'❔',0,(up?-.25:0)+b); }); }
 /* éclairs des tourelles */
 vue(x); x.lineCap='round'; if(!NV) d.r.forEach((r,i)=>{ if((r.coupe&&!somme(r,'c'))||r.cri) return; const s=M.salles[i]; d.m.forEach((m,mi)=>{ const p=P2.mon[mi]; if(!p||m.ci!==i||!(m.et===2||m.et===6||m.et===7)||H(p.x-s.porte.x,p.z-s.porte.z)>4.5) return; r.b.forEach((o,ci)=>{ if(!o||o[0]!=='t'||Math.random()<.3) return; const q=s.cases[ci]; x.strokeStyle=NIV[o[1]-1]; x.globalAlpha=.45+Math.random()*.45; x.lineWidth=.025+.012*o[1]; x.beginPath(); x.moveTo(q.x,q.z); const mx=(q.x+p.x)/2+alea(-.2,.2), mz=(q.z+p.z)/2+alea(-.2,.2); x.lineTo(mx,mz); x.lineTo(p.x+alea(-.12,.12),p.z+alea(-.12,.12)); x.stroke(); }); }); }); x.globalAlpha=1;
 /* flashs de pose */
 P2.flash=P2.flash.filter(q=>t-q.t<500); for(const q of P2.flash){ const a=(t-q.t)/500; x.strokeStyle=`rgba(255,240,160,${1-a})`; x.lineWidth=.05; x.beginPath(); x.arc(q.x,q.z,.2+a*.6,0,7); x.stroke(); }
 if(NV){ /* joueurs et monstres : sprites Blender, triés avec le reste */
  d.j.forEach(j=>{ const p=P2.pos[j.id]; if(!p) return; const serie=MODP[j.p]||'leo', col=PERSOS[j.p]?.[3]||'#ccc', lui=j.id===moi; let px=p.x, pz=p.z, key=px+pz, lit=null;
   if(j.room>=0&&j.viv){ const s=M.salles[j.room], b=s.litsP[j.lit]||s.litsP[0]; lit=Math.abs(s.dir[0])>.5; px=b.x+(lit?.1:0); pz=b.z+(lit?0:.1); key=b.x+b.z-.39; }
   if(!vis(px,pz)) return;
   P2.debouts.push([key,0,()=>{
    if(!j.viv){ spr(serie+':mort_0',px,pz); if(j.or>=1&&j.room<0){ const [X,Y]=ecran(px,pz); x.setTransform(1,0,0,1,0,0); x.globalAlpha=.6+.4*Math.sin(t/200); x.font=`${Math.round(KS*.24)}px system-ui`; x.textAlign='center'; x.textBaseline='middle'; x.fillText('🪙',X+KS*.32,Y-KS*.3); x.globalAlpha=1; } return; }
    if(lit!==null){ spr(serie+':couche_0',px,pz,{flip:lit,k:.86}); return; }
    const a=lui&&V.moi?V.moi.a:j.a, [sens,fl]=sensSpr(a||0), vit=lui&&V.moi?H(V.moi.vx||0,V.moi.vz||0):(p.v||0), marche=vit>.6;
    vue(x); x.lineWidth=lui?.05:.03; x.strokeStyle=lui?'#ffe08a':col; x.globalAlpha=lui?.95:.6; x.beginPath(); x.arc(px,pz,.3,0,7); x.stroke(); if(lui){ x.globalAlpha=.18; x.fillStyle='#ffe08a'; x.fill(); } x.globalAlpha=1;
    const r0=spr(marche?serie+':marche_'+sens+'_'+(Math.floor(t/95+(j.k||0)*1.7)%6):serie+':repos_'+sens+'_0',px,pz,{flip:fl}), nom=(!lui||j.room<0)?(S.e.noms[j.id]||'?').slice(0,16)+(j.bot?' 🤖':''):'';
    { const em=P2.emo?.[j.id], tn=performance.now(); if(r0&&em&&em.t>tn) sur.push(()=>{ x.setTransform(1,0,0,1,0,0); const fs=Math.round(borne(KS*.3,18*dpr,30*dpr)), y=r0[1]-fs*(nom?1.45:.55)-Math.abs(Math.sin((em.t-tn)/160))*3*dpr; x.globalAlpha=borne((em.t-tn)/400,0,1); x.fillStyle='rgba(255,255,255,.93)'; x.beginPath(); x.arc(r0[0],y-fs*.36,fs*.7,0,7); x.fill(); x.font=`${fs}px system-ui`; x.textAlign='center'; x.textBaseline='alphabetic'; x.fillStyle='#000'; x.fillText(em.e,r0[0],y); x.globalAlpha=1; }); }
    if(r0&&nom) sur.push(()=>{ x.setTransform(1,0,0,1,0,0); const fs=Math.round(borne(KS*.16,10*dpr,15*dpr)); x.font=`700 ${fs}px system-ui`; x.textAlign='center'; x.textBaseline='alphabetic'; x.lineJoin='round'; x.lineWidth=fs*.3; x.strokeStyle='rgba(0,0,0,.85)'; x.strokeText(nom,r0[0],r0[1]-fs*.25); x.fillStyle=lui?'#ffe08a':'#e4e0ea'; x.fillText(nom,r0[0],r0[1]-fs*.25); }); }]); });
  P2.yeux=[]; d.m.forEach((m,i)=>{ const p=P2.mon[i]; if(!p||!vis(p.x,p.z)) return; const serie=MONSTRES[m.ty].mod, pul=1+.035*Math.sin(t/(m.et===2?60:220)), [sens,fl]=sensSpr(p.a), att=m.et===2||m.et===6;
   const fr=m.et===7?serie+':sonne_face_0':att?serie+':attaque_face_'+(Math.floor(t/140+i)%4):serie+':marche_'+sens+'_'+((p.v>.25?Math.floor((p.cyc||0)/(m.ty===2?.17:.3)):0)%6), y=P2.yeux[i]=[fr,p.x,p.z,fl,pul,0];
   P2.debouts.push([p.x+p.z,0,()=>{ const tw=(Math.random()<.07?alea(-.14,.14):0)+(att?alea(-.03,.03):0); y[5]=tw;
    vue(x); const g=x.createRadialGradient(p.x,p.z,0,p.x,p.z,1.3); g.addColorStop(0,'rgba(0,0,0,.6)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(p.x-1.3,p.z-1.3,2.6,2.6);
    if(att){ x.fillStyle='rgba(110,0,0,.5)'; x.beginPath(); x.ellipse(p.x,p.z,.55,.4,.6,0,7); x.fill(); }
    spr(fr,p.x,p.z,{flip:fl,k:pul,ox:tw*KS}); if(Math.random()<.35) spr(fr,p.x,p.z,{flip:fl,k:pul,ox:(tw+alea(-.1,.1))*KS,dy:alea(-.05,.05)*KS,a:.25}); }]); }); }
 P2.debouts.sort((a,b)=>(a[0]+a[1])-(b[0]+b[1])).forEach(q=>q[2]()); sur.forEach(f=>f());
 if(NV){ /* éclairs des tourelles, depuis leur tête jusqu'au monstre */ x.setTransform(1,0,0,1,0,0); x.lineCap='round'; d.r.forEach((r,i)=>{ if((r.coupe&&!somme(r,'c'))||r.cri) return; const s=M.salles[i]; d.m.forEach((m,mi)=>{ const p=P2.mon[mi]; if(!p||m.ci!==i||!(m.et===2||m.et===6||m.et===7)||H(p.x-s.porte.x,p.z-s.porte.z)>4.5) return; r.b.forEach((o,ci)=>{ if(!o||o[0]!=='t'||Math.random()<.3) return; const q=s.cases[ci], [x1,y0]=ecran(q.x,q.z), [x2,y2]=ecran(p.x,p.z), y1=y0-(.72+.07*o[1])*.866*KS, y3=y2-1.1*.866*KS;
   x.strokeStyle=NIV[o[1]-1]; x.shadowColor=NIV[o[1]-1]; x.shadowBlur=10*dpr; x.globalAlpha=.5+Math.random()*.45; x.lineWidth=(.018+.008*o[1])*KS; x.beginPath(); x.moveTo(x1,y1); x.lineTo((x1+x2)/2+alea(-.2,.2)*KS,(y1+y3)/2+alea(-.2,.2)*KS); x.lineTo(x2+alea(-.12,.12)*KS,y3+alea(-.12,.12)*KS); x.stroke(); }); }); }); x.shadowBlur=0; x.globalAlpha=1; }
 /* joueurs */
 if(!NV) d.j.forEach(j=>{ const p=P2.pos[j.id]; if(!p) return; const col=PERSOS[j.p]?.[3]||'#ccc'; let px=p.x, pz=p.z;
  if(j.room>=0&&j.viv){ const s=M.salles[j.room], b=s.litsP[j.lit]||s.litsP[0]; px=b.x+s.dir[0]*.25; pz=b.z+s.dir[1]*.25; }
  if(!vis(px,pz)) return; x.textAlign='center'; x.textBaseline='middle';
  if(!j.viv){ vue(x); x.fillStyle='rgba(100,0,0,.8)'; x.beginPath(); x.ellipse(px,pz,.45,.3,.5,0,7); x.fill(); debout(px,pz,up=>{ x.font='.34px system-ui'; x.fillText('💀',0,up?-.15:0); if(j.or>=1&&j.room<0){ x.font='.2px system-ui'; x.globalAlpha=.6+.4*Math.sin(t/200); x.fillText('🪙',.28,up?-.35:-.2); x.globalAlpha=1; } }); return; }
  const nom=(j.id!==moi||j.room<0)?(S.e.noms[j.id]||'?').slice(0,16)+(j.bot?' 🤖':''):'', a=j.id===moi&&V.moi?V.moi.a:j.a, marche=j.room<0&&H((j.id===moi&&V.moi?V.moi.vx:0)||0,(j.id===moi&&V.moi?V.moi.vz:0)||0)>.5;
  debout(px,pz,up=>{ if(!up){ x.fillStyle='#0009'; x.beginPath(); x.arc(.04,.06,.25,0,7); x.fill(); x.fillStyle=col; x.beginPath(); x.arc(0,0,.23,0,7); x.fill(); x.lineWidth=j.id===moi?.06:.03; x.strokeStyle=j.id===moi?'#ffe08a':'#111'; x.stroke(); x.fillStyle='#f1d9c0'; x.beginPath(); x.arc(0,0,.11,0,7); x.fill();
    if(j.room<0){ x.fillStyle='#000'; x.beginPath(); x.arc(Math.sin(a)*.05-Math.cos(a)*.04,Math.cos(a)*.05+Math.sin(a)*.04,.02,0,7); x.arc(Math.sin(a)*.05+Math.cos(a)*.04,Math.cos(a)*.05-Math.sin(a)*.04,.02,0,7); x.fill(); } }
   else { /* petit bonhomme debout */ const bal=marche?Math.sin(t/90)*.06:0; x.fillStyle='#0008'; x.beginPath(); x.ellipse(0,0,.22,.1,0,0,7); x.fill();
    x.strokeStyle='#1a1a22'; x.lineWidth=.07; x.beginPath(); x.moveTo(-.07,-.22); x.lineTo(-.07+bal,0); x.moveTo(.07,-.22); x.lineTo(.07-bal,0); x.stroke();
    x.fillStyle=col; x.beginPath(); x.moveTo(-.16,-.2); x.lineTo(.16,-.2); x.lineTo(.13,-.55); x.lineTo(-.13,-.55); x.fill(); x.lineWidth=j.id===moi?.04:.02; x.strokeStyle=j.id===moi?'#ffe08a':'#111'; x.stroke();
    x.fillStyle='#f1d9c0'; x.beginPath(); x.arc(0,-.68,.13,0,7); x.fill(); x.fillStyle='#000'; const fx=Math.sin(a-PI/4)*.05; x.fillRect(fx-.05,-.7,.025,.03); x.fillRect(fx+.025,-.7,.025,.03); }
   if(nom){ x.font='700 .19px system-ui'; x.lineWidth=.05; x.strokeStyle='#000'; const ny=up?-.98:-.4; x.strokeText(nom,0,ny); x.fillStyle=j.id===moi?'#ffe08a':'#ddd'; x.fillText(nom,0,ny); } const em=P2.emo?.[j.id]; if(em&&em.t>performance.now()){ const ey=up?-1.4:-.8; x.fillStyle='rgba(255,255,255,.93)'; x.beginPath(); x.arc(0,ey-.13,.27,0,7); x.fill(); x.font='.36px system-ui'; x.fillStyle='#000'; x.fillText(em.e,0,ey); } }); });
 /* monstres */
 d.m.forEach((m,i)=>{ const p=P2.mon[i]; if(!p) return; const R=m.ty===1?.42:.4, pul=1+.05*Math.sin(t/(m.et===2?60:220));
  if(NV){}
  else if(vis(p.x,p.z)&&fI>=.5) debout(p.x,p.z,()=>{ const tw=Math.random()<.07?alea(-.14,.14):0; x.translate(tw,0); if(Math.sin(p.a)<0) x.scale(-1,1); dessinMonstreDebout(x,m.ty,t,m.et,pul,0); if(Math.random()<.35){ x.globalAlpha=.25; x.translate(alea(-.1,.1),alea(-.05,.05)); dessinMonstreDebout(x,m.ty,t,m.et,pul,0); x.globalAlpha=1; } });
  else if(vis(p.x,p.z)) debout(p.x,p.z,up=>{ x.rotate(-p.a); x.scale(pul,pul); const tw=Math.random()<.07?alea(-.14,.14):0; x.translate(tw,Math.random()<.04?alea(-.08,.08):0); dessinMonstre(x,m.ty,t,m.et,R); if(Math.random()<.4){ x.globalAlpha=.28; x.translate(alea(-.09,.09),alea(-.05,.05)); dessinMonstre(x,m.ty,t,m.et,R); x.globalAlpha=1; } });
  if(m.et===7&&!NV) debout(p.x,p.z,up=>{ x.font='.32px system-ui'; x.textAlign='center'; x.fillText('💫',0,up?-2.1:-R-.2); });
  /* bruits */
  const o=me&&me.room>=0?M.salles[me.room]:P2.pos[moi]||{x:P2.cx,z:P2.cz}, ox=o.cx??o.x, oz=o.cz??o.z, dist=H(p.x-ox,p.z-oz), vol=borne(1-dist/22,0,1)*(me&&me.room>=0&&m.ci!==me.room?.55:1);
  if(m.et===2){ P2.coup[i]=(P2.coup[i]||0)-dt; if(P2.coup[i]<=0){ P2.coup[i]=.85; const chezMoi=me&&m.ci===me.room&&me.viv; SON.coup(chezMoi?1:vol); if(chezMoi){ P2.sec=Math.min(1,P2.sec+.55); try{ navigator.vibrate?.(60); }catch{} } } }
  else if(m.et!==0&&m.et!==7&&m.et!==4){ P2.pas[i]=(P2.pas[i]||0)-dt; if(P2.pas[i]<=0){ P2.pas[i]=m.ty===2?.22:m.ty===1?.7:.55; SON.pas(vol*(m.ty===2?.5:1),m.ty===1?1.3:1); } } });
 /* hallucinations : une ombre qui passe, un mot qui apparaît */
 if(P2.ombre){ const o=P2.ombre, a=(t-o.t)/o.d; if(a>1) P2.ombre=null; else { const px=o.x0+(o.x1-o.x0)*a, pz=o.z0+(o.z1-o.z0)*a; x.save(); x.globalAlpha=Math.sin(a*PI)*.8; x.translate(px,pz); x.fillStyle='#000'; x.beginPath(); x.ellipse(0,0,.3,.42,0,0,7); x.fill(); x.beginPath(); x.arc(0,-.3,.16,0,7); x.fill(); x.restore(); } }
 P2.ecrits=P2.ecrits.filter(q=>t-q.t<q.d); for(const q of P2.ecrits){ const a=(t-q.t)/q.d; x.save(); x.globalAlpha=Math.min(1,Math.sin(a*PI)*1.6)*.85; x.translate(q.x,q.z); x.rotate(q.r); x.font='900 .42px Georgia,serif'; x.textAlign='center'; x.fillStyle='#8a0000'; x.shadowColor='#300'; x.shadowBlur=6; x.fillText(q.m,0,0); for(let g=0;g<q.m.length;g+=3){ x.fillRect(-q.m.length*.1+g*.2,.08,.02,.1+((g*7)%5)*.05*a); } x.restore(); }
 /* ---------- la nuit : le noir, et ce qui éclaire ---------- */
 const tf=d.ph===0?borne((d.t-(d.tc-22))/22,0,1):1, nuitF=d.ph===0?.35+.5*tf:.94;
 let L=P2.lum; if(!L){ L=P2.lum=document.createElement('canvas'); } const lw=Math.ceil(c.width/3), lh=Math.ceil(c.height/3), q3=lw/c.width; if(L.width!==lw||L.height!==lh){ L.width=lw; L.height=lh; }
 const lx=L.getContext('2d'); lx.setTransform(1,0,0,1,0,0); lx.globalCompositeOperation='source-over'; lx.clearRect(0,0,L.width,L.height); lx.fillStyle=`rgba(0,0,0,${nuitF})`; lx.fillRect(0,0,L.width,L.height);
 vue(lx,dpr*q3); lx.globalCompositeOperation='destination-out';
 const fogK=d.man>=3&&!d.ent&&d.ph===1?Math.max(.55,.78-.04*(d.man-3)):1, trou=(px,pz,r,a)=>{ r*=fogK; if(!vis(px,pz,r)) return; const g=lx.createRadialGradient(px,pz,0,px,pz,r); g.addColorStop(0,`rgba(0,0,0,${a})`); g.addColorStop(.6,`rgba(0,0,0,${a*.6})`); g.addColorStop(1,'rgba(0,0,0,0)'); lx.fillStyle=g; lx.fillRect(px-r,pz-r,r*2,r*2); };
 const coupee=d.r.some(r=>r.coupe);
 M.lampes.forEach(([a,b],q)=>{ let on=!(nuit&&coupee&&q%3!==0); const o=P2.lampOff; if(nuit&&Math.random()<dt*(.15+.25*(S.e?.ef??1))) o[q]=t+alea(80,900); if(t-(P2.strob||-1e9)<900&&Math.random()<.5) on=false; if(o[q]>t) on=false; P2.lampOn[q]=on; if(on) trou(a,b,2.6,.75*(.9+.1*Math.sin(t/70+q*3))); });
 M.salles.forEach((s,i)=>{ const r=d.r[i]; if(!vis(s.cx,s.cz)) return; const lum=!(r.coupe&&!somme(r,'c')), mien=i===maSalle; if(mien) trou(s.cx,s.cz,lum?3.4:1.4,lum?.95:.5); else if(r.occ.some(o=>o>=0)&&lum) trou(s.cx,s.cz,2.4,.5);
  r.b.forEach((o,ci)=>{ if(o&&(o[0]==='a'||o[0]==='t')&&lum){ const q=s.cases[ci]; trou(q.x,q.z,o[0]==='a'?1.1:.6,.6); } }); });
 if(me&&me.viv&&me.room<0&&V.moi){ const m=V.moi, a=m.a; trou(m.x,m.z,2.2,1); /* lampe torche */ lx.save(); lx.translate(m.x,m.z); lx.rotate(-a); const g=lx.createRadialGradient(0,0,.3,0,0,7.5); g.addColorStop(0,'rgba(0,0,0,.95)'); g.addColorStop(1,'rgba(0,0,0,0)'); lx.fillStyle=g; lx.beginPath(); lx.moveTo(0,0); lx.arc(0,0,7.5,PI/2-.5,PI/2+.5); lx.closePath(); lx.fill(); lx.restore(); }
 if(!me||!me.viv) trou(P2.cx,P2.cz,6,.8); if(V.abri!=null) trou(P2.cx,P2.cz,4.2,.95);
 for(const q of d.pk) if(q.o==='c') trou(q.x,q.z,1.6,.8); else if(q.o==='u') trou(q.x,q.z,1.3,.75*(.7+.3*Math.sin(t/180))); if(NV) d.m.forEach((m,i)=>{ const p=P2.mon[i]; if(p&&m.et!==0&&m.et!==4) trou(p.x,p.z,1.5,.42); });
 x.setTransform(1,0,0,1,0,0); x.imageSmoothingEnabled=true; x.drawImage(L,0,0,c.width,c.height);
 if(nuit){ /* gyrophares rouges qui clignotent dans les couloirs */ vue(x); x.globalCompositeOperation='lighter'; M.lampes.forEach(([a,b],q)=>{ if(q%3!==1||!vis(a,b)) return; const on=Math.floor(t/430+q*.37)%2; if(!on) return; const g=x.createRadialGradient(a,b,0,a,b,1.9); g.addColorStop(0,'rgba(255,20,20,.45)'); g.addColorStop(1,'rgba(255,0,0,0)'); x.fillStyle=g; x.fillRect(a-1.9,b-1.9,3.8,3.8); }); x.globalCompositeOperation='source-over'; x.setTransform(1,0,0,1,0,0); }
 if(fogK<1){ /* brouillard de la dernière manche */ for(let q=0;q<4;q++){ const fx=(Math.sin(t/7000+q*1.7)*.5+.5)*c.width, fy=(Math.cos(t/9000+q*2.3)*.5+.5)*c.height, R=Math.max(c.width,c.height)*.5, g=x.createRadialGradient(fx,fy,0,fx,fy,R); g.addColorStop(0,'rgba(150,150,165,.16)'); g.addColorStop(1,'rgba(150,150,165,0)'); x.fillStyle=g; x.fillRect(0,0,c.width,c.height); } }
 if(nuit&&NV){ /* halo rouge sale sous les monstres : on les voit venir */ vue(x); x.globalCompositeOperation='lighter'; d.m.forEach((m,i)=>{ const p=P2.mon[i]; if(!p||m.et===0||m.et===4||!vis(p.x,p.z)) return; const r=m.et===2?1.5:1.1, al=(m.et===2?.32:.2)*(.85+.15*Math.sin(t/140+i)), g=x.createRadialGradient(p.x,p.z,0,p.x,p.z,r); g.addColorStop(0,`rgba(200,10,10,${al})`); g.addColorStop(1,'rgba(120,0,0,0)'); x.fillStyle=g; x.fillRect(p.x-r,p.z-r,r*2,r*2); }); x.globalCompositeOperation='source-over'; x.setTransform(1,0,0,1,0,0); }
 if(V.abri!=null){ /* repère sur l'abri regardé */ const l=abris(d); if(l.length){ const s=M.salles[l[V.abri%l.length]], [X,Y]=ecran(s.cx,s.cz), b=Math.sin(t/220)*.12*KS, y0=Y-1.5*KS+b; x.setTransform(1,0,0,1,0,0); x.globalCompositeOperation='source-over'; x.fillStyle='#ffd166'; x.strokeStyle='rgba(0,0,0,.8)'; x.lineWidth=3*dpr; const w=.45*KS; x.beginPath(); x.moveTo(X,y0+w); x.lineTo(X-w,y0); x.lineTo(X-w*.4,y0); x.lineTo(X-w*.4,y0-w); x.lineTo(X+w*.4,y0-w); x.lineTo(X+w*.4,y0); x.lineTo(X+w,y0); x.closePath(); x.stroke(); x.fill(); x.globalAlpha=.35+.25*Math.sin(t/200); x.lineWidth=4*dpr; x.strokeStyle='#ffd166'; x.beginPath(); x.ellipse(X,Y,1.1*KS,.55*KS,0,0,7); x.stroke(); x.globalAlpha=1; } }
 if(nuit&&d.man%4===0&&!d.ent){ /* nuit de sang : voile rouge qui pulse */ x.setTransform(1,0,0,1,0,0); x.globalCompositeOperation='source-over'; const R=Math.max(c.width,c.height)*.75, g=x.createRadialGradient(c.width/2,c.height/2,R*.35,c.width/2,c.height/2,R); g.addColorStop(0,'rgba(120,0,0,0)'); g.addColorStop(1,'rgba(150,0,10,'+(.28+.12*Math.sin(t/260))+')'); x.fillStyle=g; x.fillRect(0,0,c.width,c.height); }
 /* les yeux des monstres percent le noir */
 if(nuit&&NV) d.m.forEach((m,i)=>{ const y=P2.yeux&&P2.yeux[i]; if(!y||m.et===0||m.et===7||Math.sin(t/1300+m.ty)>.97) return; for(let q=0;q<2;q++) spr(y[0]+':yeux',y[1],y[2],{flip:y[3],k:y[4],ox:(y[5]||0)*KS,add:1,a:q?.6:1}); });
 if(nuit&&!NV) d.m.forEach((m,i)=>{ const p=P2.mon[i]; if(!p||!vis(p.x,p.z)||m.et===0) return; const R=m.ty===1?.42:.4, pul=1+.05*Math.sin(t/(m.et===2?60:220)); x.save(); if(fI>=.5){ const [X,Y]=ecran(p.x,p.z), k=sc*dpr*(.85+.1*fI); x.setTransform(k,0,0,k,X,Y); if(Math.sin(p.a)<0) x.scale(-1,1); dessinMonstreDebout(x,m.ty,t,m.et,pul,1); x.restore(); return; } vue(x); x.translate(p.x,p.z); x.rotate(-p.a); const oe=m.ty===2?[[-.08,.44],[.08,.44],[-.04,.5],[.04,.5],[0,.4]]:m.ty===0?[[-.065,.26],[.065,.26]]:[[-.08,.27]], cl=Math.sin(t/900+i*2)>.96;
  if(!cl){ x.fillStyle=m.et===7?'#777':'#ff2020'; x.shadowColor='#f00'; x.shadowBlur=14; x.beginPath(); for(const [a,b] of oe){ x.moveTo(a+.03,b); x.arc(a,b,.026,0,7); } x.fill(); x.shadowBlur=0; } x.restore(); });
 x.setTransform(1,0,0,1,0,0); }
/* Pop-ups flippants quand on est dehors */
const POPS=['IL TE VOIT','DERRIÈRE TOI','COURS','tu n’aurais pas dû sortir','RENTRE','je sens ton odeur','ON T’A VU','ne te retourne pas','1… 2… 3…','TU ES SEUL','il est plus près que tu crois','JE T’AI TROUVÉ','pas un bruit…','il a faim'];
const ALERTES=['Mouvement détecté derrière toi','Rythme cardiaque : ACCÉLÉRÉ','Présence inconnue à 3 mètres','Caméra 4 : quelque chose bouge','Ne restez pas dans les couloirs','Signal perdu… signal perdu…'];
function popup(d,dang,att){ const el=$('cf-pop'); if(!el) return; const EF=S.e?.ef??1, p=document.createElement('div'), q=Math.random();
 if(EF>=1&&Math.random()<(att?.3:.22)){ const c=document.createElement('canvas'), dr=Math.random()<.5; c.width=240; c.height=340; c.className='pop visage'+(dr?' dr':''); const x=c.getContext('2d'); x.translate(120,170); x.scale(150,150); if(dr) x.scale(-1,1); visage(x,performance.now(),hasard(3),.05+Math.random()*.1,1); c.style.top=alea(10,45)+'%'; el.appendChild(c); SON.rire(.35); SON.souffle(); setTimeout(()=>c.remove(),EF===2?2400:1800); return; }
 if(att){ const me=d.j[monIndex()], r=d.r[me?.room]; if(q<.3){ p.className='pop griffe'; p.innerHTML='<i></i><i></i><i></i>'; SON.fracas(.4); } else if(q<.5&&r){ p.className='pop alerte'; p.innerHTML='<b>⚠️ PORTE : '+Math.max(0,Math.round(r.pv/r.pmax*100))+' %</b>'+auPifL(['Elle ne tiendra pas','Il force la serrure','Renforce-la, VITE','Le bois craque…']); SON.non(); } else if(q<.65&&EF>=1){ p.className='pop yeux'; p.innerHTML='<i></i><i></i>'; SON.souffle(); } else { p.className='pop mot'; p.textContent=auPifL(['IL EST LÀ','LA PORTE VA CÉDER','OUVRE-MOI…','je vais entrer','TOC TOC TOC','tu ne peux pas fuir','je te sens','LAISSE-MOI ENTRER']); SON.chuchote(.8); } }
 else if(q<.28&&EF>=1){ p.className='pop yeux'; p.innerHTML='<i></i><i></i>'; SON.souffle(); }
 else if(q<.55){ p.className='pop alerte'; p.innerHTML='<b>⚠️ ALERTE</b>'+auPifL(ALERTES); SON.non(); }
 else { p.className='pop mot'; p.textContent=dang>.5?auPifL(['COURS','IL ARRIVE','RENTRE','DERRIÈRE TOI']):auPifL(POPS); SON.chuchote(.7); }
 p.style.left=alea(6,70)+'%'; p.style.top=alea(12,60)+'%'; p.style.setProperty('--r',alea(-9,9)+'deg'); el.appendChild(p); if(EF===2) SON.coeur(.8); setTimeout(()=>p.remove(),EF===2?2200:1700); }
/* Petits frissons qui n'arrivent que chez toi */
const ECRITS=['IL TE VOIT','NE T’ENDORS PAS','TOC TOC','JE SUIS LÀ','TU ES LE PROCHAIN','DERRIÈRE TOI','OUVRE-MOI','ON T’ATTEND'];
function hallucination(d,me){ const M=d.M, t=performance.now(), q=hasard(4);
 if(q===0&&me.room>=0){ const s=M.salles[me.room]; P2.ecrits.push({m:auPifL(ECRITS),x:s.cx+alea(-.8,.8),z:s.cz+alea(-.8,.8),r:alea(-.4,.4),t,d:4500}); SON.chuchote(.7); }
 else if(q===1){ const s=me.room>=0?M.salles[me.room]:null, cx=s?s.front.x:V.moi?.x??P2.cx, cz=s?s.front.z:V.moi?.z??P2.cz, ax=s?s.axe==='x':true; P2.ombre={x0:cx+(ax?-4:0),z0:cz+(ax?0:-4),x1:cx+(ax?4:0),z1:cz+(ax?0:4),t,d:1400}; SON.souffle(); }
 else if(q===2){ for(let i=0;i<M.lampes.length;i++) P2.lampOff[i]=t+alea(300,1600); SON.coupure(); }
 else { SON.rire(.25); } }
const auPifL=l=>l[hasard(l.length)];
/* Le jumpscare */
/* Le visage : peau grise, yeux écarquillés, sourire beaucoup trop large. Centré en (0,0), hauteur ~1. v=0 pupilles noires, v=1 yeux blancs laiteux, v=2 plein de sang */
function visage(x,t,v,ouv,porte){ x.save(); x.lineCap='round'; x.lineJoin='round';
 /* cheveux derrière */
 x.fillStyle='#050506'; x.beginPath(); x.moveTo(-.62,-.7); x.quadraticCurveTo(-.85,.3,-.7,1.3); x.lineTo(.7,1.3); x.quadraticCurveTo(.85,.3,.62,-.7); x.quadraticCurveTo(0,-1.05,-.62,-.7); x.fill();
 /* le visage */
 const g=x.createRadialGradient(-.05,-.05,.05,0,0,.62); g.addColorStop(0,v===2?'#d9cfc2':'#cfd3d0'); g.addColorStop(.7,v===2?'#a89a8a':'#8f9a99'); g.addColorStop(1,'#3d4645'); x.fillStyle=g;
 x.beginPath(); x.moveTo(0,-.62); x.bezierCurveTo(.4,-.62,.48,-.2,.44,.12); x.bezierCurveTo(.4,.42,.2,.62,0,.64); x.bezierCurveTo(-.2,.62,-.4,.42,-.44,.12); x.bezierCurveTo(-.48,-.2,-.4,-.62,0,-.62); x.fill();
 /* joues creusées, rides du front */
 for(const s of [-1,1]){ const c=x.createRadialGradient(s*.28,.12,0,s*.28,.12,.2); c.addColorStop(0,'rgba(30,35,35,.45)'); c.addColorStop(1,'rgba(30,35,35,0)'); x.fillStyle=c; x.fillRect(s*.28-.2,-.08,.4,.4); }
 x.strokeStyle='rgba(40,45,45,.45)'; x.lineWidth=.012; for(let q=0;q<4;q++){ x.beginPath(); x.moveTo(-.22,-.46+q*.05); x.quadraticCurveTo(0,-.5+q*.05+Math.sin(q)*.01,.22,-.46+q*.05); x.stroke(); }
 if(v===2){ x.strokeStyle='#3a2520'; x.lineWidth=.02; for(const s of [-1,1]){ x.beginPath(); x.moveTo(s*.07,-.35); x.quadraticCurveTo(s*.2,-.42,s*.3,-.32); x.stroke(); } }
 /* orbites noires */
 for(const s of [-1,1]){ const c=x.createRadialGradient(s*.17,-.17,0,s*.17,-.17,.17); c.addColorStop(0,'rgba(5,5,8,.95)'); c.addColorStop(.6,'rgba(15,15,20,.7)'); c.addColorStop(1,'rgba(15,15,20,0)'); x.fillStyle=c; x.beginPath(); x.ellipse(s*.17,-.17,.17,.14,0,0,7); x.fill();
  x.strokeStyle='rgba(10,10,12,.6)'; x.lineWidth=.008; for(let q=0;q<3;q++){ x.beginPath(); x.moveTo(s*(.1+q*.05),-.06); x.lineTo(s*(.1+q*.05+.01),.08+q*.03); x.stroke(); } }
 /* les yeux, grands ouverts */
 const look=Math.sin(t/700)*.012;
 for(const s of [-1,1]){ const ex=s*.17, ey=-.17;
  x.fillStyle=v===1?'#f2f2ea':'#e7e4da'; x.shadowColor=v===1?'#fff':'transparent'; x.shadowBlur=v===1?14:0; x.beginPath(); x.ellipse(ex,ey,.085,.07,0,0,7); x.fill(); x.shadowBlur=0;
  if(v!==1){ x.strokeStyle='rgba(160,30,30,.6)'; x.lineWidth=.005; for(let q=0;q<5;q++){ const a=q*1.3; x.beginPath(); x.moveTo(ex+Math.cos(a)*.08,ey+Math.sin(a)*.065); x.lineTo(ex+Math.cos(a)*.04,ey+Math.sin(a)*.03); x.stroke(); }
   x.fillStyle="#2c2a26"; x.beginPath(); x.arc(ex+look,ey,.026,0,7); x.fill(); x.fillStyle="#000"; x.beginPath(); x.arc(ex+look,ey,.015,0,7); x.fill(); x.fillStyle='#fff'; x.beginPath(); x.arc(ex+look+.012,ey-.012,.008,0,7); x.fill(); }
  else { x.fillStyle='rgba(255,255,255,.95)'; x.beginPath(); x.arc(ex,ey-.01,.018,0,7); x.fill(); }
  x.strokeStyle='rgba(0,0,0,.8)'; x.lineWidth=.014; x.beginPath(); x.ellipse(ex,ey,.088,.073,0,0,7); x.stroke(); }
 /* nez */
 x.strokeStyle='rgba(30,35,35,.55)'; x.lineWidth=.014; x.beginPath(); x.moveTo(-.01,-.1); x.quadraticCurveTo(-.05,.06,-.035,.1); x.stroke(); x.fillStyle='rgba(15,15,18,.75)'; x.beginPath(); x.ellipse(-.04,.11,.022,.012,0,0,7); x.ellipse(.04,.11,.022,.012,0,0,7); x.fill();
 /* le sourire : d'une joue à l'autre */
 const o=ouv??.06, L=.36, y0=.22;
 x.fillStyle='#160404'; x.beginPath(); x.moveTo(-L,y0-.06); x.quadraticCurveTo(0,y0+.06,L,y0-.07); x.quadraticCurveTo(L*.6,y0+.2+o,0,y0+.24+o); x.quadraticCurveTo(-L*.6,y0+.2+o,-L,y0-.06); x.fill();
 x.fillStyle='#7a1a1e'; x.beginPath(); x.moveTo(-L*.92,y0-.045); x.quadraticCurveTo(0,y0+.08,L*.92,y0-.055); x.quadraticCurveTo(0,y0+.04,-L*.92,y0-.045); x.fill();
 const dent=(u,haut)=>{ const yb=haut?y0+.02-u*u*.45:y0+.2+o-u*u*.6, h=(haut?.075:.06)*(1-Math.abs(u)*1.1)+.012, w=.034, col=v===2?(Math.abs(u*13)%3<1?'#c9a46a':'#e0cf9e'):(Math.abs(u*17)%4<1?'#b9a77a':'#ddd2ae');
  x.fillStyle=col; x.beginPath(); if(haut){ x.moveTo(u-w/2,yb-.01); x.lineTo(u+w/2,yb-.01); x.lineTo(u+w*.4,yb+h); x.lineTo(u-w*.4,yb+h); } else { x.moveTo(u-w/2,yb+.01); x.lineTo(u+w/2,yb+.01); x.lineTo(u+w*.4,yb-h); x.lineTo(u-w*.4,yb-h); } x.closePath(); x.fill(); x.strokeStyle='rgba(60,40,20,.7)'; x.lineWidth=.005; x.stroke(); };
 for(let u=-L*.86;u<=L*.87;u+=.038) dent(u,1); for(let u=-L*.7;u<=L*.71;u+=.04) dent(u,0);
 x.strokeStyle='rgba(20,10,10,.8)'; x.lineWidth=.016; x.beginPath(); x.moveTo(-L-.02,y0-.08); x.quadraticCurveTo(-L+.02,y0-.02,-L+.04,y0); x.moveTo(L+.02,y0-.09); x.quadraticCurveTo(L-.02,y0-.03,L-.04,y0-.01); x.stroke();
 /* le sang */
 if(v===2||ouv>.08){ x.fillStyle='rgba(130,0,0,.9)'; for(const [a,b,l] of [[-.3,y0+.08,.25],[-.12,y0+.25+o,.18],[.2,y0+.2+o,.3],[.33,y0+.02,.15]]){ const ll=l*(.8+.2*Math.sin(t/500+a*9)); x.beginPath(); x.moveTo(a-.015,b); x.lineTo(a+.015,b); x.lineTo(a+.008,b+ll); x.arc(a,b+ll,.012,0,PI); x.closePath(); x.fill(); } }
 /* cheveux devant, mèches sur le visage */
 x.strokeStyle='#060607'; for(let q=0;q<22;q++){ const s=q%2?1:-1, k=Math.floor(q/2)/11, ox=s*(.32+k*.25), w=Math.sin(t/600+q)*.02; x.lineWidth=.03+k*.02; x.beginPath(); x.moveTo(s*.05*(1-k),-.66); x.quadraticCurveTo(ox+w,-.3,ox+s*.05+w*2,.4+k*.6); x.stroke(); }
 if(porte){ /* le bord de la porte, derrière lequel elle se penche */ const gp=x.createLinearGradient(-1,0,-.55,0); gp.addColorStop(0,'#2b2118'); gp.addColorStop(1,'#5a4634'); x.fillStyle=gp; x.fillRect(-1.6,-1.5,1.06,3.2); x.fillStyle='rgba(0,0,0,.6)'; x.fillRect(-.56,-1.5,.04,3.2); x.fillStyle='rgba(120,0,0,.8)'; x.fillRect(-.62,.3,.03,.4); }
 x.restore(); }
function jumpscare(t,dt){ const c=$('cf-js'); if(!c) return; if(!V.js||t>V.js.f){ if(c.style.display!=='none') c.style.display='none'; return; }
 const el=CF.el, W=el.clientWidth, Hh=el.clientHeight; if(c.width!==W||c.height!==Hh){ c.width=W; c.height=Hh; } c.style.display='block';
 const x=c.getContext('2d'), a=(t-V.js.t)/(V.js.f-V.js.t), s=Math.min(W,Hh)*(.55+a*.9)*(calme.matches?.8:1), sh=calme.matches?0:(1-a)*30, cx=W/2+alea(-sh,sh), cy=Hh/2+alea(-sh,sh), ty=V.js.ty;
 x.fillStyle=a<.08||(a>.5&&a<.55)?'#600':'#000'; x.fillRect(0,0,W,Hh);
 x.save(); x.translate(cx,cy+s*.08); x.scale(s*.95,s*.95); visage(x,t,ty===1?1:ty===2?2:0,.1+.08*Math.abs(Math.sin(t/40)),0);
 x.restore(); x.fillStyle=`rgba(255,255,255,${Math.random()*.06})`; for(let q=0;q<40;q++) x.fillRect(Math.random()*W,Math.random()*Hh,2,2); }
function faireJumpscare(ty,dur=1100){ const EF=S.e?.ef??1; if(EF===0){ P2.sec=Math.max(P2.sec,.6); return; } if(EF===2) dur*=1.4; const t=performance.now(); V.js={t,f:t+dur,ty}; SON.cri(1,.9); SON.fracas(.6); try{ navigator.vibrate?.([200,60,300]); }catch{} }
function pleinEcran(){ const el=CF.el, on=!el.classList.contains('plein'); el.classList.toggle('plein',on); document.body.classList.toggle('cf-plein-body',on);
 if(on){ try{ document.documentElement.requestFullscreen?.({navigationUI:'hide'})?.catch?.(()=>{}); }catch{} } else if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); }
document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement&&CF.el?.classList.contains('plein')){ CF.el.classList.remove('plein'); document.body.classList.remove('cf-plein-body'); } });
const st2=document.createElement('style'); st2.textContent=`
.cf .cf-2d{position:absolute;inset:0;width:100%!important;height:100%!important;aspect-ratio:auto!important;border-radius:0!important;background:#000!important;margin:0;display:block;touch-action:none}
.cf .cf-js{position:absolute;inset:0;width:100%;height:100%;display:none;pointer-events:none;z-index:5;aspect-ratio:auto!important;border-radius:0!important;background:#000!important}
.cf .pan button.on{border-color:#ffe08a;background:#3d3412e6;box-shadow:0 0 0 2px #ffe08a inset}.cf .pan button.pauvre small{color:#ff8a8a}
.cf .fiche{pointer-events:auto;background:#120f1aee;border:1px solid #ffffff30;border-radius:14px;padding:8px;display:grid;gap:6px}.cf .fiche>div:first-child{display:grid;gap:2px;text-align:center}.cf .fiche small{color:#bbb;font-weight:500}
.cf .msgs div{font-family:Georgia,serif;letter-spacing:.02em}.cf .cats{display:flex;gap:4px;width:100%;justify-content:center;margin-bottom:2px}.cf .cats button{min-width:0;padding:3px 8px;font-size:12px;flex-direction:row;gap:4px}.cf .cats button i{font-size:15px}
.cf #cf-flk{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:3}
.cf #cf-pop{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:4}
.cf .pop{position:absolute;animation:cfPop 1.7s ease-out forwards;transform:rotate(var(--r))}
.cf .pop.mot{font:900 clamp(26px,6vw,56px) Georgia,serif;color:#d00;text-shadow:0 0 14px #f00,4px 0 #0ff4,-4px 0 #f009;letter-spacing:.05em;white-space:nowrap}
.cf .pop.alerte{background:#1a0000ee;border:2px solid #f33;color:#fdd;padding:10px 14px;border-radius:6px;font:600 14px system-ui;box-shadow:0 0 30px #f006;max-width:250px}
.cf .pop.alerte b{display:block;color:#ff4d4d;font-size:16px;animation:cfClig .25s steps(2) infinite}
.cf .pop.yeux{width:150px;height:70px;display:flex;gap:34px;justify-content:center;align-items:center;background:radial-gradient(closest-side,#000 55%,transparent)}
.cf .pop.griffe{width:min(60vw,420px);height:min(40vh,300px);transform:rotate(calc(var(--r) - 25deg))}.cf .pop.griffe i{position:absolute;left:10%;width:80%;height:9px;border-radius:50%;background:linear-gradient(90deg,transparent,#8a0000 15%,#ff2020 50%,#8a0000 85%,transparent);box-shadow:0 0 14px #f00}.cf .pop.griffe i:nth-child(1){top:30%}.cf .pop.griffe i:nth-child(2){top:48%;left:5%}.cf .pop.griffe i:nth-child(3){top:66%;left:12%}
.cf .pop.visage{left:0;width:min(42vw,240px);height:auto;transform:none;animation:cfPeek 1.8s ease-out forwards;filter:contrast(1.15) saturate(.8)}.cf .pop.visage.dr{left:auto;right:0}
@keyframes cfPeek{0%{opacity:0;translate:-40% 0}15%{opacity:1;translate:0 0}70%{opacity:1}74%{opacity:.2}78%{opacity:1}100%{opacity:0}}
.cf .pop.yeux i{width:24px;height:11px;border-radius:50%;background:#ff2a2a;box-shadow:0 0 18px 7px #f00;animation:cfCligne 1.7s}
@keyframes cfPop{0%{opacity:0;filter:blur(8px)}8%{opacity:1;filter:none}12%{opacity:.15}17%{opacity:1}72%{opacity:.9}100%{opacity:0;transform:rotate(var(--r)) scale(1.18)}}
@keyframes cfClig{50%{opacity:.2}}
@keyframes cfCligne{0%,40%,48%,100%{transform:scaleY(1)}44%{transform:scaleY(.1)}}
.cf #cf-ent{position:absolute;top:56px;left:50%;transform:translateX(-50%);pointer-events:none;text-align:center;font:800 clamp(18px,4vw,26px) system-ui;color:#e3c8ff;text-shadow:0 0 14px #8a2be2;z-index:4;white-space:nowrap}
.cf #cf-ent small{display:block;font:600 13px system-ui;color:#ccc}
.cf .info.ent{border:1px solid #8a2be2;background:#1a0f26e6;border-radius:12px;padding:8px 12px;text-align:left;line-height:1.45}.cf .abri-obj{display:flex;flex-wrap:wrap;gap:4px 10px;justify-content:center;color:#eee!important;font-size:14px}`; document.head.append(st2);

{ setInterval(()=>{ if(S?.jeu!==K||!['pret','course','res'].includes(S?.p)){ SON.fond(0); SON.musique(''); } },500); }
JEUX[K].vu=()=>({W,V,P2,CF}); JEUX[K].son=()=>SON; JEUX[K].essai=s=>{ if(W) for(let r=s;r>0;r-=.05) avancer(.05); };
})();
