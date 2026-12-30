'use strict';
// Lot 13 : 20 jeux de cartes. Tout est enfermé ici : seuls JEUX et CERVEAU sont complétés.
// Une carte = 0 à 51 (voir jeux6.js) : coul(c) = enseigne, val(c) = 0 (as) … 12 (roi).
(()=>{
/* ---------- Petits outils ---------- */
const A=o=>`data-a='${JSON.stringify(o)}'`;
const ici=i=>!!S.j[i]&&!S.j[i].abs;
const fait=(l,r)=>l.every(i=>r[i]!==undefined||!ici(i));
const DT=(p,ms=20000)=>ici(p)?ms:1500;
const pts=c=>val(c)+1, haut=c=>val(c)?val(c)+1:14, noir=c=>coul(c)===0||coul(c)===3, hv=v=>v?v+1:14;
const NV=['as','2','3','4','5','6','7','8','9','10','valet','dame','roi'];
const LE=['l’as','le 2','le 3','le 4','le 5','le 6','le 7','le 8','le 9','le 10','le valet','la dame','le roi'];
const DE=['d’as','de 2','de 3','de 4','de 5','de 6','de 7','de 8','de 9','de 10','de valets','de dames','de rois'];
const NP=['as','2','3','4','5','6','7','8','9','10','valets','dames','rois'];
const NVA=['un as','un 2','un 3','un 4','un 5','un 6','un 7','un 8','un 9','un 10','un valet','une dame','un roi'];
const petite=c=>`<b style="color:${noir(c)?'inherit':'#ff7a90'}">${VALEURS[val(c)]}${ENSEIGNES[coul(c)]}\uFE0E</b>`;
const placeP=k=>Math.max(10,100-25*k);
const sel=k=>loc[k]?.p===S.pas?loc[k]:loc[k]={p:S.pas,l:[],m:''};
const bascule=(s,c,max=13)=>{ const k=s.l.indexOf(c); if(k>=0) s.l.splice(k,1); else if(s.l.length<max) s.l.push(c); s.m=''; };
const uniq=(l,dans)=>Array.isArray(l)&&l.length>0&&l.length<=13&&new Set(l).size===l.length&&l.every(c=>dans.includes(c));
const spect='<p class="centre">Tu joueras à la prochaine partie.</p>';
const advs=(e,f,t)=>`<div class="advs">${e.o.map(i=>`<span class="jo ${i===t?'moi':''}">${nom(i)} ${f(i)}</span>`).join('')}</div>`;
const gagnantP=(e,l)=>{ let w=l[0]; for(const x of l){ const ta=coul(x[1])===e.at, wa=coul(w[1])===e.at; if(ta&&!wa||coul(x[1])===coul(w[1])&&haut(x[1])>haut(w[1])) w=x; } return w; };
const pen=l=>l.filter(c=>coul(c)===1).length+(l.includes(11)?7:0);
const GAINS=[10,25,50,120];
const SIG=['🐭 petite (1 à 3)','🐱 moyenne (4 à 7)','🐘 grosse (8 à 10)'], sigDe=c=>pts(c)<=3?0:pts(c)<=7?1:2;
const PRED={r:(c,x)=>(noir(c)?0:1)===x,e:(c,x)=>coul(c)===x,f:(c,x)=>(val(c)>=10?1:0)===x,g:(c,x)=>pts(c)>x,l:(c,x)=>pts(c)<x,p:(c,x)=>pts(c)%2===x,n:(c,x)=>val(c)!==x,v:(c,x)=>val(c)===x};
const dirI=([t,x])=>({r:x?'Elle est rouge (cœur ou carreau)':'Elle est noire (pique ou trèfle)',e:`Son enseigne : ${ENSEIGNES[x]}\uFE0E ${NOMS_C[x]}`,f:x?'C’est une figure (valet, dame ou roi)':'Ce n’est pas une figure',g:`Sa valeur est plus grande que ${x}`,l:`Sa valeur est plus petite que ${x}`,p:x?'Sa valeur est impaire':'Sa valeur est paire',n:`Ce n’est pas ${NVA[x]}`,v:`C’est ${NVA[x]}`})[t];

/* ---------- Les familles farfelues : 12 familles de 4 ---------- */
const FAM=[
 ['Les pirates de baignoire','🛁',['Capitaine Canard','Mousse Savon','Perroquet Shampoing','Coffre Éponge'],['🦆','🧼','🦜','🧽']],
 ['Les cuistots ratés','🍳',['Chef Cramé','Commis Grumeau','Plongeur Graisseux','Serveur Gaffeur'],['🔥','🥣','🍽️','🍝']],
 ['Les monstres du placard','👹',['Ogre Chaussette','Fantôme Cintre','Troll Pantoufle','Goule Poussière'],['🧦','👻','🥿','🌫️']],
 ['Les sportifs du canapé','🛋️',['Champion Zapette','Coach Chips','Arbitre Sieste','Supporter Coussin'],['📺','🥔','😴','🛋️']],
 ['Les astronautes perdus','🚀',['Commandante Lune','Pilote Comète','Mécano Météore','Stagiaire Satellite'],['🌙','☄️','🪨','🛰️']],
 ['Les sorciers du dimanche','🧙',['Mage Brocoli','Fée Tartine','Druide Gazon','Apprenti Boum'],['🥦','🍞','🌱','💥']],
 ['Les rois de la fête','🎉',['DJ Volume','Reine du Disco','Roi du Karaoké','Dormeur du Canapé'],['🔊','🪩','🎤','💤']],
 ['Les détectives du quartier','🔎',['Inspectrice Loupe','Agent Moustache','Chien Pisteur','Voisine Curieuse'],['🔍','🥸','🐕','👀']],
 ['La ferme qui fait du rock','🎸',['Vache Batteuse','Cochon Chanteur','Poule Guitariste','Mouton Bassiste'],['🐮','🐷','🐔','🐑']],
 ['Les dinos du bureau','🦖',['Directeur Rex','Secrétaire Tricératops','Stagiaire Raptor','Comptable Diplodocus'],['🦖','📎','☕','🧮']],
 ['Les vampires végétariens','🧛',['Comte Carotte','Baronne Myrtille','Vicomte Salade','Marquise Tomate'],['🥕','🫐','🥬','🍅']],
 ['Les chevaliers de la récré','🛡️',['Sire Toboggan','Dame Marelle','Écuyer Billes','Gardien du Ballon'],['🎢','👧','🔮','⚽']]
];

/* ---------- Moteur de plis (Pas de cœur ! et Le contrat) ---------- */
const PLI=o=>({ico:o.ico,nom:o.nom,txt:o.txt,long:1,
 init(e){ e.o=melange(actifs()); e.i=0; e.s={}; for(const i of e.o) e.s[i]=0; e.dep=0; this.manche(e); },
 manche(e){ const n=e.o.length, k=o.cartes(n), p=paquetCartes(); e.k=k; e.m={}; e.pl={}; e.pc={}; e.an={}; e.r={};
  e.o.forEach((i,j)=>{ e.m[i]=p.slice(j*k,(j+1)*k); e.pl[i]=0; e.pc[i]=[]; }); e.at=o.atout?hasard(4):-1; e.pli=[]; e.t=e.dep%n; e.dep++;
  if(o.annonce) phase('annonce',20000); else this.joue(e); },
 joue(e){ phase('tour',DT(e.o[e.t])); },
 legal(e,p){ const m=e.m[p]||[]; if(!e.pli.length) return [...m]; const s=coul(e.pli[0][1]), l=m.filter(c=>coul(c)===s); return l.length?l:[...m]; },
 ia(e,p,l){ return o.joue(e,p,l); }, annonceIA(e,i){ return o.annonce?o.annonce(e,i):0; },
 action(e,p,a){
  if(S.p==='annonce'){ if(o.annonce&&e.m[p]&&e.r[p]===undefined&&Number.isInteger(a.n)&&a.n>=0&&a.n<=e.k){ e.r[p]=a.n; if(fait(e.o,e.r)) this.finAnnonce(e); } return; }
  if(S.p==='tour'&&p===e.o[e.t]&&this.legal(e,p).includes(a.c)) this.pose(e,a.c); },
 finAnnonce(e){ for(const i of e.o) e.an[i]=e.r[i]??o.annonce(e,i); this.joue(e); },
 pose(e,c){ const p=e.o[e.t]; e.m[p]=e.m[p].filter(x=>x!==c); e.pli.push([p,c]); if(e.pli.length<e.o.length){ e.t=(e.t+1)%e.o.length; return this.joue(e); }
  const w=gagnantP(e,e.pli); e.gw=w[0]; e.pl[w[0]]++; e.pc[w[0]].push(...e.pli.map(x=>x[1])); phase('pli',2600); },
 fin(e){ if(S.p==='annonce') return this.finAnnonce(e);
  if(S.p==='tour'){ const p=e.o[e.t]; return this.pose(e,o.joue(e,p,this.legal(e,p))); }
  if(S.p==='pli'){ e.pli=[]; e.t=e.o.indexOf(e.gw); if(e.m[e.o[0]].length) return this.joue(e); e.bil=o.score(e); for(const i of e.o) e.s[i]+=e.bil[i]; return phase('manche',6500); }
  if(++e.i<o.manches) return this.manche(e); for(const i of e.o) gagner(i,e.s[i]); terminer(); },
 vue(e){ const m=e.m[moi], t=e.o[e.t], at=e.at>=0?` · atout <b class="ens" style="font-size:1.3rem">${ENSEIGNES[e.at]}\uFE0E</b> ${NOMS_C[e.at]}`:'';
  const h=`<p class="centre">Manche ${e.i+1} sur ${o.manches}${at}</p>${advs(e,i=>o.etat(e,i),S.p==='tour'?t:null)}`;
  if(S.p==='manche') return {a:h,b:`<div class="carte"><h2>Fin de la manche</h2>${e.o.map(i=>rang(nom(i),o.dire(e,i)+' · total '+e.s[i])).join('')}</div>`};
  const main=l=>m?mainC(trier(m).map(c=>{ const ok=l.includes(c); return carte(c,ok?A({c}):'',ok?'ok':''); }).join('')):spect;
  if(S.p==='annonce') return {a:h,b:`<h2 class="centre">Combien de plis vas-tu remporter ?</h2>${!m?'':e.r[moi]!==undefined?`<p class="centre">Tu as annoncé ${+e.r[moi]}. On attend les autres…</p>`:`<div class="choix" style="grid-template-columns:repeat(${Math.min(6,e.k+1)},1fr)">${[...Array(e.k+1).keys()].map(n=>`<button ${A({n})}>${n}</button>`).join('')}</div>`}`,d:main([]),f:o.aide};
  const tapis=`<div class="tapis">${e.pli.length?e.pli.map(([p,c])=>`<div>${carte(c,'',S.p==='pli'&&p===e.gw?'gagne':'')}<small>${nom(p)}</small></div>`).join(''):`<p>Tapis vide : ${nom(t)} ouvre le pli.</p>`}</div>`;
  return {a:h,b:tapis+`<h2 class="centre">${S.p==='pli'?nom(e.gw)+' remporte le pli !':t===moi?'À toi de jouer !':'Au tour de '+nom(t)}</h2>`,d:main(S.p==='tour'&&t===moi?this.legal(e,moi):[]),f:o.aide}; }});

Object.assign(JEUX,{
/* 1. Le pouilleux : on pioche chez son voisin, les paires partent, le valet de pique reste seul */
 b3pouilleux:{ico:'🐒',nom:'Le pouilleux',txt:'Pioche chez ton voisin, fais des paires et refile le valet de pique',
  paire:(a,b)=>val(a)===val(b)&&noir(a)===noir(b),
  nettoie(m){ const r=[]; for(const c of m){ const k=r.findIndex(x=>this.paire(x,c)); if(k>=0) r.splice(k,1); else r.push(c); } return melange(r); },
  init(e){ e.o=melange(actifs()); const n=e.o.length, k=Math.min(13,n*2+2), vs=[10,...melange([0,1,2,3,4,5,6,7,8,9,11,12]).slice(0,k-1)], p=[];
   for(const v of vs) for(let s=0;s<4;s++) if(v!==10||s!==3) p.push(s*13+v);
   e.m={}; for(const i of e.o) e.m[i]=[]; melange(p).forEach((c,j)=>e.m[e.o[j%n]].push(c)); for(const i of e.o) e.m[i]=this.nettoie(e.m[i]);
   e.sortis=[]; e.t=0; e.n=0; e.x='Les paires de départ sont déjà jetées.'; e.vu=null; if(!this.verif(e)) this.tour(e); },
  apres(e,t){ for(let k=1;k<=e.o.length;k++){ const u=(t+k)%e.o.length; if(e.m[e.o[u]].length) return u; } return t; },
  verif(e){ for(const i of e.o) if(!e.m[i].length&&!e.sortis.includes(i)) e.sortis.push(i); if(e.o.filter(i=>e.m[i].length).length>1&&e.n<90) return false;
   e.pou=e.o.find(i=>e.m[i].includes(10))||null; e.cl=[...e.sortis,...e.o.filter(i=>!e.sortis.includes(i)&&i!==e.pou),...(e.pou?[e.pou]:[])];
   e.cl.forEach((i,k)=>gagner(i,i===e.pou?0:e.sortis.includes(i)?placeP(k):10)); phase('res',7000); return true; },
  tour(e){ if(!e.m[e.o[e.t]].length) e.t=this.apres(e,e.t); e.ci=this.apres(e,e.t); phase('tour',DT(e.o[e.t])); },
  tire(e,k){ const p=e.o[e.t], q=e.o[e.ci], c=e.m[q].splice(k,1)[0], j=e.m[p].findIndex(x=>this.paire(x,c)), np=S.j[p]?.n||'?', nq=S.j[q]?.n||'?';
   e.m[q]=melange(e.m[q]); e.vu={p,c};
   if(j>=0){ e.m[p].splice(j,1); e.x=`${np} pioche chez ${nq} et jette une paire ${DE[val(c)]} !`; } else { e.m[p]=melange([...e.m[p],c]); e.x=`${np} pioche chez ${nq}… pas de paire.`; }
   e.n++; if(!this.verif(e)){ e.t=this.apres(e,e.t); this.tour(e); } },
  action(e,p,a){ if(S.p!=='tour'||p!==e.o[e.t]||!Number.isInteger(a.k)||a.k<0||a.k>=e.m[e.o[e.ci]].length) return; this.tire(e,a.k); },
  fin(e){ if(S.p==='res') return terminer(); this.tire(e,hasard(e.m[e.o[e.ci]].length)); },
  vue(e){ const m=e.m[moi];
   if(S.p==='res') return {a:`<h2 class="centre">🐒 ${e.pou?nom(e.pou)+' garde le pouilleux !':'Le pouilleux s’est sauvé !'}</h2>`,b:e.cl.map((i,k)=>rang((k?'':'🏆 ')+nom(i),i===e.pou?'🐒 0':'+'+(e.sortis.includes(i)?placeP(k):10))).join('')};
   const t=e.o[e.t], q=e.o[e.ci], mt=t===moi;
   return {a:`<h2 class="centre">${mt?'À toi : pioche une carte chez '+nom(q):nom(t)+' pioche chez '+nom(q)}</h2>${advs(e,i=>'🃏 '+e.m[i].length+(e.sortis.includes(i)?' ✅':''),t)}`,
    b:mt?mainC(e.m[q].map((_,k)=>`<button class="cj dos" ${A({k})} aria-label="Carte ${k+1}">?</button>`).join('')):`<div class="tapis">${dos(e.m[q].length)}</div>`,
    c:`<p class="centre">${esc(e.x)}${e.vu?.p===moi?' Tu as pioché : '+petite(e.vu.c):''}</p>`,
    d:!m?spect:m.length?`<p class="centre">Ta main${m.includes(10)?' : 😱 tu as le pouilleux !':''}</p>${mainC(trier(m).map(c=>carte(c,'',c===10?'gagne':'')).join(''))}`:'<h2 class="centre">✅ Plus de cartes, tu es tranquille !</h2>',
    f:'<p class="aidec">Une paire = même valeur et même couleur (deux rouges ou deux noires). Le valet de pique n’a pas de jumeau : refile-le vite !</p>'}; }},

/* 2. Les familles farfelues : demande une carte précise à un joueur précis */
 b3familles:{ico:'👪',nom:'Les familles farfelues',txt:'Demande la bonne carte au bon joueur et complète tes familles',long:1,
  fam:c=>Math.floor(c/4),
  init(e){ e.o=melange(actifs()); const n=e.o.length; e.fs=melange([...FAM.keys()]).slice(0,Math.min(FAM.length,n+5)); const p=melange(e.fs.flatMap(f=>[0,1,2,3].map(k=>f*4+k))), h=n<=4?6:4;
   e.m={}; e.fa={}; e.o.forEach((i,j)=>{ e.m[i]=p.slice(j*h,(j+1)*h); e.fa[i]=[]; }); e.pi=p.slice(n*h); e.lg=[]; e.n=0; e.x=''; for(const i of e.o) this.range(e,i); this.debut(e,0); },
  range(e,p){ for(const f of new Set(e.m[p].map(c=>this.fam(c)))) if(e.m[p].filter(c=>this.fam(c)===f).length===4){ e.m[p]=e.m[p].filter(c=>this.fam(c)!==f); e.fa[p].push(f); gagner(p,40); e.x=`${S.j[p]?.n||'?'} complète ${FAM[f][0].toLowerCase()} ! 🎉`; } },
  debut(e,t){ if(e.n<70) for(let k=0;k<e.o.length;k++){ const u=(t+k)%e.o.length, p=e.o[u]; if(!e.m[p].length&&e.pi.length){ e.m[p].push(e.pi.pop()); this.range(e,p); }
    if(e.m[p].length&&e.o.some(q=>q!==p&&e.m[q].length)){ e.t=u; return phase('tour',DT(p)); } }
   this.gagne(e); },
  gagne(e){ const mx=Math.max(...e.o.map(i=>e.fa[i].length)); if(mx>0) for(const i of e.o) if(e.fa[i].length===mx) gagner(i,40); e.mx=mx; phase('res',7000); },
  valide(e,p,q,c){ return e.o.includes(q)&&q!==p&&e.m[q].length>0&&Number.isInteger(c)&&e.fs.includes(this.fam(c))&&!e.m[p].includes(c)&&e.m[p].some(x=>this.fam(x)===this.fam(c)); },
  options(e,p){ const l=[]; for(const q of e.o) if(q!==p&&e.m[q].length) for(const f of new Set(e.m[p].map(c=>this.fam(c)))) for(let k=0;k<4;k++) if(!e.m[p].includes(f*4+k)) l.push([q,f*4+k]); return l; },
  demande(e,p,q,c){ e.n++; e.x=''; const ok=e.m[q].includes(c); let re=ok;
   if(ok){ e.m[q]=e.m[q].filter(x=>x!==c); e.m[p].push(c); } else if(e.pi.length){ const d=e.pi.pop(); e.m[p].push(d); if(d===c) re=true; }
   e.lg=[...e.lg,[p,q,c,ok?1:re?2:0]].slice(-5); this.range(e,p); this.debut(e,re?e.t:(e.t+1)%e.o.length); },
  action(e,p,a){ if(S.p==='tour'&&p===e.o[e.t]&&this.valide(e,p,a.q,a.c)) this.demande(e,p,a.q,a.c); },
  fin(e){ if(S.p==='res') return terminer(); const p=e.o[e.t], l=this.options(e,p); if(!l.length) return this.debut(e,(e.t+1)%e.o.length); const [q,c]=auPif(l); this.demande(e,p,q,c); },
  local(x){ loc.b3f={p:S.pas,q:x}; rendre(); },
  vue(e){ const m=e.m[moi], t=e.o[e.t], mt=S.p==='tour'&&t===moi;
   if(S.p==='res') return {a:`<h2 class="centre">Fin de la partie ! ${e.mx?'':'Aucune famille complète 😅'}</h2>`,b:e.o.map(i=>rang(nom(i),'👪 '+e.fa[i].length+(e.mx&&e.fa[i].length===e.mx?' 🏆':''))).join('')};
   const lg=e.lg.map(([p,q,c,r])=>`<p>${nom(p)} demande à ${nom(q)} : ${FAM[this.fam(c)][3][c%4]} ${FAM[this.fam(c)][2][c%4]} → ${r===1?'✅ donné !':r===2?'🎣 bonne pioche !':'🎣 pioche…'}</p>`).reverse().join('');
   const cibles=e.o.filter(q=>q!==moi&&e.m[q].length), choisi=loc.b3f?.p===S.pas?loc.b3f.q:null, q=cibles.includes(choisi)?choisi:cibles[0];
   const fams=m?[...new Set(m.map(c=>this.fam(c)))].sort((a,b)=>a-b):[];
   const bloc=fams.map(f=>{ const F=FAM[f]; return `<div class="carte" style="padding:10px;margin-bottom:8px"><b>${F[1]} ${F[0]}</b><div class="choix">${[0,1,2,3].map(k=>{ const c=f*4+k; return m.includes(c)?`<button disabled class="bon" style="min-height:48px;opacity:1">${F[3][k]} ${F[2][k]}</button>`:mt&&q?`<button ${A({q,c})} style="min-height:48px">❓ ${F[3][k]} ${F[2][k]}</button>`:`<button disabled style="min-height:48px;opacity:.4">${F[3][k]} ${F[2][k]}</button>`; }).join('')}</div></div>`; }).join('');
   return {a:`<h2 class="centre">${mt?'À toi : choisis à qui demander, puis la carte':'Au tour de '+nom(t)}</h2>${advs(e,i=>`🃏 ${e.m[i].length} · 👪 ${e.fa[i].length}`,S.p==='tour'?t:null)}`,
    b:mt?`<div class="choix">${cibles.map(i=>`<button data-x="${esc(i)}" class="${i===q?'sel':''}" style="min-height:48px">${nom(i)} (${e.m[i].length})</button>`).join('')}</div>`:'',
    c:`<p class="centre">${esc(e.x)} ${e.pi.length?'🎣 Pioche : '+e.pi.length:'Pioche vide'}</p>`,
    d:!m?spect:bloc||'<p class="centre">Main vide… tu pioches à ton tour.</p>',
    f:`<p class="aidec">À ton tour, demande à un joueur une carte qui manque à une de tes familles (tu dois déjà en avoir une). Il l’a ? Tu la prends et tu rejoues. Sinon tu pioches. Famille complète = +40, le plus de familles = +40.</p><div class="carte">${lg||'<p>Personne n’a encore rien demandé.</p>'}</div>`}; }},

/* 3. Flash de cartes : mémoire visuelle */
 b3flash:{ico:'📸',nom:'Flash de cartes',txt:'Les cartes s’affichent… puis se cachent. Tu te souviens ?',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const k=4+(e.i>>1), l=paquetCartes().slice(0,k), ty=hasard(3); e.l=l; e.r={}; e.w={};
   if(ty===0){ const j=hasard(k); e.q={t:`Où était ${LE[val(l[j])]} de ${NOMS_C[coul(l[j])]} ?`,n:k,b:j,pos:1}; }
   else if(ty===1){ const j=hasard(k), x=paquetCartes().find(c=>!l.includes(c)), o=melange([l[j],...melange(l.filter((_,y)=>y!==j)).slice(0,2),x]); e.q={t:`Quelle carte était en position ${j+1} ?`,o,n:4,b:o.indexOf(l[j])}; }
   else { const [t,f]=auPif([['Combien de cartes rouges ?',c=>!noir(c)],['Combien de figures (valet, dame, roi) ?',c=>val(c)>=10],['Combien de piques ?',c=>coul(c)===0],['Combien de cartes plus hautes que 7 ? (l’as compte 1)',c=>pts(c)>7]]), v=l.filter(f).length,
     o=[...Array(k+1).keys()].filter(x=>x!==v).sort((a,b)=>Math.abs(a-v)-Math.abs(b-v)||Math.random()-.5).slice(0,3).concat(v).sort((a,b)=>a-b); e.q={t,o,n:4,b:o.indexOf(v),nb:1}; }
   phase('voir',2600+k*650); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.q.n) return; e.r[p]=a.c; if(a.c===e.q.b){ e.w[p]=Math.round(40+60*Math.max(0,S.fin-Date.now())/12000); gagner(p,e.w[p]); } if(tous(e.r)) phase('rep',3500); },
  fin(e){ if(S.p==='voir') phase('q',12000); else if(S.p==='q') phase('rep',3500); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const h=`<p class="centre">Flash ${e.i+1} sur 6 · ${e.l.length} cartes</p>`;
   if(S.p==='voir') return {a:h,b:`<h2 class="centre">👀 Retiens bien !</h2><div class="tapis">${e.l.map((c,k)=>`<div>${carte(c)}<small>${k+1}</small></div>`).join('')}</div>`};
   const r=S.p==='rep', m=e.r[moi], q=e.q, bt=i=>{ const cl=r&&i===q.b?'gagne':m===i?'pri2':'', at=r||m!==undefined?'':A({c:i});
    if(q.pos) return r?carte(e.l[i],'',cl):`<button class="cj dos ${cl}" ${at||'disabled'}>${i+1}</button>`;
    if(!q.nb) return carte(q.o[i],at,cl);
    return `<button class="cj nb ${cl}" ${at||'disabled'}>${q.o[i]}</button>`; };
   return {a:h,b:`<h2 class="centre">${q.t}</h2>${mainC([...Array(q.n).keys()].map(bt).join(''))}`,
    d:r?(q.pos?'':`<div class="tapis petit">${e.l.map(c=>carte(c)).join('')}</div>`)+(S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+e.w[i]:'❌')).join('')||'<p class="centre">Personne n’a répondu !</p>'):m!==undefined?attente(e):''}; }},

