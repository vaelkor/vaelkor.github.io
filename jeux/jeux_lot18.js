'use strict';
// Lot 18 : 20 jeux « Stratégie simultanée, enchères et économie ». Tout est enfermé ici : seuls JEUX et CERVEAU sont complétés.
(()=>{
/* ---------- Petits outils ---------- */
const vit=i=>!!(S.j[i]&&!S.j[i].abs);
const bt=(a,t,cl='')=>a===null?`<button disabled class="${cl}" style="opacity:.45">${t}</button>`:`<button data-a='${JSON.stringify(a)}' class="${cl}">${t}</button>`;
const gr=(col,l,st='')=>`<div class="gx" style="grid-template-columns:repeat(${col},1fr);${st}">${l.join('')}</div>`;
const choix=l=>`<div class="choix">${l.join('')}</div>`;
const h2=t=>`<h2 class="centre">${t}</h2>`, pc=t=>`<p class="centre">${t}</p>`, boite=t=>`<div class="carte centre">${t}</div>`;
const ch=p=>Math.random()<p, pic=l=>l[hasard(l.length)], somme=l=>l.reduce((s,x)=>s+x,0);
const fmt=n=>(n>0?'+':n<0?'−':'')+Math.abs(Math.round(n));
const borne=(v,a,b)=>Math.max(a,Math.min(b,v));
/* Un nombre entier reçu : bouton {c:n} ou champ texte {x:"n"} */
const nb=(a,min,max)=>{ let v=a.c; if(v===undefined&&typeof a.x==='string'){ const m=a.x.match(/-?\d+/); v=m?+m[0]:NaN; } return Number.isInteger(v)&&v>=min&&v<=max?v:undefined; };
const pave=(vals,max,col=4)=>gr(col,[...new Set(vals.filter(v=>v>=0&&v<=max))].map(v=>bt({c:v},String(v))));
const numero=t=>saisie(t,5,'numeric');
/* Le gagnant d'une enchère (égalité : tirage au sort) */
const meilleur=(l,r)=>{ const mx=Math.max(...l.map(i=>r[i])), t=l.filter(i=>r[i]===mx); return t[hasard(t.length)]; };
/* Robot : c'est à moi de jouer cette manche, et j'ai assez réfléchi */
const aMoi=(e,c,t,d=1200)=>S.p==='choix'&&Array.isArray(e.qui)&&e.qui.includes(moi)&&e.r&&e.r[moi]===undefined&&t>(c.a??=d+hasard(2600));

/* ---------- Manches simultanées : chacun choisit en secret, puis on révèle ----------
   o.debut(e), o.manche(e), o.lire(e,p,a) → valeur ou undefined, o.defaut(e,p), o.resoudre(e) remplit e.w (points) et e.d (texte),
   o.tete(e), o.choix(e), o.revele(e), o.dit(e,v,p), o.cloture(e), o.stop(e) */
const simul=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
 nM(e){ return typeof o.n==='function'?o.n(e):o.n; },
 init(e){ e.i=0; e.qui=actifs(); o.debut?.(e); this.tour(e); },
 tour(e){ e.qui=e.qui.filter(vit); if(e.qui.length<2) return this.clore(e); e.r={}; e.w={}; e.d={}; o.manche?.(e); phase('choix',o.duree); },
 action(e,p,a){ if(S.p!=='choix'||!e.qui.includes(p)||e.r[p]!==undefined||!a||typeof a!=='object') return; const v=o.lire(e,p,a); if(v===undefined||v===null) return; e.r[p]=v; if(e.qui.every(i=>e.r[i]!==undefined||!vit(i))) this.res(e); },
 res(e){ if(o.defaut) for(const i of e.qui) if(e.r[i]===undefined){ const v=o.defaut(e,i); if(v!==undefined) e.r[i]=v; } o.resoudre(e); for(const i in e.w) if(e.w[i]) gagner(i,e.w[i]); phase('res',o.pause||6500); },
 fin(e){ if(S.p==='choix') this.res(e); else if(++e.i<this.nM(e)&&!o.stop?.(e)) this.tour(e); else this.clore(e); },
 clore(e){ o.cloture?.(e); terminer(); },
 vue(e){ const N=this.nM(e), a=pc(`Manche ${Math.min(e.i+1,N)} sur ${N}`)+(o.tete?o.tete(e):''), joue=e.qui.includes(moi);
  if(S.p==='res') return {a,b:o.revele(e),d:`<div class="carte">${e.qui.filter(i=>S.j[i]).map(i=>rang(nom(i)+(e.r[i]!==undefined&&o.dit?' · '+o.dit(e,e.r[i],i):''),e.d[i]??fmt(e.w[i]||0))).join('')}</div>`};
  const n=pc(`${e.qui.filter(i=>e.r[i]!==undefined).length} sur ${e.qui.filter(vit).length} ont joué…`);
  if(!joue) return {a,b:h2('👀 Tu regardes cette partie'),d:n};
  if(e.r[moi]!==undefined) return {a,b:boite(`✅ C’est envoyé${o.dit?' : <b>'+o.dit(e,e.r[moi],moi)+'</b>':''}`),d:n};
  return {a,b:o.choix(e),d:n}; }});

/* ---------- Banques ---------- */
const LOTS=[['🏺','Le vase de tante Odile'],['🖼️','Un tableau peint avec les pieds'],['⌚','Une montre qui avance de 3 jours'],['🎻','Un violon qui ne joue que faux'],['💍','Une bague trouvée dans un gâteau'],['🧸','Un nounours qui a tout vu'],['📻','Une radio qui capte la Lune'],['🗿','Une statue qui fait la tête'],['🎩','Un chapeau à lapin (lapin non fourni)'],['🕰️','Une horloge qui sonne 13 coups'],['🪙','Une pièce de pirate gluante'],['🧭','Une boussole qui indique le frigo'],['📜','Une carte au trésor illisible'],['🥾','Une botte de géant (une seule)'],['🎮','Une console qui sent le grenier'],['💎','Un caillou très, très brillant'],['🦖','Une dent de dinosaure (garantie)'],['🛼','Des patins à roulettes à réaction'],['🧳','Une valise fermée depuis 1970'],['🪔','Une lampe qu’on n’ose pas frotter'],['🏆','La coupe du tournoi de belote 1988'],['📷','Un appareil photo qui floute tout'],['🪕','Un banjo de cow-boy'],['👑','Une couronne en carton doré'],['🧪','Une potion couleur grenadine'],['📚','Un livre dédicacé par un inconnu'],['🔭','La longue-vue d’un capitaine'],['🎷','Un saxophone cabossé'],['🪆','Des poupées qui s’emboîtent à l’infini'],['🛷','Une luge pour l’été'],['🧲','Un aimant qui attire les ennuis'],['🦚','Un éventail en plumes de paon']];
const CIES=[['🍌','Banane Corp'],['🚀','Fusée & Fils'],['🥿','Pantoufle SA'],['🧦','Chaussette Max'],['🦆','Canard Industries'],['🧀','Fromagex'],['🛸','Soucoupe Tech'],['🍕','Pizzanova'],['🐌','Escargot Express'],['🎈','Ballon Holding'],['🧻','Rouleau d’Or'],['🦖','Dino Énergie'],['🥐','Croissant Capital'],['🪥','Brosse Royale'],['🐙','Poulpe Logistique'],['🎸','Riff Records'],['🍄','Champi Bio'],['🧲','Aimant Mondial'],['🛼','Roulette Rapide'],['🌵','Cactus Cloud'],['🍩','Beignet Bank'],['🦔','Hérisson Sécurité'],['🎩','Chapeau Magique SA'],['🧃','Jus Galactique'],['🐧','Pingouin Froid & Co'],['🪁','Cerf-Volant Airlines'],['🥦','Brocoli Power'],['🎲','Dé Pipé Assurances'],['🦄','Licorne Digitale'],['🧸','Nounours Immobilier']];
const RUMEURS=[['On murmure que {s} va s’écrouler','Le patron de {s} vient de vendre sa voiture…','Les clients de {s} sont furieux','Un expert crie « Fuyez {s} ! »','{s} a raté son grand lancement','Le chat du PDG de {s} a mangé les comptes'],
 ['Rien de neuf chez {s}, on s’ennuie','{s} fait du surplace','Calme plat pour {s}','Les analystes bâillent devant {s}','{s} ? Ni chaud ni froid','{s} attend la suite, comme tout le monde'],
 ['On murmure que {s} va s’envoler','Un initié a vu {s} sabler le champagne','{s} vient de signer un énorme contrat','Tout le monde parle de {s} au lycée','Les stars s’arrachent les produits {s}','{s} a inventé un truc génial, paraît-il']];
