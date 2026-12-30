'use strict';
// Lot 12 : 20 jeux de plateau en duel, tour par tour. Tout est dans une fonction auto-appelée : aucune variable globale créée.
(()=>{
/* ---------- Petits outils ---------- */
const K=a=>Object.keys(a).filter(k=>k!=='pas').sort().map(k=>k+'='+a[k]).join('&');
const copie=e=>JSON.parse(JSON.stringify(e));
const V4=[[-1,0],[1,0],[0,-1],[0,1]], DG=[[-1,-1],[-1,1],[1,-1],[1,1]], V8=[...V4,...DG];
const dans=(r,c,R,C=R)=>r>=0&&r<R&&c>=0&&c<C;
const vois=(q,R,C,D=V4)=>{ const r=q/C|0, c=q%C, l=[]; for(const [y,x] of D) if(dans(r+y,c+x,R,C)) l.push((r+y)*C+c+x); return l; };
const pi=(t,x='')=>`<b class="b2pi j${t} ${x}"></b>`;
const IC=['🔴','🔵'], IC2=['❌','⭕'];
const compte=(b,v)=>b.filter(x=>x===v).length;
const compare=(a,b)=>a===b?-1:a>b?0:1;

document.head.insertAdjacentHTML('beforeend',`<style>
.gx .b2go{box-shadow:inset 0 0 0 3px #ffd16699}
.gx .sel{box-shadow:inset 0 0 0 4px var(--j,#ffd166)}
.b2pi{display:block;width:72%;aspect-ratio:1;border-radius:50%;margin:auto;box-shadow:0 2px 4px #0007;position:relative}
.b2pi.j0{background:#e8434f}.b2pi.j1{background:#3d8bff}
.b2pi.dame::after{content:'👑';position:absolute;inset:0;display:grid;place-content:center;font-size:.9rem}
.gx .b2fonce{background:#5a3d2b}.gx .b2clair{background:#d9b98a}
.b2hex{max-width:min(520px,94vw);margin:8px auto;padding:12px 4px 18px;border-top:6px solid #e8434f;border-bottom:6px solid #e8434f;border-left:6px solid #3d8bff;border-right:6px solid #3d8bff;border-radius:10px}
.b2hr{display:flex}.b2hr button{width:10%;min-width:0;aspect-ratio:1;padding:0;margin:-1.1% 0;border-radius:0;background:var(--c2);clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);display:grid;place-content:center;opacity:1}
.b2hr button.b2go{background:#6a5fb0}.b2hr button.der{filter:brightness(1.35)}
.b2qp{display:block;width:80%;aspect-ratio:1;border-radius:50%;margin:auto;box-shadow:0 2px 4px #0007}.b2qp.qs{width:48%}.b2qp.qk{border-radius:14%}
.b2qp.qc{background-color:#f4c95d}.b2qp.qf{background-color:#8a5ce6}.b2qp.qt{background-image:radial-gradient(circle,#111d 0 25%,transparent 29%)}
.gx .b2vide{background:transparent;box-shadow:none}
.gx .b2z0{background:#b8323c66}.gx .b2z1{background:#2860c066}.gx .b2c0{background:#b8323c}.gx .b2c1{background:#2860c0}.gx .b2roc{background:#555}
.gx .b2sur{background:#6b5a1e}.gx .b2trou{background:#0d1b2a}.gx .b2sable{background:#d8b36a}
.b2mou{position:relative;max-width:min(420px,56dvh);margin:8px auto}.b2mou svg{position:absolute;inset:8px 0;width:100%;height:calc(100% - 16px);pointer-events:none}
.b2mou .gx{gap:0}.b2mou .gx button{background:transparent;box-shadow:none}.b2mou .gx button.b2go .b2pt{box-shadow:0 0 0 4px #ffd166aa}
.b2mou .gx button.sel .b2pi{box-shadow:0 0 0 4px #ffd166}.b2mou .gx button.der .b2pi{outline:3px solid #fff}
.b2pt{display:block;width:30%;aspect-ratio:1;border-radius:50%;background:var(--t,#ccc);margin:auto}
.gx .b2cible{background:#2c6e6e}.gx .b2glace{background:#9fc9e0}
.gx .b2choco{background:#6b3e26}.gx .b2poison{background:#3d6b26}
.b2fl{color:#fff;text-shadow:0 0 3px #000;font-size:1rem}
.b2cols{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;max-width:460px;margin:8px auto}.b2cols button{height:48px;min-width:0;padding:0;border-radius:10px}
.b2ult{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;max-width:min(470px,60dvh);margin:8px auto}
.b2sb{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;padding:3px;border-radius:8px;background:#0003;position:relative}.b2sb.b2act{background:#ffd16655}
.b2sb button{aspect-ratio:1;min-width:0;padding:0;font-size:.95rem;border-radius:4px;background:var(--c2);opacity:1}.b2sb button.b2go{box-shadow:inset 0 0 0 2px #ffd166aa}.b2sb button.der{box-shadow:inset 0 0 0 3px #fff}
.b2sb .b2gr{position:absolute;inset:0;display:grid;place-content:center;font-size:2.6rem;background:#000a;border-radius:8px}
.b2pile{display:flex;flex-direction:column-reverse;gap:2px;width:72%;margin:auto}.b2pile i{display:block;height:7px;border-radius:3px}.b2pile i.j0{background:#e8434f}.b2pile i.j1{background:#3d8bff}
.b2nb{display:grid;place-content:center;width:76%;aspect-ratio:1;border-radius:50%;margin:auto;font-size:1.3rem;color:#fff;font-style:normal;box-shadow:0 2px 4px #0007}.b2nb.j0{background:#e8434f}.b2nb.j1{background:#3d8bff}
.b2piste{font-size:.85rem}
</style>`);

/* ---------- Le moteur commun des duels ----------
   o.debut(e) prépare le plateau ; o.coups(e) = coups permis au joueur e.t (objets simples) ; o.jouer(e,m) applique un coup (sans hasard),
   met e.rej=1 si le même joueur rejoue ; o.fini(e) = 0 / 1 (gagnant), -1 (nul) ou null ; o.note(e,s) = valeur pour le côté s (robot). */
const clic=(e,ens,L,q)=>{ if(e.sel>=0&&ens.has(K({f:e.sel,t:q}))) return {f:e.sel,t:q}; for(const k of ['c','x']) if(ens.has(k+'='+q)) return {[k]:q}; if(L.some(m=>m.f===q&&m.t!==undefined)) return {s:q}; return null; };
/* Grille de cases : f(q) = [contenu, classes] ; inv = retourné (pour que chacun voie son camp en bas) */
const plat=(e,u,n,cols,f,st='',inv=false)=>{ const ordre=[...Array(n).keys()]; if(inv) ordre.reverse(); return gx(cols,ordre.map(q=>{ const [ct,cl='']=f(q), a=u.clic(q); return bx(a,ct,cl+(a?(a.s!==undefined&&a.s===e.sel?' sel':' b2go'):'')+(e.der.includes(q)?' der':''),'Case '+(q+1)); }),st); };
const PLAT='max-width:min(440px,58dvh)';
function choisir(o,e){ const s=e.t, L=o.coups(e); if(!L.length) return; if(chance(o.erreur??.1)) return auPif(L);
 const val=x=>{ const g=o.fini?.(x); if(g!=null) return g<0?0:g===s?1e5:-1e5; return o.note?o.note(x,s):0; };
 const deux=o.prof!==1&&L.length*L.length<=(o.lim||4000); let best=-Infinity, bm=L[0];
 for(const m of L){ const x=copie(e); x.rej=0; o.jouer(x,m); let v; const g=o.fini?.(x);
  if(g!=null) v=g<0?0:g===s?1e5:-1e5;
  else if(deux&&!x.rej){ x.t=1-x.t; const R=o.coups(x); if(!R.length) v=o.passe?val(x):1e5; else { v=Infinity; for(const r of R){ const y=copie(x); y.rej=0; o.jouer(y,r); v=Math.min(v,val(y)); if(v<=-1e5) break; } } }
  else v=val(x);
  v+=Math.random()*(o.bruit??1); if(v>best){ best=v; bm=m; } }
 return bm; }
const JX={}, CX={};
function duel(cle,o){ const dur=o.duree||35000;
 JX[cle]={ico:o.ico,nom:o.nom,txt:o.txt,
  init(e){ e.d=deuxJoueurs(); e.t=0; e.sel=-1; e.n=0; e.rej=0; e.der=[]; e.info=''; e.g=null; o.debut(e); o.avant?.(e); phase('tour',dur); },
  jouer(e,m){ e.info=''; e.rej=0; o.jouer(e,m); this.apres(e); },
  apres(e){ const g=o.fini?.(e); if(g!=null) return finDuel(e,g);
   if(e.rej) e.rej=0; else e.t=1-e.t; e.sel=-1;
   if(++e.n>=(o.max||150)){ e.info='Limite de coups atteinte : on compte !'; return finDuel(e,o.departage?o.departage(e):-1); }
   o.avant?.(e);
   if(!o.coups(e).length){
    if(!o.passe){ e.info=o.bloque?o.bloque(e):`${nom(e.d[e.t])} ne peut plus jouer !`; return finDuel(e,1-e.t); }
    e.t=1-e.t; o.avant?.(e);
    if(!o.coups(e).length){ e.info='Plus personne ne peut jouer : on compte !'; return finDuel(e,o.departage?o.departage(e):-1); }
    e.info=`${nom(e.d[1-e.t])} ne peut pas jouer : il passe son tour.`; }
   phase('tour',dur); },
  action(e,p,a){ if(S.p!=='tour'||p!==e.d[e.t]||!a||typeof a!=='object') return; const L=o.coups(e);
   if(Object.keys(a).filter(k=>k!=='pas').join()==='s'){ if(Number.isInteger(a.s)) e.sel=a.s===e.sel||!L.some(m=>m.f===a.s)?-1:a.s; return; }
   const k=K(a), m=L.find(x=>K(x)===k); if(m) this.jouer(e,m); },
  fin(e){ if(S.p==='res') return terminer(); const L=o.coups(e); if(!L.length) return finDuel(e,1-e.t); this.jouer(e,auPif(L)); },
  vue(e){ const s=e.d.indexOf(moi), j=S.p==='tour'&&e.d[e.t]===moi, L=j?o.coups(e):[], ens=new Set(L.map(K)), u={j,L,ens,s,clic:q=>j?clic(e,ens,L,q):null};
   const et=o.etat?o.etat(e,s):'';
   return {a:titreDuel(e,o.icones?o.icones(e):IC),b:o.plateau(e,u),d:`<p class="centre">${e.info||''}${e.info&&et?'<br>':''}${et}</p>`,f:`<p class="aidec">${o.regle}</p>`}; }};
 CX[cle]=(e,c)=>{ if(S.p!=='tour'||e.d[e.t]!==moi) return; if(c.pasR!==S.pas){ c.pasR=S.pas; c.m=choisir(o,e); } return c.m; };
}

/* ========== 1. Hexagone ========== */
const HX=7, HV=[[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0]];
const hexV=q=>{ const r=q/HX|0, c=q%HX; return HV.filter(([y,x])=>dans(r+y,c+x,HX)).map(([y,x])=>(r+y)*HX+c+x); };
// Nombre de cases encore à poser pour relier ses deux bords (v=1 : haut-bas, v=2 : gauche-droite)
function hexDist(b,v){ const D=Array(49).fill(1e9), vu=Array(49).fill(false), cout=q=>b[q]===v?0:b[q]?1e9:1, b0=q=>v===1?q<HX:q%HX===0, b1=q=>v===1?q>=49-HX:q%HX===HX-1;
 for(let q=0;q<49;q++) if(b0(q)) D[q]=cout(q);
 for(;;){ let u=-1; for(let q=0;q<49;q++) if(!vu[q]&&D[q]<1e9&&(u<0||D[q]<D[u])) u=q; if(u<0) return 1e9; vu[u]=true; if(b1(u)) return D[u]; for(const w of hexV(u)){ const c=cout(w); if(c<1e9&&D[u]+c<D[w]) D[w]=D[u]+c; } } }
duel('b2hex',{ico:'🔷',nom:'Hexagone',txt:'Duel : relie tes deux bords du plateau en nid d’abeille',duree:35000,prof:1,bruit:.8,
 debut(e){ e.b=Array(49).fill(0); },
 coups(e){ const l=[]; for(let q=0;q<49;q++) if(!e.b[q]) l.push({c:q}); return l; },
 jouer(e,m){ e.b[m.c]=e.t+1; e.der=[m.c]; },
 fini(e){ if(hexDist(e.b,1)===0) return 0; if(hexDist(e.b,2)===0) return 1; return null; },
 note(e,s){ const a=Math.min(30,hexDist(e.b,s+1)), b=Math.min(30,hexDist(e.b,2-s)); return (b-a)*3; },
 plateau(e,u){ let h=''; for(let r=0;r<HX;r++){ h+=`<div class="b2hr" style="margin-left:${r*5}%">`; for(let c=0;c<HX;c++){ const q=r*HX+c, a=u.clic(q); h+=bx(a,e.b[q]?pi(e.b[q]-1):'',(a?'b2go':'')+(e.der.includes(q)?' der':''),`Ligne ${r+1} colonne ${c+1}`); } h+='</div>'; } return `<div class="b2hex">${h}</div>`; },
 regle:'Pose un pion par tour. 🔴 doit relier le haut et le bas, 🔵 la gauche et la droite. Pas de match nul possible : bloque l’autre en construisant ton chemin !'});

/* ========== 2. Petites dames ========== */
const DM=6, cote=v=>v?(v-1)%2:-1;
function damesCoups(e){ const t=e.t, b=e.b, prises=[], pas=[], av=t?1:-1;
 const l=e.ch>=0?[e.ch]:[...b.keys()].filter(q=>b[q]&&cote(b[q])===t);
 for(const q of l){ const r=q/DM|0, c=q%DM, dame=b[q]>2;
  for(const [y,x] of DG){ if(!dame&&y!==av) continue; const r1=r+y, c1=c+x, r2=r+2*y, c2=c+2*x;
   if(dans(r2,c2,DM)&&b[r1*DM+c1]&&cote(b[r1*DM+c1])!==t&&!b[r2*DM+c2]) prises.push({f:q,t:r2*DM+c2});
   if(e.ch<0&&dans(r1,c1,DM)&&!b[r1*DM+c1]) pas.push({f:q,t:r1*DM+c1}); } }
 return prises.length||e.ch>=0?prises:pas; }
const matDames=(b,s)=>b.reduce((n,v)=>!v?n:n+(cote(v)===s?1:-1)*(v>2?1.8:1),0);
duel('b2dames',{ico:'🏁',nom:'Petites dames',txt:'Duel : dames sur 6×6, la prise est obligatoire',duree:35000,max:120,
 debut(e){ e.b=Array(36).fill(0); e.ch=-1; for(let q=0;q<36;q++){ const r=q/DM|0, c=q%DM; if((r+c)%2) e.b[q]=r<2?2:r>3?1:0; } },
 coups:damesCoups,
 jouer(e,m){ const b=e.b, t=e.t, saut=Math.abs((m.t/DM|0)-(m.f/DM|0))===2; b[m.t]=b[m.f]; b[m.f]=0; e.der=[m.f,m.t]; e.ch=-1;
  if(saut) b[(m.f+m.t)/2]=0;
  if(b[m.t]<=2&&(m.t/DM|0)===(t?DM-1:0)){ b[m.t]+=2; e.info='👑 Nouvelle dame !'; return; }
  if(saut){ e.ch=m.t; if(damesCoups(e).length){ e.rej=1; e.info='Encore une prise possible : on continue !'; } else e.ch=-1; } },
 fini(e){ const a=e.b.some(v=>cote(v)===0), b=e.b.some(v=>cote(v)===1); return !a?1:!b?0:null; },
 departage(e){ const m=matDames(e.b,0); return Math.abs(m)<.01?-1:m>0?0:1; },
 note(e,s){ let n=matDames(e.b,s); e.b.forEach((v,q)=>{ if(v&&v<=2){ const r=q/DM|0, p=cote(v)?r:5-r; n+=(cote(v)===s?1:-1)*p*.06; } }); return n*10; },
 plateau(e,u){ return plat(e,u,36,6,q=>{ const v=e.b[q], r=q/DM|0, c=q%DM; return [v?pi(cote(v),v>2?'dame':''):'',(r+c)%2?'b2fonce':'b2clair']; },PLAT,u.s===1); },
 etat(e){ return `🔴 ${e.b.filter(v=>cote(v)===0).length} pions · 🔵 ${e.b.filter(v=>cote(v)===1).length} pions`; },
 regle:'Avance en diagonale. Saute par-dessus un pion adverse pour le prendre (obligatoire, et on enchaîne). Arrivé au bout, ton pion devient une dame 👑 qui va dans tous les sens.'});

/* ========== 3. Quatre pareils (on choisit la pièce de l'autre) ========== */
const QL=[[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15],[0,4,8,12],[1,5,9,13],[2,6,10,14],[3,7,11,15],[0,5,10,15],[3,6,9,12]];
const qGagne=b=>QL.some(l=>l.every(q=>b[q]>=0)&&(l.reduce((a,q)=>a&b[q],15)|(l.reduce((a,q)=>a&~b[q],15)&15)));
const qp=k=>`<b class="b2qp ${k&1?'qf':'qc'} ${k&2?'qs':''} ${k&4?'qk':''} ${k&8?'qt':''}"></b>`;
const qDanger=(b,p)=>b.some((x,q)=>{ if(x>=0) return false; const c=[...b]; c[q]=p; return qGagne(c); });
duel('b2quatre',{ico:'🧩',nom:'Quatre pareils',txt:'Duel : aligne 4 pièces semblables… choisies par l’autre',duree:40000,
 debut(e){ e.b=Array(16).fill(-1); e.dispo=[...Array(16).keys()]; e.pc=-1; e.et='donne'; e.w=null; },
 coups(e){ return e.et==='donne'?e.dispo.map(p=>({p})):e.b.map((x,q)=>x<0?{c:q}:null).filter(Boolean); },
 jouer(e,m){ if(m.p!==undefined){ e.pc=m.p; e.dispo=e.dispo.filter(x=>x!==m.p); e.et='pose'; return; }
  e.b[m.c]=e.pc; e.der=[m.c]; e.pc=-1; if(qGagne(e.b)) e.w=e.t; else if(e.b.every(x=>x>=0)) e.w=-1; else { e.et='donne'; e.rej=1; } },
 fini:e=>e.w,
 note(e,s){ if(e.et==='donne'&&e.t===s){ const sur=e.dispo.filter(p=>!qDanger(e.b,p)).length; return sur?sur*.3:-500; } return 0; },
 plateau(e,u){ const moiD=u.j&&e.et==='donne';
  return plat(e,u,16,4,q=>[e.b[q]>=0?qp(e.b[q]):'',''],'max-width:min(330px,42dvh)')
   +`<div class="carte centre">${e.pc>=0?`Pièce à poser :<div style="width:64px;margin:6px auto">${qp(e.pc)}</div>`:moiD?'<b>Choisis la pièce que l’autre devra poser :</b>':'L’autre choisit ta prochaine pièce…'}</div>`
   +gx(8,e.dispo.map(p=>bx(moiD&&u.ens.has('p='+p)?{p}:null,qp(p),moiD?'b2go':'','Pièce '+(p+1))),'max-width:460px'); },
 etat(e){ return e.et==='donne'?`${nom(e.d[e.t])} choisit la pièce que l’autre posera`:`${nom(e.d[e.t])} doit poser la pièce`; },
 icones:()=>['🟡','🟣'],
 regle:'Aligne 4 pièces qui ont un point commun : couleur, taille, forme ronde ou carrée, trou ou pas. Mais c’est l’adversaire qui choisit la pièce que tu poses… ne lui offre pas la victoire !'});

/* ========== 4. La vie en duel ========== */
function vieGen(b){ const n=Array(64).fill(0); for(let q=0;q<64;q++){ const v=vois(q,8,8,V8).filter(w=>b[w]), k=v.length; if(b[q]) n[q]=k===2||k===3?b[q]:0; else if(k===3) n[q]=v.filter(w=>b[w]===1).length>=2?1:2; } return n; }
duel('b2vie',{ico:'🦠',nom:'La vie en duel',txt:'Duel : pose une cellule, puis tout le plateau évolue',duree:35000,prof:1,bruit:.6,
 debut(e){ e.b=Array(64).fill(0); e.k=0; for(const q of [41,42,49,50,53,54,55]){ e.b[q]=1; e.b[63-q]=2; } },
 coups(e){ const l=[]; for(let q=0;q<64;q++) if(!e.b[q]) l.push({c:q}); return l; },
 jouer(e,m){ e.b[m.c]=e.t+1; e.der=[m.c]; e.b=vieGen(e.b); e.k++; },
 fini(e){ const a=compte(e.b,1), b=compte(e.b,2); if(!a&&!b) return -1; if(!a) return 1; if(!b) return 0; return e.k>=24?compare(a,b):null; },
 note(e,s){ const g=vieGen(e.b), m=s+1, o=2-s; return (compte(e.b,m)-compte(e.b,o))+.5*(compte(g,m)-compte(g,o)); },
 plateau(e,u){ return plat(e,u,64,8,q=>['',e.b[q]?'b2c'+(e.b[q]-1):''],'max-width:min(440px,58dvh);gap:3px'); },
 etat(e){ return `Tour ${Math.min(12,(e.k>>1)+1)} sur 12 · 🔴 ${compte(e.b,1)} · 🔵 ${compte(e.b,2)} cellules`; },
 regle:'Pose une cellule, puis tout évolue d’un coup : une cellule avec 2 ou 3 voisines survit, une case vide avec exactement 3 voisines fait naître une cellule (couleur de la majorité). Après 12 tours chacun, le plus nombreux gagne !'});

/* ========== 5. Territoire ========== */
const TX=7;
duel('b2terr',{ico:'🗺️',nom:'Territoire',txt:'Duel : grignote des cases, encercle celles de l’autre',duree:30000,passe:true,max:120,
 debut(e){ e.b=Array(49).fill(0); e.b[42]=1; e.b[6]=2; const c=melange([...Array(24).keys()].filter(q=>![5,6,13,12].includes(q))).slice(0,4); for(const q of c) e.b[q]=e.b[48-q]=3; },
 coups(e){ const v=e.t+1, l=[]; for(let q=0;q<49;q++) if(!e.b[q]&&vois(q,TX,TX).some(w=>e.b[w]===v)) l.push({c:q}); return l; },
 jouer(e,m){ const v=e.t+1, o=2-e.t; e.b[m.c]=v; e.der=[m.c]; for(const w of vois(m.c,TX,TX)) if(e.b[w]===o&&vois(w,TX,TX).filter(z=>e.b[z]===v).length>=3){ e.b[w]=v; e.der.push(w); } if(e.der.length>1) e.info='🔁 Case(s) retournée(s) !'; },
 departage:e=>compare(compte(e.b,1),compte(e.b,2)),
 note(e,s){ const x=copie(e); x.t=s; const m=this.coups(x).length; x.t=1-s; return (compte(e.b,s+1)-compte(e.b,2-s))*2+.15*(m-this.coups(x).length); },
 plateau(e,u){ return plat(e,u,49,7,q=>['',['','b2c0','b2c1','b2roc'][e.b[q]]],PLAT); },
 etat(e){ return `🔴 ${compte(e.b,1)} cases · 🔵 ${compte(e.b,2)} cases`; },
 regle:'Prends une case vide collée à ton territoire. Une case adverse touchée par 3 des tiennes passe chez toi ! Bloqué, tu passes ton tour. Quand plus personne ne peut jouer, le plus grand territoire gagne.'});

/* ========== 6. La course aux dés ========== */
const PISTE=18, ARR=PISTE+1, SURS=[6,12];
duel('b2course',{ico:'🎲',nom:'La course aux dés',txt:'Duel : 3 pions, un dé, et des retours à la maison',duree:25000,prof:1,bruit:.5,erreur:.08,
 debut(e){ e.p=[[0,0,0],[0,0,0]]; e.de=1; },
 avant(e){ e.de=1+hasard(6); },
 coups(e){ return [0,1,2].filter(i=>e.p[e.t][i]<ARR).map(p=>({p})); },
 jouer(e,m){ const t=e.t, n=Math.min(ARR,e.p[t][m.p]+e.de); e.p[t][m.p]=n; e.der=[]; e.dp=n;
  if(n<ARR&&!SURS.includes(n)) e.p[1-t]=e.p[1-t].map(x=>{ if(x===n){ e.info='💥 Un pion adverse retourne à la maison !'; return 0; } return x; });
  if(n===ARR&&!e.info) e.info='🏁 Un pion arrive au bout !';
  if(e.de===6&&e.p[t].some(x=>x<ARR)){ e.rej=1; e.info=(e.info?e.info+' ':'')+'Un 6 : on rejoue !'; } },
 fini(e){ return e.p[0].every(x=>x===ARR)?0:e.p[1].every(x=>x===ARR)?1:null; },
 note(e,s){ const S2=l=>l.reduce((a,x)=>a+x+(x===ARR?4:0),0); let n=S2(e.p[s])-S2(e.p[1-s]); for(const x of e.p[s]) if(x>0&&x<ARR&&!SURS.includes(x)&&e.p[1-s].some(y=>y<x&&x-y<=6)) n-=x*.25; return n; },
 plateau(e,u){ const cell=q=>{ const n=q+1, h=[0,1].map(t=>e.p[t].filter(x=>x===n).length?IC[t].repeat(e.p[t].filter(x=>x===n).length):'').join(''); return `<button disabled class="${SURS.includes(n)?'b2sur':''} ${e.dp===n?'der':''}"><small>${SURS.includes(n)?'⭐':n}</small><span class="b2piste">${h}</span></button>`; };
  const bout=t=>`${IC[t]} maison : ${e.p[t].filter(x=>x===0).length} · arrivés : ${e.p[t].filter(x=>x===ARR).length}`;
  return `<p class="centre">${bout(0)}<br>${bout(1)}</p>`+gx(6,[...Array(PISTE).keys()].map(cell),'max-width:480px')
   +(u.j?`<div class="choix">${[0,1,2].map(i=>{ const x=e.p[u.s][i]; return bx(u.ens.has('p='+i)?{p:i}:null,`Pion ${i+1} : ${x?'case '+x:'maison'} → ${Math.min(ARR,x+e.de)===ARR?'🏁':Math.min(ARR,x+e.de)}`,u.ens.has('p='+i)?'':'pale'); }).join('')}</div>`:''); },
 etat(e){ return S.p==='tour'?`<span style="font-size:2rem">${['','⚀','⚁','⚂','⚃','⚄','⚅'][e.de]}</span> ${nom(e.d[e.t])} a fait ${e.de}`:''; },
 regle:'Lance (c’est automatique) puis choisis quel pion avance. Tomber sur un pion adverse le renvoie à la maison, sauf sur les cases ⭐. Un 6 fait rejouer. Amène tes 3 pions au bout (case 19) !'});

/* ========== 7. Les sauteurs ========== */
const SX=6, MAI=[[30,31,32,24,25,18],[5,4,3,11,10,17]];
const sautDist=(q,t)=>{ const r=q/SX|0, c=q%SX; return t?(5-r)+c:r+(5-c); };
function sautsCoups(e){ const t=e.t, l=[];
 for(let q=0;q<36;q++){ if(e.b[q]!==t+1) continue; const b=[...e.b]; b[q]=0; const vu=new Set([q]), f=[q], d=new Set();
  for(const w of vois(q,SX,SX,V8)) if(!b[w]) d.add(w);
  while(f.length){ const p=f.pop(), r=p/SX|0, c=p%SX; for(const [y,x] of V8){ const r2=r+2*y, c2=c+2*x; if(!dans(r2,c2,SX)) continue; const m=(r+y)*SX+c+x, a=r2*SX+c2; if(b[m]&&!b[a]&&!vu.has(a)){ vu.add(a); d.add(a); f.push(a); } } }
  for(const a of d) l.push({f:q,t:a}); }
 return l; }
duel('b2sauts',{ico:'🦘',nom:'Les sauteurs',txt:'Duel : saute de pion en pion jusqu’au coin d’en face',duree:35000,prof:1,max:130,bruit:.7,
 debut(e){ e.b=Array(36).fill(0); MAI[0].forEach(q=>e.b[q]=1); MAI[1].forEach(q=>e.b[q]=2); },
 coups:sautsCoups,
 jouer(e,m){ e.b[m.t]=e.b[m.f]; e.b[m.f]=0; e.der=[m.f,m.t]; },
 fini(e){ for(const t of [e.t,1-e.t]) if(MAI[1-t].every(q=>e.b[q]===t+1)) return t; return null; },
 tot(e,t){ return e.b.reduce((n,v,q)=>v===t+1?n+sautDist(q,t):n,0); },
 departage(e){ return compare(this.tot(e,1),this.tot(e,0)); },
 note(e,s){ return (this.tot(e,1-s)-this.tot(e,s))+MAI[1-s].filter(q=>e.b[q]===s+1).length*.6; },
 plateau(e,u){ return plat(e,u,36,6,q=>[e.b[q]?pi(e.b[q]-1):'',MAI[0].includes(q)?'b2z0':MAI[1].includes(q)?'b2z1':''],PLAT,u.s===1); },
 etat(e){ return `Arrivés dans le camp d’en face : 🔴 ${MAI[1].filter(q=>e.b[q]===1).length}/6 · 🔵 ${MAI[0].filter(q=>e.b[q]===2).length}/6`; },
 regle:'Bouge d’une case (même en diagonale), ou saute par-dessus n’importe quel pion, autant de fois que tu peux en un seul coup. Le premier à installer ses 6 pions dans le coin d’en face gagne.'});

/* ========== 8. Le loup et les moutons ========== */
const LX=8;
duel('b2loup',{ico:'🐺',nom:'Le loup et les moutons',txt:'Duel : un loup rusé contre quatre moutons serrés',duree:30000,
 debut(e){ e.b=Array(64).fill(0); e.b[56]=1; for(const q of [1,3,5,7]) e.b[q]=2; },
 coups(e){ const l=[]; for(let q=0;q<64;q++){ if(e.b[q]!==e.t+1) continue; const r=q/LX|0, c=q%LX; for(const [y,x] of DG){ if(e.t===1&&y!==1) continue; if(dans(r+y,c+x,LX)&&!e.b[(r+y)*LX+c+x]) l.push({f:q,t:(r+y)*LX+c+x}); } } return l; },
 jouer(e,m){ e.b[m.t]=e.b[m.f]; e.b[m.f]=0; e.der=[m.f,m.t]; },
 fini(e){ const lp=e.b.indexOf(1), lr=lp/LX|0, mr=Math.min(...e.b.map((v,q)=>v===2?q/LX|0:9)); return lr===0||lr<mr?0:null; },
 note(e,s){ const x=copie(e); x.t=0; const mob=this.coups(x).length, lr=e.b.indexOf(1)/LX|0; const v=mob*1.5+(7-lr)*.6; return s===0?v:-v; },
 plateau(e,u){ return plat(e,u,64,8,q=>{ const v=e.b[q], r=q/LX|0, c=q%LX; return [['','🐺','🐑'][v],(r+c)%2?'b2fonce':'b2clair']; },'max-width:min(440px,58dvh);gap:2px;--ft:1.5rem',u.s===1); },
 icones:()=>['🐺','🐑'],
 etat(e,s){ return s===0?'Tu es le loup 🐺':s===1?'Tu es les moutons 🐑':''; },
 regle:'Le loup 🐺 avance ou recule en diagonale, les moutons 🐑 seulement en diagonale vers l’avant. Le loup gagne s’il passe derrière les moutons ; les moutons gagnent s’ils l’enferment.'});

/* ========== 9. Les aimants ========== */
const AX=6, A3=[]; for(let q=0;q<36;q++){ const r=q/AX|0, c=q%AX; for(const [y,x] of [[0,1],[1,0],[1,1],[1,-1]]) if(dans(r+2*y,c+2*x,AX)) A3.push([q,q+y*AX+x,q+2*(y*AX+x)]); }
const aLigne=(b,v)=>A3.some(l=>l.every(q=>b[q]===v));
duel('b2aimant',{ico:'🧲',nom:'Les aimants',txt:'Duel : chaque pion posé repousse ses voisins. Aligne 3 pions !',duree:30000,max:120,bruit:.8,
 debut(e){ e.b=Array(36).fill(0); e.w=null; },
 coups(e){ const l=[]; for(let q=0;q<36;q++) if(!e.b[q]) l.push({c:q}); return l; },
 jouer(e,m){ const b=e.b, r=m.c/AX|0, c=m.c%AX; let tombe=0; b[m.c]=e.t+1; e.der=[m.c];
  for(const [y,x] of V8){ if(!dans(r+y,c+x,AX)) continue; const w=(r+y)*AX+c+x; if(!b[w]) continue;
   if(!dans(r+2*y,c+2*x,AX)){ b[w]=0; tombe++; continue; } const z=(r+2*y)*AX+c+2*x; if(!b[z]){ b[z]=b[w]; b[w]=0; e.der.push(z); } }
  if(tombe) e.info=`🧲 ${tombe} pion(s) éjecté(s) du plateau !`;
  const moi=aLigne(b,e.t+1), lui=aLigne(b,2-e.t); e.w=moi?e.t:lui?1-e.t:b.every(Boolean)?-1:null; },
 fini:e=>e.w,
 note(e,s){ const m=s+1, o=2-s; let n=(compte(e.b,m)-compte(e.b,o))*.4; for(const l of A3){ const v=l.map(q=>e.b[q]); if(v.includes(0)){ if(v.filter(x=>x===m).length===2) n+=1; if(v.filter(x=>x===o).length===2) n-=1.3; } } return n; },
 plateau(e,u){ return plat(e,u,36,6,q=>[e.b[q]?pi(e.b[q]-1):'',''],PLAT); },
 etat(e){ return `🔴 ${compte(e.b,1)} pions · 🔵 ${compte(e.b,2)} pions sur le plateau`; },
 regle:'Pose un pion sur une case vide : il repousse d’une case tous les pions qui le touchent (même en diagonale), s’il y a de la place derrière. Poussé hors du plateau, un pion disparaît ! Le premier qui a 3 pions alignés gagne (si la poussée aligne ceux de l’autre, c’est lui qui gagne).'});

/* ========== 10. L'île qui s'effondre ========== */
const IX=6;
const ileMob=(e,t)=>vois(e.pos[t],IX,IX,V8).filter(q=>!e.b[q]&&q!==e.pos[1-t]).length;
duel('b2ile',{ico:'🏝️',nom:'L’île qui s’effondre',txt:'Duel : bouge, casse une case, et coince l’autre',duree:30000,lim:300,
 debut(e){ e.b=Array(36).fill(0); e.pos=[30,5]; e.et='va'; },
 coups(e){ if(e.et==='va') return vois(e.pos[e.t],IX,IX,V8).filter(q=>!e.b[q]&&q!==e.pos[1-e.t]).map(c=>({c}));
  const l=[]; for(let q=0;q<36;q++) if(!e.b[q]&&!e.pos.includes(q)) l.push({x:q}); return l; },
 jouer(e,m){ if(m.c!==undefined){ e.pos[e.t]=m.c; e.der=[m.c]; if(e.b.some((v,q)=>!v&&!e.pos.includes(q))){ e.et='casse'; e.rej=1; } return; } e.b[m.x]=1; e.der=[m.x]; e.et='va'; },
 bloque:e=>`🌊 ${nom(e.d[e.t])} est coincé et tombe à l’eau !`,
 note(e,s){ return ileMob(e,s)-1.6*ileMob(e,1-s); },
 plateau(e,u){ return plat(e,u,36,6,q=>[e.pos[0]===q?pi(0):e.pos[1]===q?pi(1):'',e.b[q]?'b2trou':'b2sable'],PLAT); },
 etat(e){ return S.p==='tour'?(e.et==='va'?`${nom(e.d[e.t])} déplace son pion`:`${nom(e.d[e.t])} choisit une case à faire s’effondrer`):''; },
 regle:'À ton tour : déplace ton pion d’une case (même en diagonale), puis fais s’effondrer une case libre de ton choix. Celui qui ne peut plus bouger tombe à l’eau et perd !'});

/* ========== 11. Dominos croisés ========== */
const DX=6;
const domOk=(b,t,q)=>{ const r=q/DX|0, c=q%DX; return t===0?r<DX-1&&!b[q]&&!b[q+DX]:c<DX-1&&!b[q]&&!b[q+1]; };
const domN=(b,t)=>{ let n=0; for(let q=0;q<36;q++) if(domOk(b,t,q)) n++; return n; };
duel('b2domino',{ico:'🁢',nom:'Dominos croisés',txt:'Duel : toi debout, l’autre couché. Le dernier qui pose gagne',duree:30000,
 debut(e){ e.b=Array(36).fill(0); },
 coups(e){ const l=[]; for(let q=0;q<36;q++) if(domOk(e.b,e.t,q)) l.push({c:q}); return l; },
 jouer(e,m){ const q2=m.c+(e.t?1:DX); e.b[m.c]=e.b[q2]=e.t+1; e.der=[m.c,q2]; },
 bloque:e=>`${nom(e.d[e.t])} n’a plus de place pour son domino !`,
 note(e,s){ return domN(e.b,s)-domN(e.b,1-s)*1.1; },
 plateau(e,u){ return plat(e,u,36,6,q=>['',e.b[q]?'b2c'+(e.b[q]-1):''],PLAT); },
 etat(e,s){ return s>=0?`Tes dominos sont ${s?'couchés ↔️ (touche la case de gauche)':'debout ↕️ (touche la case du haut)'}`:''; },
 regle:'🔴 pose ses dominos debout ↕️, 🔵 couchés ↔️. Chaque domino couvre 2 cases libres. Celui qui ne trouve plus de place pour poser a perdu !'});

/* ========== 12. La tenaille ========== */
const TN=6;
function tenCoups(e){ const l=[]; for(let q=0;q<36;q++){ if(e.b[q]!==e.t+1) continue; const r=q/TN|0, c=q%TN; for(const [y,x] of V4) for(let k=1;dans(r+y*k,c+x*k,TN)&&!e.b[(r+y*k)*TN+c+x*k];k++) l.push({f:q,t:(r+y*k)*TN+c+x*k}); } return l; }
duel('b2tenaille',{ico:'🗜️',nom:'La tenaille',txt:'Duel : glisse tes pions et coince ceux de l’autre',duree:35000,max:120,lim:3600,
 debut(e){ e.b=Array(36).fill(0); for(let c=0;c<TN;c++){ e.b[c]=2; e.b[30+c]=1; } },
 coups:tenCoups,
 jouer(e,m){ const v=e.t+1, o=2-e.t; e.b[m.t]=v; e.b[m.f]=0; e.der=[m.f,m.t]; const r=m.t/TN|0, c=m.t%TN; let n=0;
  for(const [y,x] of V4){ const l=[]; let k=1; while(dans(r+y*k,c+x*k,TN)&&e.b[(r+y*k)*TN+c+x*k]===o){ l.push((r+y*k)*TN+c+x*k); k++; } if(l.length&&dans(r+y*k,c+x*k,TN)&&e.b[(r+y*k)*TN+c+x*k]===v){ for(const q of l) e.b[q]=0; n+=l.length; } }
  if(n) e.info=`🗜️ ${n} pion(s) capturé(s) !`; },
 fini(e){ const a=compte(e.b,1), b=compte(e.b,2); return a<=1?1:b<=1?0:null; },
 departage:e=>compare(compte(e.b,1),compte(e.b,2)),
 note(e,s){ return (compte(e.b,s+1)-compte(e.b,2-s))*10; },
 plateau(e,u){ return plat(e,u,36,6,q=>[e.b[q]?pi(e.b[q]-1):'',''],PLAT,u.s===1); },
 etat(e){ return `🔴 ${compte(e.b,1)} pions · 🔵 ${compte(e.b,2)} pions`; },
 regle:'Tes pions glissent en ligne droite aussi loin que tu veux. Coince un ou plusieurs pions adverses entre deux des tiens pour les capturer. Laisse l’autre avec un seul pion pour gagner !'});

/* ========== 13. Le moulin ========== */
const MP=[0,2,4,14,24,22,20,10,6,7,8,13,18,17,16,11];
const MADJ=MP.map((_,i)=>{ const a=i<8?0:8, l=[a+(i-a+1)%8,a+(i-a+7)%8]; if(i%2) l.push(i<8?i+8:i-8); return l; });
const MILLS=[[0,1,2],[2,3,4],[4,5,6],[6,7,0],[8,9,10],[10,11,12],[12,13,14],[14,15,8]];
const enMoulin=(b,i)=>!!b[i]&&MILLS.some(m=>m.includes(i)&&m.every(j=>b[j]===b[i]));
const SVGM='<svg viewBox="0 0 5 5" aria-hidden="true"><g fill="none" stroke="var(--t,#ccc)" stroke-width=".06" opacity=".7"><rect x=".5" y=".5" width="4" height="4"/><rect x="1.5" y="1.5" width="2" height="2"/><path d="M2.5 .5V1.5M2.5 3.5V4.5M.5 2.5H1.5M3.5 2.5H4.5"/></g></svg>';
duel('b2moulin',{ico:'⚙️',nom:'Le petit moulin',txt:'Duel : fais des lignes de 3 et retire les pions de l’autre',duree:35000,max:140,
 debut(e){ e.b=Array(16).fill(0); e.main=[6,6]; e.et=''; },
 coups(e){ const t=e.t, v=t+1, b=e.b;
  if(e.et==='retire'){ const o=[...b.keys()].filter(i=>b[i]===2-t), l=o.filter(i=>!enMoulin(b,i)); return (l.length?l:o).map(x=>({x})); }
  if(e.main[t]>0) return [...b.keys()].filter(i=>!b[i]).map(c=>({c}));
  const l=[]; for(let i=0;i<16;i++) if(b[i]===v) for(const j of MADJ[i]) if(!b[j]) l.push({f:i,t:j}); return l; },
 jouer(e,m){ const t=e.t;
  if(m.x!==undefined){ e.b[m.x]=0; e.et=''; e.der=[m.x]; e.info='💥 Un pion retiré !'; return; }
  let d; if(m.c!==undefined){ d=m.c; e.b[d]=t+1; e.main[t]--; e.der=[d]; } else { d=m.t; e.b[d]=t+1; e.b[m.f]=0; e.der=[m.f,d]; }
  if(enMoulin(e.b,d)&&e.b.includes(2-t)){ e.et='retire'; e.rej=1; e.info='⚙️ Moulin ! Retire un pion adverse.'; } },
 tot:(e,t)=>compte(e.b,t+1)+e.main[t],
 fini(e){ if(e.et==='retire') return null; return this.tot(e,0)<3?1:this.tot(e,1)<3?0:null; },
 departage(e){ return compare(this.tot(e,0),this.tot(e,1)); },
 note(e,s){ let n=(this.tot(e,s)-this.tot(e,1-s))*10; for(const m of MILLS){ const v=m.map(i=>e.b[i]); if(v.filter(x=>x===s+1).length===2&&v.includes(0)) n+=1.2; if(v.filter(x=>x===2-s).length===2&&v.includes(0)) n-=1.5; } return n; },
 plateau(e,u){ return `<div class="b2mou">${SVGM}${gx(5,[...Array(25).keys()].map(q=>{ const i=MP.indexOf(q); if(i<0) return '<button disabled class="b2vide"></button>'; const a=u.clic(i), v=e.b[i];
   return bx(a,v?pi(v-1):'<i class="b2pt"></i>',(a?(a.s!==undefined&&a.s===e.sel?'sel':'b2go'):'')+(e.der.includes(i)?' der':''),'Point '+(i+1)); }),'')}</div>`; },
 etat(e){ return `En main : 🔴 ${e.main[0]} · 🔵 ${e.main[1]} · Sur le plateau : 🔴 ${compte(e.b,1)} · 🔵 ${compte(e.b,2)}`; },
 regle:'Pose d’abord tes 6 pions, puis fais-les glisser le long des traits. Trois pions alignés sur un côté = un moulin : tu retires un pion adverse. Moins de 3 pions, ou bloqué : perdu !'});

/* ========== 14. Glissade ========== */
const GX=5, CIB=12;
function glCoups(e){ const l=[]; for(let q=0;q<25;q++){ if(e.b[q]!==e.t+1) continue; const r=q/GX|0, c=q%GX; for(const [y,x] of V4){ let k=0; while(dans(r+y*(k+1),c+x*(k+1),GX)&&!e.b[(r+y*(k+1))*GX+c+x*(k+1)]) k++; if(k) l.push({f:q,t:(r+y*k)*GX+c+x*k}); } } return l; }
duel('b2glisse',{ico:'🧊',nom:'Glissade',txt:'Duel : sur la glace, arrête-toi pile sur la cible',duree:30000,max:100,
 debut(e){ e.b=Array(25).fill(0); for(const q of [20,22,24]) e.b[q]=1; for(const q of [0,2,4]) e.b[q]=2; },
 coups:glCoups,
 jouer(e,m){ e.b[m.t]=e.b[m.f]; e.b[m.f]=0; e.der=[m.f,m.t]; },
 fini(e){ return e.b[CIB]?e.b[CIB]-1:null; },
 note(e,s){ const x=copie(e); x.t=s; const a=glCoups(x).filter(m=>m.t===CIB).length; x.t=1-s; const b=glCoups(x).filter(m=>m.t===CIB).length; return a*2-b*3; },
 plateau(e,u){ return plat(e,u,25,5,q=>[e.b[q]?pi(e.b[q]-1):q===CIB?'🎯':'',q===CIB?'b2cible':'b2glace'],'max-width:min(400px,52dvh)',u.s===1); },
 regle:'Choisis un pion puis une direction : il glisse tout droit jusqu’à toucher le bord ou un autre pion. Le premier qui s’arrête pile sur la cible 🎯 gagne ! Sers-toi des pions comme butées.'});

/* ========== 15. Le carré de 15 ========== */
const L3=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
duel('b2quinze',{ico:'🔢',nom:'Le carré de 15',txt:'Duel : complète une ligne qui fait 15 pile',duree:40000,lim:6000,
 debut(e){ e.b=Array(9).fill(0); e.w=null; },
 coups(e){ const l=[]; for(let n=1;n<=9;n++){ if(e.b.includes(n)) continue; for(let c=0;c<9;c++) if(!e.b[c]) l.push({f:n,t:c}); } return l; },
 jouer(e,m){ e.b[m.t]=m.f; e.der=[m.t]; if(L3.some(l=>l.includes(m.t)&&l.every(q=>e.b[q])&&l.reduce((a,q)=>a+e.b[q],0)===15)) e.w=e.t; else if(e.b.every(Boolean)) e.w=-1; },
 fini:e=>e.w,
 plateau(e,u){ return gx(3,e.b.map((n,c)=>{ const a=u.j&&e.sel>0&&u.ens.has(K({f:e.sel,t:c}))?{f:e.sel,t:c}:null; return bx(a,n?`<b style="font-size:2rem">${n}</b>`:'',(a?'b2go':'')+(e.der.includes(c)?' der':''),'Case '+(c+1)); }),'max-width:min(300px,40dvh)')
   +`<p class="centre">${u.j?(e.sel>0?`Où poser le ${e.sel} ?`:'Choisis un chiffre :'):'Chiffres restants :'}</p>`
   +gx(9,[1,2,3,4,5,6,7,8,9].map(n=>bx(u.j&&!e.b.includes(n)?{s:n}:null,e.b.includes(n)?'·':n,e.sel===n?'sel':!e.b.includes(n)&&u.j?'b2go':'','Chiffre '+n)),'max-width:460px;--ft:1.3rem'); },
 icones:()=>['🟠','🟢'],
 regle:'Choisis un chiffre de 1 à 9 (chacun ne sert qu’une fois, pour les deux joueurs), puis une case. Celui qui complète une ligne de 3 (même en diagonale) qui fait exactement 15 gagne !'});

/* ========== 16. La tablette empoisonnée ========== */
const CR=5, CC=6;
duel('b2chomp',{ico:'🍫',nom:'La tablette empoisonnée',txt:'Duel : croque le chocolat, laisse le carré pourri à l’autre',duree:25000,erreur:.12,
 debut(e){ e.b=Array(CR*CC).fill(1); },
 coups(e){ const l=[]; for(let q=1;q<CR*CC;q++) if(e.b[q]) l.push({c:q}); return l; },
 jouer(e,m){ const r0=m.c/CC|0, c0=m.c%CC; e.der=[]; for(let q=0;q<CR*CC;q++) if((q/CC|0)>=r0&&q%CC>=c0) e.b[q]=0; e.info=`${nom(e.d[e.t])} a croqué !`; },
 bloque:e=>`☠️ ${nom(e.d[e.t])} doit manger le carré empoisonné !`,
 note(e,s){ const l=e.b.slice(1).filter(Boolean).length; return l?-l*.01:(1-e.t===s?-1e4:1e4); },
 plateau(e,u){ return plat(e,u,CR*CC,CC,q=>[q===0?'☠️':e.b[q]?'🟫':'',q===0?'b2poison':e.b[q]?'b2choco':'b2vide'],'max-width:min(440px,58dvh)'); },
 icones:()=>['🍫','🍬'],
 regle:'Croque un carré : tu manges aussi tout ce qui est à sa droite et en dessous. Touche un carré 🟫 pour croquer. Celui qui n’a plus que le carré empoisonné ☠️ à manger a perdu !'});

/* ========== 17. Marée de couleurs ========== */
const FC=['#e63946','#f4a261','#ffd60a','#2a9d5c','#2b7fff','#9b5de5'], FN=['Rouge','Orange','Jaune','Vert','Bleu','Violet'], FX=8;
function absorber(e,t){ let ch=true; const n=[]; for(let q=0;q<64;q++) if(e.o[q]===t) e.col[q]=e.cur[t];
 while(ch){ ch=false; for(let q=0;q<64;q++) if(e.o[q]===t) for(const w of vois(q,FX,FX)) if(e.o[w]<0&&e.col[w]===e.cur[t]){ e.o[w]=t; n.push(w); ch=true; } } return n; }
duel('b2maree',{ico:'🌊',nom:'Marée de couleurs',txt:'Duel : change de couleur et avale les cases voisines',duree:25000,max:80,
 debut(e){ e.col=Array.from({length:64},()=>hasard(6)); if(e.col[56]===e.col[7]) e.col[7]=(e.col[7]+1)%6; e.o=Array(64).fill(-1); e.o[56]=0; e.o[7]=1; e.cur=[e.col[56],e.col[7]]; absorber(e,0); absorber(e,1); },
 coups(e){ return [0,1,2,3,4,5].filter(c=>!e.cur.includes(c)).map(c=>({c})); },
 jouer(e,m){ e.cur[e.t]=m.c; const n=absorber(e,e.t); e.der=n; e.info=n.length?`+${n.length} case(s) avalée(s)`:'Rien de nouveau…'; },
 fini(e){ const a=compte(e.o,0), b=compte(e.o,1); return a>32?0:b>32?1:a+b===64?compare(a,b):null; },
 departage:e=>compare(compte(e.o,0),compte(e.o,1)),
 note(e,s){ return compte(e.o,s)-compte(e.o,1-s); },
 plateau(e,u){ return gx(8,e.col.map((c,q)=>`<button disabled style="background:${FC[c]}" class="${e.der.includes(q)?'der':''}" aria-label="${FN[c]}"><span class="b2fl">${e.o[q]===0?'◆':e.o[q]===1?'●':''}</span></button>`),'max-width:min(420px,52dvh);gap:2px')
   +`<div class="b2cols">${FC.map((x,c)=>bx(u.ens.has('c='+c)?{c}:null,'',e.cur.includes(c)?'pale':'',FN[c]).replace('<button','<button style="background:'+x+'"')).join('')}</div>`; },
 icones:()=>['◆','●'],
 etat(e){ return `◆ ${nom(e.d[0])} : ${compte(e.o,0)} cases · ● ${nom(e.d[1])} : ${compte(e.o,1)} cases`; },
 regle:'Choisis une couleur : toute ta zone (◆ en bas à gauche, ● en haut à droite) la prend et avale les cases voisines de cette couleur. Interdit de prendre ta couleur ou celle de l’autre. Plus de la moitié du plateau et c’est gagné !'});

/* ========== 18. Morpion puissance 9 ========== */
const l3=(b,v)=>L3.some(l=>l.every(q=>b[q]===v));
duel('b2ultime',{ico:'#️⃣',nom:'Morpion puissance 9',txt:'Duel : 9 morpions dans un grand, chaque coup envoie l’autre ailleurs',duree:35000,
 debut(e){ e.b=Array(81).fill(0); e.sb=Array(9).fill(0); e.vise=-1; },
 coups(e){ const B=e.vise>=0&&!e.sb[e.vise]?[e.vise]:[...Array(9).keys()].filter(i=>!e.sb[i]), l=[]; for(const i of B) for(let s=0;s<9;s++) if(!e.b[i*9+s]) l.push({c:i*9+s}); return l; },
 jouer(e,m){ const v=e.t+1, B=m.c/9|0, s=m.c%9; e.b[m.c]=v; e.der=[m.c]; const p=e.b.slice(B*9,B*9+9);
  if(l3(p,v)){ e.sb[B]=v; e.info=`${IC2[e.t]} remporte un petit morpion !`; } else if(p.every(Boolean)) e.sb[B]=3; e.vise=s; },
 fini(e){ if(l3(e.sb,1)) return 0; if(l3(e.sb,2)) return 1; if(e.sb.every(Boolean)) return compare(compte(e.sb,1),compte(e.sb,2)); return null; },
 note(e,s){ const m=s+1, o=2-s; let n=(compte(e.sb,m)-compte(e.sb,o))*12;
  for(const l of L3){ const v=l.map(q=>e.sb[q]); if(v.filter(x=>x===m).length===2&&v.includes(0)) n+=6; if(v.filter(x=>x===o).length===2&&v.includes(0)) n-=7; }
  for(let B=0;B<9;B++){ if(e.sb[B]) continue; const p=e.b.slice(B*9,B*9+9); for(const l of L3){ const v=l.map(q=>p[q]); if(v.filter(x=>x===m).length===2&&v.includes(0)) n+=.8; if(v.filter(x=>x===o).length===2&&v.includes(0)) n-=.9; } }
  if(e.vise<0||e.sb[e.vise]) n+=(e.t===s?1:-1)*2; return n; },
 plateau(e,u){ const libre=e.vise<0||e.sb[e.vise];
  return `<div class="b2ult">${[...Array(9).keys()].map(B=>`<div class="b2sb ${S.p==='tour'&&!e.sb[B]&&(libre||e.vise===B)?'b2act':''}">${[...Array(9).keys()].map(s=>{ const q=B*9+s, a=u.clic(q); return bx(a,['','❌','⭕'][e.b[q]],(a?'b2go':'')+(e.der.includes(q)?' der':''),`Grand carré ${B+1}, case ${s+1}`); }).join('')}${e.sb[B]?`<div class="b2gr">${['','❌','⭕','➖'][e.sb[B]]}</div>`:''}</div>`).join('')}</div>`; },
 icones:()=>IC2,
 regle:'Tu joues dans le grand carré surligné. La case choisie dans le petit morpion envoie l’autre dans le grand carré à la même place (s’il est fini, il joue où il veut). Gagne 3 petits morpions alignés !'});

/* ========== 19. Les empileurs ========== */
const PX=5, dessus=st=>st.length?st[st.length-1]:-1;
function pilesCoups(e){ const l=[]; for(let q=0;q<25;q++){ if(dessus(e.b[q])!==e.t) continue; for(const w of vois(q,PX,PX)) if(e.b[w].length) l.push({f:q,t:w}); } return l; }
const piles=(e,t)=>e.b.filter(st=>dessus(st)===t).length;
duel('b2piles',{ico:'🥞',nom:'Les empileurs',txt:'Duel : empile tes pions sur les piles voisines',duree:30000,passe:true,
 debut(e){ e.b=Array.from({length:25},(_,q)=>q===12?[]:[((q/PX|0)+q%PX)%2]); },
 coups:pilesCoups,
 jouer(e,m){ const st=[...e.b[m.t],...e.b[m.f]]; e.b[m.f]=[]; e.der=[m.f,m.t]; const n=st.length-5; if(n>0){ st.splice(0,n); e.info=`${n} pion(s) tombe(nt) du bas de la pile !`; } e.b[m.t]=st; },
 departage(e){ const a=piles(e,0), b=piles(e,1); if(a!==b) return a>b?0:1; const h=t=>e.b.filter(st=>dessus(st)===t).reduce((n,st)=>n+st.length,0); return compare(h(0),h(1)); },
 note(e,s){ const x=copie(e); x.t=s; const a=pilesCoups(x).length; x.t=1-s; const b=pilesCoups(x).length; return (piles(e,s)-piles(e,1-s))*3+.2*(a-b); },
 plateau(e,u){ return plat(e,u,25,5,q=>[e.b[q].length?`<span class="b2pile">${e.b[q].map(x=>`<i class="j${+x}"></i>`).join('')}</span><small>${e.b[q].length}</small>`:'',e.b[q].length?'':'b2vide'],'max-width:min(400px,52dvh)'); },
 etat(e){ return `Piles dominées : 🔴 ${piles(e,0)} · 🔵 ${piles(e,1)}`; },
 regle:'Prends une pile dont le pion du dessus est à toi et pose-la sur une pile voisine (jamais sur une case vide). Une pile ne dépasse pas 5 : le surplus du bas tombe. Quand plus personne ne peut jouer, celui qui a le dessus sur le plus de piles gagne !'});

/* ========== 20. Les chiffres guerriers ========== */
const WX=5, wc=v=>v?(v>10?1:0):-1, wn=v=>v%10;
const gPeut=(a,b)=>wn(a)>=wn(b)||wn(a)===1&&wn(b)===5;
duel('b2guerriers',{ico:'⚔️',nom:'Les chiffres guerriers',txt:'Duel : le plus fort mange le plus faible… sauf le 1 contre le 5',duree:30000,max:100,
 debut(e){ e.b=Array(25).fill(0); [2,4,5,3,1].forEach((n,c)=>{ e.b[20+c]=n; e.b[4-c]=10+n; }); },
 coups(e){ const l=[]; for(let q=0;q<25;q++){ const v=e.b[q]; if(wc(v)!==e.t) continue; for(const w of vois(q,WX,WX)){ const x=e.b[w]; if(!x||wc(x)!==e.t&&gPeut(v,x)) l.push({f:q,t:w}); } } return l; },
 jouer(e,m){ const v=e.b[m.f], x=e.b[m.t]; e.der=[m.f,m.t]; e.b[m.f]=0;
  if(!x) e.b[m.t]=v; else if(wn(v)===wn(x)){ e.b[m.t]=0; e.info=`💥 Deux ${wn(v)} s’affrontent : les deux tombent !`; } else { e.b[m.t]=v; e.info=`⚔️ Le ${wn(v)} bat le ${wn(x)} !`; } },
 fini(e){ for(const t of [e.t,1-e.t]){ const fond=t?[20,21,22,23,24]:[0,1,2,3,4]; if(fond.some(q=>wc(e.b[q])===t)) return t; } const a=e.b.some(v=>wc(v)===0), b=e.b.some(v=>wc(v)===1); return !a?1:!b?0:null; },
 force:(e,t)=>e.b.reduce((n,v)=>wc(v)===t?n+wn(v)+(wn(v)===1?2:0):n,0),
 departage(e){ return compare(this.force(e,0),this.force(e,1)); },
 note(e,s){ let n=(this.force(e,s)-this.force(e,1-s))*3; e.b.forEach((v,q)=>{ if(!v) return; const r=q/WX|0, av=wc(v)?r:4-r; n+=(wc(v)===s?1:-1)*av*.7; }); return n; },
 plateau(e,u){ return plat(e,u,25,5,q=>[e.b[q]?`<i class="b2nb j${wc(e.b[q])}">${wn(e.b[q])}</i>`:'',(q<5?'b2z1':q>=20?'b2z0':'')],'max-width:min(400px,52dvh)',u.s===1); },
 regle:'Déplace un de tes chiffres d’une case (haut, bas, gauche ou droite, pas en diagonale). Tu peux attaquer un voisin adverse plus faible ou égal (égalité : les deux tombent). Le 1 est le seul à battre le 5 ! Atteins la dernière ligne adverse, ou élimine tout le monde, pour gagner.'});

Object.assign(JEUX,JX); Object.assign(CERVEAU,CX);
})();