/* 4. L'enchère à l'aveugle : mises secrètes en jetons */
 b3enchere:{ico:'🔨',nom:'L’enchère à l’aveugle',txt:'Une carte visible, une cachée : mise tes jetons en secret',
  init(e){ e.o=actifs(); e.j={}; e.s={}; for(const i of e.o){ e.j[i]=30; e.s[i]=[]; } e.i=0; e.pi=paquetCartes(); this.tour(e); },
  tour(e){ e.lot=[e.pi.pop(),e.pi.pop()]; e.r={}; e.w=null; phase('mise',20000); },
  action(e,p,a){ if(S.p!=='mise'||e.j[p]===undefined||e.r[p]!==undefined||!Number.isInteger(a.b)||a.b<0||a.b>e.j[p]) return; e.r[p]=a.b; if(fait(e.o,e.r)) this.res(e); },
  res(e){ for(const i of e.o) e.r[i]??=0; const mx=Math.max(...e.o.map(i=>e.r[i])), b=e.o.filter(i=>e.r[i]===mx); e.w=mx>0&&b.length===1?b[0]:null; if(e.w){ e.j[e.w]-=mx; e.s[e.w].push(...e.lot); } phase('res',5000); },
  total(e,i){ return e.s[i].reduce((s,c)=>s+pts(c),0)*4+e.j[i]*2; },
  fin(e){ if(S.p==='mise') return this.res(e); if(++e.i<6) return this.tour(e); for(const i of e.o) gagner(i,this.total(e,i)); terminer(); },
  vue(e){ const res=S.p==='res', m=e.j[moi];
   return {a:`<p class="centre">Lot ${e.i+1} sur 6 · valeur du lot = total des 2 cartes × 4 (as = 1 … roi = 13)</p><div class="tapis">${carte(e.lot[0])}${res?carte(e.lot[1],'','gagne'):dos()}</div>`,
    b:res?`<h2 class="centre">${e.w?`🔨 Adjugé à ${nom(e.w)} pour ${+e.r[e.w]} jeton(s) !`:'Égalité ou aucune mise : personne ne remporte le lot'}</h2>${e.o.map(i=>rang(nom(i),'mise '+(+e.r[i]))).join('')}`
     :m===undefined?spect:e.r[moi]!==undefined?`<h2 class="centre">Mise secrète : ${+e.r[moi]} jeton(s)</h2>`+attente(e):`<p class="centre">Tu as ${m} jeton(s). Combien tu mises ?</p>${gx(6,[...Array(m+1).keys()].map(n=>`<button ${A({b:n})} style="min-height:44px">${n}</button>`))}`,
    d:`<div class="carte">${e.o.map(i=>rang(nom(i)+(S.p==='mise'&&e.r[i]!==undefined?' ✅':''),`🪙 ${e.j[i]} · 🃏 ${e.s[i].length} · ≈ ${this.total(e,i)} pts`)).join('')}</div>`,
    f:'<p class="aidec">La plus grosse mise emporte le lot et paie sa mise. Égalité : personne ne gagne. À la fin, chaque jeton qui te reste vaut 2 points.</p>'}; }},