const PROJETS=['Une piscine à vagues sur la place','Un toboggan géant à la mairie','Des bancs chauffants au parc','Un festival de la frite','Une piste cyclable sur les toits','Un mini-zoo de poules naines','Le wifi gratuit partout','Une statue du maire en chocolat','Une patinoire en plein été','Un cinéma en plein air','Des lampadaires qui chantent','Un concours de grimaces annuel','Un téléphérique vers la boulangerie','Un mur d’escalade à l’école','Une fontaine de sirop de grenadine','Une ludothèque ouverte la nuit','Des trottinettes pour les mamies','Un parc à chiens avec spa','Une grande fête de la soupe','Un skatepark lumineux','Une plage artificielle','Un potager géant partagé','Un musée de la chaussette perdue','Des feux rouges qui racontent des blagues','Un karaoké municipal','Une tyrolienne au-dessus du marché','Un labyrinthe de maïs','Des cours de cuisine gratuits','Un orchestre de rue permanent','Une salle d’arcade rétro','Des toilettes publiques de luxe','Un festival de cerfs-volants'];
const MINES=['Gouffre du Hibou','Trou du Coyote','Puits Mirabelle','Galerie Zigzag','Faille du Pirate','Mine Biscotte','Grotte aux Échos','Filon Fou-Fou'];
const MARQ=['🟥','🟦','🟩','🟨','🟪','🟧','🟫','⬜','🔶','🔷'];
const BULLE=[0,5,10,16,23,31,40,50,61,73,86];
const COLL=[['🌲','Colline du bois'],['🏰','Colline du fort'],['🗼','Colline de la tour']];
const lot=(e,k)=>LOTS[e.lots[k]]||LOTS[0];
const vueLot=(e,v)=>{ const L=lot(e,e.i); return boite(`<div class="gros">${L[0]}</div><h2>${L[1]}</h2>${v}`); };
const PAS_H=700, prixH=()=>Math.max(0,100-5*Math.floor((S.duree-Math.max(0,S.fin-Date.now()))/PAS_H));
const R8={}; // mémoire des robots (seulement dans la page du robot)

/* ---------- Le butin des pirates : propositions ---------- */
function propsButin(e){ const c=e.cap, l=e.qui.filter(vit), eq=l.filter(i=>i!==c), n=l.length, out=[];
 const fait=(t,parts)=>{ const s={}; for(const i of l) s[i]=0; Object.assign(s,parts); s[c]+=100-somme(Object.values(s)); out.push({t,s}); };
 const eg=Math.floor(100/n), p1={}; for(const i of l) p1[i]=eg; fait('⚖️ Parts égales',p1);
 const g=Math.floor(50/Math.max(1,eq.length)), p2={[c]:50}; for(const i of eq) p2[i]=g; fait('🍗 Le capitaine d’abord',p2);
 const al=melange(eq).slice(0,Math.max(1,Math.floor(n/2))), q=Math.floor(60/al.length), p3={[c]:40}; for(const i of al) p3[i]=q; fait('🤫 Alliance secrète',p3);
 fait('👑 Tout pour moi',{[c]:100}); return out; }