/* 5. La suite royale : la plus longue suite de même enseigne */
 b3suite:{ico:'🌈',nom:'La suite royale',txt:'Trouve la plus longue suite de la même enseigne, vite !',
  suite(l){ if(!Array.isArray(l)||l.length<2||new Set(l.map(coul)).size>1) return false; const ok=v=>v.every((x,i)=>x===v[0]+i), v=l.map(val).sort((a,b)=>a-b); return ok(v)||v[0]===0&&ok(v.map(x=>x||13).sort((a,b)=>a-b)); },
  meilleure(l){ let b=[]; for(let s=0;s<4;s++){ const h=new Set(l.filter(c=>coul(c)===s).map(val)); let r=[]; for(let v=0;v<=13;v++){ if(h.has(v%13)) r.push(s*13+v%13); else r=[]; if(r.length>b.length) b=[...r]; } } return b; },
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const s=hasard(4), L=3+hasard(3), a=hasard(14-L), base=[...Array(L).keys()].map(k=>s*13+a+k);
   e.l=melange([...base,...melange(paquetCartes().filter(c=>!base.includes(c))).slice(0,10-L)]); e.b=this.meilleure(e.l); e.r={}; e.w={}; phase('q',35000); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!uniq(a.c,e.l)||!this.suite(a.c)) return; const n=a.c.length; e.r[p]=a.c; e.w[p]=n*10+(n>=e.b.length?Math.round(40+60*Math.max(0,S.fin-Date.now())/35000):0); gagner(p,e.w[p]); if(tous(e.r)) phase('res',5000); },
  fin(e){ if(S.p==='q') phase('res',5000); else if(++e.i<4) this.tour(e); else terminer(); },
  local(x){ const s=sel('b3s'); if(x==='go'){ if(this.suite(s.l)) agir({c:s.l}); else s.m='Ce n’est pas une suite de même enseigne 🤔'; } else bascule(s,+x); rendre(); },
  vue(e){ const h=`<p class="centre">Main ${e.i+1} sur 4 · la plus longue possible : ${S.p==='res'?e.b.length:'?'} cartes</p>`;
   if(S.p==='res') return {a:h,b:`<div class="tapis">${e.l.map(c=>carte(c,'',e.b.includes(c)?'gagne':'')).join('')}</div>`,d:S.ordre.filter(i=>e.r[i]).map(i=>rang(nom(i),`${e.r[i].length} cartes · +${+e.w[i]}`)).join('')||'<p class="centre">Personne n’a trouvé !</p>'};
   if(e.r[moi]) return {a:h,b:`<h2 class="centre">✅ Suite de ${e.r[moi].length} cartes envoyée (+${+e.w[moi]})</h2>`,d:attente(e)};
   const s=sel('b3s');
   return {a:h,b:mainC(e.l.map(c=>carte(c,`data-x="${c}"`,s.l.includes(c)?'pri2':'ok')).join('')),
    d:`<p class="centre">${esc(s.m)||'Touche les cartes de ta suite : même enseigne, valeurs qui se suivent (l’as peut aller avant le 2 ou après le roi).'}</p><button class="pri large" data-x="go" ${s.l.length>1?'':'disabled'}>Valider ma suite (${s.l.length})</button>`}; }},

/* 6. Le précipice : on grimpe ensemble, une valeur en double et c'est la chute */
 b3precipice:{ico:'🧗',nom:'Le précipice',txt:'Grimpe carte après carte… mais une valeur en double et c’est la chute',
  init(e){ e.o=actifs(); e.b={}; for(const i of e.o) e.b[i]=0; e.i=0; this.manche(e); },
  manche(e){ e.pi=paquetCartes(); e.vu=[]; e.dans=e.o.filter(ici); e.pot={}; e.out={}; e.crash=0; for(const i of e.dans) e.pot[i]=0; this.carte(e); },
  carte(e){ const c=e.pi.pop(), dup=e.vu.some(x=>val(x)===val(c)); e.vu.push(c);
   if(dup){ e.crash=1; for(const i of e.dans){ e.out[i]=-1; e.pot[i]=0; } e.dans=[]; return phase('fin',4500); }
   for(const i of e.dans) e.pot[i]+=Math.min(10,pts(c)); e.r={}; phase('choix',10000); },
  risque(e){ const v=new Set(e.vu.map(val)); return e.pi.filter(c=>v.has(val(c))).length/Math.max(1,e.pi.length); },
  action(e,p,a){ if(S.p!=='choix'||!e.dans.includes(p)||e.r[p]!==undefined||![0,1].includes(a.c)) return; e.r[p]=a.c; if(fait(e.dans,e.r)) this.suite(e); },
  suite(e){ for(const i of e.dans) if(e.r[i]!==1){ e.b[i]+=e.pot[i]; e.out[i]=e.pot[i]; } e.dans=e.dans.filter(i=>e.r[i]===1); if(!e.dans.length) return phase('fin',4000); this.carte(e); },
  fin(e){ if(S.p==='choix') return this.suite(e); if(++e.i<3) return this.manche(e); for(const i of e.o) gagner(i,e.b[i]*2); terminer(); },
  vue(e){ const dans=e.dans.includes(moi), rq=Math.round(this.risque(e)*100);
   const h=`<p class="centre">Ascension ${e.i+1} sur 3 · une valeur déjà sortie = chute ! (figures = 10)</p><div class="tapis">${e.vu.map((c,k)=>carte(c,'',k===e.vu.length-1?'gagne':'')).join('')}</div>`;
   const tab=`<div class="carte">${e.o.map(i=>rang(nom(i)+(e.dans.includes(i)?' 🧗':e.out[i]===-1?' 💥':e.out[i]!==undefined?' 🏕️':''),`à l’abri ${e.b[i]}${e.dans.includes(i)?' · sac '+e.pot[i]:''}`)).join('')}</div>`;
   if(S.p==='fin') return {a:h,b:`<h2 class="centre">${e.crash?'💥 Doublon ! Ceux qui grimpaient encore perdent leur sac':'🏕️ Tout le monde est redescendu à temps'}</h2>`,d:tab};
   return {a:h,b:dans?`<h2 class="centre">Ton sac : ${e.pot[moi]} · risque de chute : ${rq} %</h2>${e.r[moi]!==undefined?`<p class="centre">${e.r[moi]?'Tu continues… 😬':'Tu redescends !'} On attend les autres.</p>`:`<div class="choix"><button class="pri" ${A({c:1})}>🧗 Je grimpe encore</button><button ${A({c:0})}>🏕️ Je redescends avec ${e.pot[moi]}</button></div>`}`
    :`<h2 class="centre">${e.out[moi]===-1?'💥 Tu es tombé…':e.out[moi]!==undefined?'🏕️ À l’abri avec '+e.out[moi]+' points':'Tu regardes d’en bas'} · risque actuel ${rq} %</h2>`,d:tab}; }},

/* 7. Les quatre portes : quatre paris de plus en plus fous, on peut encaisser à tout moment */
 b3portes:{ico:'🚪',nom:'Les quatre portes',txt:'Couleur, plus ou moins, dedans ou dehors, enseigne : jusqu’où iras-tu ?',
  init(e){ e.o=actifs(); e.s={}; for(const i of e.o) e.s[i]=0; e.i=0; this.manche(e); },
  manche(e){ e.l=paquetCartes().slice(0,4); e.k=0; e.en={}; e.pot={}; e.dit={}; for(const i of e.o) if(ici(i)){ e.en[i]=1; e.pot[i]=0; } this.porte(e); },
  porte(e){ e.r={}; phase('q',15000); },
  opts(k){ return [['🔴 Rouge','⚫ Noire'],['🔼 Plus haute','🔽 Plus basse'],['↔️ Entre les deux','↕️ À l’extérieur'],ENSEIGNES.map((s,i)=>s+'\uFE0E '+NOMS_C[i])][k]; },
  bon(e,k,c){ const x=e.l[k], v=pts(x), a=pts(e.l[0]), b=pts(e.l[1]);
   if(k===0) return c===(noir(x)?1:0); if(k===1) return v!==a&&(c===0)===(v>a); if(k===2){ const lo=Math.min(a,b), hi=Math.max(a,b); return c===0?v>lo&&v<hi:v<lo||v>hi; } return coul(x)===c; },
  reponse(e,k){ return this.opts(k).findIndex((_,c)=>this.bon(e,k,c)); },
  dans(e){ return e.o.filter(i=>e.en[i]===1); },
  action(e,p,a){ if(S.p!=='q'||e.en[p]!==1||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<(e.k?-1:0)||a.c>=this.opts(e.k).length) return; e.r[p]=a.c; if(fait(this.dans(e),e.r)) this.ouvre(e); },
  ouvre(e){ for(const i of this.dans(e)){ const c=e.r[i]??(e.k?-1:hasard(2)); e.r[i]=c;
    if(c===-1){ e.en[i]=2; e.s[i]+=e.pot[i]; e.dit[i]=`💰 encaisse ${e.pot[i]}`; }
    else if(this.bon(e,e.k,c)){ e.pot[i]=GAINS[e.k]; e.dit[i]=`✅ porte ${e.k+1} : ${e.pot[i]} en jeu`; if(e.k===3){ e.en[i]=2; e.s[i]+=e.pot[i]; e.dit[i]=`🏆 les 4 portes : +${e.pot[i]}`; } }
    else { e.en[i]=0; e.pot[i]=0; e.dit[i]=`❌ perdu à la porte ${e.k+1}`; } }
   phase('rev',3800); },
  fin(e){ if(S.p==='q') return this.ouvre(e); if(++e.k<4&&this.dans(e).length) return this.porte(e); if(++e.i<3) return this.manche(e); for(const i of e.o) gagner(i,e.s[i]); terminer(); },
  vue(e){ const n=S.p==='rev'?e.k+1:e.k, Q=['La carte 1 sera-t-elle rouge ou noire ?','La carte 2 sera-t-elle plus haute ou plus basse que la 1re ?','La carte 3 tombera-t-elle entre les deux premières ou à l’extérieur ?','Quelle sera l’enseigne de la carte 4 ?'][e.k];
   const h=`<p class="centre">Manche ${e.i+1} sur 3 · égalité = perdu · as = 1, roi = 13</p><div class="tapis">${e.l.map((c,k)=>`<div>${k<n?carte(c,'',S.p==='rev'&&k===e.k?'gagne':''):dos()}<small>Porte ${k+1} · ${GAINS[k]}</small></div>`).join('')}</div>`;
   const tab=`<div class="carte">${e.o.map(i=>rang(nom(i),`${e.dit[i]||(e.en[i]===1?'🚪 en route':'')} · total ${e.s[i]}`)).join('')}</div>`;
   if(S.p==='rev'){ const rr=this.reponse(e,e.k); return {a:h,b:`<h2 class="centre">Porte ${e.k+1} : ${rr<0?'égalité, perdu pour tous ceux qui ont parié !':this.opts(e.k)[rr]}</h2>`,d:tab}; }
   const dedans=e.en[moi]===1;
   return {a:h,b:`<h2 class="centre">${Q}</h2>${!dedans?`<p class="centre">${e.en[moi]===2?'💰 Tes points sont à l’abri.':e.en[moi]===0?'❌ Perdu pour cette manche…':'Tu regardes.'}</p>`:e.r[moi]!==undefined?'<p class="centre">Choix fait, on ouvre bientôt…</p>':`<div class="choix">${this.opts(e.k).map((t,c)=>`<button ${A({c})}>${t}</button>`).join('')}</div>${e.k?`<button class="large" ${A({c:-1})}>💰 J’encaisse mes ${e.pot[moi]} points</button>`:''}`}`,d:tab}; }},

/* 8. Pas de cœur ! : jeu de plis où l'on fuit les cœurs */
 b3sanscoeur:PLI({ico:'💔',nom:'Pas de cœur !',txt:'Jeu de plis : évite les cœurs et surtout la dame de pique',manches:2,cartes:n=>Math.min(8,Math.floor(52/n)),
  etat:(e,i)=>`${e.pl[i]} pli · 💔 ${pen(e.pc[i])}`,
  dire:(e,i)=>`💔 ${pen(e.pc[i])} → +${e.bil[i]}`,
  score(e){ const tot=e.o.reduce((s,i)=>s+pen(e.pc[i]),0), r={}; for(const i of e.o){ const p=pen(e.pc[i]); r[i]=tot>=8&&p===tot?80:Math.max(0,40-5*p); } if(e.o.some(i=>r[i]===80)) for(const i of e.o) if(r[i]!==80) r[i]=0; return r; },
  joue(e,p,l){ const d=c=>(coul(c)===1?1:0)+(c===11?7:0), up=(a,b)=>haut(a)-haut(b);
   if(!e.pli.length){ const s=l.filter(c=>!d(c)); return [...(s.length?s:l)].sort(up)[0]; }
   const s=coul(e.pli[0][1]), suit=l.filter(c=>coul(c)===s);
   if(suit.length){ const top=Math.max(...e.pli.filter(x=>coul(x[1])===s).map(x=>haut(x[1]))), sous=suit.filter(c=>haut(c)<top).sort(up);
    if(sous.length) return sous.at(-1); if(e.pli.length===e.o.length-1&&!e.pli.some(x=>d(x[1]))){ const z=suit.filter(c=>c!==11).sort(up); if(z.length) return z.at(-1); } return suit.sort(up)[0]; }
   if(l.includes(11)) return 11; const h=l.filter(c=>coul(c)===1).sort(up); return h.length?h.at(-1):[...l].sort(up).at(-1); },
  aide:'<p class="aidec">Suis l’enseigne demandée si tu peux. La plus forte carte de l’enseigne demandée prend le pli (l’as est le plus fort). Chaque cœur ramassé = 1 malus, la dame de pique = 7. Tout ramasser = grand chelem (80 points) !</p>'}),

/* 9. Le contrat : annonce ton nombre de plis et tiens-le */
 b3contrat:PLI({ico:'📜',nom:'Le contrat',txt:'Annonce ton nombre de plis… et tiens parole, ni plus ni moins',manches:3,atout:1,cartes:n=>Math.min(5,Math.floor(52/n)),
  annonce:(e,i)=>Math.min(e.k,e.m[i].filter(c=>coul(c)===e.at&&haut(c)>=10||haut(c)>=13).length),
  etat:(e,i)=>`${e.pl[i]}/${e.an[i]??'?'}`,
  dire:(e,i)=>`${e.pl[i]} pli(s) pour ${e.an[i]} annoncé(s) ${e.bil[i]?'✅ +'+e.bil[i]:'❌'}`,
  score(e){ const r={}; for(const i of e.o) r[i]=e.pl[i]===e.an[i]?20+10*e.pl[i]:0; return r; },
  joue(e,p,l){ const up=(a,b)=>haut(a)-haut(b)+(coul(a)===e.at?20:0)-(coul(b)===e.at?20:0), veut=(e.an[p]??0)>e.pl[p];
   if(!e.pli.length) return veut?[...l].sort(up).at(-1):[...l].sort(up)[0];
   const bat=l.filter(c=>gagnantP(e,[...e.pli,[p,c]])[0]===p).sort(up), perd=l.filter(c=>!bat.includes(c)).sort(up);
   if(veut) return bat.length?bat[0]:perd[0]; return perd.length?perd.at(-1):bat[0]; },
  aide:'<p class="aidec">Suis l’enseigne demandée si tu peux. L’atout bat toutes les autres enseignes. Contrat tenu = 20 + 10 par pli. Un pli de trop ou de moins = 0 !</p>'}),