Object.assign(JEUX,{
/* 1. Enchère scellée */
 b8scellee:simul({ico:'🔨',nom:'Enchère scellée',txt:'100 pièces, 6 trésors : mise en secret, le plus offrant gagne',n:6,duree:25000,
  debut(e){ e.or={}; for(const i of e.qui) e.or[i]=100; e.lots=tirerNeuf('B8LOTS',LOTS.length,6); },
  manche(e){ e.v=20+hasard(9)*5; },
  tete:e=>vueLot(e,`<p>Vaut <b>${e.v} points</b></p>`)+(e.qui.includes(moi)?pc(`💰 Ta bourse : <b>${e.or[moi]}</b> pièces · chaque pièce gardée vaudra ½ point à la fin`):'')+pc('Le plus offrant paie sa mise et gagne le lot. Égalité au sommet : personne ne l’a !'),
  lire:(e,p,a)=>nb(a,0,e.or[p]), defaut:()=>0, dit:(e,v)=>v+' 💰',
  choix:e=>h2('Ta mise secrète ?')+pave([0,5,10,15,20,25,30,40,50,60,80,100],e.or[moi])+numero('Montant exact…'),
  resoudre(e){ const l=e.qui.filter(i=>e.r[i]!==undefined), mx=Math.max(0,...l.map(i=>e.r[i])), t=l.filter(i=>e.r[i]===mx); e.gag=null; e.mx=mx; e.ex=mx>0&&t.length>1;
   if(mx>0&&t.length===1){ e.gag=t[0]; e.or[t[0]]-=mx; e.w[t[0]]=e.v; } },
  revele:e=>boite(e.gag?`<h2>🏆 ${nom(e.gag)} l’emporte pour ${e.mx} pièces</h2><p>+${e.v} points</p>`:e.ex?'<h2>🤝 Égalité au sommet</h2><p>Personne ne cède : le lot part à la casse !</p>':'<h2>Personne n’a misé 🤷</h2>'),
  cloture(e){ for(const i of e.qui) gagner(i,(e.or[i]||0)/2); }}),

/* 2. Le prix qui baisse (enchère hollandaise, en direct) */
 b8hollande:{ico:'🌷',nom:'Le prix qui baisse',txt:'Le prix chute à vue d’œil : le premier qui tape achète… pas trop tôt !',libre:true,
  init(e){ e.qui=actifs(); e.tot={}; for(const i of e.qui) e.tot[i]=0; e.lots=tirerNeuf('B8LOTS',LOTS.length,6); e.i=0; this.tour(e); },
  tour(e){ e.qui=e.qui.filter(vit); if(e.qui.length<2) return this.clore(e); e.pv={}; for(const i of e.qui) e.pv[i]=20+hasard(15)*5; e.px=100; e.gag=null; phase('pret',4000); },
  action(e,p,a){ if(S.p!=='baisse'||!e.qui.includes(p)||e.gag||a.o!==1) return; e.gag=p; e.px=prixH(); e.gain=e.pv[p]-e.px; e.tot[p]+=e.gain; phase('res',5500); },
  fin(e){ if(S.p==='pret') phase('baisse',PAS_H*21); else if(S.p==='baisse'){ e.px=0; phase('res',4500); } else if(++e.i<6) this.tour(e); else this.clore(e); },
  clore(e){ for(const i of e.qui) gagner(i,Math.max(0,40+(e.tot[i]||0))); terminer(); },
  vue(e){ const j=e.qui.includes(moi), a=pc(`Lot ${e.i+1} sur 6`)+vueLot(e,j?`<p>Pour toi, il vaut <b>${e.pv[moi]} points</b><br><small>Chacun a sa propre valeur, cachée</small></p>`:''),
   d=pc(`Le prix part de 100 et baisse de 5 toutes les 0,7 seconde. Le premier qui tape achète à ce prix et gagne <b>sa valeur − le prix</b> : trop tôt, tu perds des points ; trop tard, un autre rafle l’affaire.${j?` Ton capital : <b>${40+e.tot[moi]}</b> points`:''}`);
   if(S.p==='res') return {a,b:boite(e.gag?`<h2>🙋 ${nom(e.gag)} achète à ${e.px} !</h2><p>L’objet valait ${e.pv[e.gag]} pour ${e.gag===moi?'toi':'lui'} : <b>${fmt(e.gain)}</b> ${e.gain<0?'😬':'😎'}</p>`:'<h2>Personne n’a tapé 🤷</h2><p>Le lot repart au grenier.</p>'),d};
   const px=S.p==='baisse'?prixH():100, b=boite(`<p>${S.p==='pret'?'Prix de départ':'Prix actuel'}</p><div class="gros">${px} 💰</div>`);
   return {a,b:b+(!j?pc('👀 Tu regardes cette partie'):S.p==='pret'?pc('⏳ Prépare-toi, ça va descendre…'):bt({o:1},`🙋 Je prends à ${px} !`,'pri large')),d}; }},

/* 3. La valise mystère */
 b8valise:simul({ico:'🧳',nom:'La valise mystère',txt:'Chacun a une estimation floue : gare à la malédiction du gagnant',n:6,duree:25000,
  debut(e){ e.tot={}; for(const i of e.qui) e.tot[i]=0; },
  manche(e){ e.V=30+hasard(19)*5; e.est={}; for(const i of e.qui) e.est[i]=Math.max(5,e.V+(hasard(11)-5)*5); },
  tete:e=>boite(`<div class="gros">🧳</div><h2>Valise n°${e.i+1}</h2>${e.qui.includes(moi)?`<p>Ton expert l’estime à <b>${e.est[moi]} points</b><br><small>Il peut se tromper de 25 dans un sens ou dans l’autre… comme ceux des autres</small></p>`:''}`)+(e.qui.includes(moi)?pc(`Le plus offrant paie son offre et gagne le contenu de la valise. Ton capital : <b>${40+e.tot[moi]}</b> points`):''),
  lire:(e,p,a)=>nb(a,0,150), defaut:()=>0, dit:(e,v,p)=>`offre ${v} (estimait ${e.est[p]})`,
  choix:e=>h2('Ton offre secrète ?')+pave([0,10,20,30,40,50,60,70,80,90,100,120],150)+numero('Offre exacte…'),
  resoudre(e){ const l=e.qui.filter(i=>e.r[i]!==undefined); for(const i of e.qui) e.d[i]='—'; e.gag=null; if(!l.length||Math.max(...l.map(i=>e.r[i]))<=0) return;
   const g=meilleur(l,e.r), gain=e.V-e.r[g]; e.gag=g; e.gain=gain; e.tot[g]+=gain; e.d[g]=`🏆 ${fmt(gain)}`; },
  revele:e=>boite(`<h2>La valise contenait ${e.V} points !</h2>`+(e.gag?`<p>${nom(e.gag)} l’a payée ${e.r[e.gag]} : <b>${fmt(e.gain)}</b> ${e.gain<0?'😱 la malédiction du gagnant !':'😎'}</p>`:'<p>Personne n’en a voulu.</p>')),
  cloture(e){ for(const i of e.qui) gagner(i,Math.max(0,40+(e.tot[i]||0))); }}),

/* 4. À la criée (en direct) */
 b8criee:{ico:'📢',nom:'À la criée',txt:'Enchères en direct : surenchéris avant que le marteau tombe',libre:true,
  init(e){ e.qui=actifs(); e.or={}; for(const i of e.qui) e.or[i]=100; e.lots=tirerNeuf('B8LOTS',LOTS.length,5); e.i=0; this.tour(e); },
  tour(e){ e.qui=e.qui.filter(vit); if(e.qui.length<2) return this.clore(e); e.v=20+hasard(9)*5; e.px=0; e.chef=null; e.h=[]; phase('crie',12000); },
  action(e,p,a){ if(S.p!=='crie'||!e.qui.includes(p)||p===e.chef) return; const o=a.o; if(!Number.isInteger(o)||o<=e.px||o>e.px+20||o>e.or[p]) return; e.px=o; e.chef=p; e.h=[[p,o],...e.h].slice(0,4); phase('crie',6000); },
  fin(e){ if(S.p==='crie'){ if(e.chef){ e.or[e.chef]-=e.px; gagner(e.chef,e.v); } phase('res',4500); } else if(++e.i<5) this.tour(e); else this.clore(e); },
  clore(e){ for(const i of e.qui) gagner(i,(e.or[i]||0)/2); terminer(); },
  vue(e){ const a=pc(`Lot ${e.i+1} sur 5`)+vueLot(e,`<p>Vaut <b>${e.v} points</b></p>`), j=e.qui.includes(moi), bo=pc(`💰 Bourses : ${e.qui.filter(i=>S.j[i]).map(i=>nom(i)+' '+(+e.or[i])).join(' · ')} — ½ point par pièce gardée`)+pc('Chaque surenchère relance le compte à rebours (6 s). Quand il tombe à zéro, le dernier enchérisseur paie et gagne le lot.');
   if(S.p==='res') return {a,b:boite(e.chef?`<h2>🔨 Adjugé à ${nom(e.chef)} pour ${e.px} pièces !</h2><p>+${e.v} points</p>`:'<h2>🔨 Pas preneur…</h2><p>Le lot repart au grenier.</p>'),d:bo};
   const b=boite(`<p>Offre actuelle</p><div class="gros">${e.px} 💰</div><p>${e.chef?(e.chef===moi?'C’est toi qui mènes ! 😎':'par '+nom(e.chef)):'Personne pour l’instant'}</p>`)+(e.h.length>1?pc(e.h.slice(1).map(([p,o])=>nom(p)+' '+(+o)).join(' · ')):'');
   const c=!j?'':e.chef===moi?pc('Croise les doigts… 🤞'):choix([5,10,20].map(d=>bt(e.px+d<=e.or[moi]?{o:e.px+d}:null,`+${d} → ${e.px+d}`)));
   return {a,b:b+c,d:bo}; }},

/* 5. Tout le monde paie */
 b8touspaient:simul({ico:'💸',nom:'Tout le monde paie',txt:'La plus grosse mise gagne le prix… mais chacun paie la sienne',n:5,duree:25000,
  debut(e){ e.or={}; for(const i of e.qui) e.or[i]=100; e.lots=tirerNeuf('B8LOTS',LOTS.length,5); },
  manche(e){ e.v=30+hasard(9)*5; },
  tete:e=>vueLot(e,`<p>Prix : <b>${e.v} points</b></p>`)+(e.qui.includes(moi)?pc(`🪙 Tes jetons : <b>${e.or[moi]}</b> · perdants ou gagnants, tout le monde paie sa mise ! ½ point par jeton gardé à la fin`):''),
  lire:(e,p,a)=>nb(a,0,e.or[p]), defaut:()=>0, dit:(e,v)=>v+' 🪙',
  choix:e=>h2('Combien tu sacrifies ?')+pave([0,5,10,15,20,25,30,40,50,70,100],e.or[moi])+numero('Montant exact…'),
  resoudre(e){ const l=e.qui.filter(i=>e.r[i]!==undefined), mx=Math.max(0,...l.map(i=>e.r[i])), t=mx>0?l.filter(i=>e.r[i]===mx):[]; e.t=t;
   for(const i of l){ e.or[i]-=e.r[i]; e.d[i]=e.r[i]?`−${e.r[i]} 🪙`:'—'; } for(const i of t){ e.w[i]=e.v/t.length; e.d[i]=`🏆 +${Math.round(e.v/t.length)}`; } },
  revele:e=>boite(e.t.length?`<h2>🏆 ${e.t.map(nom).join(' et ')} ${e.t.length>1?'se partagent':'remporte'} le prix</h2><p>Les autres ont payé pour rien 😬</p>`:'<h2>Personne n’a misé : le prix s’envole 🕊️</h2>'),
  cloture(e){ for(const i of e.qui) gagner(i,(e.or[i]||0)/2); }}),

/* 6. Partage du gâteau */
 b8gateau:simul({ico:'🎂',nom:'Partage du gâteau',txt:'Réclame tes parts : si le total dépasse le gâteau, personne ne mange',n:6,duree:20000,
  manche(e){ const n=e.qui.length; e.P=2*n+hasard(2*n+1); },
  tete:e=>boite(`<div class="gros">🎂</div><h2>${e.P} parts pour ${e.qui.length} gourmands</h2><p>Si vous demandez ${e.P} parts ou moins au total : chacun mange les siennes (5 points la part). Plus, et tout s’écrase !</p>`),
  lire:(e,p,a)=>nb(a,0,e.P), defaut:()=>0, dit:(e,v)=>v+' 🍰',
  choix:e=>h2('Combien de parts tu réclames ?')+pave([...Array(e.P+1).keys()],e.P,6),
  resoudre(e){ e.tot=somme(e.qui.map(i=>e.r[i]||0)); e.ok=e.tot<=e.P; if(e.ok) for(const i of e.qui) e.w[i]=(e.r[i]||0)*5; else for(const i of e.qui) e.d[i]='💥 0'; },
  revele:e=>boite(e.ok?`<h2>😋 ${e.tot} parts sur ${e.P} : tout le monde mange !</h2>`:`<h2>💥 ${e.tot} parts demandées pour ${e.P}…</h2><p>Le gâteau s’écrase par terre. Bravo les goinfres.</p>`)}),

/* 7. Bourse express */
 b8bourse:simul({ico:'📈',nom:'Bourse express',txt:'Rumeurs et krachs : fais fructifier tes 100 € en 6 séances',n:6,duree:25000,
  debut(e){ e.co=tirerNeuf('B8CIES',CIES.length,3); e.po={}; for(const i of e.qui) e.po[i]=100; },
  manche(e){ e.ten=melange([28,2,-24]).map(x=>x+hasard(9)-4); const k=hasard(3), d=Math.sign(Math.round(e.ten[k]/10)), dd=ch(.7)?d:pic([-1,0,1].filter(x=>x!==d)); e.rk=k; e.rum=pic(RUMEURS[dd+1]).replace('{s}',CIES[e.co[k]].join(' ')); },
  tete:e=>boite(`<p>📰 Rumeur du jour</p><h2>« ${e.rum} »</h2><small>Les rumeurs disent vrai… la plupart du temps. Et si tout le monde se rue sur la même action, elle rapporte moins !</small>`)+(e.qui.includes(moi)?pc(`💼 Ton portefeuille : <b>${e.po[moi]} €</b> (½ point par euro à la fin)`):''),
  lire:(e,p,a)=>nb(a,0,3), defaut:()=>3, dit:(e,v)=>v===3?'💤 Livret':CIES[e.co[v]].join(' '),
  choix:e=>h2('Où places-tu tout ton argent ?')+choix([...e.co.map((k,i)=>bt({c:i},CIES[k].join(' '))),bt({c:3},'💤 Livret (+2 %)')]),
  resoudre(e){ const n=[0,0,0,0]; for(const i of e.qui) if(e.r[i]!==undefined) n[e.r[i]]++; e.vr=e.ten.map((t,k)=>t-6*Math.max(0,n[k]-1));
   for(const i of e.qui){ const c=e.r[i]??3, r=c===3?2:e.vr[c]; e.po[i]=Math.max(1,Math.round(e.po[i]*(1+r/100))); e.d[i]=`${fmt(r)} % → ${e.po[i]} €`; } },
  revele:e=>boite('<h2>🔔 Clôture de la séance</h2>'+e.co.map((k,i)=>rang(CIES[k].join(' '),`${e.ten[i]>10?'📈':e.ten[i]<-10?'📉':'➖'} ${fmt(e.vr[i])} %`)).join('')),
  cloture(e){ for(const i of e.qui) gagner(i,(e.po[i]||0)/2); }}),

/* 8. La cagnotte commune */
 b8cagnotte:simul({ico:'🫙',nom:'La cagnotte commune',txt:'Mets des pièces au pot : il grossit et se partage… les radins en profitent',n:6,duree:20000,
  manche(e){ e.mult=e.qui.length===2?1.5:2; },
  tete:e=>boite(`<div class="gros">🫙</div><p>Tu reçois <b>10 pièces</b>. Ce que tu mets au pot est multiplié par <b>${e.mult}</b> puis partagé entre tous. Ce que tu gardes reste à toi.</p>`)+(e.moy!==undefined?pc(`La manche d’avant, chacun a mis ${String(e.moy).replace('.',',')} pièces en moyenne`):''),
  lire:(e,p,a)=>nb(a,0,10), defaut:()=>0, dit:(e,v)=>v+' au pot',
  choix:()=>h2('Combien tu mets au pot ?')+pave([...Array(11).keys()],10,6),
  resoudre(e){ const l=e.qui, pot=somme(l.map(i=>e.r[i]||0)); e.pot=pot; e.part=pot*e.mult/l.length; e.moy=Math.round(pot/l.length*10)/10; for(const i of l) e.w[i]=Math.round(10-(e.r[i]||0)+e.part); },
  revele:e=>boite(`<h2>Pot : ${e.pot} × ${e.mult} = ${Math.round(e.pot*e.mult)}</h2><p>Soit ${e.part.toFixed(1).replace('.',',')} pièces pour chacun, en plus de ce qu’il a gardé.</p>`)}),

/* 9. Le tribut du dragon */
 b8tribut:simul({ico:'🐉',nom:'Le tribut du dragon',txt:'Payez assez d’or ensemble, sinon il brûle le village… et le plus radin',n:5,duree:22000,
  debut(e){ e.or={}; for(const i of e.qui) e.or[i]=30; },
  manche(e){ e.D=Math.ceil(e.qui.length*3.5); },
  tete:e=>boite(`<div class="gros">🐉</div><h2>Le dragon exige ${e.D} pièces d’or</h2><p>Atteint ensemble : village sauvé, <b>+15 points</b> pour tous. Raté : rien, et le plus radin se fait griller 5 pièces de plus. L’or payé est perdu dans tous les cas, l’or gardé vaut 1 point à la fin.</p>`)+(e.qui.includes(moi)?pc(`🪙 Ton or : <b>${e.or[moi]}</b>`):''),
  lire:(e,p,a)=>nb(a,0,Math.min(10,e.or[p])), defaut:()=>0, dit:(e,v)=>v+' 🪙',
  choix:e=>h2('Combien tu donnes ?')+pave([...Array(11).keys()],Math.min(10,e.or[moi]),6),
  resoudre(e){ const l=e.qui; e.tot=somme(l.map(i=>e.r[i]||0)); for(const i of l) e.or[i]-=e.r[i]||0; e.ok=e.tot>=e.D; e.grill=[];
   if(e.ok) for(const i of l) e.w[i]=15; else { const mn=Math.min(...l.map(i=>e.r[i]||0)); e.grill=l.filter(i=>(e.r[i]||0)===mn); for(const i of e.grill){ e.or[i]=Math.max(0,e.or[i]-5); e.d[i]='🔥 −5 or'; } } },
  revele:e=>boite(e.ok?`<h2>🎉 ${e.tot} pièces sur ${e.D} : le dragon repart content !</h2>`:`<h2>🔥 Seulement ${e.tot} sur ${e.D}…</h2><p>Le village flambe. Grillé${e.grill.length>1?'s':''} : ${e.grill.map(nom).join(', ')}</p>`),
  cloture(e){ for(const i of e.qui) gagner(i,e.or[i]||0); }}),

/* 10. Le vote du budget */
 b8budget:simul({ico:'🏛️',nom:'Le vote du budget',txt:'Chacun a ses projets chouchous en secret : dépense ton influence',n:5,duree:30000,
  debut(e){ e.inf={}; for(const i of e.qui) e.inf[i]=12; e.pj=tirerNeuf('B8PROJ',PROJETS.length,15); },
  manche(e){ e.k=e.pj.slice(e.i*3,e.i*3+3); e.pv={}; for(const i of e.qui) e.pv[i]=melange([5,20,40]); },
  tete:e=>pc(`La mairie ne financera qu’un seul projet : celui qui a le plus de voix. Chacun gagne ce que le projet élu vaut <b>pour lui</b> (les valeurs des autres sont secrètes). Tu as 1 voix gratuite, et tu peux en acheter avec ton influence.${e.qui.includes(moi)?` Ton influence : <b>${e.inf[moi]}</b> (2 points par jeton gardé à la fin)`:''}`),
  lire:(e,p,a)=>{ const c=nb(a,0,2), s=a.s===undefined?0:a.s; if(c===undefined||![0,2,4].includes(s)||s>e.inf[p]) return; return [c,s]; },
  dit:(e,v)=>`${esc(PROJETS[e.k[v[0]]])} · ${1+v[1]} voix`,
  choix:e=>h2('Pour quel projet tu votes ?')+e.k.map((k,c)=>`<div class="carte"><p><b>${PROJETS[k]}</b><br>Pour toi : <b>${e.pv[moi][c]} points</b></p>${choix([0,2,4].map(s=>bt(s<=e.inf[moi]?{c,s}:null,`${1+s} voix${s?' (−'+s+' 🎖️)':''}`)))}</div>`).join(''),
  resoudre(e){ const v=[0,0,0]; for(const i of e.qui) if(e.r[i]){ v[e.r[i][0]]+=1+e.r[i][1]; e.inf[i]-=e.r[i][1]; } e.v=v; const mx=Math.max(...v), t=[0,1,2].filter(c=>v[c]===mx); e.g=t[hasard(t.length)];
   for(const i of e.qui) e.w[i]=e.pv[i][e.g]; },
  revele:e=>boite(`<h2>🏛️ Élu : ${PROJETS[e.k[e.g]]}</h2>`+e.k.map((k,c)=>rang(PROJETS[k],e.v[c]+' voix')).join('')),
  cloture(e){ for(const i of e.qui) gagner(i,(e.inf[i]||0)*2); }}),

/* 11. La ruée vers l'or */
 b8filon:simul({ico:'⛏️',nom:'La ruée vers l’or',txt:'Choisis ta mine : seul tu ramasses tout, à plusieurs on partage',n:6,duree:20000,
  debut(e){ e.m=borne(e.qui.length+1,3,8); e.mi=Array.from({length:e.m},()=>15+hasard(8)*5); },
  tete:e=>pc('Chaque pépite vaut 1 point. L’or d’une mine est partagé entre tous ceux qui y descendent. Une mine délaissée grossit de 10 pépites, une mine vidée se remplit un peu au hasard.'),
  lire:(e,p,a)=>nb(a,0,e.m-1), dit:(e,v)=>MINES[v],
  choix:e=>h2('Dans quelle mine tu descends ?')+choix(e.mi.map((g,k)=>bt({c:k},`⛏️ ${MINES[k]}<br><b>${g} pépites</b>`))),
  resoudre(e){ const n=e.mi.map(()=>[]); for(const i of e.qui) if(e.r[i]!==undefined) n[e.r[i]].push(i); e.av=[...e.mi]; e.n=n.map(l=>l.length);
   n.forEach((l,k)=>{ for(const i of l) e.w[i]=e.mi[k]/l.length; e.mi[k]=l.length?10+hasard(7)*5:e.mi[k]+10; }); },
  revele:e=>boite('<h2>⛏️ Le partage</h2>'+e.av.map((g,k)=>rang(`${MINES[k]} (${g})`,e.n[k]?`${e.n[k]} mineur${e.n[k]>1?'s':''} → ${Math.round(g/e.n[k])} chacun`:'personne')).join(''))}),

/* 12. Guerre des prix */
 b8prix:simul({ico:'🍋',nom:'Guerre des prix',txt:'Ton stand de limonade : prix bas pour la foule, prix haut pour la marge',n:6,duree:20000,
  tete:e=>boite(`<div class="gros">🍋</div><p>Chaque verre te coûte 1 €. Tu as <b>2 clients fidèles</b>, et <b>${4*e.qui.length} passants</b> vont tous chez le moins cher (partagés en cas d’égalité). 1 point pour 3 € de bénéfice.</p>`)+(e.der?pc(`Manche d’avant : le moins cher était à ${e.der} €`):''),
  lire:(e,p,a)=>nb(a,1,10), dit:(e,v)=>v+' €',
  choix:()=>h2('Ton prix du verre ?')+pave([1,2,3,4,5,6,7,8,9,10],10,5),
  resoudre(e){ e.bas=null; const l=e.qui.filter(i=>e.r[i]!==undefined); if(!l.length) return; const mn=Math.min(...l.map(i=>e.r[i])), bas=l.filter(i=>e.r[i]===mn), F=4*e.qui.length; e.der=mn;
   for(const i of l){ const cl=2+(bas.includes(i)?F/bas.length:0), pr=(e.r[i]-1)*cl; e.w[i]=pr/3; e.d[i]=`${Math.round(cl*10)/10} clients → ${fmt(pr/3)}`; } e.bas=bas; },
  revele:e=>boite(e.bas?`<h2>🏷️ Le moins cher : ${e.der} €</h2><p>La foule file chez ${e.bas.map(nom).join(' et ')}</p>`:'<h2>Tous les stands sont restés fermés</h2>')}),

/* 13. La bulle */
 b8bulle:simul({ico:'🫧',nom:'La bulle',txt:'Choisis quand revendre : plus tu attends, plus ça rapporte… si ça n’éclate pas',n:6,duree:20000,
  manche(e){ e.B=2+hasard(10); },
  tete:()=>pc('La bulle éclate au hasard entre le palier 2 et le palier 10… ou jamais. Si tu revends avant l’éclatement, tu touches en points le gain du palier. Le plus gourmand qui s’en sort gagne +15 en bonus.'),
  lire:(e,p,a)=>nb(a,1,10), dit:(e,v)=>'palier '+v,
  choix:()=>h2('À quel palier tu revends ?')+gr(5,BULLE.slice(1).map((g,k)=>bt({c:k+1},`<b>${k+1}</b><br><small>+${g}</small>`))),
  resoudre(e){ const l=e.qui.filter(i=>e.r[i]!==undefined), ok=l.filter(i=>e.r[i]<e.B), mx=Math.max(0,...ok.map(i=>e.r[i]));
   for(const i of l){ if(e.r[i]<e.B){ e.w[i]=BULLE[e.r[i]]+(e.r[i]===mx?15:0); } else e.d[i]='💥 0'; } },
  revele:e=>boite(e.B>10?'<h2>🫧 La bulle n’a jamais éclaté !</h2><p>Les prudents s’en mordent les doigts.</p>':`<h2>💥 La bulle a éclaté au palier ${e.B}</h2><p>Tous ceux qui ont visé ${e.B} ou plus repartent les mains vides.</p>`)}),

/* 14. Le butin des pirates */
 b8butin:{ico:'🏴‍☠️',nom:'Le butin des pirates',txt:'Le capitaine partage 100 pièces : l’équipage vote, sinon pas de butin',
  init(e){ e.qui=actifs(); e.caps=melange(e.qui).slice(0,Math.min(e.qui.length,5)); e.i=0; this.tour(e); },
  tour(e){ e.qui=e.qui.filter(vit); while(e.i<e.caps.length&&!vit(e.caps[e.i])) e.i++; if(e.qui.length<2||e.i>=e.caps.length) return terminer(); e.cap=e.caps[e.i]; e.props=propsButin(e); e.ch=-1; e.r={}; phase('prop',25000); },
  action(e,p,a){
   if(S.p==='prop'&&p===e.cap&&Number.isInteger(a.c)&&a.c>=0&&a.c<e.props.length){ e.ch=a.c; phase('vote',15000); }
   else if(S.p==='vote'&&e.qui.includes(p)&&p!==e.cap&&e.r[p]===undefined&&(a.v===0||a.v===1)){ e.r[p]=a.v; if(e.qui.every(i=>i===e.cap||e.r[i]!==undefined||!vit(i))) this.res(e); } },
  res(e){ const l=e.qui.filter(vit), oui=1+l.filter(i=>i!==e.cap&&e.r[i]===1).length; e.oui=oui; e.acc=oui*2>l.length; if(e.acc){ const s=e.props[e.ch].s; for(const i in s) if(S.j[i]) gagner(i,s[i]/2); } phase('res',5500); },
  fin(e){ if(S.p==='prop'){ e.ch=hasard(e.props.length); phase('vote',15000); } else if(S.p==='vote') this.res(e); else { e.i++; this.tour(e); } },
  vue(e){ const a=pc(`Capitaine ${e.i+1} sur ${e.caps.length} · 🏴‍☠️ ${nom(e.cap)}`), cap=e.cap===moi, part=(s)=>e.qui.filter(i=>S.j[i]).map(i=>rang(nom(i)+(i===e.cap?' 🏴‍☠️':''),(+s[i]||0)+' 🪙')).join('');
   if(S.p==='prop') return cap?{a,b:h2('Choisis ton partage')+pc('Il faut plus de la moitié de l’équipage (toi compris) pour le oui, sinon personne n’a rien.')+e.props.map((p,k)=>`<div class="carte">${bt({c:k},p.t,'large')}${part(p.s)}</div>`).join('')}:{a,b:h2('Le capitaine compte les pièces… 🪙')+pc('Il va proposer un partage des 100 pièces. Ensuite, tout l’équipage vote : sans majorité de oui, personne n’a rien. 1 pièce = ½ point.')};
   const P=e.props[e.ch]||e.props[0];
   if(S.p==='vote') return {a,b:boite(`<h2>${P.t}</h2>`+part(P.s)),c:cap?pc('L’équipage vote… 😬'):!e.qui.includes(moi)?'':e.r[moi]===undefined?h2(`Tu touches ${+P.s[moi]||0} pièces. D’accord ?`)+choix([bt({v:1},'👍 Oui'),bt({v:0},'👎 Non')]):pc('✅ Vote envoyé'),d:pc(`${Object.keys(e.r).length} vote(s) sur ${e.qui.filter(vit).length-1}`)};
   return {a,b:boite(e.acc?`<h2>🎉 Partage accepté (${e.oui} oui)</h2>`:`<h2>🦈 Refusé ! (${e.oui} oui seulement)</h2><p>Le capitaine file à la planche, et personne n’a rien.</p>`)+boite(`<p>${P.t}</p>`+part(P.s)),c:`<div class="carte">${e.qui.filter(i=>i!==e.cap&&S.j[i]).map(i=>rang(nom(i),e.r[i]===1?'👍':e.r[i]===0?'👎':'💤')).join('')}</div>`}; }},

/* 15. Offre et demande */
 b8negoce:simul({ico:'⚖️',nom:'Offre et demande',txt:'Vendeurs et acheteurs fixent un prix en secret : marché conclu ?',n:6,duree:25000,
  debut(e){ e.tot={}; for(const i of e.qui) e.tot[i]=0; },
  manche(e){ const m=melange(e.qui), k=Math.max(1,Math.floor(m.length/2)); e.ro={}; e.val={}; m.forEach((i,j)=>{ e.ro[i]=j<k?'v':'a'; e.val[i]=j<k?10+hasard(9)*5:50+hasard(9)*5; }); },
  tete:e=>e.qui.includes(moi)?boite(e.ro[moi]==='v'?`<div class="gros">🧺</div><h2>Tu es vendeur</h2><p>Ton panier te coûte <b>${e.val[moi]}</b>. Annonce ton prix minimum.</p>`:`<div class="gros">🛒</div><h2>Tu es acheteur</h2><p>Le panier vaut <b>${e.val[moi]}</b> pour toi. Annonce ton prix maximum.</p>`)+pc(`On associe le vendeur le moins exigeant à l’acheteur le plus offrant, et ainsi de suite : si le maximum de l’acheteur atteint le minimum du vendeur, la vente se fait au prix du milieu. Ton capital : <b>${30+e.tot[moi]}</b> points`):'',
  lire:(e,p,a)=>nb(a,0,100), dit:(e,v,p)=>`${e.ro[p]==='v'?'🧺 vend':'🛒 achète'} à ${v} (${e.ro[p]==='v'?'coût':'valeur'} ${e.val[p]})`,
  choix:e=>h2(e.ro[moi]==='v'?'Ton prix minimum ?':'Ton prix maximum ?')+pave([0,10,20,30,40,50,60,70,80,90,100],100)+numero('Prix exact…'),
  resoudre(e){ const ok=i=>e.r[i]!==undefined, A=e.qui.filter(i=>ok(i)&&e.ro[i]==='a').sort((x,y)=>e.r[y]-e.r[x]), V=e.qui.filter(i=>ok(i)&&e.ro[i]==='v').sort((x,y)=>e.r[x]-e.r[y]); e.deals=[];
   for(const i of e.qui) e.d[i]='pas d’affaire';
   for(let k=0;k<Math.min(A.length,V.length)&&e.r[A[k]]>=e.r[V[k]];k++){ const a=A[k], v=V[k], px=Math.round((e.r[a]+e.r[v])/2), ga=e.val[a]-px, gv=px-e.val[v]; e.tot[a]+=ga; e.tot[v]+=gv; e.d[a]=`achète à ${px} → ${fmt(ga)}`; e.d[v]=`vend à ${px} → ${fmt(gv)}`; e.deals.push([v,a,px]); } },
  revele:e=>boite(e.deals.length?'<h2>🤝 Affaires conclues</h2>'+e.deals.map(([v,a,px])=>rang(`${nom(v)} → ${nom(a)}`,px)).join(''):'<h2>Aucune affaire ! Trop gourmands…</h2>'),
  cloture(e){ for(const i of e.qui) gagner(i,Math.max(0,30+(e.tot[i]||0))); }}),

/* 16. Les trois collines */
 b8blotto:simul({ico:'⛰️',nom:'Les trois collines',txt:'Répartis 12 soldats sur 3 collines, puis bats chaque adversaire',n:4,duree:35000,
  manche(e){ e.hv=melange([1,2,3]); const l=[[4,4,4]]; while(l.length<6){ const a=hasard(13), b=hasard(13-a), p=melange([a,b,12-a-b]); if(!l.some(q=>q.join()===p.join())) l.push(p); } e.pre=l; },
  tete:e=>boite('<p>Contre chaque adversaire, la colline revient à qui y met le plus de soldats. Chaque colline gagnée rapporte sa valeur × 4.</p>'+COLL.map(([i,n],k)=>rang(i+' '+n,'vaut '+e.hv[k])).join('')),
  lire:(e,p,a)=>{ if(!Array.isArray(a.v)||a.v.length!==3) return; const v=a.v.map(x=>typeof x==='number'?x:parseInt(x,10)); if(!v.every(x=>Number.isInteger(x)&&x>=0&&x<=12)||somme(v)!==12) return; return v; },
  dit:(e,v)=>v.map((x,k)=>COLL[k][0]+x).join(' '),
  choix:e=>h2('Répartis tes 12 soldats')+pc('Choisis une répartition toute prête…')+choix(e.pre.map(v=>bt({v},v.map((x,k)=>COLL[k][0]+' '+x).join(' · '))))+pc('…ou écris la tienne (🌲 🏰 🗼, total 12) :')+`<form class="ligne" data-f="3">${COLL.map(([i,n])=>`<input inputmode="numeric" autocomplete="off" placeholder="${i}" aria-label="Soldats sur ${n}">`).join('')}<button class="pri">OK</button></form>`,
  resoudre(e){ const l=e.qui.filter(i=>e.r[i]); for(const p of l) for(const q of l) if(p!==q) for(let k=0;k<3;k++) if(e.r[p][k]>e.r[q][k]) e.w[p]=(e.w[p]||0)+e.hv[k]*4; },
  revele:e=>boite('<h2>⚔️ Bataille !</h2>'+COLL.map(([i,n],k)=>rang(`${i} ${n} (×${e.hv[k]})`,e.qui.filter(p=>e.r[p]).map(p=>nom(p)+' '+e.r[p][k]).join(' · '))).join(''))}),

/* 17. Le lac partagé */
 b8lac:simul({ico:'🎣',nom:'Le lac partagé',txt:'Pêchez sans vider le lac : les poissons repoussent… s’il en reste',n:7,duree:20000,
  debut(e){ e.cap=10*e.qui.length; e.st=e.cap; },
  stop:e=>e.st<=0,
  tete:e=>boite(`<div class="gros">🐟 ${e.st}</div><p>poissons dans le lac (maximum ${e.cap}). Après la pêche, ce qui reste se multiplie par 1,5.</p><div class="barre"><i style="width:${Math.round(e.st/e.cap*100)}%;background:var(--v)"></i></div>`)+pc('Chaque poisson pêché : 4 points. Si vous en demandez trop, on partage ce qu’il y a.'),
  lire:(e,p,a)=>nb(a,0,5), defaut:()=>0, dit:(e,v)=>'🎣 '+v,
  choix:()=>h2('Combien de poissons tu pêches ?')+gr(3,[0,1,2,3,4,5].map(k=>bt({c:k},k?'🐟'.repeat(k):'0 (repos)'))),
  resoudre(e){ const l=e.qui, dem=somme(l.map(i=>e.r[i]||0)), av=e.st; let pris=0; for(const i of l){ const n=dem<=av?(e.r[i]||0):Math.floor((e.r[i]||0)*av/dem); pris+=n; e.w[i]=n*4; e.d[i]=`${n} 🐟 → +${n*4}`; }
   e.dem=dem; e.av=av; e.reste=av-pris; e.st=e.reste>0?Math.min(e.cap,Math.round(e.reste*1.5)):0; },
  revele:e=>boite(`<h2>${e.dem} demandés, ${e.av-e.reste} pêchés</h2><p>${e.st?`Il reste ${e.reste} poissons → ils repeuplent le lac : ${e.st} 🐟`:'💀 Le lac est vide. Plus jamais de poisson ici. Bravo.'}</p>`)}),

/* 18. Le lotissement */
 b8lotissement:simul({ico:'🏡',nom:'Le lotissement',txt:'Choisis un terrain en secret : à deux sur le même, personne ne construit',n:e=>e.qui0.length>7?5:6,duree:25000,
  debut(e){ e.qui0=[...e.qui]; e.s=e.qui.length<=4?5:e.qui.length<=7?6:7; const N=e.s*e.s; e.g=Array(N).fill(-1); const sp=melange([...Array(N).keys()]); for(let k=0;k<e.s-1;k++) e.g[sp[k]]=-2; for(let k=e.s-1;k<e.s+1;k++) e.g[sp[k]]=-3; },
  stop:e=>!e.g.includes(-1),
  tete:e=>pc('Fin de partie : chaque maison vaut 5, +3 par maison à toi collée, +3 par parc 🌳 et +4 par lac 🌊 à côté. Deux joueurs sur le même terrain : chantier 🚧 !')+pc(e.qui0.filter(i=>S.j[i]).map((i,k)=>MARQ[e.qui0.indexOf(i)%10]+' '+nom(i)+' '+JEUX.b8lotissement.score(e,e.qui0.indexOf(i))).join(' · ')),
  lire:(e,p,a)=>{ const v=nb(a,0,e.g.length-1); return v!==undefined&&e.g[v]===-1?v:undefined; }, dit:(e,v)=>'terrain '+(v+1),
  choix:e=>h2('Où construis-tu ?')+JEUX.b8lotissement.plan(e,true),
  resoudre(e){ const n={}; for(const i of e.qui) if(e.r[i]!==undefined) (n[e.r[i]]??=[]).push(i);
   for(const c in n){ if(n[c].length===1){ e.g[c]=e.qui0.indexOf(n[c][0]); e.d[n[c][0]]='🏠 construit'; } else { e.g[c]=-4; for(const i of n[c]) e.d[i]='🚧 collision'; } } for(const i of e.qui) e.d[i]??='💤'; },
  revele:e=>JEUX.b8lotissement.plan(e,false),
  cloture(e){ e.qui0.forEach((i,k)=>{ if(S.j[i]) gagner(i,JEUX.b8lotissement.score(e,k)); }); }}),

/* 19. L'ultimatum */
 b8ultimatum:simul({ico:'🤝',nom:'L’ultimatum',txt:'Propose un partage à ton voisin et fixe ton minimum : accord ou rien',n:6,duree:30000,
  manche(e){ e.ring=melange(e.qui); e.dr={}; },
  tete:e=>{ const k=e.ring.indexOf(moi); if(k<0) return ''; const L=e.ring.length; return pc(`Tu partages 10 pièces avec <b>${nom(e.ring[(k+1)%L])}</b>, et <b>${nom(e.ring[(k-1+L)%L])}</b> en partage 10 avec toi. Une offre sous le minimum de l’autre : personne ne touche rien. 1 pièce = 4 points.`); },
  lire:(e,p,a)=>{ const d=e.dr[p]??={}; if(Number.isInteger(a.o)&&a.o>=0&&a.o<=10&&d.o===undefined) d.o=a.o; else if(Number.isInteger(a.m)&&a.m>=0&&a.m<=10&&d.o!==undefined) d.m=a.m; else return; return d.m!==undefined?[d.o,d.m]:undefined; },
  defaut:(e,p)=>[e.dr[p]?.o??5,e.dr[p]?.m??0], dit:(e,v)=>`donne ${v[0]} · exige ${v[1]}`,
  choix:e=>{ const k=e.ring.indexOf(moi), L=e.ring.length, d=e.dr[moi]||{}; return d.o===undefined?h2(`Combien tu donnes à ${nom(e.ring[(k+1)%L])} ?`)+pc('Tu gardes le reste des 10 pièces')+gr(6,[...Array(11).keys()].map(v=>bt({o:v},`${v}<br><small>toi ${10-v}</small>`))):pc(`✅ Tu donnes ${d.o} à ${nom(e.ring[(k+1)%L])}`)+h2(`Ton minimum pour accepter l’offre de ${nom(e.ring[(k-1+L)%L])} ?`)+gr(6,[...Array(11).keys()].map(v=>bt({m:v},String(v)))); },
  resoudre(e){ const L=e.ring.length; e.deals=[]; for(let k=0;k<L;k++){ const p=e.ring[k], q=e.ring[(k+1)%L]; if(!e.r[p]||!e.r[q]) continue; const o=e.r[p][0], ok=o>=e.r[q][1]; if(ok){ e.w[p]=(e.w[p]||0)+(10-o)*4; e.w[q]=(e.w[q]||0)+o*4; } e.deals.push([p,q,o,ok,e.r[q][1]]); } },
  revele:e=>boite('<h2>📜 Les accords</h2>'+e.deals.map(([p,q,o,ok,m])=>rang(`${nom(p)} → ${nom(q)} : ${o}`,ok?'✅':'❌ (min '+m+')')).join(''))}),

/* 20. Glaces sur la plage */
 b8plage:simul({ico:'🍦',nom:'Glaces sur la plage',txt:'Place ton stand : chaque baigneur va au glacier le plus proche',n:5,duree:25000,
  manche(e){ do e.ba=Array.from({length:15},()=>pic([0,1,1,2,2,3])); while(somme(e.ba)<15); },
  tete:()=>pc('Chaque baigneur 🧍 achète au stand le plus proche (partagé à égalité de distance). 3 points par client.'),
  lire:(e,p,a)=>nb(a,0,14), dit:(e,v)=>'place '+(v+1),
  choix:e=>h2('Où plantes-tu ton parasol ?')+pc('Touche une place de 1 à 15 sur la plage')+gr(5,e.ba.map((b,k)=>bt({c:k},`<b>${k+1}</b><br>${b?'🧍'.repeat(b):'·'}`)),'--ft:1rem'),
  resoudre(e){ const l=e.qui.filter(i=>e.r[i]!==undefined), cl={}; for(const i of l) cl[i]=0; if(!l.length) return;
   e.ba.forEach((b,s)=>{ if(!b) return; const dm=Math.min(...l.map(i=>Math.abs(e.r[i]-s))), pr=l.filter(i=>Math.abs(e.r[i]-s)===dm); for(const i of pr) cl[i]+=b/pr.length; });
   for(const i of l){ e.w[i]=cl[i]*3; e.d[i]=`${Math.round(cl[i]*10)/10} clients → +${Math.round(cl[i]*3)}`; } },
  revele:e=>gr(5,e.ba.map((b,k)=>{ const v=e.qui.filter(i=>e.r[i]===k); return `<button disabled style="opacity:1" class="${v.length?'sel':''}">${v.length?'🍦<br><small>'+v.map(nom).join(', ')+'</small>':`<b>${k+1}</b>`}<br>${b?'🧍'.repeat(b):''}</button>`; }),'--ft:.9rem')})
});
/* Le lotissement : plan et score */
Object.assign(JEUX.b8lotissement,{
 vois(e,c){ const s=e.s, x=c%s, y=Math.floor(c/s); return [[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([a,b])=>a>=0&&b>=0&&a<s&&b<s).map(([a,b])=>b*s+a); },
 score(e,k){ let t=0; e.g.forEach((v,c)=>{ if(v!==k) return; t+=5; for(const n of this.vois(e,c)) t+=e.g[n]===k?3:e.g[n]===-2?3:e.g[n]===-3?4:0; }); return t; },
 plan(e,jeu){ return gr(e.s,e.g.map((v,c)=>{ const t=v===-2?'🌳':v===-3?'🌊':v===-4?'🚧':v>=0?MARQ[v%10]:'·'; return jeu&&v===-1?bt({c},t):`<button disabled style="opacity:1">${t}</button>`; }),`max-width:min(420px,60dvh);margin:auto`); }});

/* ---------- Les robots ---------- */
Object.assign(CERVEAU,{
 b8scellee(e,c,t){ if(!aMoi(e,c,t)) return; const o=e.or[moi], reste=Math.max(1,6-e.i); return {c:Math.max(0,Math.min(o,Math.round(e.v*(.35+Math.random()*.5)),Math.round(o/reste*1.7)))}; },
 b8hollande(e,c,t){ if(S.p!=='baisse'||!e.qui.includes(moi)||e.gag) return; const k=S.jeu+e.i+e.lots.join(); if(R8.hk!==k){ R8.hk=k; R8.hs=e.pv[moi]-5-hasard(5)*5; } if(prixH()<=R8.hs) return {o:1}; },
 b8valise(e,c,t){ if(!aMoi(e,c,t)) return; return {c:borne(e.est[moi]-10-hasard(4)*5,0,150)}; },
 b8criee(e,c,t){ if(S.p!=='crie'||!e.qui.includes(moi)||e.chef===moi||t<(c.a??=700+hasard(2500))) return; const k=S.jeu+e.i+e.lots.join(); if(R8.k!==k){ R8.k=k; R8.lim=Math.round(e.v*(.5+Math.random()*.5)); }
  const o=e.or[moi], lim=Math.min(R8.lim,Math.round(o/Math.max(1,5-e.i)*1.8),o), d=ch(.7)?5:10; if(e.px+d<=lim) return {o:e.px+d}; },
 b8touspaient(e,c,t){ if(!aMoi(e,c,t)) return; const o=e.or[moi], reste=Math.max(1,5-e.i); return {c:Math.max(0,Math.min(o,Math.round(e.v*(.15+Math.random()*.5)),Math.round(o/reste*1.5)))}; },
 b8gateau(e,c,t){ if(!aMoi(e,c,t)) return; return {c:borne(Math.round(e.P/e.qui.length)+hasard(3)-1,0,e.P)}; },
 b8bourse(e,c,t){ if(!aMoi(e,c,t)) return; if(ch(.6)){ const up=/envoler|sabler|contrat|parle|arrachent|génial/.test(e.rum), down=/écrouler|vendre|furieux|Fuyez|raté|mangé/.test(e.rum); if(up) return {c:e.rk}; if(down) return {c:pic([0,1,2,3].filter(x=>x!==e.rk))}; } return {c:hasard(4)}; },
 b8cagnotte(e,c,t){ if(!aMoi(e,c,t)) return; const b=e.moy===undefined?5+hasard(4):Math.round(e.moy); return {c:borne(b+hasard(5)-2,0,10)}; },
 b8tribut(e,c,t){ if(!aMoi(e,c,t)) return; let v=Math.ceil(e.D/e.qui.length)+(ch(.3)?1:0)-(ch(.25)?2:0); return {c:borne(v,0,Math.min(10,e.or[moi]))}; },
 b8budget(e,c,t){ if(!aMoi(e,c,t)) return; const v=e.pv[moi], k=v.indexOf(Math.max(...v)), i=e.inf[moi]; return {c:k,s:i>=4&&ch(.4)?4:i>=2&&ch(.5)?2:0}; },
 b8filon(e,c,t){ if(!aMoi(e,c,t)) return; const tot=somme(e.mi), n=e.qui.length; let m=-1, k=0; e.mi.forEach((g,j)=>{ const s=g/(1+(n-1)*g/tot)+Math.random()*12; if(s>m){ m=s; k=j; } }); return {c:k}; },
 b8prix(e,c,t){ if(!aMoi(e,c,t)) return; return {c:e.der&&ch(.6)?borne(e.der-hasard(2),2,10):5+hasard(6)}; },
 b8bulle(e,c,t){ if(!aMoi(e,c,t)) return; return {c:2+hasard(5)}; },
 b8butin(e,c,t){ if(S.p==='prop'&&e.cap===moi&&t>2500) return {c:ch(.4)?0:ch(.6)?2:1}; if(S.p==='vote'&&e.cap!==moi&&e.qui.includes(moi)&&e.r[moi]===undefined&&t>2000){ const P=e.props[e.ch]; return {v:(P.s[moi]||0)>=70/e.qui.length||ch(.15)?1:0}; } },
 b8negoce(e,c,t){ if(!aMoi(e,c,t)) return; const v=e.val[moi]; return {c:borne(e.ro[moi]==='v'?v+10+hasard(4)*5:v-10-hasard(4)*5,0,100)}; },
 b8blotto(e,c,t){ if(!aMoi(e,c,t)) return; const w=e.hv.map(h=>h+Math.random()*2.5), s=somme(w), v=w.map(x=>Math.floor(x/s*12)); v[w.indexOf(Math.max(...w))]+=12-somme(v); return {v}; },
 b8lac(e,c,t){ if(!aMoi(e,c,t)) return; const n=e.qui.length, r=e.st/n; return {c:ch(.12)?5:r>=8?3:r>=5?2:r>=2?1:0}; },
 b8lotissement(e,c,t){ if(!aMoi(e,c,t)) return; const k=e.qui0.indexOf(moi), J=JEUX.b8lotissement; let m=-1, b=-1; e.g.forEach((v,x)=>{ if(v!==-1) return; let s=5+Math.random()*7; for(const n of J.vois(e,x)) s+=e.g[n]===k?6:e.g[n]===-2?3:e.g[n]===-3?4:0; if(s>m){ m=s; b=x; } }); if(b>=0) return {c:b}; },
 b8ultimatum(e,c,t){ if(!aMoi(e,c,t)) return; const d=e.dr?.[moi]; return d?.o===undefined?{o:3+hasard(3)}:{m:1+hasard(4)}; },
 b8plage(e,c,t){ if(!aMoi(e,c,t)) return; const tot=somme(e.ba); let a=0, m=0; for(let s=0;s<15;s++){ a+=e.ba[s]; if(a>=tot/2){ m=s; break; } } return {c:borne(m+hasard(7)-3,0,14)}; }
});
})();