/* 10. Tape-doublon : réflexe sur un flot de cartes */
 b3doublon:{ico:'👋',nom:'Tape-doublon',txt:'Tape quand une carte a la même valeur que la précédente, ou sur un valet !',libre:true,
  init(e){ e.l=[]; e.k=-1; e.s={}; e.tp={}; e.der=null; for(const i of actifs()) e.s[i]=0; this.suivante(e); },
  suivante(e){ const pr=e.l.at(-1); let c=hasard(52); if(pr!==undefined&&chance(.22)) c=(coul(pr)+1+hasard(3))%4*13+val(pr); e.l.push(c); e.k++; e.tp[e.k]=[]; phase('c',Math.max(1000,1800-e.k*25)); },
  tapable(e,k){ const c=e.l[k], p=e.l[k-1]; return c!==undefined&&(val(c)===10||p!==undefined&&val(p)===val(c)); },
  action(e,p,a){ if(S.p!=='c'||!Number.isInteger(a.k)||a.k<0||a.k<e.k-1||a.k>e.k||!e.tp[a.k]||e.tp[a.k].includes(p)) return; e.tp[a.k].push(p); e.s[p]??=0;
   const g=this.tapable(e,a.k)?[30,15,8][e.tp[a.k].length-1]||4:-15; e.s[p]+=g; e.der=[p,g]; },
  fin(e){ if(S.p==='c'){ if(e.k<29) return this.suivante(e); return phase('res',5000); } for(const i in e.s) gagner(i,Math.max(0,e.s[i])); terminer(); },
  vue(e){ if(S.p==='res'){ const l=S.ordre.filter(i=>e.s[i]!==undefined).sort((a,b)=>e.s[b]-e.s[a]); return {a:'<h2 class="centre">Fin des 30 cartes !</h2>',b:l.map((i,k)=>rang((k?'':'🏆 ')+nom(i),Math.max(0,e.s[i])+' pts')).join('')}; }
   const c=e.l[e.k], p=e.l[e.k-1], deja=e.tp[e.k]?.includes(moi);
   return {a:`<p class="centre">Carte ${e.k+1} sur 30 · tape sur un doublon de valeur ou sur un valet · erreur = −15</p><div class="tapis">${p!==undefined?`<div style="opacity:.6">${carte(p)}<small>avant</small></div>`:''}<div style="transform:scale(1.5);margin:22px">${carte(c)}</div></div>`,
    b:`<button class="pri large" style="min-height:130px;font-size:2rem;touch-action:manipulation" ${deja?'disabled':A({k:e.k})}>${deja?'✋ Tapé !':'👋 TAPE !'}</button>`,
    c:`<p class="centre">${e.der?`${nom(e.der[0])} tape : ${e.der[1]>0?'✅ +'+e.der[1]:'❌ '+e.der[1]}`:'&nbsp;'}</p>`,
    d:`<div class="carte">${S.ordre.filter(i=>e.s[i]!==undefined).map(i=>rang(nom(i),+e.s[i])).join('')}</div>`}; }},

/* 11. Le tri express : chacun trie sur son écran */
 b3tri:{ico:'🔢',nom:'Le tri express',txt:'Touche les cartes de la plus petite à la plus grande, le plus vite possible',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.l=melange([...Array(13).keys()]).slice(0,9).map(v=>hasard(4)*13+v); e.r={}; phase('pret',3000); },
  action(e,p,a){ if(S.p==='go'&&e.r[p]===undefined&&Number.isFinite(a.s)&&a.s>=1000&&a.s<=60000){ e.r[p]=Math.round(a.s); if(tous(e.r)) this.res(e); } },
  res(e){ Object.entries(e.r).sort((a,b)=>a[1]-b[1]).forEach(([p],k)=>gagner(p,place[Math.min(k,3)])); phase('res',5000); },
  fin(e){ if(S.p==='pret') phase('go',45000); else if(S.p==='go') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
  touche(e,v,L){ if(S.p!=='go'||L.k!=='b3tri'+S.pas||L.fini||e.r[moi]!==undefined) return; const o=[...e.l].sort((a,b)=>val(a)-val(b));
   if(+v===o[L.n]){ if(++L.n===o.length){ L.fini=1; L.s=performance.now()-L.t0+L.pen; agir({s:Math.min(60000,Math.max(1000,L.s))}); } } else { L.pen+=1000; L.oups=performance.now(); } },
  vue(e){ const h=`<p class="centre">Manche ${e.i+1} sur 3 · as = 1, valet = 11, dame = 12, roi = 13 · erreur = +1 s</p>`, s=x=>(x/1000).toFixed(2).replace('.',',')+' s';
   if(S.p==='pret') return {a:h,b:'<div class="gros centre">🔢</div><h2 class="centre">Prépare-toi à trier 9 cartes…</h2>'};
   if(S.p==='res') return {a:h,b:S.ordre.filter(i=>e.r[i]!==undefined).sort((a,b)=>e.r[a]-e.r[b]).map((i,k)=>rang((k?'':'🏆 ')+nom(i),s(e.r[i]))).join('')||'<h2 class="centre">Personne n’a fini !</h2>'};
   const L=locJ('b3tri'+S.pas); L.t0??=performance.now(); L.n??=0; L.pen??=0; const o=[...e.l].sort((a,b)=>val(a)-val(b)), pris=o.slice(0,L.n);
   if(e.r[moi]!==undefined||L.fini) return {a:h,b:`<h2 class="centre">✅ Trié en ${s(e.r[moi]??L.s)}</h2>`,d:attente(e)};
   return {a:h,b:mainC(e.l.map(c=>pris.includes(c)?'<span class="cj" style="opacity:.2">✓</span>':carte(c,`data-l="${c}"`,'ok')).join('')),d:`<p class="centre">${performance.now()-(L.oups||-1e9)<700?'❌ Raté ! +1 s':'Touche la plus petite carte qui reste'} · pénalités ${L.pen/1000} s</p>`}; }},

/* 12. Pile le total : trouver des cartes dont la somme fait le nombre */
 b3total:{ico:'➕',nom:'Pile le total',txt:'Choisis des cartes dont la somme tombe pile sur le nombre',
  somme:l=>l.reduce((s,c)=>s+pts(c),0),
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.l=paquetCartes().slice(0,8); e.v=this.somme(melange(e.l).slice(0,2+hasard(3))); e.r={}; e.w={}; e.nb=0; phase('q',40000); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!uniq(a.c,e.l)||this.somme(a.c)!==e.v) return; e.r[p]=a.c; e.w[p]=Math.max(20,100-30*e.nb++); gagner(p,e.w[p]); if(tous(e.r)) phase('res',4500); },
  fin(e){ if(S.p==='q') phase('res',4500); else if(++e.i<5) this.tour(e); else terminer(); },
  local(x){ const s=sel('b3t'); if(x==='go'){ if(this.somme(s.l)===S.e.v) agir({c:s.l}); else s.m=`Ça fait ${this.somme(s.l)}, pas ${S.e.v} 😬`; } else bascule(s,+x,8); rendre(); },
  vue(e){ const h=`<p class="centre">Total ${e.i+1} sur 5 · as = 1, valet = 11, dame = 12, roi = 13</p><div class="gros centre">🎯 ${e.v}</div>`;
   if(S.p==='res') return {a:h,b:`<div class="tapis">${e.l.map(c=>carte(c)).join('')}</div>`,d:S.ordre.filter(i=>e.r[i]).sort((a,b)=>e.w[b]-e.w[a]).map(i=>rang(nom(i)+' : '+e.r[i].map(c=>petite(c)).join(' + '),'+'+e.w[i])).join('')||'<p class="centre">Personne n’a trouvé !</p>'};
   if(e.r[moi]) return {a:h,b:`<h2 class="centre">✅ Pile ! +${+e.w[moi]}</h2>`,d:attente(e)};
   const s=sel('b3t'); return {a:h,b:mainC(e.l.map(c=>carte(c,`data-x="${c}"`,s.l.includes(c)?'pri2':'ok')).join('')),d:`<p class="centre">${esc(s.m)||`Touche des cartes dont la somme fait ${e.v}. Ta sélection : ${this.somme(s.l)}`}</p><button class="pri large" data-x="go" ${s.l.length?'':'disabled'}>Valider (${this.somme(s.l)})</button>`}; }},

/* 13. La patience éclair : même donne pour tous, chacun joue sur son écran */
 b3patience:{ico:'⛳',nom:'La patience éclair',txt:'Vide le tableau en posant une carte juste au-dessus ou en dessous',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.d=paquetCartes(); e.r={}; e.f={}; phase('pret',3500); },
  action(e,p,a){ if(S.p!=='go'||!Number.isInteger(a.s)||a.s<0||a.s>52||a.s<(e.r[p]??0)) return; e.r[p]=a.s; if(a.f) e.f[p]=1; if(fait(actifs(),e.f)) this.res(e); },
  res(e){ Object.entries(e.r).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).forEach(([p,s],k)=>gagner(p,place[Math.min(k,3)]+s*3)); phase('res',5000); },
  fin(e){ if(S.p==='pret') phase('go',75000); else if(S.p==='go') this.res(e); else if(++e.i<2) this.tour(e); else terminer(); },
  voisin:(a,b)=>{ const d=Math.abs(val(a)-val(b)); return d===1||d===12; },
  etat(e){ const L=locJ('b3pat'+S.pas); if(!L.col){ L.col=[0,1,2,3,4].map(j=>e.d.slice(j*4,j*4+4)); L.st=e.d.slice(21); L.w=e.d[20]; L.s=0; } return L; },
  bloque(L){ return !L.st.length&&!L.col.some(c=>c.length&&this.voisin(c.at(-1),L.w)); },
  touche(e,v,L){ if(S.p!=='go'||L.k!=='b3pat'+S.pas||L.fini||!L.col) return;
   if(v==='p'){ if(!L.st.length) return; L.w=L.st.pop(); }
   else { const c=L.col[+v]; if(!c||!c.length||!this.voisin(c.at(-1),L.w)) return; L.w=c.pop(); L.s++; }
   const fini=L.s===20||this.bloque(L), s=L.s===20?20+L.st.length:L.s; if(fini) L.fini=1; L.sc=s; if(v!=='p'||fini) agir({s,f:fini?1:0}); },
  vue(e){ const h=`<p class="centre">Patience ${e.i+1} sur 2 · pose une carte qui suit ou précède celle du talon (le roi et l’as se touchent)</p>`;
   const sc=`<div class="carte">${S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i)+(e.f[i]?' ✅':''),+e.r[i])).join('')||'<p>Les scores arrivent…</p>'}</div>`;
   if(S.p==='pret') return {a:h,b:'<div class="gros centre">⛳</div><h2 class="centre">Même donne pour tout le monde. Prêt ?</h2>'};
   if(S.p==='res') return {a:h,b:S.ordre.filter(i=>e.r[i]!==undefined).sort((a,b)=>e.r[b]-e.r[a]).map((i,k)=>rang((k?'':'🏆 ')+nom(i),e.r[i]+' pts')).join('')||'<h2 class="centre">Personne n’a joué !</h2>'};
   const L=this.etat(e); if(L.fini) return {a:h,b:`<h2 class="centre">${L.s===20?'🎉 Tableau vidé !':'🧱 Plus aucun coup possible'} · ${L.sc} pts</h2>`,d:sc};
   const col=L.col.map((c,j)=>`<div style="display:flex;flex-direction:column;align-items:center">${c.length?c.map((x,k)=>`<div style="${k?'margin-top:-50px':''}">${k===c.length-1?carte(x,`data-l="${j}"`,this.voisin(x,L.w)?'ok':''):carte(x)}</div>`).join(''):'<span class="cj vide">✓</span>'}</div>`).join('');
   return {a:h,b:`<div class="tapis">${L.st.length?`<button class="cj dos" data-l="p" aria-label="Piocher">${L.st.length}</button>`:'<span class="cj vide">0</span>'}${carte(L.w,'','gagne')}<div><small>Cartes posées</small><br><b class="ens">${L.s}/20</b></div></div><div class="mainc" style="flex-wrap:nowrap;gap:6px;align-items:flex-start">${col}</div>`,d:sc}; }},

/* 14. Je coupe, tu choisis : duel de partage */
 b3coupe:{ico:'🔪',nom:'Je coupe, tu choisis',txt:'Duel : l’un partage 6 cartes en deux tas, l’autre choisit le sien',
  init(e){ e.d=deuxJoueurs(); e.s=[0,0]; e.i=0; this.tour(e); },
  tour(e){ e.l=paquetCartes().slice(0,6); e.mau=e.l[hasard(6)]; e.cp=e.i%2; e.pa=null; e.ch=null; phase('coupe',DT(e.d[e.cp],35000)); },
  v(e,c){ return c===e.mau?-10:Math.min(10,pts(c)); },
  tot(e,l){ return l.reduce((s,c)=>s+this.v(e,c),0); },
  partage(e,l){ e.pa=[l,e.l.filter(c=>!l.includes(c))]; phase('choix',DT(e.d[1-e.cp])); },
  auto(e){ const l=[...e.l].sort((a,b)=>this.v(e,b)-this.v(e,a)), X=[], Y=[]; for(const c of l) (this.tot(e,X)<=this.tot(e,Y)?X:Y).push(c); return X.length&&Y.length?X:e.l.slice(0,3); },
  action(e,p,a){ if(S.p==='coupe'&&p===e.d[e.cp]&&uniq(a.p,e.l)&&a.p.length<6) this.partage(e,a.p); else if(S.p==='choix'&&p===e.d[1-e.cp]&&[0,1].includes(a.ch)) this.res(e,a.ch); },
  res(e,ch){ e.ch=ch; e.s[1-e.cp]+=this.tot(e,e.pa[ch]); e.s[e.cp]+=this.tot(e,e.pa[1-ch]); phase('res',5000); },
  fin(e){ if(S.p==='coupe') return this.partage(e,this.auto(e)); if(S.p==='choix') return this.res(e,this.tot(e,e.pa[0])>=this.tot(e,e.pa[1])?0:1); if(++e.i<6) return this.tour(e);
   const g=e.s[0]===e.s[1]?-1:e.s[0]>e.s[1]?0:1; e.d.forEach((i,k)=>gagner(i,Math.max(0,e.s[k])*2+(g===k?60:g<0?30:0))); terminer(); },
  local(x){ const s=sel('b3c'); if(x==='go'){ if(s.l.length&&s.l.length<6) agir({p:s.l}); } else bascule(s,+x,5); rendre(); },
  vue(e){ const cp=e.d[e.cp], ch=e.d[1-e.cp], h=`<p class="centre">Partage ${e.i+1} sur 6 · ${nom(e.d[0])} ${e.s[0]} – ${e.s[1]} ${nom(e.d[1])}</p>`, cv=c=>`<div>${carte(c)}<small>${c===e.mau?'💀 −10':this.v(e,c)}</small></div>`;
   const tas=(l,t)=>`<div class="carte centre"><b>${t} · ${this.tot(e,l)} pts</b><div class="tapis petit">${l.map(cv).join('')||'<small>vide</small>'}</div></div>`;
   if(S.p==='coupe'){ if(moi!==cp) return {a:h,b:`<h2 class="centre">${nom(cp)} partage les cartes en deux tas…</h2><div class="tapis">${e.l.map(cv).join('')}</div>`};
    const s=sel('b3c'), B=e.l.filter(c=>!s.l.includes(c));
    return {a:h,b:`<h2 class="centre">Partage en deux tas : ${nom(ch)} choisira le sien</h2><p class="centre">Touche les cartes du tas A. Figures = 10, la carte 💀 vaut −10.</p>${mainC(e.l.map(c=>carte(c,`data-x="${c}"`,s.l.includes(c)?'pri2':'ok')).join(''))}`,c:tas(s.l,'Tas A')+tas(B,'Tas B'),d:`<button class="pri large" data-x="go" ${s.l.length&&B.length?'':'disabled'}>Valider le partage</button>`}; }
   if(S.p==='choix') return {a:h,b:`<h2 class="centre">${moi===ch?'À toi de choisir ton tas !':nom(ch)+' choisit son tas…'}</h2>`,c:tas(e.pa[0],'Tas A')+(moi===ch?`<button class="pri large" ${A({ch:0})}>Je prends le tas A</button>`:''),d:tas(e.pa[1],'Tas B')+(moi===ch?`<button class="pri large" ${A({ch:1})}>Je prends le tas B</button>`:'')};
   return {a:h,b:`<h2 class="centre">${nom(ch)} prend le tas ${'AB'[e.ch]} (${this.tot(e,e.pa[e.ch])}), ${nom(cp)} garde l’autre (${this.tot(e,e.pa[1-e.ch])})</h2>`,c:tas(e.pa[0],'Tas A'),d:tas(e.pa[1],'Tas B')}; }},

/* 15. La razzia : choix simultanés, les collisions annulent */
 b3razzia:{ico:'🏴‍☠️',nom:'La razzia',txt:'Tout le monde choisit en secret : à deux sur la même carte, personne ne l’a',
  init(e){ e.o=actifs(); e.pi=paquetCartes(); e.col={}; for(const i of e.o) e.col[i]=[]; e.i=0; e.nt=Math.min(7,Math.floor(52/(e.o.length+2))); this.tour(e); },
  tour(e){ e.mk=e.pi.splice(0,e.o.length+2); e.r={}; e.ok={}; phase('choix',15000); },
  action(e,p,a){ if(S.p!=='choix'||!e.col[p]||e.r[p]!==undefined||!e.mk.includes(a.c)) return; e.r[p]=a.c; if(fait(e.o,e.r)) this.res(e); },
  res(e){ const n={}; for(const i in e.r) n[e.r[i]]=(n[e.r[i]]||0)+1; for(const i in e.r) if(n[e.r[i]]===1){ e.col[i].push(e.r[i]); e.ok[i]=1; } phase('res',4500); },
  bonus(e){ const b={}; for(const i of e.o) b[i]=0; for(let s=0;s<4;s++){ const k=i=>e.col[i].filter(c=>coul(c)===s).length, mx=Math.max(...e.o.map(k)); if(!mx) continue; const w=e.o.filter(i=>k(i)===mx); for(const i of w) b[i]+=w.length===1?25:10; } return b; },
  score(e,i,b){ return e.col[i].reduce((s,c)=>s+pts(c),0)+b[i]; },
  fin(e){ if(S.p==='choix') return this.res(e); if(S.p==='res'){ if(++e.i<e.nt) return this.tour(e); e.b=this.bonus(e); return phase('total',7000); } for(const i of e.o) gagner(i,this.score(e,i,e.b)); terminer(); },
  vue(e){ const mien=e.col[moi], h=`<p class="centre">Razzia ${Math.min(e.i+1,e.nt)} sur ${e.nt} · chaque carte rapporte sa valeur (as = 1 … roi = 13) · +25 pour qui a le plus de cartes d’une enseigne</p>`;
   const tab=`<div class="carte">${e.o.map(i=>rang(nom(i)+(S.p==='choix'&&e.r[i]!==undefined?' ✅':''),trier(e.col[i]).map(c=>petite(c)).join(' ')||'—')).join('')}</div>`;
   if(S.p==='total') return {a:'<h2 class="centre">🏴‍☠️ Le butin final</h2>',b:`<div class="carte">${e.o.map(i=>rang(nom(i),`${this.score(e,i,e.b)} pts (dont bonus ${e.b[i]})`)).join('')}</div>`,d:tab};
   if(S.p==='res') return {a:h,b:mainC(e.mk.map(c=>{ const q=e.o.filter(i=>e.r[i]===c); return `<div style="text-align:center">${carte(c,'',q.length===1?'gagne':'')}<br><small>${q.length>1?'💥 '+q.map(nom).join(', '):q.length?nom(q[0]):'—'}</small></div>`; }).join('')),d:tab};
   return {a:h,b:!mien?spect:e.r[moi]!==undefined?`<h2 class="centre">Tu vises ${petite(e.r[moi])}… on attend les autres</h2>${mainC(e.mk.map(c=>carte(c,'',e.r[moi]===c?'pri2':'')).join(''))}`:`<h2 class="centre">Choisis une carte du marché</h2>${mainC(e.mk.map(c=>carte(c,A({c}),'ok')).join(''))}`,d:tab}; }},

/* 16. Carte sur le front : tu vois tout sauf ta carte */
 b3front:{ico:'🤔',nom:'Carte sur le front',txt:'Tu vois les cartes des autres, jamais la tienne : tu tentes ou tu te couches ?',
  init(e){ e.o=actifs(); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const p=paquetCartes(); e.c={}; e.o.forEach((i,k)=>e.c[i]=p[k]); e.r={}; e.w=[]; e.g={}; phase('mise',15000); },
  action(e,p,a){ if(S.p!=='mise'||e.c[p]===undefined||e.r[p]!==undefined||![0,1].includes(a.c)) return; e.r[p]=a.c; if(fait(e.o,e.r)) this.res(e); },
  res(e){ for(const i of e.o) e.r[i]??=0; const t=e.o.filter(i=>e.r[i]===1); if(t.length){ const mx=Math.max(...t.map(i=>haut(e.c[i]))); e.w=t.filter(i=>haut(e.c[i])===mx); for(const i of e.w) e.g[i]=Math.round(20*t.length/e.w.length); }
   for(const i of e.o) if(!e.r[i]) e.g[i]=8; for(const i in e.g) gagner(i,e.g[i]); phase('res',5000); },
  fin(e){ if(S.p==='mise') this.res(e); else if(++e.i<8) this.tour(e); else terminer(); },
  vue(e){ const res=S.p==='res', h=`<p class="centre">Manche ${e.i+1} sur 8 · l’as est la plus forte</p>`;
   const tapis=`<div class="tapis">${e.o.map(i=>`<div>${i===moi&&!res?'<span class="cj dos">❓</span>':carte(e.c[i],'',res&&e.w.includes(i)?'gagne':'')}<small>${i===moi?'Toi':nom(i)}${S.p==='mise'&&e.r[i]!==undefined?' ✅':res?(e.r[i]?' 💪':' 🙈'):''}</small></div>`).join('')}</div>`;
   if(res) return {a:h,b:tapis,d:`<h2 class="centre">${e.w.length?'🏆 '+e.w.map(nom).join(' et ')+' emporte la mise !':'Tout le monde s’est couché 🙈'}</h2>${e.o.map(i=>rang(nom(i),e.g[i]?'+'+e.g[i]:'0')).join('')}`};
   return {a:h,b:tapis,d:e.c[moi]===undefined?spect:e.r[moi]!==undefined?`<p class="centre">${e.r[moi]?'💪 Tu tentes ta chance !':'🙈 Tu te couches.'} On attend les autres…</p>`:`<div class="choix"><button class="pri" ${A({c:1})}>💪 Je tente</button><button ${A({c:0})}>🙈 Je me couche (+8)</button></div>`,
    f:'<p class="aidec">Parmi ceux qui tentent, la plus forte carte gagne 20 points par joueur qui a tenté. Les autres qui ont tenté : 0. Se coucher rapporte 8 points.</p>'}; }},

/* 17. Le tas brûlant : monter toujours plus haut ou tout ramasser */
 b3brulant:{ico:'🔥',nom:'Le tas brûlant',txt:'Pose plus fort que le tas ou ramasse tout ! Le 10 brûle, le 2 remet à zéro',long:1,
  init(e){ e.o=melange(actifs()); const n=e.o.length, k=Math.min(7,Math.floor(48/n)), p=paquetCartes(); e.m={}; e.o.forEach((i,j)=>e.m[i]=p.slice(j*k,(j+1)*k)); e.tas=[]; e.t=0; e.sortis=[]; e.n=0; e.x=''; phase('tour',DT(e.o[0])); },
  peut(e,v){ return v===1||v===9||!e.tas.length||hv(v)>=hv(val(e.tas.at(-1))); },
  jouables(e,p){ return [...new Set(e.m[p].map(val))].filter(v=>this.peut(e,v)); },
  action(e,p,a){ if(S.p!=='tour'||p!==e.o[e.t]) return; if(a.r){ if(e.tas.length) this.ramasse(e,p); } else if(Number.isInteger(a.v)&&e.m[p].some(c=>val(c)===a.v)&&this.peut(e,a.v)) this.pose(e,p,a.v); },
  ramasse(e,p){ e.x=`${S.j[p]?.n||'?'} ramasse ${e.tas.length} carte(s) 😩`; e.m[p].push(...e.tas); e.tas=[]; this.suite(e,false); },
  pose(e,p,v){ const l=e.m[p].filter(c=>val(c)===v), n=S.j[p]?.n||'?'; e.m[p]=e.m[p].filter(c=>val(c)!==v); e.tas.push(...l);
   const quatre=e.tas.length>=4&&e.tas.slice(-4).every(c=>val(c)===v), brule=v===9||quatre;
   if(brule){ e.tas=[]; e.x=`🔥 ${n} brûle le tas et rejoue !`; } else e.x=`${n} pose ${l.length>1?l.length+' '+(v===0||v>=10?NP[v]:'× '+NV[v]):NVA[v]}${v===1?' : retour à zéro':''}`;
   if(!e.m[p].length&&!e.sortis.includes(p)) e.sortis.push(p); this.suite(e,brule); },
  suite(e,re){ e.n++; if(e.o.filter(i=>e.m[i].length).length<=1||e.n>=70) return this.gagne(e);
   if(!re||!e.m[e.o[e.t]].length){ do e.t=(e.t+1)%e.o.length; while(!e.m[e.o[e.t]].length); } phase('tour',DT(e.o[e.t])); },
  gagne(e){ e.cl=[...e.sortis,...e.o.filter(i=>!e.sortis.includes(i)).sort((a,b)=>e.m[a].length-e.m[b].length)]; e.cl.forEach((i,k)=>gagner(i,k===e.cl.length-1&&e.cl.length>1?0:placeP(k))); phase('res',7000); },
  auto(e,p){ const l=this.jouables(e,p), n=l.filter(v=>v!==1&&v!==9).sort((a,b)=>hv(a)-hv(b)); if(n.length) return {v:n[0]}; if(l.includes(9)&&e.tas.length>2) return {v:9}; if(l.includes(1)) return {v:1}; if(l.length) return {v:l[0]}; return {r:1}; },
  fin(e){ if(S.p==='res') return terminer(); const p=e.o[e.t], a=this.auto(e,p); if(a.r) this.ramasse(e,p); else this.pose(e,p,a.v); },
  vue(e){ const m=e.m[moi], t=e.o[e.t], mt=S.p==='tour'&&t===moi;
   if(S.p==='res') return {a:'<h2 class="centre">🔥 Fin du tas brûlant</h2>',b:e.cl.map((i,k)=>rang((k?'':'🏆 ')+nom(i),e.m[i].length?e.m[i].length+' carte(s) en main':'✅ tout posé')).join('')};
   const top=e.tas.at(-1), ok=mt?this.jouables(e,moi):[];
   return {a:`<h2 class="centre">${mt?'À toi !':'Au tour de '+nom(t)}</h2>${advs(e,i=>'🃏 '+e.m[i].length+(e.sortis.includes(i)?' ✅':''),t)}`,
    b:`<div class="tapis">${top!==undefined?carte(top):'<span class="cj vide">vide</span>'}<div><small>Le tas</small><br><b class="ens">${e.tas.length}</b></div></div><p class="centre">${esc(e.x)||'&nbsp;'}</p>`,
    d:!m?spect:!m.length?'<h2 class="centre">✅ Tu as tout posé !</h2>':mainC([...m].sort((a,b)=>hv(val(a))-hv(val(b))).map(c=>carte(c,ok.includes(val(c))?A({v:val(c)}):'',ok.includes(val(c))?'ok':'')).join(''))+(mt&&e.tas.length?`<button class="large" ${A({r:1})}>😩 Ramasser le tas (${e.tas.length})</button>`:''),
    f:'<p class="aidec">Pose une valeur égale ou plus forte que le haut du tas (toutes tes cartes de cette valeur partent d’un coup). Le 2 se pose sur tout et remet à zéro. Le 10, ou 4 cartes pareilles, brûle le tas : tu rejoues. Le premier à tout poser gagne.</p>'}; }},

/* 18. Juste le compte : coopératif */
 b3compte:{ico:'🤝',nom:'Juste le compte',txt:'Coopératif : ensemble, atteignez le total sans le dépasser',
  tirage(e){ if(!e.pi.length) e.pi=melange(paquetCartes().filter(c=>val(c)<=9)); return e.pi.pop(); },
  init(e){ e.o=actifs(); e.pi=[]; e.m={}; for(const i of e.o) e.m[i]=[this.tirage(e),this.tirage(e),this.tirage(e)]; e.i=0; e.eq=0; this.tour(e); },
  tour(e){ const n=e.o.filter(ici).length||1; e.v=Math.round(n*(3+Math.random()*4.5)); e.sg={}; e.r={}; phase('signal',12000); },
  action(e,p,a){ if(!e.m[p]) return;
   if(S.p==='signal'&&e.sg[p]===undefined&&[0,1,2].includes(a.s)){ e.sg[p]=a.s; if(fait(e.o,e.sg)) phase('joue',20000); }
   else if(S.p==='joue'&&e.r[p]===undefined&&e.m[p].includes(a.c)){ e.r[p]=a.c; if(fait(e.o,e.r)) this.res(e); } },
  res(e){ for(const i of e.o) if(e.r[i]===undefined&&ici(i)) e.r[i]=e.m[i][0]; e.tot=0;
   for(const i in e.r){ e.tot+=pts(e.r[i]); const m=e.m[i]; m.splice(m.indexOf(e.r[i]),1); m.push(this.tirage(e)); }
   const d=e.v-e.tot; e.ok=d===0?2:d>0&&d<=3?1:0; const g=[0,20,40][e.ok]; e.eq+=g; if(g) for(const i of e.o) gagner(i,g); phase('res',5500); },
  fin(e){ if(S.p==='signal') phase('joue',20000); else if(S.p==='joue') this.res(e); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const m=e.m[moi], h=`<p class="centre">Défi ${e.i+1} sur 6 · score d’équipe ${e.eq}</p><div class="gros centre">🎯 ${e.v}</div><p class="centre">Chacun pose une carte en secret. Total pile = 40 chacun, 1 à 3 en dessous = 20, au-dessus = 0. Interdit de dire sa carte : seul le signal compte !</p>`;
   const sigs=`<div class="carte">${e.o.map(i=>rang(nom(i),(e.sg[i]!==undefined?SIG[e.sg[i]]:'…')+(S.p==='joue'&&e.r[i]!==undefined?' ✅':''))).join('')}</div>`;
   if(S.p==='res') return {a:h,b:`<div class="tapis">${e.o.filter(i=>e.r[i]!==undefined).map(i=>`<div>${carte(e.r[i])}<small>${nom(i)}</small></div>`).join('')}</div><h2 class="centre">Total ${e.tot} pour ${e.v} : ${['❌ raté…','👍 pas mal, +20 chacun','🎯 PILE ! +40 chacun'][e.ok]}</h2>`};
   const main=f=>m?mainC(m.map(c=>carte(c,f(c),f(c)?'ok':'')).join('')):spect;
   if(S.p==='signal') return {a:h,b:e.sg[moi]!==undefined||!m?'<p class="centre">Signal envoyé. On attend les autres…</p>':`<h2 class="centre">Donne un indice : quelle carte comptes-tu poser ?</h2><div class="choix" style="grid-template-columns:1fr">${SIG.map((t,s)=>`<button ${A({s})} style="min-height:50px">${t}</button>`).join('')}</div>`,c:sigs,d:main(()=>'')};
   return {a:h,b:`<h2 class="centre">${e.r[moi]!==undefined?'Carte posée, on attend…':'Pose ta carte !'}</h2>`,c:sigs,d:main(c=>m&&e.r[moi]===undefined?A({c}):'')}; }},

/* 19. La carte mystère : déduction, un indice de plus à chaque étape */
 b3mystere:{ico:'🕵️',nom:'La carte mystère',txt:'Un indice de plus à chaque fois : devine la carte avant les autres',
  indices(c){ const T=[26,12,6,3,2,1], ind=[]; let cand=[...Array(52).keys()];
   for(const but of T){ const P=[['r',noir(c)?0:1],['e',coul(c)],['f',val(c)>=10?1:0],['p',pts(c)%2],['v',val(c)]]; for(let x=1;x<13;x++){ if(pts(c)>x) P.push(['g',x]); if(pts(c)<x+1) P.push(['l',x+1]); } for(let x=0;x<13;x++) if(x!==val(c)) P.push(['n',x]);
    let best=null, d=1e9; for(const q of melange(P)){ if('refpv'.includes(q[0])&&ind.some(z=>z[0]===q[0])) continue; const n=cand.filter(k=>PRED[q[0]](k,q[1])).length; if(n>=cand.length) continue; const s=Math.abs(n-but); if(s<d){ d=s; best=q; } }
    if(!best) break; ind.push(best); cand=cand.filter(k=>PRED[best[0]](k,best[1])); if(cand.length===1) break; }
   return ind; },
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.c=hasard(52); e.ind=this.indices(e.c); e.k=0; e.ok={}; phase('indice',10000); },
  action(e,p,a){ if(S.p!=='indice'||e.ok[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>51) return; if(a.c===e.c){ e.ok[p]=Math.max(20,100-15*e.k); gagner(p,e.ok[p]); } else e.ok[p]=0; if(tous(e.ok)) phase('res',4500); },
  fin(e){ if(S.p==='indice') return ++e.k<e.ind.length?phase('indice',10000):phase('res',4500); if(++e.i<5) this.tour(e); else terminer(); },
  local(x){ loc.b3m={s:+x}; rendre(); },
  vue(e){ const h=`<p class="centre">Carte ${e.i+1} sur 5 · as = 1, valet = 11, dame = 12, roi = 13</p>`, ind=`<div class="carte">${e.ind.slice(0,e.k+1).map((q,k)=>`<p>🔎 ${k+1}. ${dirI(q)}</p>`).join('')}</div>`;
   if(S.p==='res') return {a:h,b:`<div class="tapis"><div style="transform:scale(1.4);margin:18px">${carte(e.c,'','gagne')}</div></div>`,c:ind,d:S.ordre.filter(i=>e.ok[i]!==undefined).map(i=>rang(nom(i),e.ok[i]?'✅ +'+e.ok[i]:'❌ raté')).join('')||'<p class="centre">Personne n’a tenté !</p>'};
   const s=[0,1,2,3].includes(loc.b3m?.s)?loc.b3m.s:0, m=e.ok[moi];
   return {a:h+`<p class="centre">Bonne réponse maintenant : ${Math.max(20,100-15*e.k)} pts · une seule tentative ! Choisis l’enseigne, puis la carte.</p>`,b:ind,
    d:m!==undefined?`<h2 class="centre">${m?'✅ Trouvé ! +'+m:'❌ Raté pour cette carte…'}</h2>`:`<div class="choix" style="grid-template-columns:repeat(4,1fr)">${ENSEIGNES.map((t,k)=>`<button data-x="${k}" class="${k===s?'sel':''}" style="min-height:50px;font-size:1.6rem;${k===1||k===2?'color:#ff7a90':''}" aria-label="${NOMS_C[k]}">${t}\uFE0E</button>`).join('')}</div>${mainC([...Array(13).keys()].map(v=>carte(s*13+v,A({c:s*13+v}),'ok')).join(''))}`}; }},

/* 20. Le carré : on passe une carte à gauche, tous en même temps */
 b3carre:{ico:'🟥',nom:'Le carré',txt:'Passe une carte à ta gauche en même temps que tout le monde : premier à 4 pareilles !',
  init(e){ e.o=actifs(); e.i=0; this.donne(e); },
  donne(e){ const n=e.o.length, vs=melange([...Array(13).keys()]).slice(0,n), p=melange(vs.flatMap(v=>[0,1,2,3].map(s=>s*13+v))); e.m={}; e.recu={}; e.o.forEach((i,j)=>e.m[i]=p.slice(j*4,j*4+4)); e.k=0; if(!this.verif(e)) this.tour(e); },
  tour(e){ e.r={}; phase('passe',12000); },
  auto(e,i){ const m=e.m[i], n=v=>m.filter(c=>val(c)===v).length, mn=Math.min(...m.map(c=>n(val(c)))); return auPif(m.filter(c=>n(val(c))===mn)); },
  action(e,p,a){ if(S.p!=='passe'||!e.m[p]||e.r[p]!==undefined||!e.m[p].includes(a.c)) return; e.r[p]=a.c; if(fait(e.o,e.r)) this.echange(e); },
  echange(e){ const n=e.o.length; for(const i of e.o){ e.r[i]??=this.auto(e,i); e.m[i]=e.m[i].filter(c=>c!==e.r[i]); } e.o.forEach((i,j)=>{ const g=e.o[(j+1)%n]; e.m[g].push(e.r[i]); e.recu[g]=e.r[i]; });
   e.k++; if(!this.verif(e)){ if(e.k>=12){ e.gs=[]; phase('donne',4500); } else this.tour(e); } },
  verif(e){ e.gs=e.o.filter(i=>e.m[i].every(c=>val(c)===val(e.m[i][0]))); if(!e.gs.length) return false; e.gp=Math.max(40,110-e.k*5); for(const i of e.gs) gagner(i,e.gp); phase('donne',5000); return true; },
  fin(e){ if(S.p==='passe') return this.echange(e); if(++e.i<3) return this.donne(e); terminer(); },
  vue(e){ const m=e.m[moi], j=e.o.indexOf(moi), g=j>=0?e.o[(j+1)%e.o.length]:null, h=`<p class="centre">Donne ${e.i+1} sur 3 · passe ${Math.min(12,e.k+1)} sur 12</p>`;
   if(S.p==='donne') return {a:h,b:`<h2 class="centre">${e.gs.length?'🟥 CARRÉ pour '+e.gs.map(nom).join(' et ')+' ! +'+e.gp:'Personne n’a réussi son carré…'}</h2>`,d:e.o.map(i=>`<div class="tapis petit"><b>${nom(i)}</b>${e.m[i].map(c=>carte(c,'',e.gs.includes(i)?'gagne':'')).join('')}</div>`).join('')};
   if(!m) return {a:h,b:spect};
   return {a:h,b:`<h2 class="centre">${e.r[moi]!==undefined?'Carte choisie… on attend les autres':'Choisis la carte à passer à '+nom(g)}</h2>${e.recu[moi]!==undefined?`<p class="centre">Tu viens de recevoir ${petite(e.recu[moi])}</p>`:''}`,
    d:mainC(trier(m).map(c=>carte(c,e.r[moi]===undefined?A({c}):'',e.r[moi]===c?'pri2':e.r[moi]===undefined?'ok':'')).join('')),
    f:`<p class="centre">${Object.keys(e.r).length} sur ${e.o.length} ont choisi · valeurs en jeu : ${[...new Set(e.o.flatMap(i=>e.m[i]).map(val))].sort((a,b)=>a-b).map(v=>VALEURS[v]).join(', ')}</p><p class="aidec">But : avoir 4 cartes de la même valeur. À chaque passe, tout le monde donne une carte au suivant en même temps. Plus tu es rapide (en passes), plus ça rapporte.</p>`}; }}
});

/* ---------- Les cerveaux du robot ---------- */
const pliR=(k,e)=>{ const G=JEUX[k]; if(S.p==='annonce'&&e.m[moi]&&e.r[moi]===undefined) return {n:Math.max(0,Math.min(e.k,G.annonceIA(e,moi)+(chance(.3)?hasard(3)-1:0)))};
 if(S.p==='tour'&&e.o[e.t]===moi){ const l=G.legal(e,moi); if(l.length) return {c:chance(.85)?G.ia(e,moi,l):auPif(l)}; } };
Object.assign(CERVEAU,{
 b3pouilleux(e){ if(S.p==='tour'&&e.o[e.t]===moi&&e.m[e.o[e.ci]].length) return {k:hasard(e.m[e.o[e.ci]].length)}; },
 b3familles(e){ if(S.p!=='tour'||e.o[e.t]!==moi) return; const G=JEUX.b3familles, l=G.options(e,moi); if(!l.length) return; if(chance(.25)){ const [q,c]=auPif(l); return {q,c}; }
  const n=f=>e.m[moi].filter(c=>G.fam(c)===f).length, best=Math.max(...l.map(([,c])=>n(G.fam(c)))), bons=l.filter(([,c])=>n(G.fam(c))===best), su=bons.filter(([q,c])=>e.lg.some(x=>x[0]===q&&G.fam(x[2])===G.fam(c)));
  const [q,c]=auPif(su.length?su:bons); return {q,c}; },
 b3flash(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.a??=2000+hasard(4000); if(t>c.a) return {c:chance(.72-e.i*.05)?e.q.b:hasard(e.q.n)}; },
 b3enchere(e){ if(S.p!=='mise'||e.j[moi]===undefined||!libreR(e)) return; const est=pts(e.lot[0])+7; return {b:Math.max(0,Math.min(e.j[moi],Math.round(est*(.4+Math.random()*.9))))}; },
 b3suite(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.a??=5000+hasard(12000); if(t<c.a) return; const b=JEUX.b3suite.meilleure(e.l); return {c:chance(.65)||b.length<3?b:b.slice(0,b.length-1)}; },
 b3precipice(e){ if(S.p!=='choix'||!e.dans.includes(moi)||!libreR(e)) return; const r=JEUX.b3precipice.risque(e); return {c:e.pot[moi]<8||Math.random()>r*1.7?1:0}; },
 b3portes(e,c,t){ if(S.p!=='q'||e.en[moi]!==1||!libreR(e)||t<1500) return; const a=pts(e.l[0]), b=pts(e.l[1]);
  if(e.k===0) return {c:hasard(2)}; if(e.k===1) return chance(.12)?{c:-1}:{c:a<7?0:a>7?1:hasard(2)};
  if(e.k===2){ const lo=Math.min(a,b), hi=Math.max(a,b), p=Math.max(0,hi-lo-1)/13, q=(lo-1+13-hi)/13; return Math.max(p,q)<.5&&chance(.6)?{c:-1}:{c:p>q?0:1}; }
  return chance(.55)?{c:-1}:{c:hasard(4)}; },
 b3sanscoeur(e){ return pliR('b3sanscoeur',e); },
 b3contrat(e){ return pliR('b3contrat',e); },
 b3doublon(e,c){ if(S.p!=='c') return; for(const k of [e.k,e.k-1]){ if(k<0||c['v'+k]||e.tp[k]?.includes(moi)) continue; c['v'+k]=1; if(JEUX.b3doublon.tapable(e,k)?chance(k===e.k?.75:.5):chance(.03)) return {k}; } },
 b3tri(e,c,t){ if(S.p!=='go'||!libreR(e)) return; c.a??=8000+hasard(9000); if(t>c.a) return {s:c.a+1500}; },
 b3total(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.a??=chance(.8)?6000+hasard(16000):1e12; if(t<c.a) return; for(let m=1;m<256;m++){ const l=e.l.filter((_,k)=>m>>k&1); if(JEUX.b3total.somme(l)===e.v) return {c:l}; } },
 b3patience(e,c,t){ if(S.p!=='go'||c['f'+S.pas]) return; c.a??=25000+hasard(30000); if(t>c.a){ c['f'+S.pas]=1; return {s:Math.max(e.r[moi]??0,6+hasard(11)),f:1}; } },
 b3coupe(e,c,t){ const G=JEUX.b3coupe; if(S.p==='coupe'&&e.d[e.cp]===moi&&t>3000) return {p:chance(.8)?G.auto(e):melange(e.l).slice(0,1+hasard(5))}; if(S.p==='choix'&&e.d[1-e.cp]===moi&&t>1500){ const a=G.tot(e,e.pa[0]), b=G.tot(e,e.pa[1]); return {ch:chance(.9)?(a>=b?0:1):hasard(2)}; } },
 b3razzia(e){ if(S.p!=='choix'||!e.col[moi]||!libreR(e)) return; const l=[...e.mk].sort((a,b)=>pts(b)-pts(a)); return {c:l[Math.min(l.length-1,chance(.5)?0:chance(.6)?1:2)]}; },
 b3front(e,c,t){ if(S.p!=='mise'||e.c[moi]===undefined||!libreR(e)||t<1500) return; const mx=Math.max(...e.o.filter(i=>i!==moi).map(i=>haut(e.c[i]))); return {c:Math.random()<(14-mx)/13*1.3?1:0}; },
 b3brulant(e){ if(S.p!=='tour'||e.o[e.t]!==moi) return; const G=JEUX.b3brulant; return e.tas.length&&chance(.08)?{r:1}:G.auto(e,moi); },
 b3compte(e){ const m=e.m[moi]; if(!m) return; const part=e.v/e.o.length;
  if(S.p==='signal'&&e.sg[moi]===undefined){ const c=[...m].sort((a,b)=>Math.abs(pts(a)-part)-Math.abs(pts(b)-part))[0]; return {s:sigDe(c)}; }
  if(S.p==='joue'&&libreR(e)){ const mid=[2,5.5,9]; let est=0; for(const i of e.o) if(i!==moi) est+=e.sg[i]!==undefined?mid[e.sg[i]]:5.5; const veut=e.v-est; return {c:[...m].sort((a,b)=>Math.abs(pts(a)-veut+.5)-Math.abs(pts(b)-veut+.5))[0]}; } },
 b3mystere(e,c,t){ if(S.p!=='indice'||e.ok[moi]!==undefined||t<2500) return; const cand=[...Array(52).keys()].filter(k=>e.ind.slice(0,e.k+1).every(([q,x])=>PRED[q](k,x))); c['k'+e.k]??=chance(.4);
  if(cand.length&&(cand.length<=1||cand.length<=3&&c['k'+e.k])) return {c:auPif(cand)}; },
 b3carre(e){ if(S.p==='passe'&&e.m[moi]&&libreR(e)) return {c:chance(.85)?JEUX.b3carre.auto(e,moi):auPif(e.m[moi])}; }
});
})();
